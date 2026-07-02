export const EXPENSE_CATEGORIES = [
  { value: 'transportation', label: 'Transportation' },
  { value: 'lodging', label: 'Lodging' },
  { value: 'food', label: 'Food' },
  { value: 'activity', label: 'Activity' },
  { value: 'other', label: 'Other' },
];

export const CATEGORY_COLORS = {
  transportation: '#5B2C8E',
  lodging: '#8E5BB5',
  food: '#F5C518',
  activity: '#3E1F61',
  other: '#D1C4E9',
};

export function getCategoryLabel(category) {
  return EXPENSE_CATEGORIES.find((item) => item.value === category)?.label ?? category;
}
