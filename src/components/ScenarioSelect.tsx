import React from 'react';
import { motion } from 'framer-motion';
import { ArrowLeft, CheckSquare, Lock, Play } from 'lucide-react';
import { useSettings } from '../context/SettingsContext';
import type { ScenarioSummary } from '../lib/gameApi';
import { soundEngine } from '../lib/soundEngine';
import { PixelBox, PixelButton, PixelStar } from './PixelBox';
import { PixelSprite } from './PixelSprites';

interface ScenarioSelectProps {
  scenarios: ScenarioSummary[];
  startingScenarioId: string | null;
  onSelectScenario: (scenario: ScenarioSummary) => void;
  onBack: () => void;
}

const CARTRIDGE_HEADER_BG: Record<number, string> = {
  1: 'bg-[#29d0ff] text-[#0f0e1a]',
  2: 'bg-[#ff3b3b] text-[#f4f1de]',
  3: 'bg-[#a259ff] text-[#f4f1de]',
  4: 'bg-[#ffd23f] text-[#0f0e1a]',
  5: 'bg-[#3ddc84] text-[#0f0e1a]',
};

export const ScenarioSelect: React.FC<ScenarioSelectProps> = ({
  scenarios,
  startingScenarioId,
  onSelectScenario,
  onBack,
}) => {
  const { reducedMotion } = useSettings();

  const completedCount = scenarios.filter((s) => s.completed).length;

  return (
    <div className="max-w-5xl mx-auto px-3 py-5 sm:py-8 space-y-6">
      {/* Header Bar */}
      <div className="flex flex-wrap items-center justify-between gap-4">
        <PixelButton
          variant="ghost"
          size="sm"
          onClick={() => {
            soundEngine.play('click');
            onBack();
          }}
        >
          <ArrowLeft className="w-4 h-4" aria-hidden="true" />
          <span>TITLE</span>
        </PixelButton>

        <div className="text-right">
          <h1 className="font-pixel text-sm sm:text-lg text-[#ffd23f]">
            SELECT CARTRIDGE
          </h1>
          <p className="font-chat text-lg sm:text-xl text-[#a6a2c4] tabular-nums">
            Cleared: {completedCount} / {scenarios.length} Scenarios
          </p>
        </div>
      </div>

      {/* Arcade Cartridge Grid */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
        {scenarios.map((scenario, idx) => {
          const isLocked = !scenario.unlocked;
          const isStarting = startingScenarioId === scenario.id;
          const headerClass =
            CARTRIDGE_HEADER_BG[scenario.order_index] ?? 'bg-[#29d0ff] text-[#0f0e1a]';

          return (
            <motion.div
              key={scenario.id}
              initial={reducedMotion ? false : { opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{
                duration: 0.2,
                delay: reducedMotion ? 0 : idx * 0.04,
                ease: 'linear',
              }}
              className="flex"
            >
              <PixelBox
                variant={isLocked ? 'dark' : scenario.completed ? 'safe' : 'panel'}
                className={`w-full flex flex-col justify-between p-0 overflow-hidden ${
                  isLocked ? 'opacity-75' : ''
                }`}
              >
                {/* Cartridge Top Ribbed Grip Lines */}
                <div className="bg-[#121024] border-b-4 border-black px-3 py-2 space-y-1">
                  <div className="h-1 bg-[#2e2a54]" />
                  <div className="h-1 bg-[#2e2a54]" />
                  <div className="flex items-center justify-between pt-1">
                    <span className="font-pixel text-[10px] text-[#a6a2c4]">
                      CART #{String(scenario.order_index).padStart(2, '0')}
                    </span>
                    <div className="flex items-center gap-1" aria-label={`Difficulty ${scenario.difficulty} of 3`}>
                      {[1, 2, 3].map((star) => (
                        <PixelStar key={star} filled={star <= scenario.difficulty} size={14} />
                      ))}
                    </div>
                  </div>
                </div>

                {/* Cartridge Label Sticker */}
                <div className="p-4 flex-1 flex flex-col justify-between gap-4">
                  <div className="space-y-3">
                    <div
                      className={`px-3 py-2 border-2 border-black font-pixel text-[11px] leading-snug ${
                        isLocked ? 'bg-[#2d2a4a] text-[#9b97b8]' : headerClass
                      }`}
                    >
                      {scenario.title}
                    </div>

                    <div className="flex items-start gap-3">
                      <div className="border-4 border-black bg-[#0f0e1a] p-1 shrink-0">
                        <PixelSprite
                          sprite={scenario.sprite_key}
                          size={56}
                          className={isLocked ? 'grayscale opacity-50' : ''}
                        />
                      </div>

                      <div className="min-w-0 flex-1 space-y-1">
                        <div className="font-chat text-lg text-[#ffd23f] leading-tight">
                          {scenario.scam_type}
                        </div>
                        <p className="font-chat text-lg text-[#f4f1de] leading-snug">
                          {scenario.description}
                        </p>
                      </div>
                    </div>
                  </div>

                  {/* Status + Insert Cartridge Button */}
                  <div className="pt-2 border-t-2 border-black/60 flex items-center justify-between gap-2">
                    <span className="font-chat text-base text-[#a6a2c4] flex items-center gap-1.5">
                      {isLocked ? (
                        <>
                          <Lock className="w-4 h-4 text-[#ff3b3b]" aria-hidden="true" />
                          <span>Clear #{scenario.order_index - 1}</span>
                        </>
                      ) : scenario.completed ? (
                        <>
                          <CheckSquare className="w-4 h-4 text-[#3ddc84]" aria-hidden="true" />
                          <span className="text-[#3ddc84]">Cleared</span>
                        </>
                      ) : (
                        <span className="text-[#29d0ff]">Unlocked</span>
                      )}
                    </span>

                    <PixelButton
                      variant={
                        isLocked ? 'ghost' : scenario.completed ? 'primary' : 'safe'
                      }
                      size="sm"
                      disabled={isLocked || startingScenarioId !== null}
                      onClick={() => {
                        soundEngine.play('click');
                        onSelectScenario(scenario);
                      }}
                    >
                      {isLocked ? (
                        <>
                          <Lock className="w-3.5 h-3.5" aria-hidden="true" />
                          <span>LOCKED</span>
                        </>
                      ) : isStarting ? (
                        <span>LOADING...</span>
                      ) : (
                        <>
                          <Play className="w-3.5 h-3.5" aria-hidden="true" />
                          <span>{scenario.completed ? 'REPLAY' : 'PLAY'}</span>
                        </>
                      )}
                    </PixelButton>
                  </div>
                </div>
              </PixelBox>
            </motion.div>
          );
        })}
      </div>
    </div>
  );
};
