import { Router, Request, Response, NextFunction } from 'express';
import pool from '../db';
import { authenticate } from '../middleware/auth';
import { NotFoundError, ForbiddenError } from '../errors';

const router = Router();

// GET /consumers/:id
router.get('/:id', async (req: Request, res: Response, next: NextFunction) => {
  try {
    const { id } = req.params;

    const result = await pool.query<{
      id: string;
      email: string;
      role: string;
      deactivated_at: Date | null;
      display_name: string;
      avg_rating: string | null;
      rating_count: string | null;
    }>(
      `SELECT
         u.id, u.email, u.role, u.deactivated_at,
         cp.display_name,
         car.avg_rating, car.rating_count
       FROM users u
       JOIN consumer_profiles cp ON cp.user_id = u.id
       LEFT JOIN consumer_avg_ratings car ON car.consumer_id = u.id
       WHERE u.id = $1`,
      [id]
    );

    const user = result.rows[0];

    if (!user || user.role !== 'consumer' || user.deactivated_at !== null) {
      throw new NotFoundError('Consumer not found');
    }

    res.json({
      id: user.id,
      email: user.email,
      display_name: user.display_name,
      avg_rating: user.avg_rating ? parseFloat(user.avg_rating) : null,
      rating_count: user.rating_count ? parseInt(user.rating_count, 10) : 0,
    });
  } catch (err) {
    next(err);
  }
});

// PUT /consumers/:id
router.put('/:id', authenticate, async (req: Request, res: Response, next: NextFunction) => {
  try {
    const { id } = req.params;

    if (req.user!.id !== id) {
      throw new ForbiddenError('You can only update your own profile');
    }

    const { display_name } = req.body;

    const result = await pool.query<{
      user_id: string;
      display_name: string;
      updated_at: Date;
    }>(
      `UPDATE consumer_profiles
       SET
         display_name = COALESCE($1, display_name),
         updated_at   = now()
       WHERE user_id = $2
       RETURNING user_id, display_name, updated_at`,
      [display_name ?? null, id]
    );

    res.json(result.rows[0]);
  } catch (err) {
    next(err);
  }
});

// GET /consumers/:id/ratings
router.get('/:id/ratings', async (req: Request, res: Response, next: NextFunction) => {
  try {
    const { id } = req.params;

    const avgResult = await pool.query<{ avg_rating: string | null; rating_count: string | null }>(
      `SELECT avg_rating, rating_count FROM consumer_avg_ratings WHERE consumer_id = $1`,
      [id]
    );

    const ratingsResult = await pool.query<{
      id: string;
      rating: number;
      comment: string | null;
      created_at: Date;
      reviewer_id: string;
      reviewer_display_name: string;
    }>(
      `SELECT
         r.id, r.rating, r.comment, r.created_at,
         r.reviewer_id,
         cp.display_name AS reviewer_display_name
       FROM reviews r
       JOIN contractor_profiles cp ON cp.user_id = r.reviewer_id
       WHERE r.direction = 'contractor_to_consumer'
         AND r.reviewee_id = $1
       ORDER BY r.created_at DESC`,
      [id]
    );

    const avg = avgResult.rows[0];

    res.json({
      avg_rating: avg?.avg_rating ? parseFloat(avg.avg_rating) : null,
      rating_count: avg?.rating_count ? parseInt(avg.rating_count, 10) : 0,
      ratings: ratingsResult.rows.map((row) => ({
        id: row.id,
        rating: row.rating,
        comment: row.comment,
        created_at: row.created_at,
        reviewer: {
          id: row.reviewer_id,
          display_name: row.reviewer_display_name,
        },
      })),
    });
  } catch (err) {
    next(err);
  }
});

export default router;
