import Therapist from '../models/Therapist.js';
import Availability from '../models/Availability.js';
import { ApiError } from '../utils/ApiError.js';
import { asyncHandler } from '../utils/asyncHandler.js';
import { escapeRegex, paginate } from '../utils/helpers.js';
import { releaseExpiredReservations } from '../services/bookingService.js';

const PUBLIC_FIELDS = 'professionalName bio qualifications experienceYears specializations languages onlineFee clinicFee clinicAddress verificationStatus profileImage isDemo';
const exact = (v) => new RegExp(`^${escapeRegex(v)}$`, 'i');

// Filter dropdown values rarely change → cache them for 2 minutes instead of 2 distinct() queries per request.
let filterCache = null;
let filterCacheAt = 0;
async function getFilters() {
  if (filterCache && Date.now() - filterCacheAt < 120_000) return filterCache;
  const [specializations, languages] = await Promise.all([
    Therapist.distinct('specializations', { verificationStatus: 'approved' }),
    Therapist.distinct('languages', { verificationStatus: 'approved' }),
  ]);
  filterCache = { specializations, languages };
  filterCacheAt = Date.now();
  return filterCache;
}

export const listTherapists = asyncHandler(async (req, res) => {
  const f = req.validated.query;
  const q = { verificationStatus: 'approved' };
  if (f.search) q.professionalName = new RegExp(escapeRegex(f.search), 'i');
  if (f.specialization) q.specializations = exact(f.specialization);
  if (f.language) q.languages = exact(f.language);
  if (f.sessionType === 'online') q.onlineFee = { $gt: 0 };
  if (f.sessionType === 'clinic') q.clinicFee = { $gt: 0 };

  if (f.minFee !== undefined || f.maxFee !== undefined) {
    const range = {};
    if (f.minFee !== undefined) range.$gte = f.minFee;
    if (f.maxFee !== undefined) range.$lte = f.maxFee;
    const fields = f.sessionType === 'online' ? ['onlineFee'] : f.sessionType === 'clinic' ? ['clinicFee'] : ['onlineFee', 'clinicFee'];
    const feeConds = fields.map((k) => ({ [k]: { ...range, $gt: 0 } }));
    q.$and = [{ $or: feeConds }];
  }

  const { page, limit, skip } = paginate(f);
  const [items, total, filters] = await Promise.all([
    Therapist.find(q).select(PUBLIC_FIELDS).sort({ createdAt: -1 }).skip(skip).limit(limit).lean(),
    Therapist.countDocuments(q),
    getFilters(),
  ]);
  res.json({ success: true, items, total, page, limit, filters });
});

export const getPrimaryConsultant = asyncHandler(async (req, res) => {
  let consultant = await Therapist.findOne({ verificationStatus: 'approved' }).select(PUBLIC_FIELDS).lean();
  if (!consultant) consultant = await Therapist.findOne().select(PUBLIC_FIELDS).lean();
  if (!consultant) throw new ApiError(404, 'Consultant not found.');
  res.json({ success: true, consultant, therapist: consultant });
});

export const getTherapist = asyncHandler(async (req, res) => {
  const t = await Therapist.findOne({ _id: req.params.id, verificationStatus: 'approved' }).select(PUBLIC_FIELDS).lean();
  if (!t) throw new ApiError(404, 'Therapist not found.');
  res.json({ success: true, therapist: t });
});

export const getTherapistAvailability = asyncHandler(async (req, res) => {
  const t = await Therapist.exists({ _id: req.params.id, verificationStatus: 'approved' });
  if (!t) throw new ApiError(404, 'Therapist not found.');
  await releaseExpiredReservations();
  const slots = await Availability.find({
    therapistId: req.params.id,
    availabilityStatus: 'available',
    startTime: { $gt: new Date() },
  }).sort({ startTime: 1 }).limit(200).select('startTime endTime sessionType').lean();
  res.json({ success: true, slots });
});

