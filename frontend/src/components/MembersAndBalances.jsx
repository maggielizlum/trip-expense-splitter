import {
  Box,
  Divider,
  List,
  ListItem,
  ListItemText,
  Typography,
} from '@mui/material';
import { formatMoney } from '../utils/money';
import AddMemberForm from './AddMemberForm';
import { colors } from '../theme';

export default function MembersAndBalances({
  tripId,
  members,
  balances,
  settlements,
  currency,
  currentUserId,
  createdByUserId,
  onMemberAdded,
}) {
  const balanceByUserId = new Map(balances.map((balance) => [balance.userId, balance.net]));
  const hasExpenseActivity = balances.some((balance) => balance.net !== 0);

  return (
    <Box>
        <Typography variant="subtitle2" color="text.secondary" gutterBottom>
          Trip members (balances in {currency})
        </Typography>
      <List dense disablePadding sx={{ mb: 2 }}>
        {members.map((member) => {
          const net = balanceByUserId.get(member.id) ?? 0;
          const labels = [
            member.id === currentUserId ? 'you' : null,
            member.id === createdByUserId ? 'creator' : null,
          ].filter(Boolean);

          return (
            <ListItem
              key={member.id}
              disableGutters
              sx={{
                py: 1,
                borderBottom: `1px solid ${colors.purple}22`,
              }}
            >
              <ListItemText
                primary={member.displayName}
                secondary={`@${member.username}${labels.length ? ` (${labels.join(', ')})` : ''}`}
              />
              {hasExpenseActivity && (
                <Typography
                  sx={{
                    fontWeight: 600,
                    color: net > 0 ? 'secondary.dark' : net < 0 ? 'primary.dark' : 'text.secondary',
                    whiteSpace: 'nowrap',
                    ml: 1,
                  }}
                >
                  {net > 0 ? '+' : ''}
                  {formatMoney(net, currency)}
                </Typography>
              )}
            </ListItem>
          );
        })}
      </List>

      {hasExpenseActivity && settlements.length > 0 && (
        <Box sx={{ mb: 2 }}>
          <Typography variant="subtitle2" color="text.secondary" gutterBottom>
            To settle up
          </Typography>
          <List dense disablePadding>
            {settlements.map((settlement) => (
              <ListItem
                key={`${settlement.fromUserId}-${settlement.toUserId}-${settlement.amount}`}
                disableGutters
                sx={{ py: 0.75 }}
              >
                <ListItemText
                  primary={`${settlement.fromName} → ${settlement.toName}`}
                  secondary={formatMoney(settlement.amount, currency)}
                  primaryTypographyProps={{ variant: 'body2', fontWeight: 500 }}
                />
              </ListItem>
            ))}
          </List>
        </Box>
      )}

      {!hasExpenseActivity && (
        <Typography variant="body2" color="text.secondary" sx={{ mb: 2 }}>
          Add expenses to see balances and settlements.
        </Typography>
      )}

      <Divider sx={{ my: 2, borderColor: `${colors.purple}33` }} />

      <Typography variant="subtitle2" color="text.secondary" gutterBottom>
        Add member
      </Typography>
      <AddMemberForm
        tripId={tripId}
        onAdded={onMemberAdded}
        existingUsernames={members.map((member) => member.username)}
      />
    </Box>
  );
}
