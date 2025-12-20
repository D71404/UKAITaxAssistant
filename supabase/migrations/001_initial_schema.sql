-- ============================================
-- TaxWhisper - Initial Database Schema
-- UK Voice Accountant with Personal & Business Tax
-- ============================================

-- Enable required extensions
CREATE EXTENSION IF NOT EXISTS "uuid-ossp";
CREATE EXTENSION IF NOT EXISTS "vector";

-- ============================================
-- TABLE 1: profiles
-- Stores user profile information (Personal vs Business)
-- ============================================
CREATE TABLE IF NOT EXISTS profiles (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    user_id UUID REFERENCES auth.users(id) ON DELETE CASCADE NOT NULL,
    type TEXT NOT NULL CHECK (type IN ('personal', 'business')),
    business_name TEXT,
    created_at TIMESTAMPTZ DEFAULT NOW(),
    updated_at TIMESTAMPTZ DEFAULT NOW(),
    
    -- Ensure one profile per user per type
    UNIQUE(user_id, type)
);

-- RLS for profiles
ALTER TABLE profiles ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Users can view own profiles"
    ON profiles FOR SELECT
    USING (auth.uid() = user_id);

CREATE POLICY "Users can insert own profiles"
    ON profiles FOR INSERT
    WITH CHECK (auth.uid() = user_id);

CREATE POLICY "Users can update own profiles"
    ON profiles FOR UPDATE
    USING (auth.uid() = user_id)
    WITH CHECK (auth.uid() = user_id);

CREATE POLICY "Users can delete own profiles"
    ON profiles FOR DELETE
    USING (auth.uid() = user_id);

-- ============================================
-- TABLE 2: expenses
-- Tracks user expenses for tax calculations
-- ============================================
CREATE TABLE IF NOT EXISTS expenses (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    user_id UUID REFERENCES auth.users(id) ON DELETE CASCADE NOT NULL,
    profile_id UUID REFERENCES profiles(id) ON DELETE CASCADE NOT NULL,
    amount NUMERIC(12, 2) NOT NULL CHECK (amount >= 0),
    category TEXT NOT NULL,
    date DATE NOT NULL DEFAULT CURRENT_DATE,
    description TEXT,
    tax_deductible_status BOOLEAN DEFAULT false,
    receipt_url TEXT,
    created_at TIMESTAMPTZ DEFAULT NOW(),
    updated_at TIMESTAMPTZ DEFAULT NOW()
);

-- RLS for expenses
ALTER TABLE expenses ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Users can view own expenses"
    ON expenses FOR SELECT
    USING (auth.uid() = user_id);

CREATE POLICY "Users can insert own expenses"
    ON expenses FOR INSERT
    WITH CHECK (auth.uid() = user_id);

CREATE POLICY "Users can update own expenses"
    ON expenses FOR UPDATE
    USING (auth.uid() = user_id)
    WITH CHECK (auth.uid() = user_id);

CREATE POLICY "Users can delete own expenses"
    ON expenses FOR DELETE
    USING (auth.uid() = user_id);

-- Index for faster expense queries
CREATE INDEX idx_expenses_user_date ON expenses(user_id, date DESC);
CREATE INDEX idx_expenses_profile ON expenses(profile_id);

-- ============================================
-- TABLE 3: deadlines
-- UK Tax filing deadlines (global reference data)
-- ============================================
CREATE TABLE IF NOT EXISTS deadlines (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    title TEXT NOT NULL,
    due_date DATE NOT NULL,
    profile_type TEXT NOT NULL CHECK (profile_type IN ('personal', 'business', 'both')),
    description TEXT,
    hmrc_reference TEXT,
    is_recurring BOOLEAN DEFAULT true,
    created_at TIMESTAMPTZ DEFAULT NOW()
);

-- RLS for deadlines (read-only for all users including anonymous)
ALTER TABLE deadlines ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Authenticated users can view deadlines"
    ON deadlines FOR SELECT
    TO authenticated
    USING (true);

CREATE POLICY "Anonymous users can view deadlines"
    ON deadlines FOR SELECT
    TO anon
    USING (true);

