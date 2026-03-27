import { Router, Request, Response, NextFunction } from 'express';
import pool from '../db';
import { authenticate } from '../middleware/auth';
import { requireRole } from '../middleware/requireRole';
import { NotFoundError, ForbiddenError, ValidationError } from '../errors';

const router = Router();

// GET /contractors/:id
router.get('/:id', async (req: Request, res: Response, next: NextFunction) => {
  try {
    const { id } = req.params;

    const userResult = await pool.query<{
      id: string;
      email: string;
      role: string;
      deactivated_at: Date | null;
      display_name: string;
      bio: string | null;
      service_area: string | null;
      contact_info: unknown;
      is_verified: boolean;
      avg_rating: string | null;
      review_count: string | null;
    }>(
      `SELECT
         u.id, u.email, u.role, u.deactivated_at,
         cp.display_name, cp.bio, cp.service_area, cp.contact_info, cp.is_verified,
         car.avg_rating, car.review_count
       FROM users u
       JOIN contractor_profiles cp ON cp.user_id = u.id
       LEFT JOIN contractor_avg_ratings car ON car.contractor_id = u.id
       WHERE u.id = $1`,
      [id]
    );

    const user = userResult.rows[0];

    if (!user || user.role !== 'contractor' || user.deactivated_at !== null) {
      throw new NotFoundError('Contractor not found');
    }

    const listingsResult = await pool.query<{
      id: string;
      title: string;
      description: string;
      category_id: string;
      price_min: string | null;
      price_max: string | null;
      availability: string | null;
      created_at: Date;
    }>(
      `SELECT id, title, description, category_id, price_min, price_max, availability, created_at
       FROM listings
       WHERE contractor_id = $1 AND is_active = true
       ORDER BY created_at DESC`,
      [id]
    );

    res.json({
      id: user.id,
      email: user.email,
      display_name: user.display_name,
      bio: user.bio,
      service_area: user.service_area,
      contact_info: user.contact_info,
      is_verified: user.is_verified,
      avg_rating: user.avg_rating ? parseFloat(user.avg_rating) : null,
      review_count: user.review_count ? parseInt(user.review_count, 10) : 0,
      listings: listingsResult.rows,
    });
  } catch (err) {
    next(err);
  }
});

// PUT /contractors/:id
router.put('/:id', authenticate, async (req: Request, res: Response, next: NextFunction) => {
  try {
    const { id } = req.params;

    if (req.user!.id !== id) {
      throw new ForbiddenError('You can only update your own profile');
    }

    const { display_name, bio, service_area, contact_info } = req.body;

    if (bio !== undefined && bio !== null && bio.length > 1000) {
      throw new ValidationError([{ field: 'bio', message: 'Bio must be 1000 characters or fewer' }]);
    }

    const result = await pool.query<{
      user_id: string;
      display_name: string;
      bio: string | null;
      service_area: string | null;
      contact_info: unknown;
      is_verified: boolean;
      updated_at: Date;
    }>(
      `UPDATE contractor_profiles
       SET
         display_name = COALESCE($1, display_name),
         bio          = COALESCE($2, bio),
         service_area = COALESCE($3, service_area),
         contact_info = COALESCE($4, contact_info),
         updated_at   = now()
       WHERE user_id = $5
       RETURNING user_id, display_name, bio, service_area, contact_info, is_verified, updated_at`,
      [display_name ?? null, bio ?? null, service_area ?? null, contact_info ? JSON.stringify(contact_info) : null, id]
    );

    res.json(result.rows[0]);
  } catch (err) {
    next(err);
  }
});

// DELETE /contractors/:id
router.delete('/:id', authenticate, async (req: Request, res: Response, next: NextFunction) => {
  try {
    const { id } = req.params;

    if (req.user!.id !== id && req.user!.role !== 'admin') {
      throw new ForbiddenError('Insufficient permissions');
    }

    const client = await pool.connect();
    try {
      await client.query('BEGIN');
      await client.query(`UPDATE users SET deactivated_at = now() WHERE id = $1`, [id]);
      await client.query(`UPDATE listings SET is_active = false WHERE contractor_id = $1`, [id]);
      await client.query('COMMIT');
    } catch (err) {
      await client.query('ROLLBACK');
      throw err;
    } finally {
      client.release();
    }

    res.status(204).send();
  } catch (err) {
    next(err);
  }
});

// PUT /contractors/:id/verify
router.put('/:id/verify', authenticate, requireRole('admin'), async (req: Request, res: Response, next: NextFunction) => {
  try {
    if (process.env.FEATURE_VERIFICATION !== 'true') {
      throw new NotFoundError('Not found');
    }

    const { id } = req.params;
    const { is_verified } = req.body;

    const result = await pool.query<{
      user_id: string;
      display_name: string;
      bio: string | null;
      service_area: string | null;
      contact_info: unknown;
      is_verified: boolean;
      updated_at: Date;
    }>(
      `UPDATE contractor_profiles
       SET is_verified = $1, updated_at = now()
       WHERE user_id = $2
       RETURNING user_id, display_name, bio, service_area, contact_info, is_verified, updated_at`,
      [is_verified, id]
    );

    if (result.rows.length === 0) {
      throw new NotFoundError('Contractor not found');
    }

    res.json(result.rows[0]);
  } catch (err) {
    next(err);
  }
});

// GET /contractors/:id/reviews
router.get('/:id/reviews', async (req: Request, res: Response, next: NextFunction) => {
  try {
    const { id } = req.params;

    const avgResult = await pool.query<{ avg_rating: string | null; review_count: string | null }>(
      `SELECT avg_rating, review_count FROM contractor_avg_ratings WHERE contractor_id = $1`,
      [id]
    );

    const reviewsResult = await pool.query<{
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
       WHERE r.direction = 'consumer_to_contractor'
         AND r.reviewee_id = $1
       ORDER BY r.created_at DESC`,
      [id]
    );

    const avg = avgResult.rows[0];

    res.json({
      avg_rating: avg?.avg_rating ? parseFloat(avg.avg_rating) : null,
      review_count: avg?.review_count ? parseInt(avg.review_count, 10) : 0,
      reviews: reviewsResult.rows.map((row) => ({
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
