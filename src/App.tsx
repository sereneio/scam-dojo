import React, { useState } from 'react';
import { QueryClient, QueryClientProvider, useQueryClient } from '@tanstack/react-query';
import {
  HowToPlayModal,
  SaveProgressModal,
  SettingsModal,
} from './components/GameModals';
import { GameScreen, type FinishedRunSummary } from './components/GameScreen';
import {
  ConnectionLostScreen,
  PixelLoadingScreen,
} from './components/GameStatusScreens';
import { LeaderboardScreen } from './components/LeaderboardScreen';
import { ReportScamScreen } from './components/ReportScamScreen';
import { ResultScreen } from './components/ResultScreen';
import { ScenarioSelect } from './components/ScenarioSelect';
import { TitleScreen } from './components/TitleScreen';
import { SettingsProvider, useSettings } from './context/SettingsContext';
import {
  QUERY_KEYS,
  usePlayerProfile,
  useScenarios,
} from './hooks/useScamDojo';
import type { GameSessionRow, TurnPayload } from './lib/database.types';
import { gameApi, type ScenarioSummary } from './lib/gameApi';
import { soundEngine } from './lib/soundEngine';

type ScreenView =
  | 'TITLE'
  | 'SCENARIOS'
  | 'PLAYING'
  | 'RESULT'
  | 'LEADERBOARD'
  | 'REPORT';

const queryClient = new QueryClient({
  defaultOptions: {
    queries: {
      refetchOnWindowFocus: false,
      retry: 1,
    },
  },
});

interface ActiveGameState {
  scenario: ScenarioSummary;
  session: GameSessionRow;
  firstTurn: TurnPayload;
}

