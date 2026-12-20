import jwt from 'jsonwebtoken';
import User from '../models/User.js';
import { AppError, asyncHandler } from './errorHandler.js';

export function getJwtSecret() {
  return process.env.JWT_SECRET || 'opplyn_dev_secret_key_change_in_production';
}

export function signToken(userId) {
  return jwt.sign({ id: userId }, getJwtSecret(), {
    expiresIn: process.env.JWT_EXPIRES_IN || '7d',
  });
}

export const protect = asyncHandler(async (req, _res, next) => {
  const authHeader = req.headers.authorization;
  if (!authHeader || !authHeader.startsWith('Bearer ')) {
    throw new AppError('Authentication required. Please sign in.', 401);
  }

  const token = authHeader.split(' ')[1];
  const decoded = jwt.verify(token, getJwtSecret());

  const user = await User.findById(decoded.id).select('-passwordHash');
  if (!user) {
    throw new AppError('User account no longer exists.', 401);
  }

  req.user = user;
  next();
});
