import { useEffect, useState } from 'react';
import {
  Alert,
  Button,
  Dialog,
  DialogActions,
  DialogContent,
  DialogTitle,
  MenuItem,
  TextField,
  Typography,
} from '@mui/material';
import { apiFetch } from '../api/client';
import CurrencyAutocomplete from './CurrencyAutocomplete';
import { EXPENSE_CATEGORIES } from '../constants/categories';
import { formatMoney } from '../utils/money';

export default function ExpenseFormDialog({
  open,
  onClose,
  tripId,
  members,
  baseCurrency,
  expense,
  onSaved,
}) {
  const isEdit = Boolean(expense);
  const [title, setTitle] = useState('');
  const [amount, setAmount] = useState('');
  const [currency, setCurrency] = useState(baseCurrency);
  const [category, setCategory] = useState('other');
  const [paidByUserId, setPaidByUserId] = useState('');
  const [error, setError] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [preview, setPreview] = useState(null);
  const [previewError, setPreviewError] = useState('');

  useEffect(() => {
    if (open) {
      setTitle(expense?.title ?? '');
      setAmount(expense ? String(expense.amount) : '');
      setCurrency(expense?.currency ?? baseCurrency);
      setCategory(expense?.category ?? 'other');
      setPaidByUserId(String(expense?.paidByUserId ?? members[0]?.id ?? ''));
      setError('');
      setPreview(null);
      setPreviewError('');
    }
  }, [open, expense, members, baseCurrency]);

  useEffect(() => {
    if (!open) {
      return undefined;
    }

    const numericAmount = Number(amount);
    if (!Number.isFinite(numericAmount) || numericAmount <= 0) {
      setPreview(null);
      setPreviewError('');
      return undefined;
    }

    if (currency === baseCurrency) {
      setPreview({
        convertedAmount: numericAmount,
        exchangeRate: 1,
      });
      setPreviewError('');
      return undefined;
    }

    const timeout = setTimeout(async () => {
      try {
        const data = await apiFetch(
          `/api/exchange/convert?from=${currency}&to=${baseCurrency}&amount=${numericAmount}`,
        );
        setPreview({
          convertedAmount: data.convertedAmount,
          exchangeRate: data.exchangeRate,
        });
        setPreviewError('');
      } catch (err) {
        setPreview(null);
        setPreviewError(err.message);
      }
    }, 400);

    return () => clearTimeout(timeout);
  }, [open, amount, currency, baseCurrency]);

  function handleClose() {
    if (!submitting) {
      onClose();
    }
  }

  async function handleSubmit(event) {
    event.preventDefault();
    setError('');
    setSubmitting(true);

    const body = {
      title,
      amount: Number(amount),
      currency,
      category,
      paidByUserId: Number(paidByUserId),
    };

    try {
      const data = isEdit
        ? await apiFetch(`/api/trips/${tripId}/expenses/${expense.id}`, {
            method: 'PUT',
            body: JSON.stringify(body),
          })
        : await apiFetch(`/api/trips/${tripId}/expenses`, {
            method: 'POST',
            body: JSON.stringify(body),
          });

      onSaved(data.expense, isEdit);
      onClose();
    } catch (err) {
      setError(err.message);
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <Dialog open={open} onClose={handleClose} fullWidth maxWidth="sm">
      <form onSubmit={handleSubmit}>
        <DialogTitle>{isEdit ? 'Edit expense' : 'Add expense'}</DialogTitle>
        <DialogContent sx={{ display: 'flex', flexDirection: 'column', gap: 2, pt: 1 }}>
          {error && <Alert severity="error">{error}</Alert>}
          <TextField
            label="What was it?"
            value={title}
            onChange={(e) => setTitle(e.target.value)}
            required
            autoFocus
            placeholder="e.g. Dinner at the harbor"
          />
          <TextField
            label="Amount"
            type="number"
            inputProps={{ min: 0.01, step: 0.01 }}
            value={amount}
            onChange={(e) => setAmount(e.target.value)}
            required
          />
          <CurrencyAutocomplete
            label="Currency"
            value={currency}
            onChange={setCurrency}
            preferredCode={baseCurrency}
            required
          />
          <TextField
            select
            label="Category"
            value={category}
            onChange={(e) => setCategory(e.target.value)}
            required
          >
            {EXPENSE_CATEGORIES.map((item) => (
              <MenuItem key={item.value} value={item.value}>
                {item.label}
              </MenuItem>
            ))}
          </TextField>
          {preview && (
            <Typography variant="body2" color="text.secondary">
              ≈ {formatMoney(preview.convertedAmount, baseCurrency)} in trip currency
              {currency !== baseCurrency && ` (rate: 1 ${currency} = ${preview.exchangeRate} ${baseCurrency})`}
            </Typography>
          )}
          {previewError && (
            <Typography variant="body2" color="error">
              {previewError}
            </Typography>
          )}
          <TextField
            select
            label="Who paid?"
            value={paidByUserId}
            onChange={(e) => setPaidByUserId(e.target.value)}
            required
          >
            {members.map((member) => (
              <MenuItem key={member.id} value={String(member.id)}>
                {member.displayName} (@{member.username})
              </MenuItem>
            ))}
          </TextField>
        </DialogContent>
        <DialogActions>
          <Button onClick={handleClose} disabled={submitting}>
            Cancel
          </Button>
          <Button type="submit" variant="contained" disabled={submitting || Boolean(previewError)}>
            {submitting ? 'Saving...' : isEdit ? 'Save' : 'Add'}
          </Button>
        </DialogActions>
      </form>
    </Dialog>
  );
}