const ScamDojoShell: React.FC = () => {
  const { scanlines, language } = useSettings();
  const qc = useQueryClient();

  const [screen, setScreen] = useState<ScreenView>('TITLE');
  const [showHowToPlay, setShowHowToPlay] = useState(false);
  const [showSettings, setShowSettings] = useState(false);
  const [showUpgrade, setShowUpgrade] = useState(false);

  const [startingScenarioId, setStartingScenarioId] = useState<string | null>(null);
  const [activeGame, setActiveGame] = useState<ActiveGameState | null>(null);
  const [lastResult, setLastResult] = useState<FinishedRunSummary | null>(null);
  const [connectionError, setConnectionError] = useState<string | null>(null);

  const isCloudMode = gameApi.isCloudMode();

  const {
    data: profile,
    isLoading: profileLoading,
    error: profileError,
    refetch: refetchProfile,
  } = usePlayerProfile();

  const {
    data: scenarios,
    isLoading: scenariosLoading,
    error: scenariosError,
    refetch: refetchScenarios,
  } = useScenarios('en');

  const startScenarioRun = async (scenario: ScenarioSummary) => {
    setConnectionError(null);
    setStartingScenarioId(scenario.id);
    try {
      const started = await gameApi.startSession(scenario.id);
      setActiveGame({
        scenario,
        session: started.session,
        firstTurn: started.first_turn,
      });
      setLastResult(null);
      setScreen('PLAYING');
    } catch (err) {
      setConnectionError(
        err instanceof Error ? err.message : 'Failed to start session.',
      );
    } finally {
      setStartingScenarioId(null);
    }
  };

  const handleFinishGame = (summary: FinishedRunSummary) => {
    setLastResult(summary);
    setActiveGame(null);
    setScreen('RESULT');
    qc.invalidateQueries({ queryKey: QUERY_KEYS.profile });
    qc.invalidateQueries({ queryKey: QUERY_KEYS.scenarios('en') });
    qc.invalidateQueries({ queryKey: QUERY_KEYS.leaderboard });
  };

  const renderScreen = () => {
    if (connectionError) {
      return (
        <ConnectionLostScreen
          errorMessage={connectionError}
          onRetry={() => {
            setConnectionError(null);
            void refetchProfile();
            void refetchScenarios();
          }}
          onBackHome={() => {
            setConnectionError(null);
            setActiveGame(null);
            setScreen('TITLE');
          }}
        />
      );
    }

    if (screen === 'TITLE') {
      if (profileError && isCloudMode) {
        return (
          <ConnectionLostScreen
            errorMessage={(profileError as Error).message}
            onRetry={() => void refetchProfile()}
          />
        );
      }

      return (
        <TitleScreen
          profile={profile}
          isCloudMode={isCloudMode}
          onStart={() => setScreen('SCENARIOS')}
          onOpenLeaderboard={() => setScreen('LEADERBOARD')}
          onOpenReport={() => setScreen('REPORT')}
          onOpenHowToPlay={() => setShowHowToPlay(true)}
          onOpenSettings={() => setShowSettings(true)}
          onOpenUpgrade={() => setShowUpgrade(true)}
        />
      );
    }

    if (screen === 'SCENARIOS') {
      if (scenariosLoading || profileLoading) {
        return <PixelLoadingScreen message="READING CARTRIDGE SLOTS..." />;
      }
      if (scenariosError) {
        return (
          <ConnectionLostScreen
            errorMessage={(scenariosError as Error).message}
            onRetry={() => void refetchScenarios()}
            onBackHome={() => setScreen('TITLE')}
          />
        );
      }

      return (
        <ScenarioSelect
          scenarios={scenarios ?? []}
          startingScenarioId={startingScenarioId}
          onSelectScenario={(s) => void startScenarioRun(s)}
          onBack={() => setScreen('TITLE')}
        />
      );
    }

    if (screen === 'PLAYING' && activeGame) {
      return (
        <GameScreen
          key={activeGame.session.id}
          scenario={activeGame.scenario}
          initialSession={activeGame.session}
          initialTurn={activeGame.firstTurn}
          onExit={() => {
            soundEngine.play('click');
            setActiveGame(null);
            setScreen('SCENARIOS');
          }}
          onFinish={handleFinishGame}
          onConnectionError={(msg) => setConnectionError(msg)}
        />
      );
    }

    if (screen === 'RESULT' && lastResult) {
      return (
        <ResultScreen
          summary={lastResult}
          onPlayAgain={() => void startScenarioRun(lastResult.scenario)}
          onBackToCartridges={() => setScreen('SCENARIOS')}
          onOpenLeaderboard={() => setScreen('LEADERBOARD')}
        />
      );
    }

    if (screen === 'LEADERBOARD') {
      return (
        <LeaderboardScreen
          profile={profile}
          isCloudMode={isCloudMode}
          onBack={() => setScreen('TITLE')}
        />
      );
    }

    if (screen === 'REPORT') {
      return <ReportScamScreen onBack={() => setScreen('TITLE')} />;
    }

    return (
      <TitleScreen
        profile={profile}
        isCloudMode={isCloudMode}
        onStart={() => setScreen('SCENARIOS')}
        onOpenLeaderboard={() => setScreen('LEADERBOARD')}
        onOpenReport={() => setScreen('REPORT')}
        onOpenHowToPlay={() => setShowHowToPlay(true)}
        onOpenSettings={() => setShowSettings(true)}
        onOpenUpgrade={() => setShowUpgrade(true)}
      />
    );
  };

  return (
    <div
      className="min-h-screen bg-[var(--bg)] text-[var(--text)] relative selection:bg-[#ffd23f] selection:text-[#0f0e1a]"
      data-lang={language}
    >
      {scanlines && <div className="crt-overlay" aria-hidden="true" />}

      <main className="relative z-10 pb-6">{renderScreen()}</main>

      {showHowToPlay && <HowToPlayModal onClose={() => setShowHowToPlay(false)} />}
      {showSettings && <SettingsModal onClose={() => setShowSettings(false)} />}
      {showUpgrade && (
        <SaveProgressModal
          profile={profile}
          isCloudMode={isCloudMode}
          onClose={() => setShowUpgrade(false)}
        />
      )}
    </div>
  );
};

export default function App() {
  return (
    <QueryClientProvider client={queryClient}>
      <SettingsProvider>
        <ScamDojoShell />
      </SettingsProvider>
    </QueryClientProvider>
  );
}
