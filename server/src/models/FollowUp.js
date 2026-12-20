import mongoose from 'mongoose';

const followUpSchema = new mongoose.Schema(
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
    dueDate: {
      type: Date,
      required: [true, 'Follow-up date is required'],
    },
    status: {
      type: String,
      enum: ['Pending', 'Completed'],
      default: 'Pending',
    },
    suggestedIntervalDays: {
      type: Number,
      min: 1,
      max: 60,
      default: null,
    },
    recruiterNote: {
      type: String,
      trim: true,
      default: '',
      maxlength: 2000,
    },
    completedAt: {
      type: Date,
      default: null,
    },
  },
  { timestamps: true }
);

followUpSchema.index({ userId: 1, dueDate: 1 });

const FollowUp = mongoose.model('FollowUp', followUpSchema);
export default FollowUp;
