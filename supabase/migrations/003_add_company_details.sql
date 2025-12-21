-- ============================================
-- TaxWhisper - Add Company Details to Profiles
-- Migration to store company information from Companies House
-- ============================================

-- Add new columns to profiles table for company details
ALTER TABLE profiles ADD COLUMN IF NOT EXISTS company_number TEXT;
ALTER TABLE profiles ADD COLUMN IF NOT EXISTS registered_address TEXT;
ALTER TABLE profiles ADD COLUMN IF NOT EXISTS incorporation_date DATE;
ALTER TABLE profiles ADD COLUMN IF NOT EXISTS sic_codes TEXT[];
ALTER TABLE profiles ADD COLUMN IF NOT EXISTS primary_sic_code TEXT;
ALTER TABLE profiles ADD COLUMN IF NOT EXISTS accounts_next_due DATE;
ALTER TABLE profiles ADD COLUMN IF NOT EXISTS confirmation_statement_next_due DATE;
ALTER TABLE profiles ADD COLUMN IF NOT EXISTS company_status TEXT;

-- Add VAT and PAYE related columns
ALTER TABLE profiles ADD COLUMN IF NOT EXISTS is_vat_registered BOOLEAN DEFAULT false;
ALTER TABLE profiles ADD COLUMN IF NOT EXISTS vat_stagger_group TEXT;
ALTER TABLE profiles ADD COLUMN IF NOT EXISTS has_paye BOOLEAN DEFAULT false;

-- Add index for company number lookups
CREATE INDEX IF NOT EXISTS idx_profiles_company_number ON profiles(company_number);

-- Comment on new columns
COMMENT ON COLUMN profiles.company_number IS 'Companies House registration number';
COMMENT ON COLUMN profiles.registered_address IS 'Registered office address from Companies House';
COMMENT ON COLUMN profiles.incorporation_date IS 'Date of incorporation from Companies House';
COMMENT ON COLUMN profiles.sic_codes IS 'Array of SIC codes from Companies House';
COMMENT ON COLUMN profiles.primary_sic_code IS 'Primary SIC code (first in array)';
COMMENT ON COLUMN profiles.accounts_next_due IS 'Next accounts filing deadline';
COMMENT ON COLUMN profiles.confirmation_statement_next_due IS 'Next confirmation statement deadline';
COMMENT ON COLUMN profiles.company_status IS 'Company status (active, dissolved, etc.)';
COMMENT ON COLUMN profiles.is_vat_registered IS 'Whether company is VAT registered';
COMMENT ON COLUMN profiles.vat_stagger_group IS 'VAT stagger group (group1, group2, group3)';
COMMENT ON COLUMN profiles.has_paye IS 'Whether company has PAYE employees';
