-- =============================================================================
-- SCAM DOJO - Verification Query (Run in Supabase SQL Editor after seed.sql)
-- =============================================================================

-- 1. Confirm RLS is enabled on all 7 tables
SELECT tablename, rowsecurity
FROM pg_tables
WHERE schemaname = 'public'
  AND tablename IN (
    'profiles',
    'scenarios',
    'turns',
    'choices',
    'game_sessions',
    'session_choices',
    'scam_reports'
  )
ORDER BY tablename;

-- 2. Confirm seeded row counts (Expected: 5 scenarios, 32 turns, 96 choices)
SELECT
  (SELECT count(*) FROM public.scenarios) AS scenarios_count,
  (SELECT count(*) FROM public.turns) AS turns_count,
  (SELECT count(*) FROM public.choices) AS choices_count;

-- 3. Confirm public_choices exposes ONLY id, turn_id, text (never is_trap/feedback/money_delta)
SELECT column_name
FROM information_schema.columns
WHERE table_schema = 'public'
  AND table_name = 'public_choices'
ORDER BY ordinal_position;

-- 4. Confirm anon & authenticated have zero privileges on public.choices
SELECT grantee, privilege_type
FROM information_schema.role_table_grants
WHERE table_schema = 'public'
  AND table_name = 'choices'
  AND grantee IN ('anon', 'authenticated');
