import { Router } from 'express';
import { authenticate } from '../middleware/auth';
import { requireRole } from '../middleware/requireRole';
import { ValidationError, RateLimitError, ForbiddenError, NotFoundError } from '../errors';
import pool from '../db';
import { push } from '../notifications/dispatcher';

const router = Router();

// POST /inquiries — consumer sends an inquiry to a contractor
router.post('/', authenticate, requireRole('consumer'), async (req, res, next) => {
  try {
    const { contractor_id, listing_id, message } = req.body;

    if (!message || message.trim() === '') {
      throw new ValidationError([{ field: 'message', message: 'Message is required' }]);
    }

    // Rate limit: max 10 inquiries per consumer-contractor pair in 24h
    const countResult = await pool.query<{ count: string }>(
      `SELECT COUNT(*) AS count FROM inquiries
       WHERE consumer_id = $1
         AND contractor_id = $2
         AND created_at > now() - interval '24 hours'`,
      [req.user!.id, contractor_id]
    );

    if (parseInt(countResult.rows[0].count, 10) >= 10) {
      throw new RateLimitError(
        'You have reached the 10 inquiry limit for this contractor in the past 24 hours'
      );
    }

    const insertResult = await pool.query(
      `INSERT INTO inquiries (consumer_id, contractor_id, listing_id, message)
       VALUES ($1, $2, $3, $4)
       RETURNING *`,
      [req.user!.id, contractor_id, listing_id ?? null, message]
    );

    const inquiry = insertResult.rows[0];

    push(contractor_id, {
      type: 'new_inquiry',
      data: {
        inquiry_id: inquiry.id,
        consumer_id: inquiry.consumer_id,
        message: inquiry.message,
      },
    });

    res.status(201).json(inquiry);
  } catch (err) {
    next(err);
  }
});

// GET /inquiries — list inquiries for the authenticated user (paginated)
router.get('/', authenticate, async (req, res, next) => {
  try {
    const page = parseInt(req.query.page as string, 10) || 0;
    const limit = 20;
    const offset = page * limit;

    const role = req.user!.role;
    const userId = req.user!.id;

    const whereClause =
      role === 'consumer' ? 'i.consumer_id = $1' : 'i.contractor_id = $1';

    const inquiriesResult = await pool.query(
      `SELECT i.id, i.consumer_id, i.contractor_id, i.listing_id, i.message, i.created_at
       FROM inquiries i
       WHERE ${whereClause}
       ORDER BY i.created_at DESC
       LIMIT $2 OFFSET $3`,
      [userId, limit, offset]
    );

    const countResult = await pool.query<{ count: string }>(
      `SELECT COUNT(*) AS count FROM inquiries i WHERE ${whereClause}`,
      [userId]
    );

    const inquiryIds = inquiriesResult.rows.map((r) => r.id);

    let repliesByInquiry: Record<string, unknown[]> = {};
    if (inquiryIds.length > 0) {
      const repliesResult = await pool.query(
        `SELECT * FROM inquiry_replies
         WHERE inquiry_id = ANY($1::uuid[])
         ORDER BY created_at ASC`,
        [inquiryIds]
      );
      for (const reply of repliesResult.rows) {
        if (!repliesByInquiry[reply.inquiry_id]) {
          repliesByInquiry[reply.inquiry_id] = [];
        }
        repliesByInquiry[reply.inquiry_id].push(reply);
      }
    }

    const inquiries = inquiriesResult.rows.map((inq) => ({
      ...inq,
      replies: repliesByInquiry[inq.id] ?? [],
    }));

    res.json({ inquiries, total: parseInt(countResult.rows[0].count, 10) });
  } catch (err) {
    next(err);
  }
});

// POST /inquiries/:id/reply — contractor replies to an inquiry
router.post('/:id/reply', authenticate, requireRole('contractor'), async (req, res, next) => {
  try {
    const { message } = req.body;

    if (!message || message.trim() === '') {
      throw new ValidationError([{ field: 'message', message: 'Message is required' }]);
    }

    const inquiryResult = await pool.query(
      'SELECT * FROM inquiries WHERE id = $1',
      [req.params.id]
    );

    if (inquiryResult.rows.length === 0) {
      throw new NotFoundError('Inquiry not found');
    }

    const inquiry = inquiryResult.rows[0];

    if (inquiry.contractor_id !== req.user!.id) {
      throw new ForbiddenError('You do not have permission to reply to this inquiry');
    }

    const replyResult = await pool.query(
      `INSERT INTO inquiry_replies (inquiry_id, sender_id, message)
       VALUES ($1, $2, $3)
       RETURNING *`,
      [inquiry.id, req.user!.id, message]
    );

    res.status(201).json(replyResult.rows[0]);
  } catch (err) {
    next(err);
  }
});

export default router;
