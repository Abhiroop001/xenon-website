import mongoose from 'mongoose';
import { ProgramModel } from './src/models/Program.model.js';
import dotenv from 'dotenv';
dotenv.config();

async function checkUrl() {
  await mongoose.connect(process.env.MONGODB_URI!);
  const prog = await ProgramModel.findOne();
  console.log('Image URL:', prog?.imageUrl);
  process.exit(0);
}
checkUrl();
