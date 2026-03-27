import { Router, Request, Response, NextFunction } from 'express';
import pool from '../db';
import { authenticate } from '../middleware/auth';
import { ValidationError, ConflictError } from '../errors';

const router = Router();

// POST /reviews
router.post('/', authenticate, async (req: Request, res: Response, next: NextFunction) => {
  try {
    const { direction, reviewee_id, rating, comment } = req.body;
    const errors: Array<{ field: string; message: string }> = [];

    if (direction !== 'consumer_to_contractor' && direction !== 'contractor_to_consumer') {
      errors.push({ field: 'direction', message: "direction must be 'consumer_to_contractor' or 'contractor_to_consumer'" });
    }

    if (rating === undefined || rating === null || !Number.isInteger(rating) || rating < 1 || rating > 5) {
      errors.push({ field: 'rating', message: 'rating must be an integer between 1 and 5' });
    }

    if (comment !== undefined && comment !== null && comment.length > 500) {
      errors.push({ field: 'comment', message: 'comment must be 500 characters or fewer' });
    }

    if (errors.length > 0) {
      throw new ValidationError(errors);
    }

    let result;
    try {
      result = await pool.query<{
        id: string;
        direction: string;
        reviewer_id: string;
        reviewee_id: string;
        rating: number;
        comment: string | null;
        created_at: Date;
      }>(
        `INSERT INTO reviews (direction, reviewer_id, reviewee_id, rating, comment)
         VALUES ($1, $2, $3, $4, $5)
         RETURNING id, direction, reviewer_id, reviewee_id, rating, comment, created_at`,
        [direction, req.user!.id, reviewee_id, rating, comment ?? null]
      );
    } catch (err: unknown) {
      if (typeof err === 'object' && err !== null && 'code' in err && (err as { code: string }).code === '23505') {
        throw new ConflictError('You have already reviewed this user');
      }
      throw err;
    }

    // Refresh the relevant materialized view
    const view = direction === 'consumer_to_contractor'
      ? 'contractor_avg_ratings'
      : 'consumer_avg_ratings';
    await pool.query(`REFRESH MATERIALIZED VIEW CONCURRENTLY ${view}`);

    res.status(201).json(result.rows[0]);
  } catch (err) {
    next(err);
  }
});

export default router;
