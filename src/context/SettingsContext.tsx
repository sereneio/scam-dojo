import React, { createContext, useContext, useEffect, useState } from 'react';
import { soundEngine } from '../lib/soundEngine';

export type GameLanguage = 'en' | 'hi' | 'bn';

interface SettingsContextValue {
  muted: boolean;
  toggleMute: () => void;
  scanlines: boolean;
  toggleScanlines: () => void;
  reducedMotion: boolean;
  toggleReducedMotion: () => void;
  language: GameLanguage;
  setLanguage: (lang: GameLanguage) => void;
}

const SettingsContext = createContext<SettingsContextValue | null>(null);

const SCANLINES_KEY = 'scam_dojo_scanlines';
const REDUCED_MOTION_KEY = 'scam_dojo_reduced_motion';
const LANG_KEY = 'scam_dojo_lang';

export const SettingsProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [muted, setMuted] = useState<boolean>(() => soundEngine.isMuted());

  const [scanlines, setScanlines] = useState<boolean>(() => {
    try {
      const saved = localStorage.getItem(SCANLINES_KEY);
      return saved === null ? true : saved === 'true';
    } catch {
      return true;
    }
  });

  const [reducedMotion, setReducedMotion] = useState<boolean>(() => {
    try {
      const saved = localStorage.getItem(REDUCED_MOTION_KEY);
      if (saved !== null) return saved === 'true';
      return window.matchMedia?.('(prefers-reduced-motion: reduce)').matches ?? false;
    } catch {
      return false;
    }
  });

  const [language, setLanguageState] = useState<GameLanguage>(() => {
    try {
      const saved = localStorage.getItem(LANG_KEY);
      if (saved === 'en' || saved === 'hi' || saved === 'bn') return saved;
      return 'en';
    } catch {
      return 'en';
    }
  });

  useEffect(() => {
    document.documentElement.classList.toggle('reduced-motion', reducedMotion);
  }, [reducedMotion]);

  const toggleMute = () => {
    const next = soundEngine.toggleMute();
    setMuted(next);
  };

  const toggleScanlines = () => {
    soundEngine.play('click');
    setScanlines((prev) => {
      const next = !prev;
      try {
        localStorage.setItem(SCANLINES_KEY, String(next));
      } catch {
        // ignore
      }
      return next;
    });
  };

  const toggleReducedMotion = () => {
    soundEngine.play('click');
    setReducedMotion((prev) => {
      const next = !prev;
      try {
        localStorage.setItem(REDUCED_MOTION_KEY, String(next));
      } catch {
        // ignore
      }
      return next;
    });
  };

  const setLanguage = (lang: GameLanguage) => {
    soundEngine.play('click');
    setLanguageState(lang);
    try {
      localStorage.setItem(LANG_KEY, lang);
    } catch {
      // ignore
    }
  };

  return (
    <SettingsContext.Provider
      value={{
        muted,
        toggleMute,
        scanlines,
        toggleScanlines,
        reducedMotion,
        toggleReducedMotion,
        language,
        setLanguage,
      }}
    >
      {children}
    </SettingsContext.Provider>
  );
};

export function useSettings(): SettingsContextValue {
  const ctx = useContext(SettingsContext);
  if (!ctx) {
    throw new Error('useSettings must be used inside SettingsProvider');
  }
  return ctx;
}
