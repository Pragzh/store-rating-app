export class AppError extends Error {
  constructor(message, statusCode = 500, errors = null) {
    super(message);
    this.statusCode = statusCode;
    this.errors = errors;
  }
}

export function notFoundHandler(req, _res, next) {
  next(new AppError(`Route not found: ${req.method} ${req.originalUrl}`, 404));
}

export function errorHandler(err, _req, res, _next) {
  if (err instanceof AppError) {
    return res.status(err.statusCode).json({
      message: err.message,
      ...(err.errors ? { errors: err.errors } : {}),
    });
  }

  // PostgreSQL unique constraint violation
  if (err?.code === '23505') {
    const detail = err.detail || '';
    let fieldMessage = 'A record with this value already exists.';
    if (detail.includes('(email)')) {
      fieldMessage = 'Email address is already registered.';
    }
    return res.status(409).json({ message: fieldMessage });
  }

  // PostgreSQL check / foreign key constraint violation
  if (err?.code === '23514' || err?.code === '23503' || err?.code === '22P02') {
    return res.status(400).json({ message: 'Invalid data supplied for request.' });
  }

  console.error('Unhandled server error:', err);
  return res.status(500).json({ message: 'Internal server error.' });
}
