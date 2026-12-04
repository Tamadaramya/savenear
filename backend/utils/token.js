import jwt from 'jsonwebtoken';

export const signToken = (id, version = 0, expiresIn = process.env.JWT_EXPIRES_IN || '7d') =>
  jwt.sign({ id, version }, process.env.JWT_SECRET, { expiresIn });
