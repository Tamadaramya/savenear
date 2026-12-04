import dotenv from 'dotenv';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import mongoose from 'mongoose';
import Shop from '../models/Shop.js';

dotenv.config({ path: path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../.env') });

if (!process.env.MONGO_URI) {
  console.error('Set MONGO_URI before migrating shops');
  process.exit(1);
}

try {
  await mongoose.connect(process.env.MONGO_URI);
  const result = await Shop.updateMany(
    { verificationStatus: { $exists: false } },
    { $set: { verificationStatus: 'pending' } }
  );
  console.log(`Moved ${result.modifiedCount} existing shop(s) to pending approval.`);
} catch (error) {
  console.error(`Could not migrate shop approval status: ${error.message}`);
  process.exitCode = 1;
} finally {
  await mongoose.disconnect();
}
