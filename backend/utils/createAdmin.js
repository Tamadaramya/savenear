import dotenv from 'dotenv';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import mongoose from 'mongoose';
import User from '../models/User.js';

dotenv.config({ path: path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../.env') });

const { MONGO_URI, ADMIN_NAME, ADMIN_EMAIL, ADMIN_PHONE, ADMIN_PASSWORD } = process.env;
const missing = Object.entries({ MONGO_URI, ADMIN_NAME, ADMIN_EMAIL, ADMIN_PHONE, ADMIN_PASSWORD })
  .filter(([, value]) => !value)
  .map(([key]) => key);

if (missing.length) {
  console.error(`Set these environment variables before creating the admin: ${missing.join(', ')}`);
  process.exit(1);
}

const email = ADMIN_EMAIL.trim().toLowerCase();
if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
  console.error('ADMIN_EMAIL must be a valid email address');
  process.exit(1);
}
if (!/^[6-9]\d{9}$/.test(ADMIN_PHONE)) {
  console.error('ADMIN_PHONE must be a valid 10-digit mobile number');
  process.exit(1);
}
if (
  ADMIN_NAME.trim().length < 2
  || ADMIN_PASSWORD.length < 12
  || Buffer.byteLength(ADMIN_PASSWORD, 'utf8') > 72
  || !/[a-z]/.test(ADMIN_PASSWORD)
  || !/[A-Z]/.test(ADMIN_PASSWORD)
  || !/\d/.test(ADMIN_PASSWORD)
) {
  console.error('Use a name of at least two characters and a 12-72 byte password with upper/lowercase letters and a number');
  process.exit(1);
}

try {
  await mongoose.connect(MONGO_URI);
  if (await User.exists({ email, role: 'admin' })) {
    throw new Error('An admin account already exists for this email; refusing to overwrite it.');
  }
  const admin = await User.create({
    name: ADMIN_NAME.trim(),
    email,
    phone: ADMIN_PHONE,
    password: ADMIN_PASSWORD,
    role: 'admin',
  });
  console.log(`Created admin account: ${admin.email}`);
} catch (error) {
  console.error(`Could not create admin account: ${error.message}`);
  process.exitCode = 1;
} finally {
  await mongoose.disconnect();
}
