import { useMemo } from 'react';
import { Box, Typography } from '@mui/material';
import {
  Cell,
  Legend,
  Pie,
  PieChart,
  ResponsiveContainer,
  Tooltip,
} from 'recharts';
import { CATEGORY_COLORS } from '../constants/categories';
import { colors } from '../theme';
import { formatMoney } from '../utils/money';
import { buildSpendingSummary } from '../utils/spendingSummary';

function ChartTooltip({ active, payload, currency }) {
  if (!active || !payload?.length) {
    return null;
  }

  const item = payload[0].payload;

  return (
    <Box
      sx={{
        bgcolor: colors.white,
        border: `1px solid ${colors.lightPurple}`,
        borderRadius: 1,
        p: 1.5,
      }}
    >
      <Typography variant="body2" fontWeight={600}>
        {item.label}
      </Typography>
      <Typography variant="body2">
        {formatMoney(item.amount, currency)}
      </Typography>
    </Box>
  );
}

export default function SpendingSummary({ expenses, memberCount, currency }) {
  const summary = useMemo(
    () => buildSpendingSummary(expenses, memberCount),
    [expenses, memberCount],
  );

  if (summary.totalSpent === 0) {
    return (
      <Typography color="text.secondary">
        Add expenses to see trip spending breakdown.
      </Typography>
    );
  }

  return (
    <Box>
      <Typography variant="h6" sx={{ color: colors.purple, mb: 1 }}>
        Trip spending
      </Typography>
      <Typography variant="body1" sx={{ mb: 0.5 }}>
        Total spent: {formatMoney(summary.totalSpent, currency)}
        {summary.memberCount > 0 && (
          <Typography component="span" color="text.secondary">
            {' '}
            (avg {formatMoney(summary.averagePerPerson, currency)} per person)
          </Typography>
        )}
      </Typography>

      <Box sx={{ width: '100%', height: 320, mt: 2 }}>
        <ResponsiveContainer>
          <PieChart>
            <Pie
              data={summary.byCategory}
              dataKey="amount"
              nameKey="label"
              cx="50%"
              cy="50%"
              outerRadius={100}
              label={({ label, percent }) => `${label} ${(percent * 100).toFixed(0)}%`}
            >
              {summary.byCategory.map((entry) => (
                <Cell
                  key={entry.category}
                  fill={CATEGORY_COLORS[entry.category]}
                  stroke={colors.white}
                />
              ))}
            </Pie>
            <Tooltip content={<ChartTooltip currency={currency} />} />
            <Legend />
          </PieChart>
        </ResponsiveContainer>
      </Box>
    </Box>
  );
}
