import { Router, Request, Response, NextFunction } from 'express';
import pool from '../db';

const router = Router();

// GET /search — no auth required (Req 3.4)
router.get('/', async (req: Request, res: Response, next: NextFunction) => {
  try {
    const {
      q,
      category,
      min_price,
      max_price,
      min_rating,
      sort,
      verified_only,
    } = req.query as Record<string, string | undefined>;

    const params: unknown[] = [];
    const conditions: string[] = [
      'listings.is_active = true',
      'u.deactivated_at IS NULL',
    ];

    // Helper to add a param and return its placeholder
    const addParam = (value: unknown): string => {
      params.push(value);
      return `$${params.length}`;
    };

    // Keyword filter via full-text search
    if (q && q.trim()) {
      conditions.push(`listings.search_vector @@ plainto_tsquery('english', ${addParam(q.trim())})`);
    }

    // Category filter
    if (category) {
      conditions.push(`listings.category_id = ${addParam(category)}`);
    }

    // Price range filters
    if (min_price !== undefined && min_price !== '') {
      conditions.push(`listings.price_min >= ${addParam(Number(min_price))}`);
    }

    if (max_price !== undefined && max_price !== '') {
      // Match listings whose price range overlaps with max_price:
      // either price_max <= max_price, or price_max is null and price_min <= max_price
      const p = addParam(Number(max_price));
      conditions.push(`(listings.price_max <= ${p} OR (listings.price_max IS NULL AND listings.price_min <= ${p}))`);
    }

    // Minimum rating filter
    if (min_rating !== undefined && min_rating !== '') {
      conditions.push(`COALESCE(car.avg_rating, 0) >= ${addParam(Number(min_rating))}`);
    }

    // Verification filter (feature-flagged)
    if (
      process.env.FEATURE_VERIFICATION === 'true' &&
      verified_only === 'true'
    ) {
      conditions.push('cp.is_verified = true');
    }

    const whereClause = conditions.join(' AND ');

    // ORDER BY clause
    let orderBy: string;
    if (sort === 'price_asc') {
      orderBy = 'listings.price_min ASC NULLS LAST';
    } else if (sort === 'price_desc') {
      orderBy = 'listings.price_min DESC NULLS LAST';
    } else if (sort === 'rating') {
      orderBy = 'COALESCE(car.avg_rating, 0) DESC';
    } else if (sort === 'relevance' || !sort) {
      // Use ts_rank when a keyword is provided, otherwise fall back to created_at
      if (q && q.trim()) {
        const qParam = addParam(q.trim());
        orderBy = `ts_rank(listings.search_vector, plainto_tsquery('english', ${qParam})) DESC`;
      } else {
        orderBy = 'listings.created_at DESC';
      }
    } else {
      // Unknown sort value — fall back to created_at
      orderBy = 'listings.created_at DESC';
    }

    const sql = `
      SELECT
        listings.*,
        cp.display_name AS contractor_name,
        cp.is_verified,
        COALESCE(car.avg_rating, 0) AS avg_rating,
        COALESCE(car.review_count, 0) AS review_count,
        (SELECT storage_key FROM listing_images WHERE listing_id = listings.id ORDER BY position LIMIT 1) AS image_url
      FROM listings
      JOIN users u ON u.id = listings.contractor_id
      JOIN contractor_profiles cp ON cp.user_id = listings.contractor_id
      LEFT JOIN contractor_avg_ratings car ON car.contractor_id = listings.contractor_id
      WHERE ${whereClause}
      ORDER BY ${orderBy}
    `;

    const result = await pool.query(sql, params);

    if (result.rows.length === 0) {
      res.json({
        listings: [],
        no_results_message: 'No listings found. Try broadening your search criteria.',
      });
      return;
    }

    res.json({ listings: result.rows });
  } catch (err) {
    next(err);
  }
});

export default router;
