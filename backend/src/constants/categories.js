export const EXPENSE_CATEGORIES = [
  'transportation',
  'lodging',
  'food',
  'activity',
  'other',
];

const CATEGORY_SET = new Set(EXPENSE_CATEGORIES);

export const CATEGORY_LABELS = {
  transportation: 'Transportation',
  lodging: 'Lodging',
  food: 'Food',
  activity: 'Activity',
  other: 'Other',
};

export function parseCategory(value) {
  const category = String(value ?? '').trim().toLowerCase();
  if (!CATEGORY_SET.has(category)) {
    return null;
  }
  return category;
}

export function getCategoryLabel(category) {
  return CATEGORY_LABELS[category] ?? category;
}
