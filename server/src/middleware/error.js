class AppError extends Error {
  constructor(message, statusCode = 500, errors = [], errorCode = null) {
    super(message);
    this.statusCode = statusCode;
    this.errors = errors;
    this.errorCode = errorCode;
    this.isOperational = true;
    Error.captureStackTrace(this, this.constructor);
  }
}

const errorHandler = (err, req, res, next) => {
  const isProd = process.env.NODE_ENV === 'production' || Boolean(process.env.VERCEL);
  let statusCode = err.statusCode || 500;
  let message = err.message || 'Internal Server Error';
  let errors = err.errors || [];

  // PostgreSQL specific error code handling
  if (err.code === '23505') {
    // Unique violation
    statusCode = 409;
    message = 'Duplicate entry conflict: a record with these unique details already exists.';
    errors = isProd ? [] : [{ detail: err.detail }];
  } else if (err.code === '23503') {
    // Foreign key violation
    statusCode = 422;
    message = 'Foreign key constraint violation: referenced entity does not exist or has active dependencies.';
    errors = isProd ? [] : [{ detail: err.detail }];
  } else if (err.code === '23514') {
    // Check violation
    statusCode = 422;
    message = 'Data check constraint violated.';
    errors = isProd ? [] : [{ detail: err.detail }];
  } else if (err.code === 'LIMIT_FILE_SIZE') {
    statusCode = 400;
    message = 'File size exceeds the 2MB limit. Please upload a smaller file.';
  } else if (err.name === 'ZodError') {
    // Zod validation error
    statusCode = 400;
    message = 'Validation error';
    errors = err.errors.map(e => ({
      field: e.path.join('.'),
      message: e.message,
    }));
  } else if (isProd && statusCode >= 500 && !err.isOperational) {
    // L2: Hide internal error details in production
    message = 'Internal server error. Please try again later.';
    errors = [];
  }

  // Development logs
  if (process.env.NODE_ENV !== 'production' && statusCode === 500) {
    console.error('Unhandled Server Error:', err);
  }

  res.status(statusCode).json({
    success: false,
    ...(err.errorCode ? { code: err.errorCode } : {}),
    message,
    errors: errors.length > 0 ? errors : undefined,
  });
};

module.exports = {
  AppError,
  errorHandler,
};
