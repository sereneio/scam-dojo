import React, { useEffect, useState } from 'react';
import { X } from 'lucide-react';
import { useSettings, type GameLanguage } from '../context/SettingsContext';
import { useUpgradeEmail } from '../hooks/useScamDojo';
import type { PlayerProfile } from '../lib/gameApi';
import { soundEngine } from '../lib/soundEngine';
import { PixelBox, PixelButton } from './PixelBox';
import { PixelSprite } from './PixelSprites';

interface ModalWrapperProps {
  title: string;
  onClose: () => void;
  children: React.ReactNode;
}

const ModalWrapper: React.FC<ModalWrapperProps> = ({ title, onClose, children }) => {
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [onClose]);

  return (
    <div
      className="fixed inset-0 z-50 bg-black/80 flex items-center justify-center p-3 sm:p-4 overflow-y-auto"
      role="dialog"
      aria-modal="true"
      aria-label={title}
    >
      <PixelBox variant="panel" className="w-full max-w-lg p-5 sm:p-6 space-y-5 my-auto">
        <div className="flex items-center justify-between gap-4 border-b-4 border-black pb-3">
          <h2 className="font-pixel text-xs sm:text-sm text-[#ffd23f]">{title}</h2>
          <PixelButton
            variant="danger"
            size="sm"
            onClick={() => {
              soundEngine.play('click');
              onClose();
            }}
            aria-label="Close modal"
          >
            <X className="w-4 h-4" aria-hidden="true" />
          </PixelButton>
        </div>
        {children}
      </PixelBox>
    </div>
  );
};

export const HowToPlayModal: React.FC<{ onClose: () => void }> = ({ onClose }) => (
  <ModalWrapper title="HOW TO PLAY" onClose={onClose}>
    <div className="space-y-4 font-chat text-xl text-[#f4f1de]">
      <div className="flex items-start gap-3">
        <div className="border-2 border-black bg-[#0f0e1a] p-1 shrink-0">
          <PixelSprite sprite="sensei" size={48} />
        </div>
        <p>
          Welcome to <strong className="text-[#ffd23f]">SCAM DOJO</strong>! You begin every simulation with{' '}
          <strong className="text-[#3ddc84]">₹50,000</strong> in your wallet and{' '}
          <strong className="text-[#ff3b3b]">3 Trust Lives</strong>.
        </p>
      </div>

      <ul className="space-y-2 border-2 border-black bg-[#0f0e1a] p-4 list-none m-0">
        <li>1. Read the scammer’s Hinglish message carefully—spot fake urgency, authority, OTP/PIN traps, or shady links.</li>
        <li>2. Pick one of 3 replies by tapping or pressing keys <strong className="text-[#29d0ff]">1, 2, or 3</strong>.</li>
        <li>3. After every move, <strong className="text-[#ffd23f]">Sensei</strong> reveals the real-world red flag. Press <strong className="text-[#29d0ff]">Enter</strong> to continue.</li>
        <li>4. Survive all turns without losing ₹50,000 or all 3 hearts to unlock the next cartridge!</li>
      </ul>

      <PixelButton variant="safe" className="w-full" onClick={onClose}>
        GOT IT, SENSEI!
      </PixelButton>
    </div>
  </ModalWrapper>
);

