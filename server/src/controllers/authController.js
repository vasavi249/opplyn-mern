import bcrypt from 'bcryptjs';
import User from '../models/User.js';
import { AppError, asyncHandler } from '../middleware/errorHandler.js';
import { signToken } from '../middleware/auth.js';

function formatUser(user) {
  return {
    _id: user._id,
    name: user.name,
    email: user.email,
    headline: user.headline,
    targetRole: user.targetRole,
    targetLocation: user.targetLocation,
    defaultFollowUpDays: user.defaultFollowUpDays,
    createdAt: user.createdAt,
  };
}

export const register = asyncHandler(async (req, res) => {
  const { name, email, password, headline, targetRole, targetLocation } = req.body;

  if (!name || !email || !password) {
    throw new AppError('Name, email, and password are required', 400);
  }
  if (String(password).length < 6) {
    throw new AppError('Password must be at least 6 characters long', 400);
  }

  const normalizedEmail = String(email).trim().toLowerCase();
  const existing = await User.findOne({ email: normalizedEmail });
  if (existing) {
    throw new AppError('An account with this email already exists', 409);
  }

  const passwordHash = await bcrypt.hash(password, 10);
  const user = await User.create({
    name,
    email: normalizedEmail,
    passwordHash,
    ...(headline ? { headline } : {}),
    ...(targetRole ? { targetRole } : {}),
    ...(targetLocation ? { targetLocation } : {}),
  });

  const token = signToken(user._id);
  res.status(201).json({
    success: true,
    token,
    user: formatUser(user),
  });
});

export const login = asyncHandler(async (req, res) => {
  const { email, password } = req.body;
  if (!email || !password) {
    throw new AppError('Email and password are required', 400);
  }

  const normalizedEmail = String(email).trim().toLowerCase();
  const user = await User.findOne({ email: normalizedEmail }).select('+passwordHash');
  if (!user || !(await user.comparePassword(password))) {
    throw new AppError('Invalid email or password', 401);
  }

  const token = signToken(user._id);
  res.json({
    success: true,
    token,
    user: formatUser(user),
  });
});

export const getProfile = asyncHandler(async (req, res) => {
  res.json({
    success: true,
    user: formatUser(req.user),
  });
});

export const updateProfile = asyncHandler(async (req, res) => {
  const allowedFields = [
    'name',
    'headline',
    'targetRole',
    'targetLocation',
    'defaultFollowUpDays',
  ];

  const updates = {};
  for (const field of allowedFields) {
    if (req.body[field] !== undefined) {
      updates[field] = req.body[field];
    }
  }

  const user = await User.findByIdAndUpdate(req.user._id, updates, {
    new: true,
    runValidators: true,
  });

  res.json({
    success: true,
    user: formatUser(user),
  });
});
