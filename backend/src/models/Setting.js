import mongoose from 'mongoose';

const settingSchema = new mongoose.Schema({
  easypaisaNumber: { type: String, default: '0355-4424466' },
  easypaisaTitle: { type: String, default: 'Dr. Seema' },
  jazzcashNumber: { type: String, default: '0300-1234567' },
  jazzcashTitle: { type: String, default: 'Dr. Seema' },
  raastIban: { type: String, default: 'PK36MEZN0001234567890123' },
  raastTitle: { type: String, default: 'Dr. Seema' },
  adminWhatsapp: { type: String, default: '923554424466' },
}, { timestamps: true });

export default mongoose.model('Setting', settingSchema);