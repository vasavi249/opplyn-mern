import mongoose from 'mongoose';
import bcrypt from 'bcryptjs';

const userSchema = new mongoose.Schema(
  {
    name: {
      type: String,
      required: [true, 'Full name is required'],
      trim: true,
      maxlength: [100, 'Name cannot exceed 100 characters'],
    },
    email: {
      type: String,
      required: [true, 'Email is required'],
      unique: true,
      lowercase: true,
      trim: true,
      match: [/^\S+@\S+\.\S+$/, 'Please enter a valid email address'],
    },
    passwordHash: {
      type: String,
      required: true,
      select: false,
    },
    headline: {
      type: String,
      trim: true,
      default: 'Software Engineer',
      maxlength: 140,
    },
    targetRole: {
      type: String,
      trim: true,
      default: 'Full Stack Developer',
      maxlength: 120,
    },
    targetLocation: {
      type: String,
      trim: true,
      default: 'Remote / Hybrid',
      maxlength: 120,
    },
    defaultFollowUpDays: {
      type: Number,
      default: 6,
      min: [1, 'Follow-up interval must be at least 1 day'],
      max: [30, 'Follow-up interval cannot exceed 30 days'],
    },
  },
  { timestamps: true }
);

userSchema.methods.comparePassword = async function comparePassword(plainPassword) {
  return bcrypt.compare(plainPassword, this.passwordHash);
};

const User = mongoose.model('User', userSchema);
export default User;
