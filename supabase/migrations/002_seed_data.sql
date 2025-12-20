-- ============================================
-- TaxWhisper - Seed Data
-- UK Tax Deadlines and Sample Expenses
-- ============================================

-- ============================================
-- SEED: UK Tax Deadlines 2024-2025
-- ============================================

-- Self Assessment Deadline (Personal Tax)
INSERT INTO deadlines (title, due_date, profile_type, description, hmrc_reference) VALUES
(
    'Self Assessment Tax Return (Online)',
    '2025-01-31',
    'personal',
    'Deadline for submitting your online Self Assessment tax return and paying any tax owed for the 2023-24 tax year.',
    'SA100'
);

-- Self Assessment Paper Deadline
INSERT INTO deadlines (title, due_date, profile_type, description, hmrc_reference) VALUES
(
    'Self Assessment Tax Return (Paper)',
    '2024-10-31',
    'personal',
    'Deadline for submitting your paper Self Assessment tax return for the 2023-24 tax year.',
    'SA100'
);

-- VAT Quarterly Deadline (Business)
INSERT INTO deadlines (title, due_date, profile_type, description, hmrc_reference) VALUES
(
    'VAT Return Q1 2025',
    '2025-05-07',
    'business',
    'Quarterly VAT return deadline. Submit and pay VAT for January-March 2025 quarter.',
    'VAT100'
);

-- Corporation Tax Payment Deadline
INSERT INTO deadlines (title, due_date, profile_type, description, hmrc_reference) VALUES
(
    'Corporation Tax Payment',
    '2025-04-01',
    'business',
    'Corporation Tax payment deadline for companies with financial year ending 30 June 2024. Payment due 9 months and 1 day after accounting period ends.',
    'CT600'
);

-- Company Accounts Filing
INSERT INTO deadlines (title, due_date, profile_type, description, hmrc_reference) VALUES
(
    'Companies House Annual Accounts',
    '2025-03-31',
    'business',
    'Annual accounts filing deadline for Companies House. Must be filed within 9 months of your accounting reference date.',
    'AA01'
);

-- PAYE Deadline
INSERT INTO deadlines (title, due_date, profile_type, description, hmrc_reference) VALUES
(
    'PAYE Monthly Payment',
    '2025-02-22',
    'business',
    'Monthly PAYE payment deadline if paying electronically. Pay PAYE tax and National Insurance for January 2025.',
    'PAYE'
);

-- ============================================
-- SEED: HMRC Knowledge Base (RAG Data)
-- ============================================

-- Note: In production, embeddings would be generated via Vertex AI
-- These entries are for testing without embeddings initially

INSERT INTO hmrc_knowledge (content, hmrc_manual_ref, category, applicable_to) VALUES
(
    'According to BIM47000, travel expenses are generally deductible if the journey is made wholly and exclusively for business purposes. This includes travel to temporary workplaces, but NOT travel from home to a permanent workplace (commuting).',
    'BIM47000',
    'travel_expenses',
    ARRAY['personal', 'business']
);

INSERT INTO hmrc_knowledge (content, hmrc_manual_ref, category, applicable_to) VALUES
(
    'Under BIM45000, office equipment and supplies used wholly for business are deductible. For items with mixed personal and business use, you can only claim the business proportion. Keep records showing how you calculated the business percentage.',
    'BIM45000',
    'office_equipment',
    ARRAY['personal', 'business']
);

INSERT INTO hmrc_knowledge (content, hmrc_manual_ref, category, applicable_to) VALUES
(
    'According to BIM37000, if you work from home, you can claim a proportion of household costs including heating, electricity, council tax, and mortgage interest/rent. HMRC allows a simplified flat rate of £6 per week without needing to keep detailed records.',
    'BIM37000',
    'home_office',
    ARRAY['personal', 'business']
);

INSERT INTO hmrc_knowledge (content, hmrc_manual_ref, category, applicable_to) VALUES
(
    'Per CTM04000, Corporation Tax is charged on the profits of UK limited companies at rates of 19% (small profits under £50,000), 25% (profits over £250,000), or a marginal rate between these thresholds. The financial year runs from 1 April to 31 March.',
    'CTM04000',
    'corporation_tax',
    ARRAY['business']
);

INSERT INTO hmrc_knowledge (content, hmrc_manual_ref, category, applicable_to) VALUES
(
    'According to HS222, Capital Gains Tax is payable on profits from selling assets like shares, property (not your main home), and valuable items over £6,000. The annual exempt amount for 2024-25 is £3,000. CGT rates are 10%/20% for most assets, 18%/24% for residential property.',
    'HS222',
    'capital_gains',
    ARRAY['personal']
);

INSERT INTO hmrc_knowledge (content, hmrc_manual_ref, category, applicable_to) VALUES
(
    'Per VATTOS9000, the VAT registration threshold is £90,000 (from April 2024). You must register for VAT if your taxable turnover exceeds this in any rolling 12-month period. Late registration can result in penalties.',
    'VATTOS9000',
    'vat_registration',
    ARRAY['business']
);

INSERT INTO hmrc_knowledge (content, hmrc_manual_ref, category, applicable_to) VALUES
(
    'According to EIM21611, employer pension contributions are not treated as taxable income for employees. Personal pension contributions receive tax relief at your marginal rate - basic rate relief is given automatically, higher rate taxpayers claim additional relief through Self Assessment.',
    'EIM21611',
    'pensions',
    ARRAY['personal', 'business']
);

-- ============================================
-- SEED: Sample Expenses for Demo User
-- Note: These will need a valid user_id and profile_id
-- Run after creating a test user account
-- ============================================

-- Sample expense template (run after user setup):
/*
-- First, get the user_id and create a profile:
-- INSERT INTO profiles (user_id, type) VALUES ('your-user-uuid', 'business');

-- Then insert expenses with the profile_id:
INSERT INTO expenses (user_id, profile_id, amount, category, date, description, tax_deductible_status) VALUES
('user-uuid', 'profile-uuid', 49.99, 'Office Supplies', '2024-12-01', 'Printer ink cartridges', true),
('user-uuid', 'profile-uuid', 120.00, 'Software', '2024-12-05', 'Annual accounting software subscription', true),
('user-uuid', 'profile-uuid', 85.50, 'Travel', '2024-12-10', 'Train ticket to client meeting in Manchester', true),
('user-uuid', 'profile-uuid', 250.00, 'Equipment', '2024-12-15', 'External monitor for home office', true),
('user-uuid', 'profile-uuid', 35.00, 'Meals', '2024-12-18', 'Lunch during client entertainment - not deductible', false);
*/