// ---- Therapist's own area -------------------------------------------------
async function myTherapist(req) {
  const t = await Therapist.findOne({ userId: req.user._id });
  if (!t) throw new ApiError(404, 'Therapist profile not found.');
  return t;
}

export const getMyProfile = asyncHandler(async (req, res) => {
  res.json({ success: true, therapist: await myTherapist(req) });
});

export const updateMyProfile = asyncHandler(async (req, res) => {
  const t = await myTherapist(req);
  const data = req.validated.body;
  const clinicFee = data.clinicFee ?? t.clinicFee;
  const address = data.clinicAddress ?? t.clinicAddress;
  if (clinicFee > 0 && !address) throw new ApiError(400, 'Add a clinic address to offer clinic sessions.');

  // Changed credentials must be reviewed again by an admin.
  if (data.qualifications && t.verificationStatus === 'approved') {
    const before = JSON.stringify(t.qualifications.map((q) => [q.title, q.institution, q.year]));
    const after = JSON.stringify(data.qualifications.map((q) => [q.title, q.institution, q.year]));
    if (before !== after) t.verificationStatus = 'pending';
  }
  Object.assign(t, data);
  await t.save();
  res.json({ success: true, therapist: t });
});

export const listMyAvailability = asyncHandler(async (req, res) => {
  const t = await myTherapist(req);
  const slots = await Availability.find({ therapistId: t._id, endTime: { $gt: new Date() } }).sort({ startTime: 1 }).limit(300).lean();
  res.json({ success: true, slots });
});

export const createMyAvailability = asyncHandler(async (req, res) => {
  const t = await myTherapist(req);
  const { startTime, endTime, sessionType, slotMinutes } = req.validated.body;
  if (startTime <= new Date()) throw new ApiError(400, 'Start time must be in the future.');
  if (endTime <= startTime) throw new ApiError(400, 'End time must be after start time.');
  const canOnline = t.onlineFee > 0;
  const canClinic = t.clinicFee > 0 && !!t.clinicAddress;
  if (sessionType === 'online' && !canOnline) throw new ApiError(400, 'Set an online fee in your profile before adding online slots.');
  if (sessionType === 'clinic' && !canClinic) throw new ApiError(400, 'Set a clinic fee and address in your profile before adding clinic slots.');
  if (sessionType === 'both' && !canOnline && !canClinic) throw new ApiError(400, 'Set your fees in your profile before adding slots.');

  const totalMin = (endTime - startTime) / 60000;
  const step = slotMinutes || totalMin;
  if (step > 240) throw new ApiError(400, 'A single session cannot be longer than 4 hours.');
  const slots = [];
  for (let s = startTime.getTime(); s + step * 60000 <= endTime.getTime(); s += step * 60000) {
    slots.push({ therapistId: t._id, startTime: new Date(s), endTime: new Date(s + step * 60000), sessionType });
  }
  if (!slots.length) throw new ApiError(400, 'The time range is shorter than one session.');
  if (slots.length > 24) throw new ApiError(400, 'You can add at most 24 slots at a time.');

  const overlap = await Availability.exists({
    therapistId: t._id,
    availabilityStatus: { $ne: 'blocked' },
    startTime: { $lt: endTime },
    endTime: { $gt: startTime },
  });
  if (overlap) throw new ApiError(409, 'That time overlaps with a slot you already added.');

  const created = await Availability.insertMany(slots);
  res.status(201).json({ success: true, slots: created });
});

export const deleteMyAvailability = asyncHandler(async (req, res) => {
  const t = await myTherapist(req);
  const r = await Availability.deleteOne({ _id: req.params.id, therapistId: t._id, availabilityStatus: { $in: ['available', 'blocked'] } });
  if (!r.deletedCount) throw new ApiError(404, 'Slot not found, or it is already reserved or booked.');
  res.json({ success: true });
});
