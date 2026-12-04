import ApiError from '../utils/ApiError.js';

export const notFound = (req, res, next) => next(new ApiError(404, `Route not found: ${req.method} ${req.originalUrl}`));

// eslint-disable-next-line no-unused-vars
export const errorHandler = (err, req, res, next) => {
  let status = err.status || err.statusCode || 500;
  let message = err.message || 'Server error';
  let errors = err.errors;

  if (err.name === 'ValidationError' && err.errors && !Array.isArray(err.errors)) {
    status = 422;
    errors = Object.values(err.errors).map((e) => ({ field: e.path, message: e.message }));
    message = errors[0]?.message || 'Validation failed';
  } else if (err.name === 'CastError') {
    status = 400;
    message = `Invalid ${err.path}`;
    errors = undefined;
  } else if (err.code === 11000) {
    status = 409;
    const field = Object.keys(err.keyPattern || {})[0] || 'value';
    message = `${field.charAt(0).toUpperCase()}${field.slice(1)} is already in use`;
    errors = [{ field, message }];
  } else if (err.name === 'MulterError') {
    status = 400;
    message = err.code === 'LIMIT_FILE_SIZE' ? 'Image must be 5 MB or smaller' : err.message;
  } else if (err.message === 'Not allowed by CORS') {
    status = 403;
  }

  if (status >= 500) console.error(err);
  const isProd = process.env.NODE_ENV === 'production';
  res.status(status).json({
    success: false,
    message: status >= 500 && isProd ? 'Internal server error' : message,
    errors: Array.isArray(errors) ? errors : undefined,
    stack: isProd || status < 500 ? undefined : err.stack,
  });
};
