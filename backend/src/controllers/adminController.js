import User from '../models/User.js';
import Therapist from '../models/Therapist.js';
import Appointment from '../models/Appointment.js';
import Payment from '../models/Payment.js';
import Availability from '../models/Availability.js';
import AuditLog from '../models/AuditLog.js';
import SupportRequest from '../models/SupportRequest.js';
import { ApiError } from '../utils/ApiError.js';
import { asyncHandler } from '../utils/asyncHandler.js';
import { escapeRegex, paginate, background, isLocalUploadUrl, DEFAULT_CLINIC_ADDRESS } from '../utils/helpers.js';
import { newTicketNumber, releaseAppointmentSlot } from '../services/bookingService.js';
import { refundPayment } from '../services/paymentService.js';
import { notify, sendBookingConfirmationEmail } from '../services/notificationService.js';

const CONFIRMABLE = ['pending_payment', 'pending_review'];
// Status changes an admin may make (anything else is rejected — no more "completed → pending_payment").
const ADMIN_TRANSITIONS = {
  pending_payment: ['cancelled_by_therapist', 'expired'],
  pending_review: ['cancelled_by_therapist', 'expired'],
  confirmed: ['completed', 'no_show', 'cancelled_by_therapist'],
};

const audit = (req, action, targetType, targetId, metadata) =>
  AuditLog.create({
    actorId: req.user._id,
    actorRole: req.user.role,
    action,
    targetType,
    targetId: String(targetId),
    metadata,
    ipAddress: req.ip,
  }).catch((e) => console.error('[audit]', e.message));

async function page(Model, filter, req, populate, sort = { createdAt: -1 }) {
  const { page: p, limit, skip } = paginate(req.query);
  let q = Model.find(filter).sort(sort).skip(skip).limit(limit).lean();
  if (populate) q = q.populate(populate);
  const [items, total] = await Promise.all([q, Model.countDocuments(filter)]);
  return { success: true, items, total, page: p, limit };
}

// ── Dashboard ────────────────────────────────────────────────────────────────
export const stats = asyncHandler(async (_req, res) => {
  const [users, therapists, appointments, revenue, refundsPending] = await Promise.all([
    User.aggregate([{ $group: { _id: '$role', count: { $sum: 1 } } }]),
    Therapist.aggregate([{ $group: { _id: '$verificationStatus', count: { $sum: 1 } } }]),
    Appointment.aggregate([{ $group: { _id: '$bookingStatus', count: { $sum: 1 } } }]),
    Payment.aggregate([
      { $match: { paymentStatus: 'successful' } },
      { $group: { _id: { isMock: '$isMock', currency: '$currency' }, total: { $sum: '$amount' }, count: { $sum: 1 } } },
    ]),
    Payment.countDocuments({ refundStatus: 'requested' }),
  ]);
  const toMap = (rows) => Object.fromEntries(rows.map((r) => [r._id, r.count]));
  res.json({
    success: true,
    users: toMap(users),
    therapists: toMap(therapists),
    appointments: toMap(appointments),
    revenue: revenue.map((r) => ({ isMock: r._id.isMock, currency: r._id.currency, total: r.total, count: r.count })),
    refundsPending,
  });
});

// ── Users ────────────────────────────────────────────────────────────────────
export const listUsers = asyncHandler(async (req, res) => {
  const f = {};
  if (['patient', 'therapist', 'admin'].includes(req.query.role)) f.role = req.query.role;
  if (typeof req.query.q === 'string' && req.query.q) {
    const rx = new RegExp(escapeRegex(req.query.q.slice(0, 60)), 'i');
    f.$or = [{ name: rx }, { email: rx }];
  }
  res.json(await page(User, f, req));
});

export const setUserStatus = asyncHandler(async (req, res) => {
  const { status } = req.validated.body;
  const user = await User.findById(req.params.id);
  if (!user) throw new ApiError(404, 'User not found.');
  if (user.role === 'admin') throw new ApiError(403, 'Admin accounts cannot be changed here.');
  user.accountStatus = status;
  if (status === 'suspended') user.tokenVersion = (user.tokenVersion || 0) + 1; // end existing sessions
  await user.save();
  await audit(req, `user.${status}`, 'User', user._id, { email: user.email });
  res.json({ success: true, user: user.toSafe() });
});

