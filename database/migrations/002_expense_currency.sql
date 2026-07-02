-- Add multi-currency support to expenses (run once on existing databases)
ALTER TABLE expenses
  ADD COLUMN currency CHAR(3) NOT NULL DEFAULT 'USD' AFTER amount,
  ADD COLUMN amount_in_base DECIMAL(10, 2) NOT NULL DEFAULT 0 AFTER currency,
  ADD COLUMN exchange_rate DECIMAL(12, 6) NOT NULL DEFAULT 1.000000 AFTER amount_in_base;

UPDATE expenses e
JOIN trips t ON t.id = e.trip_id
SET
  e.currency = t.base_currency,
  e.amount_in_base = e.amount,
  e.exchange_rate = 1.000000;
