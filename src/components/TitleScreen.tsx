import React from 'react';
import { motion } from 'framer-motion';
import { Volume2, VolumeX, Shield, Trophy, AlertTriangle, HelpCircle, Settings, UserCheck } from 'lucide-react';
import { useSettings } from '../context/SettingsContext';
import type { PlayerProfile } from '../lib/gameApi';
import { soundEngine } from '../lib/soundEngine';
import { PixelBox, PixelButton } from './PixelBox';
import { PixelSprite } from './PixelSprites';

interface TitleScreenProps {
  profile: PlayerProfile | undefined;
  isCloudMode: boolean;
  onStart: () => void;
  onOpenLeaderboard: () => void;
  onOpenReport: () => void;
  onOpenHowToPlay: () => void;
  onOpenSettings: () => void;
  onOpenUpgrade: () => void;
}

export const TitleScreen: React.FC<TitleScreenProps> = ({
  profile,
  isCloudMode,
  onStart,
  onOpenLeaderboard,
  onOpenReport,
  onOpenHowToPlay,
  onOpenSettings,
  onOpenUpgrade,
}) => {
  const { muted, toggleMute, reducedMotion } = useSettings();

  const handleClick = (fn: () => void) => {
    soundEngine.play('click');
    fn();
  };

  return (
    <div className="min-h-[calc(100vh-32px)] flex flex-col items-center justify-center px-3 py-6 sm:py-10">
      <motion.div
        initial={reducedMotion ? false : { opacity: 0, y: 12 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.24, ease: [0.16, 1, 0.3, 1] }}
        className="w-full max-w-3xl space-y-6"
      >
        {/* Top Arcade Utility Bar */}
        <div className="flex flex-wrap items-center justify-between gap-3 px-1">
          <div className="font-chat text-lg sm:text-xl text-[#a6a2c4] flex items-center gap-2">
            <Shield className="w-5 h-5 text-[#29d0ff]" aria-hidden="true" />
            <span>
              {profile ? (
                <>
                  NINJA: <strong className="text-[#ffd23f]">{profile.nickname}</strong> ·{' '}
                  <span className="tabular-nums text-[#3ddc84]">{profile.total_xp} XP</span>
                </>
              ) : (
                'CYBER DEFENCE ARCADE'
              )}
            </span>
          </div>

          <div className="flex items-center gap-2">
            {profile?.isAnonymous && (
              <PixelButton
                variant="ghost"
                size="sm"
                onClick={() => handleClick(onOpenUpgrade)}
                title="Link an email to save progress across devices"
              >
                <UserCheck className="w-4 h-4" aria-hidden="true" />
                <span className="hidden sm:inline">Save Progress</span>
                <span className="sm:hidden">Save</span>
              </PixelButton>
            )}
            <PixelButton
              variant="ghost"
              size="sm"
              onClick={toggleMute}
              aria-label={muted ? 'Unmute sound effects' : 'Mute sound effects'}
            >
              {muted ? (
                <VolumeX className="w-4 h-4 text-[#ff3b3b]" aria-hidden="true" />
              ) : (
                <Volume2 className="w-4 h-4 text-[#3ddc84]" aria-hidden="true" />
              )}
              <span>{muted ? 'MUTED' : 'SFX ON'}</span>
            </PixelButton>
          </div>
        </div>

        {/* Hero Arcade Marquee Box */}
        <PixelBox variant="panel" className="p-5 sm:p-8 text-center">
          {/* Face-off Sprites */}
          <div className="flex items-center justify-center gap-4 sm:gap-8 mb-5">
            <div className="border-4 border-black bg-[#0f0e1a] p-1 pixel-shadow">
              <PixelSprite sprite="sensei" size={64} />
            </div>
            <div className="font-pixel text-xs sm:text-sm text-[#ffd23f]">VS</div>
            <div className="border-4 border-black bg-[#0f0e1a] p-1 pixel-shadow">
              <PixelSprite sprite="cop" size={64} />
            </div>
          </div>

          <p className="font-pixel text-[10px] sm:text-xs text-[#29d0ff] tracking-widest mb-3">
            INDIA CYBER-FRAUD TRAINER
          </p>

          <h1
            className="font-pixel text-2xl sm:text-5xl text-[#ffd23f] leading-tight mb-4"
            style={{ textShadow: '4px 4px 0 #000000, -2px -2px 0 #a259ff' }}
          >
            SCAM DOJO
          </h1>

          <p className="font-chat text-xl sm:text-2xl text-[#f4f1de] max-w-xl mx-auto mb-6">
            Start with ₹50,000 and 3 trust lives. Outsmart fake bankers, Digital Arrest cops, WFH job traps, and UPI QR tricks before your wallet hits zero.
          </p>

          {/* Blinking Press Start */}
          <div className="mb-6">
            <span
              className={`font-pixel text-xs sm:text-sm text-[#3ddc84] tracking-widest ${
                reducedMotion ? '' : 'animate-pixel-blink'
              }`}
            >
              ▶ PRESS START TO TRAIN ◀
            </span>
          </div>

          {/* Primary Action & Menu Grid */}
          <div className="max-w-md mx-auto space-y-3">
            <PixelButton
              variant="safe"
              size="lg"
              className="w-full text-sm"
              onClick={() => handleClick(onStart)}
            >
              START GAME
            </PixelButton>

            <div className="grid grid-cols-2 gap-3">
              <PixelButton variant="primary" onClick={() => handleClick(onOpenLeaderboard)}>
                <Trophy className="w-4 h-4 shrink-0" aria-hidden="true" />
                <span>LEADERBOARD</span>
              </PixelButton>

              <PixelButton variant="warning" onClick={() => handleClick(onOpenReport)}>
                <AlertTriangle className="w-4 h-4 shrink-0" aria-hidden="true" />
                <span>REPORT SCAM</span>
              </PixelButton>

              <PixelButton variant="ghost" onClick={() => handleClick(onOpenHowToPlay)}>
                <HelpCircle className="w-4 h-4 shrink-0" aria-hidden="true" />
                <span>HOW TO PLAY</span>
              </PixelButton>

              <PixelButton variant="ghost" onClick={() => handleClick(onOpenSettings)}>
                <Settings className="w-4 h-4 shrink-0" aria-hidden="true" />
                <span>SETTINGS</span>
              </PixelButton>
            </div>
          </div>
        </PixelBox>

        {/* Bottom concise mode & helpline note */}
        <div className="flex flex-col sm:flex-row items-center justify-between gap-2 px-2 font-chat text-lg text-[#a6a2c4]">
          <span>
            Emergency Cyber Helpline: <strong className="text-[#ffd23f]">1930</strong> ·{' '}
            <span className="text-[#29d0ff]">cybercrime.gov.in</span>
          </span>
          <span>
            {isCloudMode ? 'Supabase Cloud Sync Active' : 'Local Arcade Mode (Offline-Ready)'}
          </span>
        </div>
      </motion.div>
    </div>
  );
};
