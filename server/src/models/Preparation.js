import mongoose from 'mongoose';
import { PREPARATION_CATEGORIES } from '../constants/stages.js';

const preparationSchema = new mongoose.Schema(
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
    category: {
      type: String,
      enum: PREPARATION_CATEGORIES,
      required: [true, 'Preparation category is required'],
      default: 'Technical Round',
    },
    question: {
      type: String,
      required: [true, 'Question or topic is required'],
      trim: true,
      maxlength: 1000,
    },
    answer: {
      type: String,
      trim: true,
      default: '',
      maxlength: 4000,
    },
    notes: {
      type: String,
      trim: true,
      default: '',
      maxlength: 3000,
    },
    experience: {
      type: String,
      trim: true,
      default: '',
      maxlength: 3000,
    },
    feedback: {
      type: String,
      trim: true,
      default: '',
      maxlength: 2000,
    },
    interviewDate: {
      type: Date,
      default: null,
    },
    interviewRound: {
      type: String,
      trim: true,
      default: '',
      maxlength: 80,
    },
  },
  { timestamps: true }
);

preparationSchema.index({ userId: 1, category: 1 });

const Preparation = mongoose.model('Preparation', preparationSchema);
export default Preparation;
