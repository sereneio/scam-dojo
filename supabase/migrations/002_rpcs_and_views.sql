-- =============================================================================
-- SCAM DOJO - 002 Anti-Cheat Views and SECURITY DEFINER RPCs
-- =============================================================================

-- 1. PUBLIC_CHOICES VIEW (exposes ONLY id, turn_id, text - hides is_trap, money_delta, feedback)
CREATE OR REPLACE VIEW public.public_choices
WITH (security_barrier = true, security_invoker = false) AS
SELECT
  c.id,
  c.turn_id,
  c.text
FROM public.choices c;

REVOKE ALL ON public.public_choices FROM PUBLIC;
GRANT SELECT ON public.public_choices TO anon, authenticated;

-- 2. LEADERBOARD VIEW (top 20 players by best money saved & total XP)
CREATE OR REPLACE VIEW public.leaderboard
WITH (security_invoker = false) AS
WITH best_runs AS (
  SELECT
    gs.user_id,
    MAX(gs.money) AS best_money_saved
  FROM public.game_sessions gs
  WHERE gs.status = 'won'
  GROUP BY gs.user_id
)
SELECT
  p.id AS user_id,
  p.nickname,
  COALESCE(br.best_money_saved, 0) AS best_money_saved,
  p.total_xp,
  ROW_NUMBER() OVER (
    ORDER BY COALESCE(br.best_money_saved, 0) DESC, p.total_xp DESC, p.created_at ASC
  ) AS ranked
FROM public.profiles p
LEFT JOIN best_runs br ON br.user_id = p.id
WHERE p.total_xp > 0 OR br.best_money_saved IS NOT NULL
ORDER BY ranked ASC
LIMIT 20;

GRANT SELECT ON public.leaderboard TO anon, authenticated;

-- 3. HELPER: Ensure profile exists for authenticated user (internal only)
CREATE OR REPLACE FUNCTION public.ensure_profile_for_user(p_user_id uuid)
RETURNS public.profiles
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_profile public.profiles;
  v_default_nick text;
BEGIN
  SELECT * INTO v_profile FROM public.profiles WHERE id = p_user_id;
  IF FOUND THEN
    RETURN v_profile;
  END IF;

  v_default_nick := 'NINJA_' || UPPER(SUBSTRING(REPLACE(p_user_id::text, '-', '') FROM 1 FOR 5));
  INSERT INTO public.profiles (id, nickname, total_xp)
  VALUES (p_user_id, v_default_nick, 0)
  ON CONFLICT (id) DO NOTHING;

  SELECT * INTO v_profile FROM public.profiles WHERE id = p_user_id;
  RETURN v_profile;
END;
$$;

REVOKE ALL ON FUNCTION public.ensure_profile_for_user(uuid) FROM PUBLIC, anon, authenticated;

-- 3b. RPC: ensure_my_profile() - safe atomic profile initialization for current auth.uid()
CREATE OR REPLACE FUNCTION public.ensure_my_profile()
RETURNS public.profiles
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_uid uuid := auth.uid();
BEGIN
  IF v_uid IS NULL THEN
    RAISE EXCEPTION 'AUTHENTICATION_REQUIRED';
  END IF;
  RETURN public.ensure_profile_for_user(v_uid);
END;
$$;

REVOKE ALL ON FUNCTION public.ensure_my_profile() FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.ensure_my_profile() TO authenticated;

-- 4. RPC: update_nickname(p_nickname text) with profanity-light & format check
CREATE OR REPLACE FUNCTION public.update_nickname(p_nickname text)
RETURNS public.profiles
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_uid uuid := auth.uid();
  v_clean text := UPPER(TRIM(p_nickname));
  v_banned text[] := ARRAY['FUCK','SHIT','BITCH','ASS','DICK','CUNT','SCAMMER','ADMIN'];
  v_word text;
  v_profile public.profiles;
