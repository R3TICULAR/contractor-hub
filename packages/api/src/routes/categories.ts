import { Router, Request, Response, NextFunction } from 'express';
import pool from '../db';
import { authenticate } from '../middleware/auth';
import { requireRole } from '../middleware/requireRole';
import { ValidationError, NotFoundError } from '../errors';

const router = Router();

// GET /categories — no auth required
router.get('/', async (_req: Request, res: Response, next: NextFunction) => {
  try {
    const result = await pool.query<{
      id: string;
      name: string;
      is_active: boolean;
      created_at: Date;
    }>(
      `SELECT id, name, is_active, created_at
       FROM categories
       WHERE is_active = true
       ORDER BY name ASC`
    );

    res.json(result.rows);
  } catch (err) {
    next(err);
  }
});

// POST /categories — admin only
router.post('/', authenticate, requireRole('admin'), async (req: Request, res: Response, next: NextFunction) => {
  try {
    const { name } = req.body;

    if (!name || typeof name !== 'string' || name.trim().length === 0) {
      throw new ValidationError([{ field: 'name', message: 'Name is required' }]);
    }

    const result = await pool.query<{
      id: string;
      name: string;
      is_active: boolean;
      created_at: Date;
    }>(
      `INSERT INTO categories (name)
       VALUES ($1)
       RETURNING id, name, is_active, created_at`,
      [name.trim()]
    );

    res.status(201).json(result.rows[0]);
  } catch (err) {
    next(err);
  }
});

// PUT /categories/:id — admin only
router.put('/:id', authenticate, requireRole('admin'), async (req: Request, res: Response, next: NextFunction) => {
  try {
    const { id } = req.params;
    const { name, is_active } = req.body;

    // Check category exists
    const existing = await pool.query<{ id: string }>(
      `SELECT id FROM categories WHERE id = $1`,
      [id]
    );

    if (existing.rows.length === 0) {
      throw new NotFoundError('Category not found');
    }

    if (is_active === false) {
      // Deactivate category and all its listings in a transaction
      const client = await pool.connect();
      try {
        await client.query('BEGIN');

        const result = await client.query<{
          id: string;
          name: string;
          is_active: boolean;
          created_at: Date;
        }>(
          `UPDATE categories
           SET name = COALESCE($1, name),
               is_active = false
           WHERE id = $2
           RETURNING id, name, is_active, created_at`,
          [name?.trim() ?? null, id]
        );

        await client.query(
          `UPDATE listings SET is_active = false WHERE category_id = $1`,
          [id]
        );

        await client.query('COMMIT');
        res.json(result.rows[0]);
      } catch (err) {
        await client.query('ROLLBACK');
        throw err;
      } finally {
        client.release();
      }
    } else {
      const result = await pool.query<{
        id: string;
        name: string;
        is_active: boolean;
        created_at: Date;
      }>(
        `UPDATE categories
         SET name = COALESCE($1, name),
             is_active = COALESCE($2, is_active)
         WHERE id = $3
         RETURNING id, name, is_active, created_at`,
        [name?.trim() ?? null, is_active ?? null, id]
      );

      res.json(result.rows[0]);
    }
  } catch (err) {
    next(err);
  }
});

export default router;
