import { Router, Request, Response, NextFunction } from 'express';
import pool from '../db';
import { authenticate } from '../middleware/auth';
import { requireRole } from '../middleware/requireRole';
import { ValidationError, NotFoundError, ForbiddenError } from '../errors';
import { getPresignedUploadUrl } from '../s3';

const router = Router();

// POST /listings — contractor only
router.post(
  '/',
  authenticate,
  requireRole('contractor'),
  async (req: Request, res: Response, next: NextFunction) => {
    try {
      const { title, description, category_id, price_min, price_max, availability } = req.body;

      const errors: Array<{ field: string; message: string }> = [];

      if (!title) {
        errors.push({ field: 'title', message: 'Title is required' });
      }
      if (!description) {
        errors.push({ field: 'description', message: 'Description is required' });
      } else if (typeof description === 'string' && description.length > 2000) {
        errors.push({ field: 'description', message: 'Description must be 2000 characters or fewer' });
      }
      if (!category_id) {
        errors.push({ field: 'category_id', message: 'Category is required' });
      }
      if (price_min === undefined || price_min === null || price_min === '') {
        errors.push({ field: 'price_min', message: 'Price is required' });
      } else if (typeof price_min !== 'number' || price_min <= 0) {
        errors.push({ field: 'price_min', message: 'Price must be a positive number' });
      }

      if (errors.length > 0) {
        throw new ValidationError(errors);
      }

      const result = await pool.query<{
        id: string;
        contractor_id: string;
        category_id: string;
        title: string;
        description: string;
        price_min: string;
        price_max: string | null;
        availability: string | null;
        is_active: boolean;
        created_at: Date;
        updated_at: Date;
      }>(
        `INSERT INTO listings
           (contractor_id, category_id, title, description, price_min, price_max, availability, is_active)
         VALUES ($1, $2, $3, $4, $5, $6, $7, true)
         RETURNING id, contractor_id, category_id, title, description,
                   price_min, price_max, availability, is_active, created_at, updated_at`,
        [
          req.user!.id,
          category_id,
          title,
          description,
          price_min,
          price_max ?? null,
          availability ?? null,
        ]
      );

      res.status(201).json(result.rows[0]);
    } catch (err) {
      next(err);
    }
  }
);

// GET /listings/:id — no auth required
router.get('/:id', async (req: Request, res: Response, next: NextFunction) => {
  try {
    const { id } = req.params;

    const listingResult = await pool.query<{
      id: string;
      contractor_id: string;
      category_id: string;
      title: string;
      description: string;
      price_min: string;
      price_max: string | null;
      availability: string | null;
      is_active: boolean;
      created_at: Date;
      updated_at: Date;
    }>(
      `SELECT id, contractor_id, category_id, title, description,
              price_min, price_max, availability, is_active, created_at, updated_at
       FROM listings
       WHERE id = $1 AND is_active = true`,
      [id]
    );

    if (listingResult.rows.length === 0) {
      throw new NotFoundError('Listing not found');
    }

    const listing = listingResult.rows[0];

    const imagesResult = await pool.query<{
      id: string;
      storage_key: string;
      position: number;
    }>(
      `SELECT id, storage_key, position
       FROM listing_images
       WHERE listing_id = $1
       ORDER BY position ASC`,
      [id]
    );

    res.json({ ...listing, images: imagesResult.rows });
  } catch (err) {
    next(err);
  }
});

