import type {
  CommunityScamReport,
  Database,
  LeaderboardEntry,
  ScamChannel,
  StartSessionResponse,
  SubmitChoiceResponse,
} from './database.types';
import { localEngine } from './localEngine';
import { getSupabaseClient, isSupabaseConfigured } from './supabase';

export type ScenarioSummary = Database['public']['Tables']['scenarios']['Row'] & {
  unlocked: boolean;
  completed: boolean;
};

export interface PlayerProfile {
  id: string;
  nickname: string;
  total_xp: number;
  email: string | null;
  isAnonymous: boolean;
}

async function ensureSupabaseUser() {
  const supabase = getSupabaseClient();
  if (!supabase) return null;

  const { data: sessionData, error: sessionErr } = await supabase.auth.getSession();
  if (sessionErr) throw sessionErr;

  if (sessionData.session?.user) {
    return sessionData.session.user;
  }

  const { data: anonData, error: anonErr } = await supabase.auth.signInAnonymously();
  if (anonErr) throw anonErr;
  if (!anonData.user) {
    throw new Error('Could not initialize anonymous session.');
  }
  return anonData.user;
}

export const gameApi = {
  isCloudMode(): boolean {
    return isSupabaseConfigured;
  },

  async getOrInitProfile(): Promise<PlayerProfile> {
    if (!isSupabaseConfigured) {
      return localEngine.getProfile();
    }

    const supabase = getSupabaseClient()!;
    const user = await ensureSupabaseUser();
    if (!user) throw new Error('Authentication failed.');

    const { data: existing, error: fetchErr } = await supabase
      .from('profiles')
      .select('id, nickname, total_xp')
      .eq('id', user.id)
      .maybeSingle();

    if (fetchErr) throw fetchErr;

    if (existing) {
      return {
        id: existing.id,
        nickname: existing.nickname,
        total_xp: existing.total_xp,
        email: user.email ?? null,
        isAnonymous: user.is_anonymous ?? !user.email,
      };
    }

    const fallbackNick = `NINJA_${user.id.replace(/-/g, '').slice(0, 5).toUpperCase()}`;
    const { data: created, error: insertErr } = await supabase
      .from('profiles')
      .insert({ id: user.id, nickname: fallbackNick, total_xp: 0 })
      .select('id, nickname, total_xp')
      .single();

    if (insertErr) throw insertErr;

    return {
      id: created.id,
      nickname: created.nickname,
      total_xp: created.total_xp,
      email: user.email ?? null,
      isAnonymous: user.is_anonymous ?? !user.email,
    };
  },

  async updateNickname(nickname: string): Promise<PlayerProfile> {
    if (!isSupabaseConfigured) {
      return localEngine.updateNickname(nickname);
    }

    const supabase = getSupabaseClient()!;
    const user = await ensureSupabaseUser();
    if (!user) throw new Error('Authentication required.');

    const { data, error } = await supabase.rpc('update_nickname', {
      p_nickname: nickname,
    });
    if (error) {
      if (error.message.includes('INVALID_NICKNAME_FORMAT')) {
        throw new Error('Nickname must be 3-12 chars (A-Z, 0-9, _).');
      }
      if (error.message.includes('NICKNAME_NOT_ALLOWED')) {
        throw new Error('Please choose a clean ninja nickname.');
      }
      if (error.message.includes('duplicate') || error.code === '23505') {
        throw new Error('That nickname is already taken!');
      }
      throw error;
    }

    return {
      id: data.id,
      nickname: data.nickname,
      total_xp: data.total_xp,
      email: user.email ?? null,
      isAnonymous: user.is_anonymous ?? !user.email,
    };
  },

  async upgradeAccountEmail(email: string, password: string): Promise<PlayerProfile> {
    if (!isSupabaseConfigured) {
      return localEngine.upgradeEmail(email);
    }

    const supabase = getSupabaseClient()!;
    await ensureSupabaseUser();

    const { data, error } = await supabase.auth.updateUser({
      email: email.trim(),
      password,
    });
    if (error) throw error;

    const profile = await this.getOrInitProfile();
    return {
      ...profile,
      email: data.user?.email ?? email.trim(),
      isAnonymous: false,
    };
  },

  async getScenarios(lang: string = 'en'): Promise<ScenarioSummary[]> {
    if (!isSupabaseConfigured) {
      const wonIds = new Set(localEngine.getWonScenarioIds());
      const all = localEngine.getScenarios().filter((s) => s.lang === lang || lang === 'en');
      return all
        .slice()
        .sort((a, b) => a.order_index - b.order_index)
        .map((s, idx, arr) => {
          const prev = idx > 0 ? arr[idx - 1] : null;
          const unlocked = s.order_index === 1 || (prev ? wonIds.has(prev.id) : true);
          return {
            id: s.id,
            slug: s.slug,
            title: s.title,
            description: s.description,
            difficulty: s.difficulty,
            scam_type: s.scam_type,
            sprite_key: s.sprite_key,
            order_index: s.order_index,
            lang: s.lang,
            is_active: s.is_active,
            unlocked,
            completed: wonIds.has(s.id),
          };
        });
    }

    const supabase = getSupabaseClient()!;
    const user = await ensureSupabaseUser();

    const [{ data: scenarios, error: scenErr }, { data: wonRows, error: wonErr }] =
      await Promise.all([
        supabase
          .from('scenarios')
          .select('*')
          .eq('is_active', true)
          .eq('lang', lang)
          .order('order_index', { ascending: true }),
        user
          ? supabase
              .from('game_sessions')
              .select('scenario_id')
              .eq('user_id', user.id)
              .eq('status', 'won')
          : Promise.resolve({ data: [], error: null }),
      ]);

    if (scenErr) throw scenErr;
    if (wonErr) throw wonErr;

    const wonIds = new Set((wonRows ?? []).map((r) => r.scenario_id));

    return (scenarios ?? []).map((s, idx, arr) => {
      const prev = idx > 0 ? arr[idx - 1] : null;
      const unlocked = s.order_index === 1 || (prev ? wonIds.has(prev.id) : true);
      return {
        ...s,
        unlocked,
        completed: wonIds.has(s.id),
      };
    });
  },

  async startSession(scenarioId: string): Promise<StartSessionResponse> {
    if (!isSupabaseConfigured) {
      return localEngine.startSession(scenarioId);
    }

    const supabase = getSupabaseClient()!;
    await ensureSupabaseUser();

    const { data, error } = await supabase.rpc('start_session', {
      p_scenario_id: scenarioId,
    });
    if (error) throw error;
    return data as unknown as StartSessionResponse;
  },

  async submitChoice(sessionId: string, choiceId: string): Promise<SubmitChoiceResponse> {
    if (!isSupabaseConfigured) {
      return localEngine.submitChoice(sessionId, choiceId);
    }

    const supabase = getSupabaseClient()!;
    const { data, error } = await supabase.rpc('submit_choice', {
      p_session_id: sessionId,
      p_choice_id: choiceId,
    });
    if (error) throw error;
    return data as unknown as SubmitChoiceResponse;
  },

  async getLeaderboard(): Promise<LeaderboardEntry[]> {
    if (!isSupabaseConfigured) {
      return localEngine.getLeaderboard();
    }

    const supabase = getSupabaseClient()!;
    const { data, error } = await supabase
      .from('leaderboard')
      .select('user_id, nickname, best_money_saved, total_xp, ranked')
      .order('ranked', { ascending: true })
      .limit(20);

    if (error) throw error;
    return data ?? [];
  },

  async getCommunityReports(): Promise<CommunityScamReport[]> {
    if (!isSupabaseConfigured) {
      return localEngine.getCommunityReports();
    }

    const supabase = getSupabaseClient()!;
    const { data, error } = await supabase.rpc('get_community_scam_reports', {
      p_limit: 12,
    });
    if (error) throw error;
    return (data ?? []) as CommunityScamReport[];
  },

  async submitScamReport(message: string, channel: ScamChannel): Promise<void> {
    if (!isSupabaseConfigured) {
      localEngine.submitScamReport(message, channel);
      return;
    }

    const supabase = getSupabaseClient()!;
    const user = await ensureSupabaseUser();
    if (!user) throw new Error('Authentication required.');

    const { error } = await supabase.from('scam_reports').insert({
      user_id: user.id,
      message: message.trim(),
      channel,
    });
    if (error) throw error;
  },
};
