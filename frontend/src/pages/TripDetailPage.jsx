import { useCallback, useEffect, useState } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import {
  Alert,
  Box,
  Button,
  Chip,
  CircularProgress,
  Container,
  Paper,
  Typography,
} from '@mui/material';
import ArrowBackIcon from '@mui/icons-material/ArrowBack';
import { apiFetch } from '../api/client';
import { useAuth } from '../context/AuthContext';
import ExpenseFormDialog from '../components/ExpenseFormDialog';
import ExpenseList from '../components/ExpenseList';
import MembersAndBalances from '../components/MembersAndBalances';
import SpendingSummary from '../components/SpendingSummary';
import { colors } from '../theme';

export default function TripDetailPage() {
  const { id } = useParams();
  const navigate = useNavigate();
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
        <CircularProgress sx={{ color: colors.yellow }} />
      </Box>
    );
  }

  if (error && !trip) {
    return (
      <Container maxWidth="lg" sx={{ py: 4 }}>
        <Alert severity="error" sx={{ mb: 2 }}>{error}</Alert>
        <Button
          variant="outlined"
          startIcon={<ArrowBackIcon />}
          onClick={() => navigate('/')}
          sx={{
            color: colors.white,
            borderColor: colors.lightPurple,
            '&:hover': { borderColor: colors.yellow, bgcolor: `${colors.yellow}22` },
          }}
        >
          Back to trips
        </Button>
      </Container>
    );
  }

  return (
    <Container maxWidth="lg" sx={{ py: 4 }}>
      <Button
        variant="outlined"
        startIcon={<ArrowBackIcon />}
        onClick={() => navigate('/')}
        sx={{
          mb: 2,
          color: colors.white,
          borderColor: colors.lightPurple,
          '&:hover': { borderColor: colors.yellow, bgcolor: `${colors.yellow}22` },
        }}
      >
        Back to trips
      </Button>

      <Box sx={{ display: 'flex', alignItems: 'center', gap: 1.5, mb: 3 }}>
        <Typography variant="h4" component="h1" sx={{ color: colors.white }}>
          {trip.name}
        </Typography>
        <Chip
          label={trip.baseCurrency}
          size="small"
          sx={{
            bgcolor: colors.yellow,
            color: colors.darkPurple,
          }}
        />
      </Box>

      {error && <Alert severity="error" sx={{ mb: 2 }}>{error}</Alert>}

      <Box
        sx={{
          display: 'flex',
          flexDirection: { xs: 'column', md: 'row' },
          gap: 3,
          alignItems: 'stretch',
        }}
      >
        <Paper
          elevation={3}
          sx={{
            flex: { md: '2 1 0' },
            p: 3,
            bgcolor: colors.white,
            border: `2px solid ${colors.lightPurple}`,
          }}
        >
          <Box
            sx={{
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'space-between',
              mb: 2,
              gap: 2,
              flexWrap: 'wrap',
            }}
          >
            <Typography variant="h6" sx={{ color: colors.purple }}>
              Expenses
            </Typography>
            <Button variant="contained" color="secondary" onClick={openAddExpense}>
              Add expense
            </Button>
          </Box>
          <ExpenseList
            tripId={id}
            baseCurrency={trip.baseCurrency}
            expenses={expenses}
            onChanged={handleExpensesChanged}
            onEdit={openEditExpense}
          />
        </Paper>

        <Paper
          elevation={3}
          sx={{
            flex: { md: '1 1 0' },
            p: 3,
            bgcolor: colors.lightPurple,
            border: `2px solid ${colors.purple}`,
          }}
        >
          <Typography variant="h6" sx={{ color: colors.purple, mb: 2 }}>
            Members & Balances
          </Typography>
          <MembersAndBalances
            tripId={id}
            members={members}
            balances={balances}
            settlements={settlements}
            currency={trip.baseCurrency}
            currentUserId={user.id}
            createdByUserId={trip.createdByUserId}
            onMemberAdded={handleMemberAdded}
          />
        </Paper>
      </Box>

      <Paper
        elevation={3}
        sx={{
          mt: 3,
          p: 3,
          bgcolor: colors.white,
          border: `2px solid ${colors.lightPurple}`,
        }}
      >
        <SpendingSummary
          expenses={expenses}
          memberCount={members.length}
          currency={trip.baseCurrency}
        />
      </Paper>

      <ExpenseFormDialog
        open={expenseDialogOpen}
        onClose={() => setExpenseDialogOpen(false)}
        tripId={id}
        members={members}
        baseCurrency={trip.baseCurrency}
        expense={editingExpense}
        onSaved={handleExpenseSaved}
      />
    </Container>
  );
}
