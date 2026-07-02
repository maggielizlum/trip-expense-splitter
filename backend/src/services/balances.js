function roundMoney(amount) {
  return Math.round(amount * 100) / 100;
}

/**
 * Equal split: each member owes an equal share of every expense.
 * Net balance = total paid - total owed (positive means others owe them).
 */
export function calculateBalances(members, expenses) {
  if (members.length === 0) {
    return [];
  }

  const paidTotals = new Map(members.map((member) => [member.id, 0]));
  const owedTotals = new Map(members.map((member) => [member.id, 0]));
  const memberCount = members.length;

  for (const expense of expenses) {
    const amount = Number(expense.amount);
    const payerId = expense.paidByUserId ?? expense.paid_by_user_id;
    paidTotals.set(payerId, roundMoney((paidTotals.get(payerId) ?? 0) + amount));

    const share = amount / memberCount;
    for (const member of members) {
      owedTotals.set(member.id, roundMoney((owedTotals.get(member.id) ?? 0) + share));
    }
  }

  return members.map((member) => ({
    userId: member.id,
    displayName: member.displayName ?? member.display_name,
    username: member.username,
    net: roundMoney((paidTotals.get(member.id) ?? 0) - (owedTotals.get(member.id) ?? 0)),
  }));
}

/**
 * Greedy settlement: match largest creditor with largest debtor to minimize payments.
 */
export function suggestSettlements(balances) {
  const epsilon = 0.005;

  const creditors = balances
    .filter((balance) => balance.net > epsilon)
    .map((balance) => ({
      userId: balance.userId,
      displayName: balance.displayName,
      amount: balance.net,
    }))
    .sort((a, b) => b.amount - a.amount);

  const debtors = balances
    .filter((balance) => balance.net < -epsilon)
    .map((balance) => ({
      userId: balance.userId,
      displayName: balance.displayName,
      amount: -balance.net,
    }))
    .sort((a, b) => b.amount - a.amount);

  const settlements = [];
  let creditorIndex = 0;
  let debtorIndex = 0;

  while (creditorIndex < creditors.length && debtorIndex < debtors.length) {
    const creditor = creditors[creditorIndex];
    const debtor = debtors[debtorIndex];
    const transferAmount = roundMoney(Math.min(creditor.amount, debtor.amount));

    if (transferAmount > epsilon) {
      settlements.push({
        fromUserId: debtor.userId,
        fromName: debtor.displayName,
        toUserId: creditor.userId,
        toName: creditor.displayName,
        amount: transferAmount,
      });
    }

    creditor.amount = roundMoney(creditor.amount - transferAmount);
    debtor.amount = roundMoney(debtor.amount - transferAmount);

    if (creditor.amount <= epsilon) {
      creditorIndex += 1;
    }
    if (debtor.amount <= epsilon) {
      debtorIndex += 1;
    }
  }

  return settlements;
}
