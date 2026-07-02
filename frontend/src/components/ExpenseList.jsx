import { useState } from 'react';
import {
  Alert,
  Box,
  Button,
  Dialog,
  DialogActions,
  DialogContent,
  DialogTitle,
  IconButton,
  List,
  ListItem,
  ListItemText,
  Typography,
} from '@mui/material';
import DeleteOutlinedIcon from '@mui/icons-material/DeleteOutlined';
import EditOutlinedIcon from '@mui/icons-material/EditOutlined';
import { apiFetch } from '../api/client';

import { formatMoney } from '../utils/money';

export default function ExpenseList({
  tripId,
  currency,
  expenses,
  onChanged,
  onEdit,
}) {
  const [deleteTarget, setDeleteTarget] = useState(null);
  const [deleting, setDeleting] = useState(false);
  const [error, setError] = useState('');

  async function confirmDelete() {
    if (!deleteTarget) {
      return;
    }

    setDeleting(true);
    setError('');

    try {
      await apiFetch(`/api/trips/${tripId}/expenses/${deleteTarget.id}`, {
        method: 'DELETE',
      });
      onChanged(expenses.filter((expense) => expense.id !== deleteTarget.id));
      setDeleteTarget(null);
    } catch (err) {
      setError(err.message);
    } finally {
      setDeleting(false);
    }
  }

  if (expenses.length === 0) {
    return (
      <Typography color="text.secondary">
        No expenses yet. Add one to start tracking spending.
      </Typography>
    );
  }

  return (
    <Box>
      {error && <Alert severity="error" sx={{ mb: 2 }}>{error}</Alert>}
      <List disablePadding>
        {expenses.map((expense) => (
          <ListItem
            key={expense.id}
            divider
            secondaryAction={(
              <Box>
                <IconButton
                  aria-label={`Edit ${expense.title}`}
                  onClick={() => onEdit(expense)}
                >
                  <EditOutlinedIcon />
                </IconButton>
                <IconButton
                  aria-label={`Delete ${expense.title}`}
                  onClick={() => setDeleteTarget(expense)}
                >
                  <DeleteOutlinedIcon />
                </IconButton>
              </Box>
            )}
          >
            <ListItemText
              primary={expense.title}
              secondary={`Paid by ${expense.paidBy.displayName} · ${formatMoney(expense.amount, currency)}`}
            />
          </ListItem>
        ))}
      </List>

      <Dialog open={Boolean(deleteTarget)} onClose={() => !deleting && setDeleteTarget(null)}>
        <DialogTitle>Delete expense?</DialogTitle>
        <DialogContent>
          <Typography>
            Remove &ldquo;{deleteTarget?.title}&rdquo; ({formatMoney(deleteTarget?.amount ?? 0, currency)})?
          </Typography>
        </DialogContent>
        <DialogActions>
          <Button onClick={() => setDeleteTarget(null)} disabled={deleting}>
            Cancel
          </Button>
          <Button color="error" variant="contained" onClick={confirmDelete} disabled={deleting}>
            {deleting ? 'Deleting...' : 'Delete'}
          </Button>
        </DialogActions>
      </Dialog>
    </Box>
  );
}
