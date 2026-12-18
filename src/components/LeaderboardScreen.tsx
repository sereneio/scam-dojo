import React, { useEffect, useState } from 'react';
import { ArrowLeft, RefreshCw, Trophy } from 'lucide-react';
import { useLeaderboard, useUpdateNickname } from '../hooks/useScamDojo';
import type { PlayerProfile } from '../lib/gameApi';
import { soundEngine } from '../lib/soundEngine';
import { ConnectionLostScreen, PixelLoadingScreen } from './GameStatusScreens';
import { PixelBox, PixelButton } from './PixelBox';

interface LeaderboardScreenProps {
  profile: PlayerProfile | undefined;
  isCloudMode: boolean;
  onBack: () => void;
}

export const LeaderboardScreen: React.FC<LeaderboardScreenProps> = ({
  profile,
  isCloudMode,
  onBack,
}) => {
  const { data: entries, isLoading, error, refetch, isFetching } = useLeaderboard();
  const updateNickname = useUpdateNickname();

  const [nickInput, setNickInput] = useState(profile?.nickname ?? '');
  const [nickSaved, setNickSaved] = useState(false);

  useEffect(() => {
    if (profile?.nickname && !nickInput) {
      setNickInput(profile.nickname);
    }
  }, [profile?.nickname, nickInput]);

  if (isLoading) {
    return <PixelLoadingScreen message="LOADING HALL OF NINJAS..." />;
  }

  if (error) {
    return (
      <ConnectionLostScreen
        errorMessage={(error as Error).message}
        onRetry={() => void refetch()}
        onBackHome={onBack}
      />
    );
  }

  const handleSaveNick = async (e: React.FormEvent) => {
    e.preventDefault();
    soundEngine.play('click');
    setNickSaved(false);
    try {
      await updateNickname.mutateAsync(nickInput);
      soundEngine.play('unlock');
      setNickSaved(true);
      window.setTimeout(() => setNickSaved(false), 2500);
    } catch {
      // surfaced via updateNickname.error
    }
  };

  return (
    <div className="max-w-4xl mx-auto px-3 py-5 sm:py-8 space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <PixelButton
          variant="ghost"
          size="sm"
          onClick={() => {
            soundEngine.play('click');
            onBack();
          }}
        >
          <ArrowLeft className="w-4 h-4" aria-hidden="true" />
          <span>BACK</span>
        </PixelButton>

        <div className="flex items-center gap-2">
          <Trophy className="w-5 h-5 text-[#ffd23f]" aria-hidden="true" />
          <h1 className="font-pixel text-sm sm:text-lg text-[#ffd23f]">
            TOP 20 LEADERBOARD
          </h1>
        </div>

        <PixelButton
          variant="primary"
          size="sm"
          disabled={isFetching}
          onClick={() => {
            soundEngine.play('click');
            void refetch();
          }}
        >
          <RefreshCw className={`w-4 h-4 ${isFetching ? 'animate-spin' : ''}`} aria-hidden="true" />
          <span>REFRESH</span>
        </PixelButton>
      </div>

      {/* Nickname Editor */}
      <PixelBox variant="panel" className="p-4 sm:p-5">
        <form
          onSubmit={(e) => void handleSaveNick(e)}
          className="flex flex-col sm:flex-row sm:items-end gap-3"
        >
          <div className="flex-1">
            <label
              htmlFor="dojo-nickname"
              className="block font-pixel text-[10px] text-[#29d0ff] mb-2"
            >
              YOUR ARCADE CALLSIGN (3–12 CHARS: A–Z, 0–9, _)
            </label>
            <input
              id="dojo-nickname"
              type="text"
              minLength={3}
              maxLength={12}
              value={nickInput}
              onChange={(e) => setNickInput(e.target.value.toUpperCase())}
              placeholder="NINJA_99"
              className="w-full bg-[#0f0e1a] border-4 border-black px-3 py-2.5 font-pixel text-xs sm:text-sm text-[#ffd23f] uppercase"
            />
          </div>
          <PixelButton
            type="submit"
            variant="safe"
            disabled={updateNickname.isPending}
          >
            {updateNickname.isPending ? 'SAVING...' : 'SET CALLSIGN'}
          </PixelButton>
        </form>

        {updateNickname.error && (
          <p className="mt-2 font-chat text-lg text-[#ff3b3b]">
            {(updateNickname.error as Error).message}
          </p>
        )}
        {nickSaved && (
          <p className="mt-2 font-chat text-lg text-[#3ddc84]">
            Callsign updated on the board!
          </p>
        )}
      </PixelBox>

      {/* Top 20 Board Table */}
      <PixelBox variant="dark" className="p-4 sm:p-5 space-y-3">
        <div className="flex items-center justify-between text-base font-chat text-[#a6a2c4] border-b-2 border-black pb-2">
          <span>
            {isCloudMode
              ? 'Live Supabase Realtime Rankings'
              : 'Local Arcade Rankings (Connect Supabase for Global Realtime)'}
          </span>
          <span className="tabular-nums">{entries?.length ?? 0} Players</span>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="font-pixel text-[10px] text-[#29d0ff] border-b-4 border-black">
                <th className="py-2.5 px-2">RANK</th>
                <th className="py-2.5 px-2">CALLSIGN</th>
                <th className="py-2.5 px-2 text-right">BEST SAVED</th>
                <th className="py-2.5 px-2 text-right">TOTAL XP</th>
              </tr>
            </thead>
            <tbody className="font-chat text-xl sm:text-2xl">
              {(!entries || entries.length === 0) && (
                <tr>
                  <td colSpan={4} className="py-6 text-center text-[#a6a2c4]">
                    No completed runs yet. Clear Cartridge #1 to claim #1!
                  </td>
                </tr>
              )}
              {entries?.map((row) => {
                const isMe = profile && row.user_id === profile.id;
                const rankColor =
                  row.ranked === 1
                    ? 'text-[#ffd23f]'
                    : row.ranked === 2
                      ? 'text-[#f4f1de]'
                      : row.ranked === 3
                        ? 'text-[#ff9f1c]'
                        : 'text-[#a6a2c4]';

                return (
                  <tr
                    key={`${row.user_id}-${row.ranked}`}
                    className={`border-b-2 border-black ${
                      isMe ? 'bg-[#0f2b3d]' : 'hover:bg-[#1d1b3a]/60'
                    }`}
                  >
                    <td className={`py-2.5 px-2 font-pixel text-xs tabular-nums ${rankColor}`}>
                      #{String(row.ranked).padStart(2, '0')}
                    </td>
                    <td className="py-2.5 px-2 font-pixel text-[11px] sm:text-xs text-[#f4f1de]">
                      {row.nickname}
                      {isMe && (
                        <span className="ml-2 text-[#29d0ff] font-chat text-lg">
                          (YOU)
                        </span>
                      )}
                    </td>
                    <td className="py-2.5 px-2 text-right text-[#3ddc84] tabular-nums">
                      ₹{Number(row.best_money_saved).toLocaleString('en-IN')}
                    </td>
                    <td className="py-2.5 px-2 text-right text-[#ffd23f] tabular-nums">
                      {Number(row.total_xp).toLocaleString('en-IN')} XP
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </PixelBox>
    </div>
  );
};
