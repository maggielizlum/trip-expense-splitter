import { Router } from 'express';
import { requireAuth } from '../middleware/auth.js';
import { convertCurrency, getSupportedCurrencies } from '../services/exchangeRates.js';

const router = Router();

router.use(requireAuth);

router.get('/currencies', async (_req, res) => {
  try {
    const currencies = await getSupportedCurrencies();
    res.json({ currencies });
  } catch (error) {
    console.error('List currencies failed:', error.message);
    res.status(502).json({ error: error.message });
  }
});

router.get('/convert', async (req, res) => {
  const from = String(req.query.from ?? '').trim().toUpperCase();
  const to = String(req.query.to ?? '').trim().toUpperCase();
  const amount = Number(req.query.amount);

  if (!/^[A-Z]{3}$/.test(from) || !/^[A-Z]{3}$/.test(to)) {
    return res.status(400).json({ error: 'from and to must be 3-letter currency codes' });
  }

  if (!Number.isFinite(amount) || amount <= 0) {
    return res.status(400).json({ error: 'amount must be a positive number' });
  }

  try {
    const result = await convertCurrency(amount, from, to);
    res.json(result);
  } catch (error) {
    console.error('Currency conversion failed:', error.message);
    res.status(502).json({ error: error.message });
  }
});

export default router;
