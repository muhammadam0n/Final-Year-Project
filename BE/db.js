const mongoose = require('mongoose');
const dotenv = require('dotenv');

dotenv.config();

const connectDB = async () => {
  try {
    const mongoURI = process.env.MONGO_URI || 'mongodb+srv://amanmuhammad7c:bF8ubV9Yre2IaijS@cluster0.tp7i8kp.mongodb.net/?retryWrites=true&w=majority&appName=Cluster0';
    console.log(mongoURI)
    await mongoose.connect(mongoURI);
    console.log('MongoDB Connected Successfully');
  } catch (error) {
    console.error('MongoDB Connection Error:', error);
    process.exit(1);
  }
};

module.exports = connectDB;