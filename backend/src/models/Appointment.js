import mongoose from 'mongoose';

const appointmentSchema = new mongoose.Schema(
  {
    patientId: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: false },
    isGuest: { type: Boolean, default: false },
    guestInfo: {
      name: { type: String, trim: true, maxlength: 100 },
      email: { type: String, trim: true, lowercase: true },
      phone: { type: String, trim: true, maxlength: 30 },
      whatsappNumber: { type: String, trim: true, maxlength: 30 },
      isWhatsappSame: { type: Boolean, default: true },
    },
    therapistId: { type: mongoose.Schema.Types.ObjectId, ref: 'Therapist', required: true },
    availabilityReference: { type: mongoose.Schema.Types.ObjectId, ref: 'Availability', required: true },
    sessionType: { type: String, enum: ['online', 'clinic'], required: true },
    startTime: { type: Date, required: true },
    endTime: { type: Date, required: true },
    amount: { type: Number, required: true, min: 0 },
    currency: { type: String, default: 'PKR' },
    bookingStatus: {
      type: String,
      enum: ['pending_payment', 'pending_review','confirmed', 'completed', 'no_show', 'cancelled_by_patient', 'cancelled_by_therapist', 'expired'],
      default: 'pending_payment',
    },
    paymentStatus: { type: String, enum: ['pending', 'paid', 'failed', 'refunded'], default: 'pending' },
    reservationToken: { type: String, trim: true },
    ticketNumber: { type: String, trim: true },
    // SHA-256 of the secret key a guest receives at booking time (never stored in clear).
    accessKeyHash: { type: String, select: false },
    paymentReceiptUrl: { type: String, trim: true },
    reservationExpiresAt: Date,
    whatsappNotificationRequested: { type: Boolean, default: false },
    notes: { type: String, trim: true, maxlength: 1000 },
    // Present only while the appointment holds the slot (pending_payment or confirmed).
    // A sparse unique index on it is the final guard against double booking.
    slotLock: { type: mongoose.Schema.Types.ObjectId },
    sessionDetails: {
      meetingLink: { type: String, trim: true, maxlength: 400 },
      instructions: { type: String, trim: true, maxlength: 1000 },
      clinicAddress: { type: String, trim: true, maxlength: 400 },
    },
    cancelledAt: Date,
    // Refund bookkeeping (previously written with strict:false and not in the schema)
    refundStatus: { type: String, enum: ['none', 'requested', 'rejected', 'refunded', 'not_eligible'], default: 'none' },
    refundAmount: { type: Number, default: 0, min: 0 },
    deductionPercent: { type: Number, default: 0, min: 0, max: 100 },
    refundReceiptUrl: { type: String, trim: true, maxlength: 300 },
  },
  { timestamps: true }
);

appointmentSchema.index({ slotLock: 1 }, { unique: true, sparse: true });
appointmentSchema.index({ reservationToken: 1 });
appointmentSchema.index({ ticketNumber: 1 }, { unique: true, partialFilterExpression: { ticketNumber: { $type: 'string' } } });
appointmentSchema.index({ bookingStatus: 1, startTime: -1 });
appointmentSchema.index({ availabilityReference: 1 });
appointmentSchema.index({ refundStatus: 1, updatedAt: -1 });
appointmentSchema.index({ patientId: 1, startTime: -1 });
appointmentSchema.index({ therapistId: 1, startTime: -1 });
appointmentSchema.index({ bookingStatus: 1, reservationExpiresAt: 1 });

export default mongoose.model('Appointment', appointmentSchema);
