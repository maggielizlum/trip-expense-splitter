import { useCallback, useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  Alert,
  Box,
  Button,
  Chip,
  CircularProgress,
  Container,
  Paper,
  Stack,
  Typography,
} from '@mui/material';
import { apiFetch } from '../api/client';
import { useAuth } from '../context/AuthContext';
import TripFormDialog from '../components/TripFormDialog';
import { colors } from '../theme';

export default function DashboardPage() {
  const { user, logout } = useAuth();
  const navigate = useNavigate();
  const [trips, setTrips] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [dialogOpen, setDialogOpen] = useState(false);

  const loadTrips = useCallback(async () => {
    setLoading(true);
    setError('');

    try {
      const data = await apiFetch('/api/trips');
      setTrips(data.trips);
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadTrips();
  }, [loadTrips]);

  function handleTripCreated(trip) {
    setTrips((current) => [trip, ...current]);
  }

  return (
    <Container maxWidth="md" sx={{ py: 4 }}>
      <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', mb: 3 }}>
        <Box>
          <Typography variant="h4" component="h1" sx={{ color: colors.white }}>
            Your trips
          </Typography>
          <Typography sx={{ color: colors.lightPurple }}>
            {user.displayName} (@{user.username})
          </Typography>
        </Box>
        <Stack direction="row" spacing={1}>
          <Button variant="contained" color="secondary" onClick={() => setDialogOpen(true)}>
            Create trip
          </Button>
          <Button
            variant="outlined"
            onClick={logout}
            sx={{
              color: colors.white,
              borderColor: colors.lightPurple,
              '&:hover': { borderColor: colors.yellow, bgcolor: `${colors.yellow}22` },
            }}
          >
            Log out
          </Button>
        </Stack>
      </Box>

      {loading && (
        <Box sx={{ display: 'flex', justifyContent: 'center', py: 6 }}>
          <CircularProgress sx={{ color: colors.yellow }} />
        </Box>
      )}

      {!loading && error && <Alert severity="error">{error}</Alert>}

      {!loading && !error && trips.length === 0 && (
        <Paper sx={{ p: 3, bgcolor: colors.lightPurple, border: `2px solid ${colors.purple}` }}>
          <Typography color="text.primary">
            No trips yet. Create one to start tracking shared expenses.
          </Typography>
        </Paper>
      )}

      {!loading && !error && trips.length > 0 && (
        <Stack spacing={2}>
          {trips.map((trip) => (
            <Paper
              key={trip.id}
              elevation={2}
              sx={{
                p: 2.5,
                bgcolor: colors.white,
                border: `2px solid ${colors.lightPurple}`,
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'space-between',
                gap: 2,
                flexWrap: 'wrap',
              }}
            >
              <Box>
                <Box sx={{ display: 'flex', alignItems: 'center', gap: 1, mb: 0.5 }}>
                  <Typography variant="h6" sx={{ color: colors.purple }}>
                    {trip.name}
                  </Typography>
                  <Chip
                    label={trip.baseCurrency}
                    size="small"
                    sx={{ bgcolor: colors.yellow, color: colors.darkPurple, fontWeight: 600 }}
                  />
                </Box>
                <Typography variant="body2" color="text.secondary">
                  Click to view expenses and balances
                </Typography>
              </Box>
              <Button
                variant="contained"
                color="primary"
                onClick={() => navigate(`/trips/${trip.id}`)}
              >
                Open trip
              </Button>
            </Paper>
          ))}
        </Stack>
      )}

      <TripFormDialog
        open={dialogOpen}
        onClose={() => setDialogOpen(false)}
        onCreated={handleTripCreated}
      />
    </Container>
  );
}
