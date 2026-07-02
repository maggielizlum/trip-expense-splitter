import { EXPENSE_CATEGORIES, getCategoryLabel } from '../constants/categories';

function roundMoney(amount) {
  return Math.round(amount * 100) / 100;
}

export function buildSpendingSummary(expenses, memberCount) {
  const totalSpent = roundMoney(
    expenses.reduce((sum, expense) => sum + expense.amountInBase, 0),
  );

  const averagePerPerson = memberCount > 0
    ? roundMoney(totalSpent / memberCount)
    : 0;

  const byCategory = EXPENSE_CATEGORIES.map(({ value }) => {
    const amount = roundMoney(
      expenses
        .filter((expense) => (expense.category ?? 'other') === value)
        .reduce((sum, expense) => sum + expense.amountInBase, 0),
    );

    return {
      category: value,
      label: getCategoryLabel(value),
      amount,
    };
  }).filter((item) => item.amount > 0);

  return {
    totalSpent,
    averagePerPerson,
    memberCount,
    byCategory,
  };
}