export const SettingsModal: React.FC<{ onClose: () => void }> = ({ onClose }) => {
  const {
    muted,
    toggleMute,
    scanlines,
    toggleScanlines,
    reducedMotion,
    toggleReducedMotion,
    language,
    setLanguage,
  } = useSettings();

  const langs: { code: GameLanguage; label: string; note?: string }[] = [
    { code: 'en', label: 'English + Hinglish' },
    { code: 'hi', label: 'Hindi (Soon)', note: 'Uses Hinglish EN fallback' },
    { code: 'bn', label: 'Bengali (Soon)', note: 'Uses Hinglish EN fallback' },
  ];

  return (
    <ModalWrapper title="SETTINGS" onClose={onClose}>
      <div className="space-y-4 font-chat text-xl">
        <div className="flex items-center justify-between gap-4 border-2 border-black bg-[#0f0e1a] p-3">
          <div>
            <div className="text-[#f4f1de]">8-Bit Sound Effects</div>
            <div className="text-base text-[#a6a2c4]">Typewriter blips & arcade chimes</div>
          </div>
          <PixelButton
            variant={muted ? 'danger' : 'safe'}
            size="sm"
            onClick={toggleMute}
          >
            {muted ? 'OFF' : 'ON'}
          </PixelButton>
        </div>

        <div className="flex items-center justify-between gap-4 border-2 border-black bg-[#0f0e1a] p-3">
          <div>
            <div className="text-[#f4f1de]">CRT Scanlines</div>
            <div className="text-base text-[#a6a2c4]">Retro arcade screen overlay</div>
          </div>
          <PixelButton
            variant={scanlines ? 'safe' : 'ghost'}
            size="sm"
            onClick={toggleScanlines}
          >
            {scanlines ? 'ON' : 'OFF'}
          </PixelButton>
        </div>

        <div className="flex items-center justify-between gap-4 border-2 border-black bg-[#0f0e1a] p-3">
          <div>
            <div className="text-[#f4f1de]">Reduced Motion</div>
            <div className="text-base text-[#a6a2c4]">Disables shakes, blinking & typewriter</div>
          </div>
          <PixelButton
            variant={reducedMotion ? 'warning' : 'ghost'}
            size="sm"
            onClick={toggleReducedMotion}
          >
            {reducedMotion ? 'ON' : 'OFF'}
          </PixelButton>
        </div>

        <div className="border-2 border-black bg-[#0f0e1a] p-3 space-y-2">
          <div className="text-[#f4f1de]">Scenario Language</div>
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
            {langs.map((item) => (
              <PixelButton
                key={item.code}
                variant={language === item.code ? 'primary' : 'ghost'}
                size="sm"
                onClick={() => setLanguage(item.code)}
              >
                {item.label}
              </PixelButton>
            ))}
          </div>
          {language !== 'en' && (
            <p className="text-base text-[#ffd23f]">
              Full native {language === 'hi' ? 'Hindi' : 'Bengali'} packs are queued in the schema; active scenarios currently run in Hinglish (en).
            </p>
          )}
        </div>

        <PixelButton variant="primary" className="w-full" onClick={onClose}>
          SAVE & CLOSE
        </PixelButton>
      </div>
    </ModalWrapper>
  );
};

interface SaveProgressModalProps {
  profile: PlayerProfile | undefined;
  isCloudMode: boolean;
  onClose: () => void;
}

export const SaveProgressModal: React.FC<SaveProgressModalProps> = ({
  profile,
  isCloudMode,
  onClose,
}) => {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [doneMsg, setDoneMsg] = useState<string | null>(null);
  const upgrade = useUpgradeEmail();

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    soundEngine.play('click');
    setDoneMsg(null);
    try {
      await upgrade.mutateAsync({ email, password });
      soundEngine.play('unlock');
      setDoneMsg('Progress linked! Check your inbox if email confirmation is enabled.');
    } catch {
      // handled by upgrade.error
    }
  };

  return (
    <ModalWrapper title="SAVE YOUR PROGRESS" onClose={onClose}>
      <div className="space-y-4 font-chat text-xl">
        <p className="text-[#f4f1de]">
          You are playing as guest <strong className="text-[#ffd23f]">{profile?.nickname}</strong>.{' '}
          {isCloudMode
            ? 'Link an email + password to keep your XP, unlocked cartridges, and leaderboard rank across devices.'
            : 'Save an email label locally now (connect Supabase env vars to sync across devices).'}
        </p>

        <form onSubmit={handleSubmit} className="space-y-3">
          <div>
            <label htmlFor="upgrade-email" className="block text-lg text-[#a6a2c4] mb-1">
              Email Address
            </label>
            <input
              id="upgrade-email"
              type="email"
              required
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="ninja@example.com"
              className="w-full bg-[#0f0e1a] border-4 border-black px-3 py-2.5 text-[#f4f1de] font-chat text-xl"
            />
          </div>

          {isCloudMode && (
            <div>
              <label htmlFor="upgrade-password" className="block text-lg text-[#a6a2c4] mb-1">
                Password (min 6 chars)
              </label>
              <input
                id="upgrade-password"
                type="password"
                required
                minLength={6}
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="******"
                className="w-full bg-[#0f0e1a] border-4 border-black px-3 py-2.5 text-[#f4f1de] font-chat text-xl"
              />
            </div>
          )}

          {upgrade.error && (
            <div className="bg-[#3b1219] border-2 border-black p-2.5 text-[#ff9e9e] text-lg">
              {(upgrade.error as Error).message}
            </div>
          )}

          {doneMsg && (
            <div className="bg-[#103324] border-2 border-black p-2.5 text-[#3ddc84] text-lg">
              {doneMsg}
            </div>
          )}

          <PixelButton
            type="submit"
            variant="safe"
            className="w-full"
            disabled={upgrade.isPending}
          >
            {upgrade.isPending ? 'LINKING ACCOUNT...' : 'LINK EMAIL & SAVE'}
          </PixelButton>
        </form>
      </div>
    </ModalWrapper>
  );
};
