import { Router } from 'express';
import pool from '../db.js';

const router = Router({ mergeParams: true });

function formatExpense(row) {
  return {
    id: row.id,
    title: row.title,
    amount: Number(row.amount),
    paidByUserId: row.paid_by_user_id,
    paidBy: {
      id: row.paid_by_user_id,
      displayName: row.paid_by_display_name,
      username: row.paid_by_username,
    },
    createdAt: row.created_at,
  };
}

function parseAmount(value) {
  const amount = Number(value);
  if (!Number.isFinite(amount) || amount <= 0) {
    return null;
  }
  return Math.round(amount * 100) / 100;
}

async function isTripMember(tripId, userId) {
  const [rows] = await pool.query(
    'SELECT 1 FROM trip_members WHERE trip_id = ? AND user_id = ?',
    [tripId, userId],
  );
  return rows.length > 0;
}

const EXPENSE_SELECT = `
  SELECT
    e.id,
    e.title,
    e.amount,
    e.paid_by_user_id,
    e.created_at,
    u.display_name AS paid_by_display_name,
    u.username AS paid_by_username
  FROM expenses e
  JOIN users u ON u.id = e.paid_by_user_id
`;

router.get('/', async (req, res) => {
  try {
    const [rows] = await pool.query(
      `${EXPENSE_SELECT}
       WHERE e.trip_id = ?
       ORDER BY e.created_at DESC`,
      [req.tripId],
    );

    res.json({ expenses: rows.map(formatExpense) });
  } catch (error) {
    console.error('List expenses failed:', error.message);
    res.status(500).json({ error: 'Could not load expenses' });
  }
});

router.post('/', async (req, res) => {
  const title = req.body?.title?.trim();
  const amount = parseAmount(req.body?.amount);
  const paidByUserId = Number(req.body?.paidByUserId);

  if (!title) {
    return res.status(400).json({ error: 'Expense title is required' });
  }

  if (amount === null) {
    return res.status(400).json({ error: 'Amount must be a positive number' });
  }

  if (!Number.isInteger(paidByUserId) || paidByUserId <= 0) {
    return res.status(400).json({ error: 'A valid payer is required' });
  }

  try {
    if (!(await isTripMember(req.tripId, paidByUserId))) {
      return res.status(400).json({ error: 'Payer must be a member of this trip' });
    }

    const [result] = await pool.query(
      'INSERT INTO expenses (trip_id, title, amount, paid_by_user_id) VALUES (?, ?, ?, ?)',
      [req.tripId, title, amount, paidByUserId],
    );

    const [rows] = await pool.query(
      `${EXPENSE_SELECT} WHERE e.id = ?`,
      [result.insertId],
    );

    res.status(201).json({ expense: formatExpense(rows[0]) });
  } catch (error) {
    console.error('Create expense failed:', error.message);
    res.status(500).json({ error: 'Could not create expense' });
  }
});

router.put('/:expenseId', async (req, res) => {
  const expenseId = Number(req.params.expenseId);
  const title = req.body?.title?.trim();
  const amount = parseAmount(req.body?.amount);
  const paidByUserId = Number(req.body?.paidByUserId);

  if (!Number.isInteger(expenseId) || expenseId <= 0) {
    return res.status(400).json({ error: 'Invalid expense id' });
  }

  if (!title) {
    return res.status(400).json({ error: 'Expense title is required' });
  }

  if (amount === null) {
    return res.status(400).json({ error: 'Amount must be a positive number' });
  }

  if (!Number.isInteger(paidByUserId) || paidByUserId <= 0) {
    return res.status(400).json({ error: 'A valid payer is required' });
  }

  try {
    const [existing] = await pool.query(
      'SELECT id FROM expenses WHERE id = ? AND trip_id = ?',
      [expenseId, req.tripId],
    );

    if (existing.length === 0) {
      return res.status(404).json({ error: 'Expense not found' });
    }

    if (!(await isTripMember(req.tripId, paidByUserId))) {
      return res.status(400).json({ error: 'Payer must be a member of this trip' });
    }

    await pool.query(
      'UPDATE expenses SET title = ?, amount = ?, paid_by_user_id = ? WHERE id = ? AND trip_id = ?',
      [title, amount, paidByUserId, expenseId, req.tripId],
    );

    const [rows] = await pool.query(
      `${EXPENSE_SELECT} WHERE e.id = ?`,
      [expenseId],
    );

    res.json({ expense: formatExpense(rows[0]) });
  } catch (error) {
    console.error('Update expense failed:', error.message);
    res.status(500).json({ error: 'Could not update expense' });
  }
});

router.delete('/:expenseId', async (req, res) => {
  const expenseId = Number(req.params.expenseId);

  if (!Number.isInteger(expenseId) || expenseId <= 0) {
    return res.status(400).json({ error: 'Invalid expense id' });
  }

  try {
    const [result] = await pool.query(
      'DELETE FROM expenses WHERE id = ? AND trip_id = ?',
      [expenseId, req.tripId],
    );

    if (result.affectedRows === 0) {
      return res.status(404).json({ error: 'Expense not found' });
    }

    res.status(204).send();
  } catch (error) {
    console.error('Delete expense failed:', error.message);
    res.status(500).json({ error: 'Could not delete expense' });
  }
});

export default router;
