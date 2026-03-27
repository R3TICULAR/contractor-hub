import { Router, Request, Response, NextFunction } from 'express';
import bcrypt from 'bcrypt';
import jwt from 'jsonwebtoken';
import pool from '../db';
import { ValidationError, ConflictError, AuthError } from '../errors';

const router = Router();

const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const SALT_ROUNDS = 10;

function signToken(userId: string, role: string): string {
  const secret = process.env.JWT_SECRET;
  if (!secret) throw new Error('JWT_SECRET not configured');
  return jwt.sign(
    { sub: userId, role },
    secret,
    { expiresIn: '24h' }
  );
}

// POST /auth/register
router.post('/register', async (req: Request, res: Response, next: NextFunction) => {
  try {
    const { email, password, role } = req.body;

    // Validate inputs
    const errors: Array<{ field: string; message: string }> = [];
    if (!email || !EMAIL_REGEX.test(email)) {
      errors.push({ field: 'email', message: 'Valid email is required' });
    }
    if (!password) {
      errors.push({ field: 'password', message: 'Password is required' });
    }
    if (!role || !['contractor', 'consumer'].includes(role)) {
      errors.push({ field: 'role', message: 'Role must be contractor or consumer' });
    }
    if (errors.length > 0) {
      throw new ValidationError(errors);
    }

    const passwordHash = await bcrypt.hash(password, SALT_ROUNDS);
    const emailPrefix = email.split('@')[0];

    const client = await pool.connect();
    try {
      await client.query('BEGIN');

      let userRow: { id: string; email: string; role: string };
      try {
        const result = await client.query<{ id: string; email: string; role: string }>(
          `INSERT INTO users (email, password_hash, role)
           VALUES ($1, $2, $3)
           RETURNING id, email, role`,
          [email, passwordHash, role]
        );
        userRow = result.rows[0];
      } catch (err: unknown) {
        if (typeof err === 'object' && err !== null && 'code' in err && (err as { code: string }).code === '23505') {
          throw new ConflictError('Email already in use');
        }
        throw err;
      }

      if (role === 'contractor') {
        await client.query(
          `INSERT INTO contractor_profiles (user_id, display_name) VALUES ($1, $2)`,
          [userRow.id, emailPrefix]
        );
      } else {
        await client.query(
          `INSERT INTO consumer_profiles (user_id, display_name) VALUES ($1, $2)`,
          [userRow.id, emailPrefix]
        );
      }

      await client.query('COMMIT');

      const token = signToken(userRow.id, userRow.role);
      res.status(201).json({ token, user: { id: userRow.id, email: userRow.email, role: userRow.role } });
    } catch (err) {
      await client.query('ROLLBACK');
      throw err;
    } finally {
      client.release();
    }
  } catch (err) {
    next(err);
  }
});

// POST /auth/login
router.post('/login', async (req: Request, res: Response, next: NextFunction) => {
  try {
    const { email, password } = req.body;

    const result = await pool.query<{
      id: string;
      email: string;
      role: string;
      password_hash: string;
      deactivated_at: Date | null;
    }>(
      `SELECT id, email, role, password_hash, deactivated_at FROM users WHERE email = $1`,
      [email]
    );

    const user = result.rows[0];

    if (!user) {
      throw new AuthError('Invalid credentials');
    }

    const passwordMatch = await bcrypt.compare(password ?? '', user.password_hash);
    if (!passwordMatch) {
      throw new AuthError('Invalid credentials');
    }

    if (user.deactivated_at !== null) {
      throw new AuthError('Account deactivated');
    }

    const token = signToken(user.id, user.role);
    res.status(200).json({ token, user: { id: user.id, email: user.email, role: user.role } });
  } catch (err) {
    next(err);
  }
});

// POST /auth/logout
router.post('/logout', (_req: Request, res: Response) => {
  res.status(200).json({ message: 'Logged out' });
});

export default router;
