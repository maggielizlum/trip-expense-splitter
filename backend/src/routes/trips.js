import { Router } from 'express';
import pool from '../db.js';
import { requireAuth } from '../middleware/auth.js';
import { requireTripMember } from '../middleware/trip.js';
import expenseRoutes from './expenses.js';
import { calculateBalances, suggestSettlements } from '../services/balances.js';
import { isSupportedCurrency } from '../services/exchangeRates.js';

const router = Router();

function formatTrip(row) {
  return {
    id: row.id,
    name: row.name,
    baseCurrency: row.base_currency,
    createdAt: row.created_at,
    createdByUserId: row.created_by_user_id,
  };
}

function formatMember(row) {
  return {
    id: row.id,
    displayName: row.display_name,
    username: row.username,
  };
}

router.use(requireAuth);

router.get('/', async (req, res) => {
  try {
    const [rows] = await pool.query(
      `SELECT t.id, t.name, t.base_currency, t.created_at, t.created_by_user_id
       FROM trips t
       JOIN trip_members tm ON tm.trip_id = t.id
       WHERE tm.user_id = ?
       ORDER BY t.created_at DESC`,
      [req.user.id],
    );

    res.json({ trips: rows.map(formatTrip) });
  } catch (error) {
    console.error('List trips failed:', error.message);
    res.status(500).json({ error: 'Could not load trips' });
  }
});

router.post('/', async (req, res) => {
  const { name, baseCurrency } = req.body ?? {};
  const trimmedName = name?.trim();
  const currency = (baseCurrency ?? 'USD').toUpperCase();

  if (!trimmedName) {
    return res.status(400).json({ error: 'Trip name is required' });
  }

  if (!/^[A-Z]{3}$/.test(currency)) {
    return res.status(400).json({ error: 'Currency must be a 3-letter code' });
  }

  try {
    if (!(await isSupportedCurrency(currency))) {
      return res.status(400).json({ error: 'Unsupported currency code' });
    }
  } catch (error) {
    console.error('Currency validation failed:', error.message);
    return res.status(502).json({ error: error.message });
  }

  const connection = await pool.getConnection();

  try {
    await connection.beginTransaction();

    const [tripResult] = await connection.query(
      'INSERT INTO trips (name, base_currency, created_by_user_id) VALUES (?, ?, ?)',
      [trimmedName, currency, req.user.id],
    );

    const tripId = tripResult.insertId;

    await connection.query(
      'INSERT INTO trip_members (trip_id, user_id) VALUES (?, ?)',
      [tripId, req.user.id],
    );

    await connection.commit();

    const [rows] = await connection.query(
      'SELECT id, name, base_currency, created_at, created_by_user_id FROM trips WHERE id = ?',
      [tripId],
    );

    res.status(201).json({ trip: formatTrip(rows[0]) });
  } catch (error) {
    await connection.rollback();
    console.error('Create trip failed:', error.message);
    res.status(500).json({ error: 'Could not create trip' });
  } finally {
    connection.release();
  }
});

router.get('/:id', requireTripMember, async (req, res) => {
  try {
    const [tripRows] = await pool.query(
      'SELECT id, name, base_currency, created_at, created_by_user_id FROM trips WHERE id = ?',
      [req.tripId],
    );

    const [memberRows] = await pool.query(
      `SELECT u.id, u.display_name, u.username
       FROM trip_members tm
       JOIN users u ON u.id = tm.user_id
       WHERE tm.trip_id = ?
       ORDER BY u.display_name`,
      [req.tripId],
    );

    res.json({
      trip: formatTrip(tripRows[0]),
      members: memberRows.map(formatMember),
    });
  } catch (error) {
    console.error('Get trip failed:', error.message);
    res.status(500).json({ error: 'Could not load trip' });
  }
});

router.post('/:id/members', requireTripMember, async (req, res) => {
  const username = req.body?.username?.trim();

  if (!username) {
    return res.status(400).json({ error: 'Username is required' });
  }

  try {
    const [userRows] = await pool.query(
      'SELECT id, display_name, username FROM users WHERE username = ?',
      [username],
    );

    const user = userRows[0];
    if (!user) {
      return res.status(404).json({ error: 'User not found' });
    }

    const [existing] = await pool.query(
      'SELECT 1 FROM trip_members WHERE trip_id = ? AND user_id = ?',
      [req.tripId, user.id],
    );

    if (existing.length > 0) {
      return res.status(409).json({ error: 'User is already a member of this trip' });
    }

    await pool.query(
      'INSERT INTO trip_members (trip_id, user_id) VALUES (?, ?)',
      [req.tripId, user.id],
    );

    res.status(201).json({ member: formatMember(user) });
  } catch (error) {
    console.error('Add member failed:', error.message);
    res.status(500).json({ error: 'Could not add member' });
  }
});

router.delete('/:id/members/:userId', requireTripMember, async (req, res) => {
  const userId = Number(req.params.userId);

  if (!Number.isInteger(userId) || userId <= 0) {
    return res.status(400).json({ error: 'Invalid user id' });
  }

  try {
    const [expenseRows] = await pool.query(
      'SELECT 1 FROM expenses WHERE trip_id = ? AND paid_by_user_id = ? LIMIT 1',
      [req.tripId, userId],
    );

    if (expenseRows.length > 0) {
      return res.status(400).json({
        error: 'Cannot remove a member who has paid expenses on this trip',
      });
    }

    const [result] = await pool.query(
      'DELETE FROM trip_members WHERE trip_id = ? AND user_id = ?',
      [req.tripId, userId],
    );

    if (result.affectedRows === 0) {
      return res.status(404).json({ error: 'Member not found on this trip' });
    }

    res.status(204).send();
  } catch (error) {
    console.error('Remove member failed:', error.message);
    res.status(500).json({ error: 'Could not remove member' });
  }
});

router.get('/:id/balances', requireTripMember, async (req, res) => {
  try {
    const [memberRows] = await pool.query(
      `SELECT u.id, u.display_name, u.username
       FROM trip_members tm
       JOIN users u ON u.id = tm.user_id
       WHERE tm.trip_id = ?`,
      [req.tripId],
    );

    const [expenseRows] = await pool.query(
      'SELECT id, amount_in_base, paid_by_user_id FROM expenses WHERE trip_id = ?',
      [req.tripId],
    );

    const members = memberRows.map((row) => ({
      id: row.id,
      displayName: row.display_name,
      username: row.username,
    }));

    const expenses = expenseRows.map((row) => ({
      amount: Number(row.amount_in_base),
      paidByUserId: row.paid_by_user_id,
    }));

    const balances = calculateBalances(members, expenses);
    const settlements = suggestSettlements(balances);

    res.json({ balances, settlements });
  } catch (error) {
    console.error('Get balances failed:', error.message);
    res.status(500).json({ error: 'Could not calculate balances' });
  }
});

router.use('/:id/expenses', requireTripMember, expenseRoutes);

export default router;
