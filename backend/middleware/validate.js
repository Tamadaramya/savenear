import { validationResult } from 'express-validator';
import ApiError from '../utils/ApiError.js';

export default function validate(req, res, next) {
  const result = validationResult(req);
  if (result.isEmpty()) return next();
  const errors = result.array({ onlyFirstError: true }).map((e) => ({ field: e.path, message: e.msg }));
  return next(new ApiError(422, errors[0].message, errors));
}
