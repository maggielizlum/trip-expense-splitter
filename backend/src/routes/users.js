import { Router } from 'express';
import pool from '../db.js';
import { requireAuth } from '../middleware/auth.js';

const router = Router();

router.use(requireAuth);

router.get('/search', async (req, res) => {
  const query = String(req.query.q ?? '').trim();

  if (query.length < 1) {
    return res.json({ users: [] });
  }

  try {
    const [rows] = await pool.query(
      `SELECT id, display_name, username
       FROM users
       WHERE username LIKE ?
       ORDER BY username
       LIMIT 10`,
      [`${query}%`],
    );

    res.json({
      users: rows.map((row) => ({
        id: row.id,
        displayName: row.display_name,
        username: row.username,
      })),
    });
  } catch (error) {
    console.error('User search failed:', error.message);
    res.status(500).json({ error: 'Could not search users' });
  }
});

export default router;
