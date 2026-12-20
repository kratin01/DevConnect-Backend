import mongoose from 'mongoose';
export async function connectDB() {
  if (!process.env.MONGO_DB_URI) throw new Error('Database configuration missing.');
  await mongoose.connect(process.env.MONGO_DB_URI);
}
