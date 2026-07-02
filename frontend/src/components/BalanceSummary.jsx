import {
  Box,
  List,
  ListItem,
  ListItemText,
  Typography,
} from '@mui/material';
import { formatMoney } from '../utils/money';

export default function BalanceSummary({ balances, settlements, currency }) {
  const hasExpenses = balances.some((balance) => balance.net !== 0);

  if (!hasExpenses) {
    return (
      <Typography color="text.secondary">
        Add expenses to see who owes what.
      </Typography>
    );
  }

  return (
    <Box>
      <Typography variant="subtitle1" gutterBottom>
        Net balances
      </Typography>
      <List dense disablePadding sx={{ mb: 2 }}>
        {balances.map((balance) => (
          <ListItem key={balance.userId} disableGutters>
            <ListItemText
              primary={balance.displayName}
              secondary={`@${balance.username}`}
            />
            <Typography
              color={balance.net > 0 ? 'success.main' : balance.net < 0 ? 'error.main' : 'text.secondary'}
              sx={{ fontWeight: 500 }}
            >
              {balance.net > 0 ? '+' : ''}
              {formatMoney(balance.net, currency)}
            </Typography>
          </ListItem>
        ))}
      </List>

      {settlements.length > 0 && (
        <Box>
          <Typography variant="subtitle1" gutterBottom>
            To settle up
          </Typography>
          <List dense disablePadding>
            {settlements.map((settlement) => (
              <ListItem key={`${settlement.fromUserId}-${settlement.toUserId}-${settlement.amount}`} disableGutters>
                <ListItemText
                  primary={`${settlement.fromName} pays ${settlement.toName}`}
                  secondary={formatMoney(settlement.amount, currency)}
                />
              </ListItem>
            ))}
          </List>
        </Box>
      )}
    </Box>
  );
}
