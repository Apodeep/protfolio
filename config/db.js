import mongoose from 'mongoose';

const connectDB = async () => {
  try {
    const conn = await mongoose.connect(process.env.MONGODB_URI || 'mongodb://localhost:27017/portfolio', {
      // Mongoose 6+ does not need these options
    });
    console.log(`MongoDB Connected: ${conn.connection.host}`);
  } catch (error) {
    console.warn(`[DB] MongoDB connection failed: ${error.message}`);
    console.warn('[DB] Server will continue running. Contact messages will not be persisted to database.');
  }
};

export default connectDB;