// ── Therapists ───────────────────────────────────────────────────────────────
export const listTherapists = asyncHandler(async (req, res) => {
  const f = {};
  if (['pending', 'approved', 'rejected', 'suspended'].includes(req.query.status)) f.verificationStatus = req.query.status;
  res.json(await page(Therapist, f, req, { path: 'userId', select: 'name email accountStatus' }));
});

export const setVerification = asyncHandler(async (req, res) => {
  const { status, note } = req.validated.body;
  const t = await Therapist.findById(req.params.id);
  if (!t) throw new ApiError(404, 'Therapist not found.');
  t.verificationStatus = status;
  t.verifiedAt = status === 'approved' ? new Date() : undefined;
  await t.save();
  await audit(req, `therapist.${status}`, 'Therapist', t._id, { note });
  await background(() => notify(t.userId, 'verification', `Your profile review status is now: ${status}.`));
  res.json({ success: true, therapist: t });
});

// ── Shared appointment helpers ───────────────────────────────────────────────
function buildSessionDetails(appt, therapist, patch = {}) {
  const sd = { ...(appt.toObject().sessionDetails || {}) };
  for (const [k, v] of Object.entries(patch)) {
    if (v === '' || v === undefined) delete sd[k];
    else sd[k] = v;
  }
  if (appt.sessionType === 'online') {
    sd.instructions ||= 'Your online video session with Dr. Seema is confirmed. Join 5 minutes early in a quiet room with good lighting and stable internet.';
  } else {
    sd.clinicAddress ||= therapist?.clinicAddress || DEFAULT_CLINIC_ADDRESS;
    sd.instructions ||= 'Please arrive 10 minutes before your slot. Late arrivals beyond 15 minutes may have their session shortened or rescheduled.';
  }
  return sd;
}

/** Confirms a booking exactly once (atomic), books the slot and settles the payment record. */
async function confirmAppointment(apptId, sessionPatch = {}, approvedPaymentId) {
  const appt = await Appointment.findById(apptId);
  if (!appt) throw new ApiError(404, 'Appointment not found.');

  if (appt.bookingStatus === 'confirmed') {
    if (Object.keys(sessionPatch).length) {
      appt.sessionDetails = buildSessionDetails(appt, null, sessionPatch);
      await appt.save();
    }
    return { appt, changed: false };
  }
  if (!CONFIRMABLE.includes(appt.bookingStatus)) {
    throw new ApiError(409, 'This booking can no longer be confirmed (it was cancelled or expired).');
  }

  const therapist = await Therapist.findById(appt.therapistId).select('clinicAddress userId').lean();
  const updated = await Appointment.findOneAndUpdate(
    { _id: appt._id, bookingStatus: { $in: CONFIRMABLE } },
    {
      $set: {
        bookingStatus: 'confirmed',
        paymentStatus: 'paid',
        sessionDetails: buildSessionDetails(appt, therapist, sessionPatch),
        ticketNumber: appt.ticketNumber || (await newTicketNumber()),
      },
      $unset: { reservationExpiresAt: 1 },
    },
    { new: true }
  );
  if (!updated) throw new ApiError(409, 'This booking was just updated. Please refresh.');

  const now = new Date();
  await Promise.all([
    Availability.updateOne({ _id: updated.availabilityReference }, { $set: { availabilityStatus: 'booked' } }),
    // The approved payment becomes successful; any other pending attempts are cancelled (not "successful").
    approvedPaymentId
      ? Payment.updateOne(
          { _id: approvedPaymentId },
          { $set: { paymentStatus: 'successful', needsReview: false, verifiedAt: now } }
        )
      : Payment.updateMany(
          { appointmentId: updated._id, paymentStatus: 'pending' },
          { $set: { paymentStatus: 'successful', needsReview: false, verifiedAt: now } }
        ),
  ]);
  await Payment.updateMany(
    { appointmentId: updated._id, paymentStatus: 'pending', ...(approvedPaymentId ? { _id: { $ne: approvedPaymentId } } : {}) },
    { $set: { paymentStatus: 'cancelled', needsReview: false } }
  );

  await background(async () => {
    const email = updated.guestInfo?.email || (updated.patientId ? (await User.findById(updated.patientId).select('email').lean())?.email : null);
    if (email) {
      await sendBookingConfirmationEmail({
        to: email,
        patientName: updated.guestInfo?.name || 'Valued Patient',
        ticketNumber: updated.ticketNumber,
        sessionType: updated.sessionType,
        startTime: updated.startTime,
        amount: updated.amount,
        currency: updated.currency,
        meetingLink: updated.sessionDetails?.meetingLink,
        clinicAddress: updated.sessionDetails?.clinicAddress,
      });
    }
    if (updated.patientId) await notify(updated.patientId, 'appointment_update', 'Your appointment has been approved and confirmed by the administration team!');
    if (therapist?.userId) await notify(therapist.userId, 'booking_confirmation', 'You have a new confirmed appointment.');
  });
  return { appt: updated, changed: true };
}

