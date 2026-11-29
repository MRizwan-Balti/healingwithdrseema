import mongoose from 'mongoose';

const availabilitySchema = new mongoose.Schema(
  {
    therapistId: { type: mongoose.Schema.Types.ObjectId, ref: 'Therapist', required: true },
    startTime: { type: Date, required: true },
    endTime: { type: Date, required: true },
    sessionType: { type: String, enum: ['online', 'clinic', 'both'], default: 'both' },
    availabilityStatus: { type: String, enum: ['available', 'reserved', 'booked', 'blocked'], default: 'available' },
  },
  { timestamps: true }
);

availabilitySchema.index({ therapistId: 1, startTime: 1 }, { unique: true });
availabilitySchema.index({ therapistId: 1, availabilityStatus: 1, startTime: 1 });

export default mongoose.model('Availability', availabilitySchema);
