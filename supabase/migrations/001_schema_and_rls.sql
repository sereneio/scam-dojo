-- =============================================================================
-- SCAM DOJO - 001 Schema, Constraints, Indexes, and Strict RLS Policies
-- =============================================================================

CREATE EXTENSION IF NOT EXISTS "pgcrypto";

-- 1. PROFILES
CREATE TABLE IF NOT EXISTS public.profiles (
  id uuid PRIMARY KEY REFERENCES auth.users(id) ON DELETE CASCADE,
  nickname text UNIQUE NOT NULL CHECK (char_length(nickname) BETWEEN 3 AND 12 AND nickname ~ '^[A-Za-z0-9_]+$'),
  total_xp integer NOT NULL DEFAULT 0 CHECK (total_xp >= 0),
  created_at timestamptz NOT NULL DEFAULT now()
);

-- 2. SCENARIOS
CREATE TABLE IF NOT EXISTS public.scenarios (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  slug text UNIQUE NOT NULL,
  title text NOT NULL,
  description text NOT NULL,
  difficulty integer NOT NULL CHECK (difficulty BETWEEN 1 AND 3),
  scam_type text NOT NULL,
  sprite_key text NOT NULL CHECK (sprite_key IN ('banker', 'cop', 'recruiter', 'lottery', 'upi')),
  order_index integer NOT NULL UNIQUE,
  lang text NOT NULL DEFAULT 'en',
  is_active boolean NOT NULL DEFAULT true
);

-- 3. TURNS
CREATE TABLE IF NOT EXISTS public.turns (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  scenario_id uuid NOT NULL REFERENCES public.scenarios(id) ON DELETE CASCADE,
  turn_order integer NOT NULL CHECK (turn_order >= 1),
  scammer_message text NOT NULL,
  is_final boolean NOT NULL DEFAULT false,
  UNIQUE (scenario_id, turn_order)
);

-- 4. CHOICES (SENSITIVE: contains is_trap, money_delta, feedback - NEVER exposed directly to clients)
CREATE TABLE IF NOT EXISTS public.choices (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  turn_id uuid NOT NULL REFERENCES public.turns(id) ON DELETE CASCADE,
  text text NOT NULL,
  is_trap boolean NOT NULL,
  money_delta integer NOT NULL DEFAULT 0,
  xp_delta integer NOT NULL DEFAULT 0,
  pressure_delta integer NOT NULL DEFAULT 0,
  feedback text NOT NULL,
  red_flag_tag text NOT NULL CHECK (
    red_flag_tag IN (
      'urgency',
      'fake_authority',
      'fear',
      'greed',
      'secrecy',
      'otp_request',
      'suspicious_link'
    )
  ),
  next_turn_id uuid NULL REFERENCES public.turns(id) ON DELETE SET NULL
);

-- 5. GAME SESSIONS
CREATE TABLE IF NOT EXISTS public.game_sessions (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  scenario_id uuid NOT NULL REFERENCES public.scenarios(id) ON DELETE CASCADE,
  money integer NOT NULL DEFAULT 50000 CHECK (money >= 0),
  lives integer NOT NULL DEFAULT 3 CHECK (lives BETWEEN 0 AND 3),
  pressure integer NOT NULL DEFAULT 0 CHECK (pressure BETWEEN 0 AND 100),
  xp integer NOT NULL DEFAULT 0 CHECK (xp >= 0),
  current_turn_id uuid NULL REFERENCES public.turns(id) ON DELETE SET NULL,
  status text NOT NULL DEFAULT 'active' CHECK (status IN ('active', 'won', 'lost')),
  started_at timestamptz NOT NULL DEFAULT now(),
  finished_at timestamptz NULL
);

-- 6. SESSION CHOICES (audit log + 400ms rate limiting source)
CREATE TABLE IF NOT EXISTS public.session_choices (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  session_id uuid NOT NULL REFERENCES public.game_sessions(id) ON DELETE CASCADE,
  turn_id uuid NOT NULL REFERENCES public.turns(id) ON DELETE CASCADE,
  choice_id uuid NOT NULL REFERENCES public.choices(id) ON DELETE CASCADE,
  created_at timestamptz NOT NULL DEFAULT now()
);

