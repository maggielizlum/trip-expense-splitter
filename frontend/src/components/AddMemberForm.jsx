import { useState } from 'react';
import { Alert, Box, Button, TextField } from '@mui/material';
import { apiFetch } from '../api/client';

export default function AddMemberForm({ tripId, onAdded, existingUsernames }) {
  const [username, setUsername] = useState('');
  const [error, setError] = useState('');
  const [submitting, setSubmitting] = useState(false);

  async function handleSubmit(event) {
    event.preventDefault();
    setError('');

    const trimmed = username.trim();
    if (existingUsernames.includes(trimmed)) {
      setError('That user is already on this trip');
      return;
    }

    setSubmitting(true);

    try {
      const data = await apiFetch(`/api/trips/${tripId}/members`, {
        method: 'POST',
        body: JSON.stringify({ username: trimmed }),
      });
      setUsername('');
      onAdded(data.member);
    } catch (err) {
      setError(err.message);
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <Box component="form" onSubmit={handleSubmit} sx={{ display: 'flex', flexDirection: 'column', gap: 1 }}>
      {error && <Alert severity="error">{error}</Alert>}
      <Box sx={{ display: 'flex', gap: 1 }}>
        <TextField
          label="Username"
          value={username}
          onChange={(e) => setUsername(e.target.value)}
          required
          size="small"
          fullWidth
          placeholder="friend_username"
        />
        <Button type="submit" variant="contained" disabled={submitting}>
          Add
        </Button>
      </Box>
    </Box>
  );
}
