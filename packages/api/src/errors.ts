import { Request, Response, NextFunction } from 'express';

export class ValidationError extends Error {
  fields: Array<{ field: string; message: string }>;

  constructor(fields: Array<{ field: string; message: string }>) {
    super('Validation failed');
    this.name = 'ValidationError';
    this.fields = fields;
  }
}

export class ConflictError extends Error {
  constructor(message = 'Conflict') {
    super(message);
    this.name = 'ConflictError';
  }
}

export class NotFoundError extends Error {
  constructor(message = 'Not found') {
    super(message);
    this.name = 'NotFoundError';
  }
}

export class RateLimitError extends Error {
  constructor(message = 'Rate limit exceeded') {
    super(message);
    this.name = 'RateLimitError';
  }
}

export class AuthError extends Error {
  constructor(message = 'Unauthorized') {
    super(message);
    this.name = 'AuthError';
  }
}

export class ForbiddenError extends Error {
  constructor(message = 'Forbidden') {
    super(message);
    this.name = 'ForbiddenError';
  }
}

// eslint-disable-next-line @typescript-eslint/no-unused-vars
export function errorHandler(err: Error, _req: Request, res: Response, _next: NextFunction): void {
  if (err instanceof ValidationError) {
    res.status(400).json({ error: 'VALIDATION_ERROR', fields: err.fields });
    return;
  }

  if (err instanceof ConflictError) {
    res.status(409).json({ error: 'CONFLICT', message: err.message });
    return;
  }

  if (err instanceof NotFoundError) {
    res.status(404).json({ error: 'NOT_FOUND', message: err.message });
    return;
  }

  if (err instanceof RateLimitError) {
    res.status(429).json({ error: 'RATE_LIMIT_EXCEEDED', message: err.message });
    return;
  }

  if (err instanceof AuthError) {
    res.status(401).json({ error: 'UNAUTHORIZED', message: err.message });
    return;
  }

  if (err instanceof ForbiddenError) {
    res.status(403).json({ error: 'FORBIDDEN', message: err.message });
    return;
  }

  console.error(err);
  res.status(500).json({ error: 'INTERNAL_SERVER_ERROR', message: 'An unexpected error occurred' });
}