// PUT /listings/:id — auth required, ownership check
router.put('/:id', authenticate, async (req: Request, res: Response, next: NextFunction) => {
  try {
    const { id } = req.params;
    const { title, description, category_id, price_min, price_max, availability } = req.body;

    // Fetch existing listing to check ownership
    const existing = await pool.query<{ id: string; contractor_id: string }>(
      `SELECT id, contractor_id FROM listings WHERE id = $1`,
      [id]
    );

    if (existing.rows.length === 0) {
      throw new NotFoundError('Listing not found');
    }

    if (existing.rows[0].contractor_id !== req.user!.id) {
      throw new ForbiddenError('You do not own this listing');
    }

    // Validate description length if provided
    if (description !== undefined && description !== null) {
      if (typeof description === 'string' && description.length > 2000) {
        throw new ValidationError([
          { field: 'description', message: 'Description must be 2000 characters or fewer' },
        ]);
      }
    }

    const result = await pool.query<{
      id: string;
      contractor_id: string;
      category_id: string;
      title: string;
      description: string;
      price_min: string;
      price_max: string | null;
      availability: string | null;
      is_active: boolean;
      created_at: Date;
      updated_at: Date;
    }>(
      `UPDATE listings
       SET title       = COALESCE($1, title),
           description = COALESCE($2, description),
           category_id = COALESCE($3, category_id),
           price_min   = COALESCE($4, price_min),
           price_max   = COALESCE($5, price_max),
           availability = COALESCE($6, availability),
           updated_at  = now()
       WHERE id = $7
       RETURNING id, contractor_id, category_id, title, description,
                 price_min, price_max, availability, is_active, created_at, updated_at`,
      [
        title ?? null,
        description ?? null,
        category_id ?? null,
        price_min ?? null,
        price_max ?? null,
        availability ?? null,
        id,
      ]
    );

    res.json(result.rows[0]);
  } catch (err) {
    next(err);
  }
});

// DELETE /listings/:id — auth required, ownership or admin
router.delete('/:id', authenticate, async (req: Request, res: Response, next: NextFunction) => {
  try {
    const { id } = req.params;

    const existing = await pool.query<{ id: string; contractor_id: string }>(
      `SELECT id, contractor_id FROM listings WHERE id = $1`,
      [id]
    );

    if (existing.rows.length === 0) {
      throw new NotFoundError('Listing not found');
    }

    const isOwner = existing.rows[0].contractor_id === req.user!.id;
    const isAdmin = req.user!.role === 'admin';

    if (!isOwner && !isAdmin) {
      throw new ForbiddenError('You do not have permission to delete this listing');
    }

    await pool.query(
      `UPDATE listings SET is_active = false WHERE id = $1`,
      [id]
    );

    res.status(204).send();
  } catch (err) {
    next(err);
  }
});

// POST /listings/:id/images — auth required, ownership check
router.post('/:id/images', authenticate, async (req: Request, res: Response, next: NextFunction) => {
  try {
    const listingId = req.params.id;

    // Fetch listing to verify ownership
    const listingResult = await pool.query<{ id: string; contractor_id: string }>(
      `SELECT id, contractor_id FROM listings WHERE id = $1`,
      [listingId]
    );

    if (listingResult.rows.length === 0) {
      throw new NotFoundError('Listing not found');
    }

    if (listingResult.rows[0].contractor_id !== req.user!.id) {
      throw new ForbiddenError('You do not own this listing');
    }

    // Count existing images
    const countResult = await pool.query<{ count: string }>(
      `SELECT COUNT(*) AS count FROM listing_images WHERE listing_id = $1`,
      [listingId]
    );

    const count = parseInt(countResult.rows[0].count, 10);

    if (count >= 10) {
      throw new ValidationError([{ field: 'images', message: 'Maximum of 10 images per listing' }]);
    }

    // Generate storage key and pre-signed URL
    const storageKey = `listings/${listingId}/${Date.now()}-${Math.random().toString(36).slice(2)}`;
    const uploadUrl = await getPresignedUploadUrl(storageKey);

    const position = count + 1;

    // Insert image record
    await pool.query(
      `INSERT INTO listing_images (listing_id, storage_key, position) VALUES ($1, $2, $3)`,
      [listingId, storageKey, position]
    );

    res.status(200).json({ upload_url: uploadUrl, storage_key: storageKey, position });
  } catch (err) {
    next(err);
  }
});

export default router;
