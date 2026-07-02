import { Router } from 'express';
import pool from '../db.js';
import { parseCategory } from '../constants/categories.js';
import { convertCurrency, isSupportedCurrency } from '../services/exchangeRates.js';

const router = Router({ mergeParams: true });

const CURRENCY_PATTERN = /^[A-Z]{3}$/;

function formatExpense(row) {
  return {
    id: row.id,
    title: row.title,
    amount: Number(row.amount),
    currency: row.currency,
    amountInBase: Number(row.amount_in_base),
    exchangeRate: Number(row.exchange_rate),
    category: row.category,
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

function parseCurrency(value) {
  const currency = String(value ?? '').trim().toUpperCase();
  if (!CURRENCY_PATTERN.test(currency)) {
    return null;
  }
  return currency;
}

async function isTripMember(tripId, userId) {
  const [rows] = await pool.query(
    'SELECT 1 FROM trip_members WHERE trip_id = ? AND user_id = ?',
    [tripId, userId],
  );
  return rows.length > 0;
}

async function getTripBaseCurrency(tripId) {
  const [rows] = await pool.query(
    'SELECT base_currency FROM trips WHERE id = ?',
    [tripId],
  );
  return rows[0]?.base_currency ?? null;
}

async function buildExpenseValues(tripId, amount, currency) {
  const baseCurrency = await getTripBaseCurrency(tripId);
  if (!baseCurrency) {
    throw new Error('Trip not found');
  }

  const conversion = await convertCurrency(amount, currency, baseCurrency);

  return {
    amount: conversion.originalAmount,
    currency: conversion.fromCurrency,
    amountInBase: conversion.convertedAmount,
    exchangeRate: conversion.exchangeRate,
  };
}

const EXPENSE_SELECT = `
  SELECT
    e.id,
    e.title,
    e.amount,
    e.currency,
    e.amount_in_base,
    e.exchange_rate,
    e.category,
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
  const currency = parseCurrency(req.body?.currency);
  const category = parseCategory(req.body?.category);
  const paidByUserId = Number(req.body?.paidByUserId);

  if (!title) {
    return res.status(400).json({ error: 'Expense title is required' });
  }

  if (amount === null) {
    return res.status(400).json({ error: 'Amount must be a positive number' });
  }

  if (!currency) {
    return res.status(400).json({ error: 'A valid 3-letter currency code is required' });
  }

  if (!category) {
    return res.status(400).json({ error: 'A valid category is required' });
  }

  if (!Number.isInteger(paidByUserId) || paidByUserId <= 0) {
    return res.status(400).json({ error: 'A valid payer is required' });
  }

  try {
    if (!(await isSupportedCurrency(currency))) {
      return res.status(400).json({ error: 'Unsupported currency code' });
    }

    if (!(await isTripMember(req.tripId, paidByUserId))) {
      return res.status(400).json({ error: 'Payer must be a member of this trip' });
    }

    const expenseValues = await buildExpenseValues(req.tripId, amount, currency);

    const [result] = await pool.query(
      `INSERT INTO expenses
        (trip_id, title, amount, currency, amount_in_base, exchange_rate, category, paid_by_user_id)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?)`,
      [
        req.tripId,
        title,
        expenseValues.amount,
        expenseValues.currency,
        expenseValues.amountInBase,
        expenseValues.exchangeRate,
        category,
        paidByUserId,
      ],
    );

    const [rows] = await pool.query(
      `${EXPENSE_SELECT} WHERE e.id = ?`,
      [result.insertId],
    );

    res.status(201).json({ expense: formatExpense(rows[0]) });
  } catch (error) {
    console.error('Create expense failed:', error.message);
    res.status(502).json({ error: error.message || 'Could not create expense' });
  }
});

router.put('/:expenseId', async (req, res) => {
  const expenseId = Number(req.params.expenseId);
  const title = req.body?.title?.trim();
  const amount = parseAmount(req.body?.amount);
  const currency = parseCurrency(req.body?.currency);
  const category = parseCategory(req.body?.category);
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

  if (!currency) {
    return res.status(400).json({ error: 'A valid 3-letter currency code is required' });
  }

  if (!category) {
    return res.status(400).json({ error: 'A valid category is required' });
  }

  if (!Number.isInteger(paidByUserId) || paidByUserId <= 0) {
    return res.status(400).json({ error: 'A valid payer is required' });
  }

  try {
    if (!(await isSupportedCurrency(currency))) {
      return res.status(400).json({ error: 'Unsupported currency code' });
    }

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

    const expenseValues = await buildExpenseValues(req.tripId, amount, currency);

    await pool.query(
      `UPDATE expenses
       SET title = ?, amount = ?, currency = ?, amount_in_base = ?, exchange_rate = ?, category = ?, paid_by_user_id = ?
       WHERE id = ? AND trip_id = ?`,
      [
        title,
        expenseValues.amount,
        expenseValues.currency,
        expenseValues.amountInBase,
        expenseValues.exchangeRate,
        category,
        paidByUserId,
        expenseId,
        req.tripId,
      ],
    );

    const [rows] = await pool.query(
      `${EXPENSE_SELECT} WHERE e.id = ?`,
      [expenseId],
    );

    res.json({ expense: formatExpense(rows[0]) });
  } catch (error) {
    console.error('Update expense failed:', error.message);
    res.status(502).json({ error: error.message || 'Could not update expense' });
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
