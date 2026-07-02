import { useCallback, useEffect, useState } from 'react';
import { Link as RouterLink } from 'react-router-dom';
import {
  Alert,
  Box,
  Button,
  Card,
  CardActionArea,
  CardContent,
  CircularProgress,
  Container,
  Stack,
  Typography,
} from '@mui/material';
import { apiFetch } from '../api/client';
import { useAuth } from '../context/AuthContext';
import TripFormDialog from '../components/TripFormDialog';

export default function DashboardPage() {
  const { user, logout } = useAuth();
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
          <Typography variant="h4" component="h1">
            Your trips
          </Typography>
          <Typography color="text.secondary">
            {user.displayName} (@{user.username})
          </Typography>
        </Box>
        <Stack direction="row" spacing={1}>
          <Button variant="contained" onClick={() => setDialogOpen(true)}>
            Create trip
          </Button>
          <Button variant="outlined" onClick={logout}>
            Log out
          </Button>
        </Stack>
      </Box>

      {loading && (
        <Box sx={{ display: 'flex', justifyContent: 'center', py: 6 }}>
          <CircularProgress />
        </Box>
      )}

      {!loading && error && <Alert severity="error">{error}</Alert>}

      {!loading && !error && trips.length === 0 && (
        <Alert severity="info">
          No trips yet. Create one to start tracking shared expenses.
        </Alert>
      )}

      {!loading && !error && trips.length > 0 && (
        <Stack spacing={2}>
          {trips.map((trip) => (
            <Card key={trip.id} variant="outlined">
              <CardActionArea component={RouterLink} to={`/trips/${trip.id}`}>
                <CardContent>
                  <Typography variant="h6">{trip.name}</Typography>
                  <Typography color="text.secondary" variant="body2">
                    Currency: {trip.baseCurrency}
                  </Typography>
                </CardContent>
              </CardActionArea>
            </Card>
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