/** Cancels/rejects/expires a booking exactly once, frees the slot and opens a refund if money was taken. */
async function closeAppointment(apptId, newStatus) {
  const appt = await Appointment.findById(apptId);
  if (!appt) throw new ApiError(404, 'Appointment not found.');
  if (!(ADMIN_TRANSITIONS[appt.bookingStatus] || []).includes(newStatus)) {
    throw new ApiError(400, `An appointment that is "${appt.bookingStatus}" cannot be changed to "${newStatus}".`);
  }
  const wasConfirmed = appt.bookingStatus === 'confirmed';
  const refunding = wasConfirmed && newStatus === 'cancelled_by_therapist';

  const set = { bookingStatus: newStatus };
  if (newStatus === 'cancelled_by_therapist' || newStatus === 'expired') {
    set.cancelledAt = new Date();
    if (!wasConfirmed) set.paymentStatus = 'failed';
  }
  if (refunding) Object.assign(set, { refundStatus: 'requested', refundAmount: appt.amount, deductionPercent: 0 });

  const updated = await Appointment.findOneAndUpdate({ _id: appt._id, bookingStatus: appt.bookingStatus }, { $set: set }, { new: true });
  if (!updated) throw new ApiError(409, 'This booking was just updated. Please refresh.');

  if (newStatus === 'cancelled_by_therapist' || newStatus === 'expired') {
    await releaseAppointmentSlot(updated, wasConfirmed ? 'blocked' : 'available');
    if (!wasConfirmed) {
      await Payment.updateMany({ appointmentId: updated._id, paymentStatus: 'pending' }, { $set: { paymentStatus: 'failed', needsReview: false } });
    }
    if (refunding) {
      await Payment.updateOne(
        { appointmentId: updated._id, paymentStatus: 'successful' },
        { $set: { refundStatus: 'requested', refundAmount: updated.amount, deductionPercent: 0 } }
      );
    }
  }
  if (updated.patientId) {
    await background(() => notify(updated.patientId, 'appointment_update', `Your appointment status has been updated to: ${newStatus}`));
  }
  return updated;
}

// ── Appointments ─────────────────────────────────────────────────────────────
export const listAppointments = asyncHandler(async (req, res) => {
  const f = {};
  if (typeof req.query.status === 'string' && req.query.status) f.bookingStatus = req.query.status;
  const paged = await page(
    Appointment,
    f,
    req,
    [{ path: 'patientId', select: 'name email phone' }, { path: 'therapistId', select: 'professionalName clinicAddress' }],
    { startTime: -1 }
  );

  const payments = await Payment.find({ appointmentId: { $in: paged.items.map((i) => i._id) } }).sort({ createdAt: -1 }).lean();
  const paymentMap = new Map();
  for (const p of payments) if (!paymentMap.has(String(p.appointmentId))) paymentMap.set(String(p.appointmentId), p);

  const items = paged.items.map((o) => {
    const p = paymentMap.get(String(o._id));
    if (p) {
      o.paymentReceiptUrl = o.paymentReceiptUrl || p.receiptUrl || p.refundReceiptUrl;
      o.paymentMethod = p.method || p.provider;
      o.paymentDetails = p.walletDetails;
      o.paymentId = p._id;
    }
    if (o.bookingStatus === 'confirmed' || o.bookingStatus === 'completed') o.paymentStatus = 'paid';
    else if (o.bookingStatus === 'cancelled_by_therapist' || o.bookingStatus === 'expired') o.paymentStatus = 'failed';
    if (!o.patientId && o.guestInfo) {
      o.patientId = { name: o.guestInfo.name || 'Guest Patient', email: o.guestInfo.email || o.guestInfo.phone || 'N/A' };
    }
    delete o.slotLock;
    return o;
  });
  res.json({ ...paged, items });
});

