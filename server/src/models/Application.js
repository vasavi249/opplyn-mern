import mongoose from 'mongoose';
import { APPLICATION_STAGES } from '../constants/stages.js';

const statusHistorySchema = new mongoose.Schema(
  {
    status: {
      type: String,
      enum: APPLICATION_STAGES,
      required: true,
    },
    changedAt: {
      type: Date,
      default: Date.now,
      required: true,
    },
    note: {
      type: String,
      trim: true,
      default: '',
      maxlength: 500,
    },
  },
  { _id: true }
);

const applicationSchema = new mongoose.Schema(
  {
    userId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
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
    location: {
      type: String,
      trim: true,
      default: 'Remote',
      maxlength: 120,
    },
    workMode: {
      type: String,
      enum: ['Remote', 'Hybrid', 'On-site'],
      default: 'Hybrid',
    },
    jobType: {
      type: String,
      enum: ['Full-time', 'Internship', 'Contract', 'Part-time'],
      default: 'Full-time',
    },
    salaryRange: {
      type: String,
      trim: true,
      default: '',
      maxlength: 80,
    },
    jobUrl: {
      type: String,
      trim: true,
      default: '',
      maxlength: 500,
    },
    source: {
      type: String,
      trim: true,
      default: 'Company Portal',
      maxlength: 80,
    },
    priority: {
      type: String,
      enum: ['Low', 'Medium', 'High'],
      default: 'Medium',
    },
    status: {
      type: String,
      enum: APPLICATION_STAGES,
      default: 'Application Submitted',
      index: true,
    },
    appliedDate: {
      type: Date,
      default: Date.now,
    },
    recruiterName: {
      type: String,
      trim: true,
      default: '',
      maxlength: 120,
    },
    recruiterEmail: {
      type: String,
      trim: true,
      default: '',
      maxlength: 160,
    },
    notes: {
      type: String,
      trim: true,
      default: '',
      maxlength: 3000,
    },
    statusHistory: {
      type: [statusHistorySchema],
      default: [],
    },
    followUpDate: {
      type: Date,
      default: null,
    },
    followUpStatus: {
      type: String,
      enum: ['None', 'Upcoming', 'Due Today', 'Overdue', 'Completed'],
      default: 'None',
    },
  },
  { timestamps: true }
);

applicationSchema.index({ userId: 1, appliedDate: -1 });

const Application = mongoose.model('Application', applicationSchema);
export default Application;
