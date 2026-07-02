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
} from '@mui/material';
import { apiFetch } from '../api/client';

export default function ExpenseFormDialog({
  open,
  onClose,
  tripId,
  members,
  currency,
  expense,
  onSaved,
}) {
  const isEdit = Boolean(expense);
  const [title, setTitle] = useState('');
  const [amount, setAmount] = useState('');
  const [paidByUserId, setPaidByUserId] = useState('');
  const [error, setError] = useState('');
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    if (open) {
      setTitle(expense?.title ?? '');
      setAmount(expense ? String(expense.amount) : '');
      setPaidByUserId(expense?.paidByUserId ?? members[0]?.id ?? '');
      setError('');
    }
  }, [open, expense, members]);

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
            label={`Amount (${currency})`}
            type="number"
            inputProps={{ min: 0.01, step: 0.01 }}
            value={amount}
            onChange={(e) => setAmount(e.target.value)}
            required
          />
          <TextField
            select
            label="Who paid?"
            value={paidByUserId}
            onChange={(e) => setPaidByUserId(e.target.value)}
            required
          >
            {members.map((member) => (
              <MenuItem key={member.id} value={member.id}>
                {member.displayName} (@{member.username})
              </MenuItem>
            ))}
          </TextField>
        </DialogContent>
        <DialogActions>
          <Button onClick={handleClose} disabled={submitting}>
            Cancel
          </Button>
          <Button type="submit" variant="contained" disabled={submitting}>
            {submitting ? 'Saving...' : isEdit ? 'Save' : 'Add'}
          </Button>
        </DialogActions>
      </form>
    </Dialog>
  );
}
