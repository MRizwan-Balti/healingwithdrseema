import mongoose from 'mongoose';

const paymentSchema = new mongoose.Schema(
  {
    appointmentId: { type: mongoose.Schema.Types.ObjectId, ref: 'Appointment', required: true },
    patientId: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: false },
    provider: { type: String, required: true },
    isMock: { type: Boolean, default: false },
    // 'card' kept only so old records still validate. New payments are manual transfers.
    method: { type: String, enum: ['card', 'jazzcash', 'easypaisa', 'raast', 'stripe', 'mock', 'gateway', 'bank'], default: 'bank' },
    walletDetails: {
      walletType: { type: String, maxlength: 40 },
      accountNumber: { type: String, maxlength: 60 },
      accountTitle: { type: String, maxlength: 100 },
    },
    receiptUrl: { type: String, maxlength: 300 },
    transactionReference: { type: String, maxlength: 120 },
    providerRef: { type: String, maxlength: 200 },
    receiptNumber: String,
    amount: { type: Number, required: true, min: 0 },
    currency: { type: String, default: 'PKR' },
    paymentStatus: { type: String, enum: ['pending', 'successful', 'failed', 'cancelled', 'expired', 'refunded'], default: 'pending' },
    failureReason: String,
    needsReview: { type: Boolean, default: true },
    verifiedAt: Date,
    refundStatus: { type: String, enum: ['none', 'requested', 'rejected', 'refunded', 'not_eligible'], default: 'none' },
    refundedAt: Date,
    refundAmount: { type: Number, default: 0, min: 0 },
    deductionPercent: { type: Number, default: 0, min: 0, max: 100 },
    refundReceiptUrl: { type: String, maxlength: 300 },
    // Card numbers / CVV are never accepted or stored anywhere in this system.
  },
  { timestamps: true }
);

paymentSchema.index({ appointmentId: 1, createdAt: -1 });
paymentSchema.index({ patientId: 1, createdAt: -1 });
paymentSchema.index({ refundStatus: 1 });
paymentSchema.index({ paymentStatus: 1, needsReview: 1, createdAt: -1 });
// A bank/wallet transaction id can be used only once (blocks re-using one receipt for many bookings).
paymentSchema.index(
  { transactionReference: 1 },
  { unique: true, partialFilterExpression: { transactionReference: { $type: 'string' } } }
);

export default mongoose.model('Payment', paymentSchema);
