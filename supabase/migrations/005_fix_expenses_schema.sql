-- ============================================
-- TaxWhisper - Fix Expenses Table Schema
-- Migration to align database with deployed Edge Functions
-- ============================================

-- Step 1: Add merchant_name column (used by process-expense function)
ALTER TABLE expenses ADD COLUMN IF NOT EXISTS merchant_name TEXT;

-- Step 2: Rename columns to match Edge Function expectations
-- amount → amount_gross
ALTER TABLE expenses RENAME COLUMN amount TO amount_gross;

-- date → expense_date
ALTER TABLE expenses RENAME COLUMN date TO expense_date;

-- tax_deductible_status → is_deductible
ALTER TABLE expenses RENAME COLUMN tax_deductible_status TO is_deductible;

-- Step 3: Update indexes to use new column names
DROP INDEX IF EXISTS idx_expenses_user_date;
CREATE INDEX idx_expenses_user_date ON expenses(user_id, expense_date DESC);

-- Step 4: Add comment for clarity
COMMENT ON COLUMN expenses.amount_gross IS 'Gross expense amount before any deductions';
COMMENT ON COLUMN expenses.expense_date IS 'Date when the expense occurred';
COMMENT ON COLUMN expenses.is_deductible IS 'Whether this expense is tax deductible';
COMMENT ON COLUMN expenses.merchant_name IS 'Name of merchant/vendor';

-- Verify the schema
-- Run this after migration to confirm:
-- SELECT column_name, data_type, is_nullable 
-- FROM information_schema.columns 
-- WHERE table_name = 'expenses' 
-- ORDER BY ordinal_position;
