// Run once after deploying this version:  npm run migrate:indexes
// Drops the OLD non-unique index on Appointment.ticketNumber (so the new unique one can be built),
// then builds every index declared in the models. Safe to run repeatedly.
import mongoose from 'mongoose';
import '../src/config/env.js';
import { connectDB } from '../src/config/db.js';
import Appointment from '../src/models/Appointment.js';
import Payment from '../src/models/Payment.js';
import Notification from '../src/models/Notification.js';
import SupportRequest from '../src/models/SupportRequest.js';
import Availability from '../src/models/Availability.js';
import Therapist from '../src/models/Therapist.js';
import User from '../src/models/User.js';
import AuditLog from '../src/models/AuditLog.js';

await connectDB();

const dropIfNotUnique = async (Model, name) => {
  try {
    const idx = (await Model.collection.indexes()).find((i) => i.name === name);
    if (idx && !idx.unique) {
      await Model.collection.dropIndex(name);
      console.log(`dropped old index ${Model.modelName}.${name}`);
    }
  } catch (e) {
    console.warn(`(skip ${Model.modelName}.${name}) ${e.message}`);
  }
};

await dropIfNotUnique(Appointment, 'ticketNumber_1');
await dropIfNotUnique(Payment, 'transactionReference_1');

for (const Model of [User, Therapist, Availability, Appointment, Payment, Notification, SupportRequest, AuditLog]) {
  try {
    await Model.createIndexes();
    console.log(`indexes OK: ${Model.modelName}`);
  } catch (e) {
    console.error(`indexes FAILED for ${Model.modelName}: ${e.message}`);
    console.error('  → usually duplicate values already in the data. Fix/delete the duplicates and run again.');
  }
}
await mongoose.disconnect();
