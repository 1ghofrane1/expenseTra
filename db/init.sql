-- ══════════════════════════════════════════════
-- Expense Tracker – Database Initialization
-- This script runs automatically when the
-- PostgreSQL container starts for the first time.
-- ══════════════════════════════════════════════

-- Create the expenses table
CREATE TABLE IF NOT EXISTS expenses (
    id          VARCHAR(36) PRIMARY KEY,          -- UUID
    title       VARCHAR(255) NOT NULL,            -- What the expense was for
    amount      NUMERIC(12, 2) NOT NULL,          -- Dollar amount
    category    VARCHAR(100) DEFAULT 'Other',     -- Category label
    date        DATE NOT NULL,                    -- When the expense occurred
    notes       TEXT DEFAULT '',                  -- Optional description
    created_at  TIMESTAMP DEFAULT CURRENT_TIMESTAMP  -- When the record was created
);

-- Seed some sample data so the app isn't empty on first run
INSERT INTO expenses (id, title, amount, category, date, notes) VALUES
  ('a1b2c3d4-0001-4000-8000-000000000001', 'Grocery shopping',      45.50,  'Food',      '2025-12-01', 'Weekly groceries'),
  ('a1b2c3d4-0002-4000-8000-000000000002', 'Bus pass',              30.00,  'Transport', '2025-12-03', 'Monthly pass'),
  ('a1b2c3d4-0003-4000-8000-000000000003', 'Netflix subscription',  15.99,  'Bills',     '2025-12-05', ''),
  ('a1b2c3d4-0004-4000-8000-000000000004', 'New headphones',        79.99,  'Shopping',  '2025-12-07', 'Wireless Bluetooth'),
  ('a1b2c3d4-0005-4000-8000-000000000005', 'Coffee with friends',   12.00,  'Food',      '2025-12-10', 'Cafe downtown');