export const updateAppointmentStatus = asyncHandler(async (req, res) => {
  const { bookingStatus, sessionDetails } = req.validated.body;
  let appointment;

  if (bookingStatus === 'confirmed') {
    ({ appt: appointment } = await confirmAppointment(req.params.id, sessionDetails || {}));
  } else if (bookingStatus) {
    appointment = await closeAppointment(req.params.id, bookingStatus);
    if (sessionDetails) {
      appointment.sessionDetails = buildSessionDetails(appointment, null, sessionDetails);
      await appointment.save();
    }
  } else {
    // Only session details (e.g. add / change the meeting link)
    appointment = await Appointment.findById(req.params.id);
    if (!appointment) throw new ApiError(404, 'Appointment not found.');
    appointment.sessionDetails = buildSessionDetails(appointment, null, sessionDetails);
    await appointment.save();
    if (appointment.patientId && sessionDetails.meetingLink) {
      await background(() => notify(appointment.patientId, 'appointment_update', 'Your online consultation meeting link has been added/updated by the clinic!'));
    }
  }

  await audit(req, bookingStatus ? `appointment.${bookingStatus}` : 'appointment.meeting_link_updated', 'Appointment', appointment._id, {
    bookingStatus: appointment.bookingStatus,
    meetingLink: appointment.sessionDetails?.meetingLink,
  });
  const out = appointment.toObject();
  delete out.slotLock;
  res.json({ success: true, appointment: out });
});

// ── Payments ─────────────────────────────────────────────────────────────────
export const listPayments = asyncHandler(async (req, res) => {
  const f = {};
  if (typeof req.query.status === 'string' && req.query.status) f.paymentStatus = req.query.status;
  const paged = await page(Payment, f, req, [
    { path: 'patientId', select: 'name email phone' },
    { path: 'appointmentId', select: 'guestInfo isGuest startTime sessionType ticketNumber bookingStatus paymentStatus paymentReceiptUrl amount refundReceiptUrl' },
  ]);
  const items = paged.items.map((o) => {
    const appt = o.appointmentId;
    if (appt && (appt.bookingStatus === 'confirmed' || appt.bookingStatus === 'completed')) {
      o.paymentStatus = 'successful';
      o.needsReview = false;
    } else if (appt && (appt.bookingStatus === 'cancelled_by_therapist' || appt.bookingStatus === 'expired')) {
      o.paymentStatus = 'failed';
      o.needsReview = false;
    }
    if (!o.receiptUrl && appt?.paymentReceiptUrl) o.receiptUrl = appt.paymentReceiptUrl;
    if (['successful', 'failed', 'refunded'].includes(o.paymentStatus)) o.needsReview = false;
    if (!o.patientId && appt?.guestInfo) {
      o.patientId = { name: appt.guestInfo.name || 'Guest Patient', email: appt.guestInfo.email || appt.guestInfo.phone || 'N/A' };
    }
    return o;
  });
  res.json({ ...paged, items });
});

