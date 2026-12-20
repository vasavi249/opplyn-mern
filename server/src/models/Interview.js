import mongoose from 'mongoose';
import { INTERVIEW_TYPES } from '../constants/stages.js';

const interviewSchema = new mongoose.Schema(
  {
    userId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
      index: true,
    },
    applicationId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Application',
      required: [true, 'Application reference is required'],
      index: true,
    },
    companyName: {
      type: String,
      required: [true, 'Company name is required'],
      trim: true,
      maxlength: 120,
    },
    jobRole: {
      type: String,
      required: [true, 'Job role is required'],
      trim: true,
      maxlength: 120,
    },
    interviewDate: {
      type: Date,
      required: [true, 'Interview date and time are required'],
    },
    interviewType: {
      type: String,
      enum: INTERVIEW_TYPES,
      default: 'Technical',
      required: true,
    },
    interviewRound: {
      type: String,
      trim: true,
      default: 'Round 1',
      maxlength: 80,
    },
    meetingLink: {
      type: String,
      trim: true,
      default: '',
      maxlength: 500,
    },
    preparationNotes: {
      type: String,
      trim: true,
      default: '',
      maxlength: 3000,
    },
    feedback: {
      type: String,
      trim: true,
      default: '',
      maxlength: 3000,
    },
  },
  { timestamps: true }
);

interviewSchema.index({ userId: 1, interviewDate: 1 });

const Interview = mongoose.model('Interview', interviewSchema);
export default Interview;
