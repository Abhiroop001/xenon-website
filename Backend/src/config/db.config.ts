import mongoose from 'mongoose';

const MONGODB_URI = process.env['MONGODB_URI'];

if (!MONGODB_URI) {
  throw new Error('[DB] MONGODB_URI environment variable is not set.');
}

export async function connectDB(): Promise<void> {
  try {
    await mongoose.connect(MONGODB_URI!, {
      maxPoolSize: 10,
      serverSelectionTimeoutMS: 5000,
      socketTimeoutMS: 45000,
    });
    console.log('[DB] MongoDB connected successfully.');
  } catch (err) {
    console.error('[DB] Connection failed:', err);
    process.exit(1);
  }
}

mongoose.connection.on('disconnected', () => {
  console.warn('[DB] MongoDB disconnected. Attempting reconnect...');
});

mongoose.connection.on('error', (err) => {
  console.error('[DB] MongoDB runtime error:', err);
});
