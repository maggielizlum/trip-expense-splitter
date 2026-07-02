-- Add expense categories (run once on existing databases)
ALTER TABLE expenses
  ADD COLUMN category ENUM('transportation', 'lodging', 'food', 'activity', 'other')
    NOT NULL DEFAULT 'other'
  AFTER exchange_rate;