-- ============================================
-- TABLE 4: hmrc_knowledge
-- RAG knowledge base for HMRC tax rules
-- ============================================
CREATE TABLE IF NOT EXISTS hmrc_knowledge (
    id BIGSERIAL PRIMARY KEY,
    content TEXT NOT NULL,
    embedding VECTOR(768),
    source_document TEXT,
    hmrc_manual_ref TEXT,
    category TEXT,
    applicable_to TEXT[] DEFAULT ARRAY['personal', 'business'],
    created_at TIMESTAMPTZ DEFAULT NOW(),
    updated_at TIMESTAMPTZ DEFAULT NOW()
);

-- RLS for hmrc_knowledge (read-only for all authenticated users)
ALTER TABLE hmrc_knowledge ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Authenticated users can view knowledge"
    ON hmrc_knowledge FOR SELECT
    TO authenticated
    USING (true);

-- Index for vector similarity search
CREATE INDEX idx_hmrc_knowledge_embedding ON hmrc_knowledge 
    USING ivfflat (embedding vector_cosine_ops)
    WITH (lists = 100);

-- ============================================
-- TABLE 5: chat_history (optional)
-- Stores conversation history for context
-- ============================================
CREATE TABLE IF NOT EXISTS chat_history (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    user_id UUID REFERENCES auth.users(id) ON DELETE CASCADE NOT NULL,
    profile_id UUID REFERENCES profiles(id) ON DELETE CASCADE,
    role TEXT NOT NULL CHECK (role IN ('user', 'assistant')),
    content TEXT NOT NULL,
    created_at TIMESTAMPTZ DEFAULT NOW()
);

ALTER TABLE chat_history ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Users can view own chat history"
    ON chat_history FOR SELECT
    USING (auth.uid() = user_id);

CREATE POLICY "Users can insert own chat messages"
    ON chat_history FOR INSERT
    WITH CHECK (auth.uid() = user_id);

-- Index for faster chat history queries
CREATE INDEX idx_chat_history_user ON chat_history(user_id, created_at DESC);

-- ============================================
-- FUNCTION: match_hmrc_documents
-- Vector similarity search for RAG
-- ============================================
CREATE OR REPLACE FUNCTION match_hmrc_documents(
    query_embedding VECTOR(768),
    match_count INT DEFAULT 5,
    match_threshold FLOAT DEFAULT 0.7
)
RETURNS TABLE (
    id BIGINT,
    content TEXT,
    hmrc_manual_ref TEXT,
    similarity FLOAT
)
LANGUAGE plpgsql
AS $$
BEGIN
    RETURN QUERY
    SELECT
        hmrc_knowledge.id,
        hmrc_knowledge.content,
        hmrc_knowledge.hmrc_manual_ref,
        1 - (hmrc_knowledge.embedding <=> query_embedding) AS similarity
    FROM hmrc_knowledge
    WHERE 1 - (hmrc_knowledge.embedding <=> query_embedding) > match_threshold
    ORDER BY hmrc_knowledge.embedding <=> query_embedding
    LIMIT match_count;
END;
$$;

-- ============================================
-- FUNCTION: update_updated_at
-- Auto-update timestamp trigger
-- ============================================
CREATE OR REPLACE FUNCTION update_updated_at()
RETURNS TRIGGER AS $$
BEGIN
    NEW.updated_at = NOW();
    RETURN NEW;
END;
$$ LANGUAGE plpgsql;

-- Apply triggers
CREATE TRIGGER update_profiles_updated_at
    BEFORE UPDATE ON profiles
    FOR EACH ROW EXECUTE FUNCTION update_updated_at();

CREATE TRIGGER update_expenses_updated_at
    BEFORE UPDATE ON expenses
    FOR EACH ROW EXECUTE FUNCTION update_updated_at();

CREATE TRIGGER update_hmrc_knowledge_updated_at
    BEFORE UPDATE ON hmrc_knowledge
    FOR EACH ROW EXECUTE FUNCTION update_updated_at();
