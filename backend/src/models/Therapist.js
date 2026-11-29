import mongoose from 'mongoose';

const qualificationSchema = new mongoose.Schema(
  { title: { type: String, required: true, trim: true, maxlength: 150 }, institution: { type: String, trim: true, maxlength: 150 }, year: Number },
  { _id: false }
);

const therapistSchema = new mongoose.Schema(
  {
    userId: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true, unique: true },
    professionalName: { type: String, required: true, trim: true, maxlength: 120 },
    bio: { type: String, trim: true, maxlength: 1500 },
    qualifications: [qualificationSchema], // self-reported until an admin approves the profile
    experienceYears: { type: Number, min: 0, max: 70, default: 0 },
    specializations: [{ type: String, trim: true, maxlength: 60 }],
    languages: [{ type: String, trim: true, maxlength: 40 }],
    onlineFee: { type: Number, min: 0, default: 0 },
    clinicFee: { type: Number, min: 0, default: 0 },
    clinicAddress: { type: String, trim: true, maxlength: 300 },
    verificationStatus: { type: String, enum: ['pending', 'approved', 'rejected', 'suspended'], default: 'pending' },
    verifiedAt: Date,
    profileImage: { type: String, trim: true, maxlength: 300 },
    isDemo: { type: Boolean, default: false }, // seeded sample profile, not a real professional
  },
  { timestamps: true }
);

therapistSchema.index({ verificationStatus: 1 });
therapistSchema.index({ professionalName: 'text', specializations: 'text' });

export default mongoose.model('Therapist', therapistSchema);
