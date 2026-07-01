import { Button, Container, Paper, Typography } from '@mui/material';
import { useAuth } from '../context/AuthContext';

export default function DashboardPage() {
  const { user, logout } = useAuth();

  return (
    <Container maxWidth="md" sx={{ py: 6 }}>
      <Typography variant="h4" component="h1" gutterBottom>
        Trip Splitter
      </Typography>
      <Paper sx={{ p: 3 }}>
        <Typography gutterBottom>
          Welcome, {user.displayName} (@{user.username})
        </Typography>
        <Typography color="text.secondary" sx={{ mb: 2 }}>
          Your trips will appear here in Phase 2.
        </Typography>
        <Button variant="outlined" onClick={logout}>
          Log out
        </Button>
      </Paper>
    </Container>
  );
}
