import { useCallback, useEffect, useState } from 'react';
import { Link as RouterLink, useParams } from 'react-router-dom';
import {
  Alert,
  Box,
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
import DeleteOutlineIcon from '@mui/icons-material/DeleteOutlined';
import { apiFetch } from '../api/client';
import { useAuth } from '../context/AuthContext';
import AddMemberForm from '../components/AddMemberForm';

export default function TripDetailPage() {
  const { id } = useParams();
  const { user } = useAuth();
  const [trip, setTrip] = useState(null);
  const [members, setMembers] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const loadTrip = useCallback(async () => {
    setLoading(true);
    setError('');

    try {
      const data = await apiFetch(`/api/trips/${id}`);
      setTrip(data.trip);
      setMembers(data.members);
    } catch (err) {
      setError(err.message);
      setTrip(null);
      setMembers([]);
    } finally {
      setLoading(false);
    }
  }, [id]);

  useEffect(() => {
    loadTrip();
  }, [loadTrip]);

  function handleMemberAdded(member) {
    setMembers((current) => [...current, member].sort((a, b) => a.displayName.localeCompare(b.displayName)));
  }

  async function handleRemoveMember(memberId) {
    try {
      await apiFetch(`/api/trips/${id}/members/${memberId}`, { method: 'DELETE' });
      setMembers((current) => current.filter((member) => member.id !== memberId));
    } catch (err) {
      setError(err.message);
    }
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

      <Box sx={{ display: 'flex', alignItems: 'center', gap: 1, mb: 3 }}>
        <Typography variant="h4" component="h1">
          {trip.name}
        </Typography>
        <Chip label={trip.baseCurrency} size="small" />
      </Box>

      {error && <Alert severity="error" sx={{ mb: 2 }}>{error}</Alert>}

      <Paper sx={{ p: 3, mb: 3 }}>
        <Typography variant="h6" gutterBottom>
          Members
        </Typography>
        <List dense>
          {members.map((member) => (
            <ListItem
              key={member.id}
              secondaryAction={
                // check that this member isn't the creator of the trip
                member.id !== user.id && member.id !== trip.createdByUserId ? (
                  <IconButton
                    edge="end"
                    aria-label={`Remove ${member.username}`}
                    onClick={() => handleRemoveMember(member.id)}
                  >
                    <DeleteOutlineIcon />
                  </IconButton>
                ) : null
              }
            >
              <ListItemText
                primary={member.displayName}
                // in secondary text, indicate current user and creator of the trip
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

      <Paper sx={{ p: 3 }}>
        <Typography color="text.secondary">
          Expenses and balances will appear here in Phases 3 and 4.
        </Typography>
      </Paper>
    </Container>
  );
}