BEGIN
  IF v_uid IS NULL THEN
    RAISE EXCEPTION 'AUTHENTICATION_REQUIRED';
  END IF;

  IF char_length(v_clean) < 3 OR char_length(v_clean) > 12 OR v_clean !~ '^[A-Z0-9_]+$' THEN
    RAISE EXCEPTION 'INVALID_NICKNAME_FORMAT';
  END IF;

  FOREACH v_word IN ARRAY v_banned LOOP
    IF v_clean LIKE '%' || v_word || '%' THEN
      RAISE EXCEPTION 'NICKNAME_NOT_ALLOWED';
    END IF;
  END LOOP;

  PERFORM public.ensure_profile_for_user(v_uid);

  UPDATE public.profiles
  SET nickname = v_clean
  WHERE id = v_uid
  RETURNING * INTO v_profile;

  RETURN v_profile;
END;
$$;

REVOKE ALL ON FUNCTION public.update_nickname(text) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.update_nickname(text) TO authenticated;

-- 5. RPC: start_session(p_scenario_id uuid)
CREATE OR REPLACE FUNCTION public.start_session(p_scenario_id uuid)
RETURNS jsonb
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_uid uuid := auth.uid();
  v_scenario public.scenarios;
  v_prev_scenario_id uuid;
  v_prev_won boolean;
  v_first_turn public.turns;
  v_session public.game_sessions;
  v_choices jsonb;
BEGIN
  IF v_uid IS NULL THEN
    RAISE EXCEPTION 'AUTHENTICATION_REQUIRED';
  END IF;

  PERFORM public.ensure_profile_for_user(v_uid);

  SELECT * INTO v_scenario
  FROM public.scenarios
  WHERE id = p_scenario_id AND is_active = true;

  IF NOT FOUND THEN
    RAISE EXCEPTION 'SCENARIO_NOT_FOUND';
  END IF;

  -- Enforce sequential cartridge unlock on the server
  IF v_scenario.order_index > 1 THEN
    SELECT id INTO v_prev_scenario_id
    FROM public.scenarios
    WHERE order_index = v_scenario.order_index - 1 AND is_active = true
    LIMIT 1;

    IF v_prev_scenario_id IS NOT NULL THEN
      SELECT EXISTS (
        SELECT 1 FROM public.game_sessions
        WHERE user_id = v_uid
          AND scenario_id = v_prev_scenario_id
          AND status = 'won'
      ) INTO v_prev_won;

      IF NOT v_prev_won THEN
        RAISE EXCEPTION 'SCENARIO_LOCKED';
      END IF;
    END IF;
  END IF;

  -- Fetch first turn
  SELECT * INTO v_first_turn
  FROM public.turns
  WHERE scenario_id = p_scenario_id
  ORDER BY turn_order ASC
  LIMIT 1;

  IF NOT FOUND THEN
    RAISE EXCEPTION 'SCENARIO_HAS_NO_TURNS';
  END IF;

  -- Abandon any stale active session for this user/scenario so state stays clean
  UPDATE public.game_sessions
  SET status = 'lost', finished_at = now()
  WHERE user_id = v_uid AND status = 'active';

  INSERT INTO public.game_sessions (
    user_id,
    scenario_id,
    money,
    lives,
    pressure,
    xp,
    current_turn_id,
    status
  )
  VALUES (
    v_uid,
    p_scenario_id,
    50000,
    3,
    0,
    0,
    v_first_turn.id,
    'active'
  )
  RETURNING * INTO v_session;

  SELECT COALESCE(
    jsonb_agg(jsonb_build_object('id', c.id, 'turn_id', c.turn_id, 'text', c.text) ORDER BY c.id),
    '[]'::jsonb
  )
  INTO v_choices
  FROM public.choices c
  WHERE c.turn_id = v_first_turn.id;

  RETURN jsonb_build_object(
    'session', to_jsonb(v_session),
    'first_turn', jsonb_build_object(
      'id', v_first_turn.id,
      'scenario_id', v_first_turn.scenario_id,
      'turn_order', v_first_turn.turn_order,
      'scammer_message', v_first_turn.scammer_message,
      'is_final', v_first_turn.is_final,
      'choices', v_choices
    )
  );
