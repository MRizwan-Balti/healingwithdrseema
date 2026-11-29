// Seed data for Dr. Seema Psychological Consultancy
import bcrypt from 'bcryptjs';
import crypto from 'crypto';
import mongoose from 'mongoose';
import { env, isProd } from './config/env.js';
import { connectDB } from './config/db.js';
import User from './models/User.js';
import Therapist from './models/Therapist.js';
import Availability from './models/Availability.js';

if (isProd) {
  console.error('Refusing to seed in production.');
  process.exit(1);
}
// The seed WIPES therapists, availability and the demo users. Make that an explicit decision.
if (process.env.ALLOW_SEED !== 'true') {
  console.error('This script deletes data. Re-run with ALLOW_SEED=true, e.g.\n  ALLOW_SEED=true npm run seed');
  process.exit(1);
}

// No more well-known default passwords: random ones are generated (printed once) unless you set them.
const pw = (envName) => process.env[envName] || `${crypto.randomBytes(9).toString('base64url')}#1a`;
const ADMIN = { name: 'Consultancy Admin', email: 'admin@drseema.com', password: pw('SEED_ADMIN_PASSWORD') };
const PATIENT = { name: 'Ayesha Khan', email: 'patient@drseema.com', phone: '+92 300 1234567', password: pw('SEED_PATIENT_PASSWORD') };
const CONSULTANT = {
  name: 'Dr. Seema',
  email: 'dr.seema@consultancy.com',
  password: pw('SEED_CONSULTANT_PASSWORD'),
  professionalName: 'Dr. Seema',
  bio: 'Dr. Seema is a licensed Senior Clinical Psychologist & Psychological Consultant with over 10 years of clinical experience. Specializing in anxiety management, depression relief, Cognitive Behavioral Therapy (CBT), emotional regulation, stress reduction, and compassionate relationship counseling. Providing confidential consultations both online (via secure video call) and in-person at our clinic in Islamabad.',
  experienceYears: 10,
  specializations: [
    'Clinical Psychology',
    'Anxiety & Stress Management',
    'Depression & Mood Disorders',
    'Cognitive Behavioral Therapy (CBT)',
    'Relationship & Marital Counseling',
    'Trauma & Emotional Healing',
    'Workplace & Academic Burnout'
  ],
  languages: ['Urdu', 'English'],
  onlineFee: 3500,
  clinicFee: 4500,
  clinicAddress: 'Dr. Seema Psychological Consultancy Clinic, Suite 402, Executive Healthcare Plaza, F-8 Markaz, Islamabad',
  qualifications: [
    { title: 'M.Phil in Clinical Psychology (Gold Medalist)', institution: 'National Institute of Psychology', year: 2014 },
    { title: 'Licensed Consultant Psychologist', institution: 'Pakistan Association of Clinical Psychologists (PACP)', year: 2015 },
    { title: 'Advanced Certification in Cognitive Behavioral Therapy (CBT)', institution: 'British Association for Behavioural & Cognitive Psychotherapies', year: 2017 },
    { title: 'BS (Hons) in Psychology', institution: 'Quaid-i-Azam University', year: 2012 }
  ],
};

await connectDB();
console.log(`[seed] Target database: "${mongoose.connection.name}" on ${mongoose.connection.host}`);

// Clean existing data for clean setup
await Availability.deleteMany({});
await Therapist.deleteMany({});
await User.deleteMany({ email: { $in: [ADMIN.email, PATIENT.email, CONSULTANT.email, /@demo\.healingwithseema\.test$/] } });

// Create Admin
await User.create({
  name: ADMIN.name,
  email: ADMIN.email,
  role: 'admin',
  emailVerified: true,
  passwordHash: await bcrypt.hash(ADMIN.password, 12),
});

// Create Demo Patient
await User.create({
  name: PATIENT.name,
  email: PATIENT.email,
  phone: PATIENT.phone,
  role: 'patient',
  emailVerified: true,
  passwordHash: await bcrypt.hash(PATIENT.password, 12),
});

// Create Dr. Seema Consultant
const consultantUser = await User.create({
  name: CONSULTANT.name,
  email: CONSULTANT.email,
  role: 'therapist',
  emailVerified: true,
  passwordHash: await bcrypt.hash(CONSULTANT.password, 12),
});

const consultantProfile = await Therapist.create({
  userId: consultantUser._id,
  professionalName: CONSULTANT.professionalName,
  bio: CONSULTANT.bio,
  experienceYears: CONSULTANT.experienceYears,
  specializations: CONSULTANT.specializations,
  languages: CONSULTANT.languages,
  onlineFee: CONSULTANT.onlineFee,
  clinicFee: CONSULTANT.clinicFee,
  clinicAddress: CONSULTANT.clinicAddress,
  qualifications: CONSULTANT.qualifications,
  verificationStatus: 'approved',
  verifiedAt: new Date(),
  isDemo: false,
});

// Create Open Slots for the next 14 days
const slots = [];
const slotHoursPk = [10, 11, 13, 14, 16, 17, 19, 20]; // 10:00 AM to 8:00 PM PKT
for (let day = 1; day <= 14; day++) {
  for (const hourPk of slotHoursPk) {
    const start = new Date();
    start.setDate(start.getDate() + day);
    // PKT is UTC+5, so UTC hour = hourPk - 5
    start.setHours(hourPk, 0, 0, 0);
    const end = new Date(start.getTime() + 50 * 60 * 1000); // 50-minute clinical session

    slots.push({
      therapistId: consultantProfile._id,
      startTime: start,
      endTime: end,
      sessionType: 'both', // Both online and clinic available
      availabilityStatus: 'available',
    });
  }
}

await Availability.insertMany(slots);

console.log('\n======================================================');
console.log('Dr. Seema Psychological Consultancy - Seed Complete:');
console.log('======================================================');
console.log(`  Consultant: ${CONSULTANT.name} (${CONSULTANT.email}) / ${CONSULTANT.password}`);
console.log(`  Admin:      ${ADMIN.email} / ${ADMIN.password}`);
console.log(`  Patient:    ${PATIENT.email} / ${PATIENT.password}`);
console.log(`  Slots:      ${slots.length} available slots generated for next 14 days.`);
console.log('======================================================\n');

await mongoose.disconnect();
