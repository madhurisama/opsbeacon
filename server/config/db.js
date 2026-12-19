import mongoose from 'mongoose'

export async function connectDB(uri = process.env.MONGODB_URI) {
  if (!uri) {
    throw new Error('MONGODB_URI is required to connect to MongoDB')
  }

  return mongoose.connect(uri)
}