END;
$$;

REVOKE ALL ON FUNCTION public.start_session(uuid) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.start_session(uuid) TO authenticated;

-- 6. RPC: submit_choice(p_session_id uuid, p_choice_id uuid)
CREATE OR REPLACE FUNCTION public.submit_choice(p_session_id uuid, p_choice_id uuid)
RETURNS jsonb
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_uid uuid := auth.uid();
  v_session public.game_sessions;
  v_current_turn public.turns;
  v_choice public.choices;
  v_last_choice_at timestamptz;
  v_new_money integer;
  v_new_lives integer;
  v_new_pressure integer;
  v_new_xp integer;
  v_next_turn public.turns;
  v_next_turn_json jsonb := NULL;
  v_next_choices jsonb := '[]'::jsonb;
  v_new_status text := 'active';
BEGIN
  IF v_uid IS NULL THEN
    RAISE EXCEPTION 'AUTHENTICATION_REQUIRED';
  END IF;

  -- Lock session row to prevent concurrent double-submit exploits
  SELECT * INTO v_session
  FROM public.game_sessions
  WHERE id = p_session_id
  FOR UPDATE;

  IF NOT FOUND THEN
    RAISE EXCEPTION 'SESSION_NOT_FOUND';
  END IF;

  IF v_session.user_id <> v_uid THEN
    RAISE EXCEPTION 'FORBIDDEN_SESSION';
  END IF;

  IF v_session.status <> 'active' THEN
    RAISE EXCEPTION 'SESSION_NOT_ACTIVE';
  END IF;

  -- Rate limit: reject if called more than once per 400ms per session
  SELECT created_at INTO v_last_choice_at
  FROM public.session_choices
  WHERE session_id = p_session_id
  ORDER BY created_at DESC
  LIMIT 1;

  IF v_last_choice_at IS NOT NULL AND (clock_timestamp() - v_last_choice_at) < interval '400 milliseconds' THEN
    RAISE EXCEPTION 'RATE_LIMIT_EXCEEDED';
  END IF;

  -- Verify current turn
  SELECT * INTO v_current_turn
  FROM public.turns
  WHERE id = v_session.current_turn_id;

  IF NOT FOUND THEN
    RAISE EXCEPTION 'CURRENT_TURN_NOT_FOUND';
  END IF;

  -- Verify choice belongs strictly to the session's current turn
  SELECT * INTO v_choice
  FROM public.choices
  WHERE id = p_choice_id AND turn_id = v_session.current_turn_id;

  IF NOT FOUND THEN
    RAISE EXCEPTION 'INVALID_CHOICE_FOR_TURN';
  END IF;

  -- Record choice for audit + rate limit
  INSERT INTO public.session_choices (session_id, turn_id, choice_id)
  VALUES (p_session_id, v_current_turn.id, v_choice.id);

  -- Compute server-authoritative deltas
  v_new_money := GREATEST(0, v_session.money + v_choice.money_delta);
  v_new_lives := GREATEST(0, v_session.lives - CASE WHEN v_choice.is_trap THEN 1 ELSE 0 END);
  v_new_pressure := LEAST(100, GREATEST(0, v_session.pressure + v_choice.pressure_delta));
  v_new_xp := GREATEST(0, v_session.xp + v_choice.xp_delta);

  -- Resolve next turn (branching next_turn_id or sequential turn_order)
  IF v_new_money > 0 AND v_new_lives > 0 AND NOT v_current_turn.is_final THEN
    IF v_choice.next_turn_id IS NOT NULL THEN
      SELECT * INTO v_next_turn
      FROM public.turns
      WHERE id = v_choice.next_turn_id AND scenario_id = v_session.scenario_id;
    END IF;

    IF v_next_turn.id IS NULL THEN
      SELECT * INTO v_next_turn
      FROM public.turns
      WHERE scenario_id = v_session.scenario_id AND turn_order > v_current_turn.turn_order
      ORDER BY turn_order ASC
      LIMIT 1;
    END IF;
  END IF;

  -- Determine session outcome
  IF v_new_money <= 0 OR v_new_lives <= 0 THEN
    v_new_status := 'lost';
  ELSIF v_current_turn.is_final OR v_next_turn.id IS NULL THEN
    v_new_status := 'won';
  ELSE
    v_new_status := 'active';
  END IF;

  UPDATE public.game_sessions
  SET
    money = v_new_money,
    lives = v_new_lives,
    pressure = v_new_pressure,
    xp = v_new_xp,
    current_turn_id = CASE WHEN v_new_status = 'active' THEN v_next_turn.id ELSE NULL END,
    status = v_new_status,
    finished_at = CASE WHEN v_new_status IN ('won', 'lost') THEN now() ELSE NULL END
  WHERE id = p_session_id;

  -- Award XP to profile on game completion
  IF v_new_status IN ('won', 'lost') AND v_new_xp > 0 THEN
    PERFORM public.ensure_profile_for_user(v_uid);
    UPDATE public.profiles
    SET total_xp = total_xp + v_new_xp
    WHERE id = v_uid;
  END IF;

  IF v_new_status = 'active' AND v_next_turn.id IS NOT NULL THEN
    SELECT COALESCE(
      jsonb_agg(jsonb_build_object('id', c.id, 'turn_id', c.turn_id, 'text', c.text) ORDER BY c.id),
      '[]'::jsonb
    )
    INTO v_next_choices
    FROM public.choices c
    WHERE c.turn_id = v_next_turn.id;

    v_next_turn_json := jsonb_build_object(
      'id', v_next_turn.id,
      'scenario_id', v_next_turn.scenario_id,
      'turn_order', v_next_turn.turn_order,
      'scammer_message', v_next_turn.scammer_message,
      'is_final', v_next_turn.is_final,
      'choices', v_next_choices
    );
  END IF;

  RETURN jsonb_build_object(
    'is_trap', v_choice.is_trap,
    'feedback', v_choice.feedback,
    'red_flag_tag', v_choice.red_flag_tag,
    'money_delta', v_choice.money_delta,
    'xp_delta', v_choice.xp_delta,
    'new_money', v_new_money,
    'new_lives', v_new_lives,
    'new_pressure', v_new_pressure,
    'new_xp', v_new_xp,
    'next_turn', v_next_turn_json,
    'status', v_new_status
  );
END;
$$;

REVOKE ALL ON FUNCTION public.submit_choice(uuid, uuid) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.submit_choice(uuid, uuid) TO authenticated;

-- 7. RPC: get_community_scam_reports() - Anonymised feed without exposing user_id
CREATE OR REPLACE FUNCTION public.get_community_scam_reports(p_limit integer DEFAULT 12)
RETURNS TABLE (
  id uuid,
  masked_message text,
  channel text,
  created_at timestamptz
)
LANGUAGE sql
SECURITY DEFINER
SET search_path = public
AS $$
  SELECT
    sr.id,
    regexp_replace(
      regexp_replace(sr.message, '\b[6-9]\d{9}\b', '+91-XXXXXX', 'g'),
      '\b[A-Za-z0-9.\-_]{2,}@[A-Za-z]{2,}\b',
      '***@upi',
      'g'
    ) AS masked_message,
    sr.channel,
    sr.created_at
  FROM public.scam_reports sr
  ORDER BY sr.created_at DESC
  LIMIT LEAST(GREATEST(p_limit, 1), 30);
$$;

REVOKE ALL ON FUNCTION public.get_community_scam_reports(integer) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.get_community_scam_reports(integer) TO anon, authenticated;
