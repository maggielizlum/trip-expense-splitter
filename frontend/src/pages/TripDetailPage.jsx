import { useCallback, useEffect, useState } from 'react';
import { Link as RouterLink, useParams } from 'react-router-dom';
import {
  Alert,
  Box,
  Button,
  Chip,
  CircularProgress,
  Container,
  IconButton,
  Link,
  List,
  ListItem,
  ListItemText,
  Paper,
  Typography,
} from '@mui/material';
import DeleteOutlinedIcon from '@mui/icons-material/DeleteOutlined';
import { apiFetch } from '../api/client';
import { useAuth } from '../context/AuthContext';
import AddMemberForm from '../components/AddMemberForm';
import BalanceSummary from '../components/BalanceSummary';
import ExpenseFormDialog from '../components/ExpenseFormDialog';
import ExpenseList from '../components/ExpenseList';

export default function TripDetailPage() {
  const { id } = useParams();
  const { user } = useAuth();
  const [trip, setTrip] = useState(null);
  const [members, setMembers] = useState([]);
  const [expenses, setExpenses] = useState([]);
  const [balances, setBalances] = useState([]);
  const [settlements, setSettlements] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [expenseDialogOpen, setExpenseDialogOpen] = useState(false);
  const [editingExpense, setEditingExpense] = useState(null);

  const loadBalances = useCallback(async () => {
    const data = await apiFetch(`/api/trips/${id}/balances`);
    setBalances(data.balances);
    setSettlements(data.settlements);
  }, [id]);

  const loadTrip = useCallback(async () => {
    setLoading(true);
    setError('');

    try {
      const [tripData, expenseData] = await Promise.all([
        apiFetch(`/api/trips/${id}`),
        apiFetch(`/api/trips/${id}/expenses`),
      ]);
      setTrip(tripData.trip);
      setMembers(tripData.members);
      setExpenses(expenseData.expenses);
      await loadBalances();
    } catch (err) {
      setError(err.message);
      setTrip(null);
      setMembers([]);
      setExpenses([]);
      setBalances([]);
      setSettlements([]);
    } finally {
      setLoading(false);
    }
  }, [id, loadBalances]);

  useEffect(() => {
    loadTrip();
  }, [loadTrip]);

  async function refreshBalances() {
    try {
      await loadBalances();
    } catch (err) {
      setError(err.message);
    }
  }

  function handleMemberAdded(member) {
    setMembers((current) => [...current, member].sort((a, b) => a.displayName.localeCompare(b.displayName)));
    refreshBalances();
  }

  async function handleRemoveMember(memberId) {
    try {
      await apiFetch(`/api/trips/${id}/members/${memberId}`, { method: 'DELETE' });
      setMembers((current) => current.filter((member) => member.id !== memberId));
      await refreshBalances();
    } catch (err) {
      setError(err.message);
    }
  }

  function openAddExpense() {
    setEditingExpense(null);
    setExpenseDialogOpen(true);
  }

  function openEditExpense(expense) {
    setEditingExpense(expense);
    setExpenseDialogOpen(true);
  }

  function handleExpenseSaved(expense, isEdit) {
    setExpenses((current) => {
      if (isEdit) {
        return current.map((item) => (item.id === expense.id ? expense : item));
      }
      return [expense, ...current];
    });
    refreshBalances();
  }

  function handleExpensesChanged(nextExpenses) {
    setExpenses(nextExpenses);
    refreshBalances();
  }

  if (loading) {
    return (
      <Box sx={{ display: 'flex', justifyContent: 'center', py: 8 }}>
        <CircularProgress />
      </Box>
    );
  }

  if (error && !trip) {
    return (
      <Container maxWidth="md" sx={{ py: 4 }}>
        <Alert severity="error" sx={{ mb: 2 }}>{error}</Alert>
        <Link component={RouterLink} to="/">
          Back to trips
        </Link>
      </Container>
    );
  }

  return (
    <Container maxWidth="md" sx={{ py: 4 }}>
      <Link component={RouterLink} to="/" sx={{ display: 'inline-block', mb: 2 }}>
        &larr; Back to trips
      </Link>

      <Box sx={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', mb: 3 }}>
        <Box sx={{ display: 'flex', alignItems: 'center', gap: 1 }}>
          <Typography variant="h4" component="h1">
            {trip.name}
          </Typography>
          <Chip label={trip.baseCurrency} size="small" />
        </Box>
        <Button variant="contained" onClick={openAddExpense}>
          Add expense
        </Button>
      </Box>

      {error && <Alert severity="error" sx={{ mb: 2 }}>{error}</Alert>}

      <Paper sx={{ p: 3, mb: 3 }}>
        <Typography variant="h6" gutterBottom>
          Who owes what
        </Typography>
        <BalanceSummary
          balances={balances}
          settlements={settlements}
          currency={trip.baseCurrency}
        />
      </Paper>

      <Paper sx={{ p: 3, mb: 3 }}>
        <Typography variant="h6" gutterBottom>
          Expenses
        </Typography>
        <ExpenseList
          tripId={id}
          currency={trip.baseCurrency}
          expenses={expenses}
          onChanged={handleExpensesChanged}
          onEdit={openEditExpense}
        />
      </Paper>

      <Paper sx={{ p: 3, mb: 3 }}>
        <Typography variant="h6" gutterBottom>
          Members
        </Typography>
        <List dense>
          {members.map((member) => (
            <ListItem
              key={member.id}
              secondaryAction={
                member.id !== user.id && member.id !== trip.createdByUserId ? (
                  <IconButton
                    edge="end"
                    aria-label={`Remove ${member.username}`}
                    onClick={() => handleRemoveMember(member.id)}
                  >
                    <DeleteOutlinedIcon />
                  </IconButton>
                ) : null
              }
            >
              <ListItemText
                primary={member.displayName}
                secondary={`@${member.username}${member.id === user.id ? ' (you)' : ''}${member.id === trip.createdByUserId ? ' (creator)' : ''}`}
              />
            </ListItem>
          ))}
        </List>

        <Box sx={{ mt: 2 }}>
          <Typography variant="subtitle2" gutterBottom>
            Add member by username
          </Typography>
          <AddMemberForm
            tripId={id}
            onAdded={handleMemberAdded}
            existingUsernames={members.map((member) => member.username)}
          />
        </Box>
      </Paper>

      <ExpenseFormDialog
        open={expenseDialogOpen}
        onClose={() => setExpenseDialogOpen(false)}
        tripId={id}
        members={members}
        currency={trip.baseCurrency}
        expense={editingExpense}
        onSaved={handleExpenseSaved}
      />
    </Container>
  );
}