-- 7. SCAM REPORTS
CREATE TABLE IF NOT EXISTS public.scam_reports (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  message text NOT NULL CHECK (char_length(message) BETWEEN 10 AND 600),
  channel text NOT NULL CHECK (channel IN ('WhatsApp', 'SMS', 'Phone Call', 'UPI App', 'Telegram/Job Portal', 'Email')),
  created_at timestamptz NOT NULL DEFAULT now(),
  status text NOT NULL DEFAULT 'pending' CHECK (status IN ('pending', 'reviewed', 'published'))
);

-- Indexes for snappy RPC & leaderboard queries
CREATE INDEX IF NOT EXISTS idx_turns_scenario_order ON public.turns (scenario_id, turn_order);
CREATE INDEX IF NOT EXISTS idx_choices_turn ON public.choices (turn_id);
CREATE INDEX IF NOT EXISTS idx_sessions_user_status ON public.game_sessions (user_id, status);
CREATE INDEX IF NOT EXISTS idx_sessions_leaderboard ON public.game_sessions (status, money DESC) WHERE status = 'won';
CREATE INDEX IF NOT EXISTS idx_session_choices_rate_limit ON public.session_choices (session_id, created_at DESC);
CREATE INDEX IF NOT EXISTS idx_scam_reports_created ON public.scam_reports (created_at DESC);

-- =============================================================================
-- ROW LEVEL SECURITY (RLS)
-- =============================================================================

ALTER TABLE public.profiles ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.scenarios ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.turns ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.choices ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.game_sessions ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.session_choices ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.scam_reports ENABLE ROW LEVEL SECURITY;

-- Profiles: everyone can read nicknames & XP for leaderboard; users can update ONLY their own nickname
CREATE POLICY "profiles_select_all"
  ON public.profiles FOR SELECT
  USING (true);

CREATE POLICY "profiles_insert_own"
  ON public.profiles FOR INSERT
  TO authenticated
  WITH CHECK (auth.uid() = id);

CREATE POLICY "profiles_update_own"
  ON public.profiles FOR UPDATE
  TO authenticated
  USING (auth.uid() = id)
  WITH CHECK (auth.uid() = id);

-- Prevent direct XP tampering from client updates: only nickname column is updatable by authenticated role
REVOKE UPDATE ON public.profiles FROM anon, authenticated;
GRANT UPDATE (nickname) ON public.profiles TO authenticated;

-- Scenarios & Turns: readable by all active game clients
CREATE POLICY "scenarios_select_active"
  ON public.scenarios FOR SELECT
  USING (is_active = true);

CREATE POLICY "turns_select_all"
  ON public.turns FOR SELECT
  USING (true);

-- Choices: ZERO direct client access! No SELECT/INSERT/UPDATE/DELETE policies for anon/authenticated.
REVOKE ALL ON public.choices FROM anon, authenticated;

-- Game Sessions: users can read ONLY their own rows; inserts/updates happen strictly inside SECURITY DEFINER RPCs
CREATE POLICY "game_sessions_select_own"
  ON public.game_sessions FOR SELECT
  TO authenticated
  USING (auth.uid() = user_id);

REVOKE INSERT, UPDATE, DELETE ON public.game_sessions FROM anon, authenticated;

-- Session Choices: users can read ONLY their own session choice history; inserts strictly via RPC
CREATE POLICY "session_choices_select_own"
  ON public.session_choices FOR SELECT
  TO authenticated
  USING (
    EXISTS (
      SELECT 1 FROM public.game_sessions gs
      WHERE gs.id = session_choices.session_id
        AND gs.user_id = auth.uid()
    )
  );

REVOKE INSERT, UPDATE, DELETE ON public.session_choices FROM anon, authenticated;

-- Scam Reports: authenticated users can insert their own reports and read ONLY their own rows
CREATE POLICY "scam_reports_insert_own"
  ON public.scam_reports FOR INSERT
  TO authenticated
  WITH CHECK (auth.uid() = user_id);

CREATE POLICY "scam_reports_select_own"
  ON public.scam_reports FOR SELECT
  TO authenticated
  USING (auth.uid() = user_id);

-- Enable Realtime on game_sessions & profiles so leaderboard updates live
DO $$
BEGIN
  ALTER PUBLICATION supabase_realtime ADD TABLE public.game_sessions;
EXCEPTION WHEN duplicate_object THEN NULL;
END $$;

DO $$
BEGIN
  ALTER PUBLICATION supabase_realtime ADD TABLE public.profiles;
EXCEPTION WHEN duplicate_object THEN NULL;
END $$;