export const decidePayment = asyncHandler(async (req, res) => {
  const { decision } = req.validated.body;
  const payment = await Payment.findById(req.params.id);
  if (!payment) throw new ApiError(404, 'Payment not found.');

  let appointment;
  if (decision === 'approve') {
    let changed;
    ({ appt: appointment, changed } = await confirmAppointment(payment.appointmentId, {}, payment._id));
    if (!changed) {
      // Booking was already confirmed (e.g. from the Appointments tab): just settle this payment record.
      await Payment.updateOne({ _id: payment._id, paymentStatus: 'pending' }, { $set: { paymentStatus: 'successful', needsReview: false, verifiedAt: new Date() } });
    }
    if (!payment.receiptNumber) {
      await Payment.updateOne({ _id: payment._id, receiptNumber: { $exists: false } }, { $set: { receiptNumber: `RCT-SEM-${Date.now().toString(36).toUpperCase()}` } });
    }
  } else {
    if (payment.paymentStatus !== 'pending') throw new ApiError(409, 'Only pending payments can be rejected.');
    const current = await Appointment.findById(payment.appointmentId);
    if (!current) throw new ApiError(404, 'Appointment not found.');
    if (current.bookingStatus === 'confirmed') {
      throw new ApiError(409, 'This booking is already confirmed. Cancel it from the Appointments page instead.');
    }
    if (CONFIRMABLE.includes(current.bookingStatus)) {
      appointment = await closeAppointment(current._id, 'cancelled_by_therapist'); // also fails the pending payment + frees the slot
    } else {
      appointment = current; // already cancelled / expired: only the payment record needs closing
      await Payment.updateOne({ _id: payment._id, paymentStatus: 'pending' }, { $set: { paymentStatus: 'failed', needsReview: false } });
    }
    await background(() => appointment.patientId && notify(appointment.patientId, 'payment_rejected', 'Your payment verification was rejected by administration. The slot has been released.'));
  }
  await audit(req, `payment.${decision}`, 'Payment', payment._id, { decision, appointmentId: payment.appointmentId });
  res.json({ success: true, payment: await Payment.findById(payment._id).lean(), appointment });
});

// ── Refunds ──────────────────────────────────────────────────────────────────
export const listRefunds = asyncHandler(async (req, res) => {
  const f = { refundStatus: { $in: ['requested', 'refunded', 'rejected'] } };
  const paged = await page(Payment, f, req, [
    { path: 'patientId', select: 'name email' },
    { path: 'appointmentId', select: 'amount refundAmount guestInfo refundReceiptUrl' },
  ]);
  const items = paged.items.map((o) => {
    const appt = o.appointmentId;
    o.displayRefundAmount = o.refundAmount > 0 ? o.refundAmount : appt?.refundAmount > 0 ? appt.refundAmount : Math.round(o.amount * 0.9);
    return o;
  });
  res.json({ ...paged, items });
});

export const decideRefund = asyncHandler(async (req, res) => {
  const { decision } = req.validated.body;
  const payment = await Payment.findById(req.params.id);
  if (!payment) throw new ApiError(404, 'Payment not found.');
  if (payment.refundStatus !== 'requested') throw new ApiError(400, 'There is no open refund request for this payment.');

  if (decision === 'approve') {
    // The slip is either an uploaded image or a path that already points inside our uploads folder.
    const slipUrl = req.file?.publicUrl || (isLocalUploadUrl(req.body?.refundReceiptUrl) ? req.body.refundReceiptUrl : null);
    if (!slipUrl) throw new ApiError(400, 'Please attach the refund payment slip before approving.');
    await refundPayment(payment);
    await Promise.all([
      Payment.updateOne({ _id: payment._id }, { $set: { refundReceiptUrl: slipUrl, refundStatus: 'refunded' } }),
      Appointment.updateOne({ _id: payment.appointmentId }, { $set: { refundReceiptUrl: slipUrl, refundStatus: 'refunded' } }),
    ]);
  } else {
    const r = await Payment.updateOne({ _id: payment._id, refundStatus: 'requested' }, { $set: { refundStatus: 'rejected' } });
    if (!r.modifiedCount) throw new ApiError(409, 'This refund was just updated. Please refresh.');
    await Appointment.updateOne({ _id: payment.appointmentId }, { $set: { refundStatus: 'rejected' } });
    if (payment.patientId) await background(() => notify(payment.patientId, 'refund_update', 'Your refund request was reviewed and was not approved.'));
  }
  await audit(req, `refund.${decision}`, 'Payment', payment._id, { amount: payment.amount, currency: payment.currency, mock: payment.isMock });
  res.json({ success: true, payment: await Payment.findById(payment._id).lean() });
});

// ── Logs / support ───────────────────────────────────────────────────────────
export const auditLogs = asyncHandler(async (req, res) => {
  res.json(await page(AuditLog, {}, req, { path: 'actorId', select: 'name email' }));
});

export const supportRequests = asyncHandler(async (req, res) => {
  res.json(await page(SupportRequest, {}, req));
});
