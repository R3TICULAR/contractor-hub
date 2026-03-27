import { Router } from 'express';
import { authenticate } from '../middleware/auth';
import { requireRole } from '../middleware/requireRole';
import { registerConnection } from '../notifications/dispatcher';

const router = Router();

// EventSource cannot set headers, so we accept the token as a query param for this route
router.get('/stream', (req, _res, next) => {
  if (req.query.token && !req.headers.authorization) {
    req.headers.authorization = `Bearer ${req.query.token}`;
  }
  next();
}, authenticate, requireRole('contractor'), (req, res) => {
  res.setHeader('Content-Type', 'text/event-stream');
  res.setHeader('Cache-Control', 'no-cache');
  res.setHeader('Connection', 'keep-alive');
  res.flushHeaders();

  registerConnection(req.user!.id, res);

  res.write(': connected\n\n');
});

export default router;
