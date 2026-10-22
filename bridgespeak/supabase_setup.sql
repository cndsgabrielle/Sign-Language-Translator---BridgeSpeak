-- ====================================================================
-- BridgeSpeak Supabase Database Setup
-- Run this in your Supabase Project -> SQL Editor -> New Query -> Run
-- ====================================================================

-- 1. Create the translations table for user history
CREATE TABLE IF NOT EXISTS public.translations (
    id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
    user_id UUID REFERENCES auth.users(id) ON DELETE CASCADE NOT NULL,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT timezone('utc'::text, now()) NOT NULL,
    mode TEXT NOT NULL CHECK (mode IN ('video', 'letter')),
    sign TEXT NOT NULL,
    english_sign TEXT,
    category TEXT NOT NULL,
    confidence NUMERIC DEFAULT 0
);

-- 2. Create index on user_id and created_at for fast history queries
CREATE INDEX IF NOT EXISTS idx_translations_user_created 
    ON public.translations(user_id, created_at DESC);

-- 3. Enable Row Level Security (RLS)
ALTER TABLE public.translations ENABLE ROW LEVEL SECURITY;

-- 4. Set up RLS Policies so each user can ONLY access their own translations
DROP POLICY IF EXISTS "Users can view their own translations" ON public.translations;
CREATE POLICY "Users can view their own translations"
    ON public.translations
    FOR SELECT
    USING (auth.uid() = user_id);

DROP POLICY IF EXISTS "Users can insert their own translations" ON public.translations;
CREATE POLICY "Users can insert their own translations"
    ON public.translations
    FOR INSERT
    WITH CHECK (auth.uid() = user_id);

DROP POLICY IF EXISTS "Users can delete their own translations" ON public.translations;
CREATE POLICY "Users can delete their own translations"
    ON public.translations
    FOR DELETE
    USING (auth.uid() = user_id);

-- 5. Optional: Allow users to update their user profile metadata
-- Supabase Auth automatically handles user signups and profiles!
