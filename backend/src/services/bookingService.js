import crypto from 'crypto';
import Appointment from '../models/Appointment.js';
import Availability from '../models/Availability.js';
import Therapist from '../models/Therapist.js';
import Payment from '../models/Payment.js';
import { env } from '../config/env.js';
import { ApiError } from '../utils/ApiError.js';
import { randomTicket, sha256 } from '../utils/helpers.js';

const MAX_PENDING_PER_PATIENT = 3;
const HOLD_MS = 10 * 60 * 1000; // slot is held for 10 minutes while the patient pays

let lastRelease = 0;

/**
 * Releases slots whose payment hold ran out. Uses 3 batched queries (instead of 3 per appointment)
 * and is throttled to once per 15 s unless `force` is set (the cron/interval and booking use force).
 */
export async function releaseExpiredReservations({ force = false } = {}) {
  const now = Date.now();
  if (!force && now - lastRelease < 15_000) return 0;
  lastRelease = now;

  const cutoff = new Date();
  const candidates = await Appointment.find({
    bookingStatus: 'pending_payment',
    reservationExpiresAt: { $lte: cutoff },
  }).select('_id').limit(200).lean();
  if (!candidates.length) return 0;

  const ids = candidates.map((c) => c._id);
  await Appointment.updateMany(
    { _id: { $in: ids }, bookingStatus: 'pending_payment', reservationExpiresAt: { $lte: cutoff } },
    { $set: { bookingStatus: 'expired', paymentStatus: 'failed' }, $unset: { slotLock: 1 } }
  );
  // Only the ones that REALLY flipped to expired (another request may have confirmed one meanwhile).
  const expired = await Appointment.find({ _id: { $in: ids }, bookingStatus: 'expired' })
    .select('_id availabilityReference').lean();
  if (!expired.length) return 0;

  await Promise.all([
    Availability.updateMany(
      { _id: { $in: expired.map((e) => e.availabilityReference) }, availabilityStatus: 'reserved' },
      { $set: { availabilityStatus: 'available' } }
    ),
    Payment.updateMany(
      { appointmentId: { $in: expired.map((e) => e._id) }, paymentStatus: 'pending' },
      { $set: { paymentStatus: 'expired' } }
    ),
  ]);
  return expired.length;
}

export function feeFor(therapist, sessionType) {
  return sessionType === 'online' ? therapist.onlineFee : therapist.clinicFee;
}

/** A ticket nobody else has (unique index is the final guard; this avoids most retries). */
export async function newTicketNumber() {
  for (let i = 0; i < 6; i += 1) {
    const t = randomTicket();
    if (!(await Appointment.exists({ ticketNumber: t }))) return t;
  }
  return `SEM-${crypto.randomBytes(5).toString('hex').toUpperCase()}-PK`;
}

/**
 * Creates the booking and holds the slot atomically.
 * Returns { appointment, accessKey } — accessKey is shown to a guest ONCE; only its hash is stored.
 */
export async function reserveSlot({ patient, availabilityId, sessionType, guestInfo, whatsappNotificationRequested, notes }) {
  const isGuest = !patient;
  if (isGuest && (!guestInfo?.name || !guestInfo?.email || !guestInfo?.phone)) {
    throw new ApiError(400, 'Please provide your full name, email, and phone number.');
  }

  await releaseExpiredReservations({ force: true });

  const slot = await Availability.findById(availabilityId).lean();
  if (!slot) throw new ApiError(404, 'That time slot does not exist.');
  if (slot.startTime <= new Date()) throw new ApiError(400, 'That time slot has already passed.');
  if (slot.startTime <= new Date(Date.now() + 30 * 60 * 1000)) {
    throw new ApiError(400, 'Booking for this session closes 30 minutes prior to the start time.');
  }

  const therapist = await Therapist.findById(slot.therapistId).lean();
  if (!therapist || therapist.verificationStatus !== 'approved') throw new ApiError(404, 'This consultant is not available for booking.');
  if (patient && String(therapist.userId) === String(patient._id)) throw new ApiError(400, 'You cannot book your own sessions.');
  if (slot.sessionType !== 'both' && slot.sessionType !== sessionType) {
    throw new ApiError(400, `This slot is only available for ${slot.sessionType} sessions.`);
  }
  // The price ALWAYS comes from the database, never from the browser.
  const amount = feeFor(therapist, sessionType);
  if (!amount || amount <= 0) throw new ApiError(400, `This consultant does not offer ${sessionType} sessions.`);
  if (sessionType === 'clinic' && !therapist.clinicAddress) throw new ApiError(400, 'Clinic address is not available.');

  if (patient) {
    const pending = await Appointment.countDocuments({ patientId: patient._id, bookingStatus: 'pending_payment' });
    if (pending >= MAX_PENDING_PER_PATIENT) throw new ApiError(429, 'Please complete or cancel your pending bookings first.');
  }

  const locked = await Availability.findOneAndUpdate(
    { _id: slot._id, availabilityStatus: 'available' },
    { $set: { availabilityStatus: 'reserved' } },
    { new: true }
  );
  if (!locked) throw new ApiError(409, 'Sorry, this slot was just taken. Please choose another time.');

  const accessKey = isGuest ? crypto.randomBytes(24).toString('hex') : undefined;
  const base = {
    patientId: patient ? patient._id : undefined,
    isGuest,
    guestInfo: isGuest
      ? {
          name: guestInfo.name,
          email: guestInfo.email,
          phone: guestInfo.phone,
          whatsappNumber: guestInfo.whatsappNumber || guestInfo.phone,
          isWhatsappSame: guestInfo.isWhatsappSame ?? true,
        }
      : {
          name: patient.name,
          email: patient.email,
          phone: patient.phone || guestInfo?.phone,
          whatsappNumber: guestInfo?.whatsappNumber || patient.phone,
          isWhatsappSame: guestInfo?.isWhatsappSame ?? true,
        },
    therapistId: therapist._id,
    availabilityReference: slot._id,
    sessionType,
    startTime: slot.startTime,
    endTime: slot.endTime,
    amount,
    currency: env.currency || 'PKR',
    bookingStatus: 'pending_payment',
    paymentStatus: 'pending',
    reservationToken: `HLD-${crypto.randomBytes(6).toString('hex').toUpperCase()}`,
    accessKeyHash: accessKey ? sha256(accessKey) : undefined,
    whatsappNotificationRequested: Boolean(whatsappNotificationRequested),
    notes: notes || '',
    reservationExpiresAt: new Date(Date.now() + HOLD_MS),
    slotLock: slot._id,
  };

  try {
    for (let attempt = 0; ; attempt += 1) {
      try {
        const appointment = await Appointment.create({ ...base, ticketNumber: await newTicketNumber() });
        return { appointment, accessKey };
      } catch (err) {
        // Ticket collision → retry with a new ticket. Anything else (e.g. slotLock) → give up.
        if (err.code === 11000 && err.keyPattern?.ticketNumber && attempt < 3) continue;
        throw err;
      }
    }
  } catch (err) {
    await Availability.updateOne({ _id: slot._id, availabilityStatus: 'reserved' }, { $set: { availabilityStatus: 'available' } });
    throw err;
  }
}

export async function releaseAppointmentSlot(appointment, newSlotStatus = 'available') {
  await Promise.all([
    Appointment.updateOne({ _id: appointment._id }, { $unset: { slotLock: 1 } }),
    Availability.updateOne({ _id: appointment.availabilityReference }, { $set: { availabilityStatus: newSlotStatus } }),
  ]);
}
