import { useEffect } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import type { ScamChannel } from '../lib/database.types';
import { gameApi } from '../lib/gameApi';
import { getSupabaseClient, isSupabaseConfigured } from '../lib/supabase';

export const QUERY_KEYS = {
  profile: ['profile'] as const,
  scenarios: (lang: string) => ['scenarios', lang] as const,
  leaderboard: ['leaderboard'] as const,
  reports: ['community-reports'] as const,
};

export function usePlayerProfile() {
  return useQuery({
    queryKey: QUERY_KEYS.profile,
    queryFn: () => gameApi.getOrInitProfile(),
    staleTime: 60_000,
    retry: 1,
  });
}

export function useScenarios(lang: string = 'en') {
  return useQuery({
    queryKey: QUERY_KEYS.scenarios(lang),
    queryFn: () => gameApi.getScenarios(lang),
    staleTime: 15_000,
    retry: 1,
  });
}

export function useLeaderboard() {
  const queryClient = useQueryClient();

  useEffect(() => {
    if (!isSupabaseConfigured) return;
    const supabase = getSupabaseClient();
    if (!supabase) return;

    const channel = supabase
      .channel('scam-dojo-leaderboard-live')
      .on(
        'postgres_changes',
        { event: '*', schema: 'public', table: 'game_sessions' },
        () => {
          queryClient.invalidateQueries({ queryKey: QUERY_KEYS.leaderboard });
        },
      )
      .on(
        'postgres_changes',
        { event: '*', schema: 'public', table: 'profiles' },
        () => {
          queryClient.invalidateQueries({ queryKey: QUERY_KEYS.leaderboard });
        },
      )
      .subscribe();

    return () => {
      supabase.removeChannel(channel);
    };
  }, [queryClient]);

  return useQuery({
    queryKey: QUERY_KEYS.leaderboard,
    queryFn: () => gameApi.getLeaderboard(),
    staleTime: 10_000,
    retry: 1,
  });
}

export function useCommunityReports() {
  return useQuery({
    queryKey: QUERY_KEYS.reports,
    queryFn: () => gameApi.getCommunityReports(),
    staleTime: 20_000,
    retry: 1,
  });
}

export function useUpdateNickname() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (nickname: string) => gameApi.updateNickname(nickname),
    onSuccess: (updated) => {
      queryClient.setQueryData(QUERY_KEYS.profile, updated);
      queryClient.invalidateQueries({ queryKey: QUERY_KEYS.leaderboard });
    },
  });
}

export function useUpgradeEmail() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: ({ email, password }: { email: string; password: string }) =>
      gameApi.upgradeAccountEmail(email, password),
    onSuccess: (updated) => {
      queryClient.setQueryData(QUERY_KEYS.profile, updated);
    },
  });
}

export function useSubmitScamReport() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: ({ message, channel }: { message: string; channel: ScamChannel }) =>
      gameApi.submitScamReport(message, channel),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: QUERY_KEYS.reports });
    },
  });
}
