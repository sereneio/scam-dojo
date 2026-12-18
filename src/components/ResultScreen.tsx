import React, { useMemo, useState } from 'react';
import { motion } from 'framer-motion';
import {
  Check,
  Copy,
  PhoneCall,
  RotateCcw,
  ShieldAlert,
  ShieldCheck,
  Trophy,
} from 'lucide-react';
import { useSettings } from '../context/SettingsContext';
import { RED_FLAG_LABELS } from '../data/seedScenarios';
import { soundEngine } from '../lib/soundEngine';
import type { FinishedRunSummary } from './GameScreen';
import { PixelBox, PixelButton } from './PixelBox';
import { PixelSprite } from './PixelSprites';

interface ResultScreenProps {
  summary: FinishedRunSummary;
  onPlayAgain: () => void;
  onBackToCartridges: () => void;
  onOpenLeaderboard: () => void;
}

type NinjaRank = 'Easy Target' | 'Cautious' | 'Alert' | 'Scam-Proof Ninja';

function computeRank(summary: FinishedRunSummary): {
  rank: NinjaRank;
  color: string;
  desc: string;
} {
  const trapsCount = summary.history.filter((h) => h.isTrap).length;
  if (summary.status === 'won' && trapsCount === 0 && summary.finalMoney >= 50000) {
    return {
      rank: 'Scam-Proof Ninja',
      color: 'text-[#3ddc84]',
      desc: 'Flawless defense! Not a single rupee lost to social engineering.',
    };
  }
  if (summary.status === 'won' && summary.finalMoney >= 30000) {
    return {
      rank: 'Alert',
      color: 'text-[#29d0ff]',
      desc: 'Sharp instincts! You spotted the big traps and survived the call.',
    };
  }
  if (summary.status === 'won' || summary.finalMoney >= 15000) {
    return {
      rank: 'Cautious',
      color: 'text-[#ffd23f]',
      desc: 'You survived, but a couple of hooks almost got you. Stay vigilant!',
    };
  }
  return {
    rank: 'Easy Target',
    color: 'text-[#ff3b3b]',
    desc: 'The scammer drained your defenses. Review Sensei’s notes and rematch!',
  };
}

const CONFETTI_COLORS = ['#3ddc84', '#ffd23f', '#29d0ff', '#a259ff', '#ff3b3b'];

export const ResultScreen: React.FC<ResultScreenProps> = ({
  summary,
  onPlayAgain,
  onBackToCartridges,
  onOpenLeaderboard,
}) => {
  const { reducedMotion } = useSettings();
  const [copied, setCopied] = useState(false);

  const trapsHit = useMemo(
    () => summary.history.filter((item) => item.isTrap),
    [summary.history],
  );
  const rankInfo = useMemo(() => computeRank(summary), [summary]);

  const confettiPieces = useMemo(
    () =>
      Array.from({ length: 24 }).map((_, i) => ({
        id: i,
        left: `${(i * 4.1) % 96 + 2}%`,
        delay: (i % 6) * 0.08,
        color: CONFETTI_COLORS[i % CONFETTI_COLORS.length],
        size: i % 2 === 0 ? 10 : 14,
      })),
    [],
  );

  const handleShareScore = async () => {
    soundEngine.play('click');
    const text = [
      `SCAM DOJO — ${summary.scenario.title}`,
      `Outcome: ${summary.status === 'won' ? 'SURVIVED' : 'DRAINED'}`,
      `Money Saved: ₹${summary.finalMoney.toLocaleString('en-IN')} / ₹50,000`,
      `Rank: ${rankInfo.rank} | +${summary.earnedXp} XP`,
      `Spot Indian cyber-fraud before it spots you. Helpline: 1930`,
    ].join('\n');

    try {
      await navigator.clipboard.writeText(text);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 2500);
    } catch {
      setCopied(false);
    }
  };

  return (
    <div className="max-w-4xl mx-auto px-3 py-5 sm:py-8 space-y-6 relative overflow-hidden">
      {/* Pixel Square Confetti on Win */}
      {summary.status === 'won' && !reducedMotion && (
        <div className="pointer-events-none fixed inset-x-0 top-0 h-64 z-30 overflow-hidden" aria-hidden="true">
          {confettiPieces.map((piece) => (
            <motion.div
              key={piece.id}
              initial={{ y: -20, opacity: 1 }}
              animate={{ y: 240, opacity: 0 }}
              transition={{
                duration: 1.5,
                delay: piece.delay,
                ease: 'linear',
              }}
              style={{
                position: 'absolute',
                left: piece.left,
                width: piece.size,
                height: piece.size,
                backgroundColor: piece.color,
                border: '2px solid #000',
              }}
            />
          ))}
        </div>
      )}

      {/* Outcome Banner */}
      <PixelBox
        variant={summary.status === 'won' ? 'safe' : 'danger'}
        className="p-5 sm:p-7 text-center space-y-4"
      >
        <div className="flex justify-center">
          <div className="border-4 border-black bg-[#0f0e1a] p-1">
            <PixelSprite
              sprite={summary.status === 'won' ? 'sensei' : summary.scenario.sprite_key}
              size={64}
            />
          </div>
        </div>

        <h1
          className={`font-pixel text-lg sm:text-2xl ${
            summary.status === 'won' ? 'text-[#3ddc84]' : 'text-[#ff3b3b]'
          }`}
          style={{ textShadow: '3px 3px 0 #000' }}
        >
          {summary.status === 'won' ? 'SCAMMER DEFEATED!' : 'WALLET DRAINED!'}
        </h1>

        <p className="font-chat text-xl sm:text-2xl text-[#f4f1de]">
          {summary.scenario.title} · {rankInfo.desc}
        </p>

        {/* Key Stats */}
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 pt-2">
          <div className="bg-[#0f0e1a] border-4 border-black p-3">
            <div className="font-pixel text-[10px] text-[#a6a2c4] mb-1.5">MONEY SAVED</div>
            <div className="font-pixel text-base sm:text-lg text-[#3ddc84] tabular-nums">
              ₹{summary.finalMoney.toLocaleString('en-IN')}
            </div>
          </div>

          <div className="bg-[#0f0e1a] border-4 border-black p-3">
            <div className="font-pixel text-[10px] text-[#a6a2c4] mb-1.5">DOJO RANK</div>
            <div className={`font-pixel text-xs sm:text-sm ${rankInfo.color}`}>
              {rankInfo.rank}
            </div>
          </div>

          <div className="bg-[#0f0e1a] border-4 border-black p-3">
            <div className="font-pixel text-[10px] text-[#a6a2c4] mb-1.5">XP EARNED</div>
            <div className="font-pixel text-base sm:text-lg text-[#ffd23f] tabular-nums">
              +{summary.earnedXp} XP
            </div>
          </div>
        </div>

        {/* Action Buttons */}
        <div className="flex flex-wrap items-center justify-center gap-3 pt-2">
          <PixelButton
            variant="primary"
            onClick={() => {
              soundEngine.play('click');
              onPlayAgain();
            }}
          >
            <RotateCcw className="w-4 h-4" aria-hidden="true" />
            <span>PLAY AGAIN</span>
          </PixelButton>

          <PixelButton variant="warning" onClick={() => void handleShareScore()}>
            {copied ? (
              <>
                <Check className="w-4 h-4" aria-hidden="true" />
                <span>SCORE COPIED!</span>
              </>
            ) : (
              <>
                <Copy className="w-4 h-4" aria-hidden="true" />
                <span>SHARE SCORE</span>
              </>
            )}
          </PixelButton>

          <PixelButton
            variant="safe"
            onClick={() => {
              soundEngine.play('click');
              onBackToCartridges();
            }}
          >
            CARTRIDGES
          </PixelButton>

          <PixelButton
            variant="ghost"
            onClick={() => {
              soundEngine.play('click');
              onOpenLeaderboard();
            }}
          >
            <Trophy className="w-4 h-4" aria-hidden="true" />
            <span>LEADERBOARD</span>
          </PixelButton>
        </div>
      </PixelBox>

      {/* Two-Column Breakdown: Tricks Fell For + Emergency Action Card */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 items-stretch">
        {/* Tricks You Fell For */}
        <PixelBox variant="panel" className="p-5 space-y-4">
          <div className="flex items-center gap-2 border-b-4 border-black pb-3">
            {trapsHit.length > 0 ? (
              <ShieldAlert className="w-5 h-5 text-[#ff3b3b]" aria-hidden="true" />
            ) : (
              <ShieldCheck className="w-5 h-5 text-[#3ddc84]" aria-hidden="true" />
            )}
            <h2 className="font-pixel text-xs sm:text-sm text-[#ffd23f]">
              {trapsHit.length > 0
                ? `TRICKS YOU FELL FOR (${trapsHit.length})`
                : 'CLEAN DEFENCE LOG'}
            </h2>
          </div>

          {trapsHit.length === 0 ? (
            <div className="bg-[#103324] border-2 border-black p-4 font-chat text-xl text-[#f4f1de]">
              Zero traps triggered! You spotted every fake urgency hook, authority bluff, and malicious request in this simulation.
            </div>
          ) : (
            <div className="space-y-3">
              {trapsHit.map((item, idx) => (
                <div
                  key={`${item.turnOrder}-${idx}`}
                  className="bg-[#0f0e1a] border-2 border-black p-3.5 space-y-1.5"
                >
                  <div className="flex items-center justify-between gap-2 font-pixel text-[10px]">
                    <span className="text-[#ff3b3b]">
                      TURN {item.turnOrder} · {RED_FLAG_LABELS[item.redFlagTag]?.label ?? item.redFlagTag}
                    </span>
                    <span className="text-[#ffd23f] tabular-nums">
                      -₹{Math.abs(item.moneyDelta).toLocaleString('en-IN')}
                    </span>
                  </div>
                  <div className="font-chat text-lg text-[#a6a2c4]">
                    You chose: “{item.chosenText}”
                  </div>
                  <div className="font-chat text-xl text-[#f4f1de]">
                    {item.feedback}
                  </div>
                </div>
              ))}
            </div>
          )}
        </PixelBox>

        {/* What To Do If This Happens */}
        <PixelBox variant="cyan" className="p-5 space-y-4">
          <div className="flex items-center gap-2 border-b-4 border-black pb-3">
            <PhoneCall className="w-5 h-5 text-[#29d0ff]" aria-hidden="true" />
            <h2 className="font-pixel text-xs sm:text-sm text-[#29d0ff]">
              WHAT TO DO IF THIS HAPPENS
            </h2>
          </div>

          <div className="space-y-3 font-chat text-xl text-[#f4f1de]">
            <div className="bg-[#0f0e1a] border-2 border-black p-3">
              <div className="font-pixel text-[10px] text-[#ffd23f] mb-1">
                1. CALL 1930 IMMEDIATELY
              </div>
              <p>
                Dial the National Cyber Crime Helpline <strong className="text-[#3ddc84]">1930</strong> within the first hour ("Golden Hour") to freeze fraudulent bank transfers before cash-out.
              </p>
            </div>

            <div className="bg-[#0f0e1a] border-2 border-black p-3">
              <div className="font-pixel text-[10px] text-[#ffd23f] mb-1">
                2. REPORT ON CYBERCRIME.GOV.IN
              </div>
              <p>
                File a formal complaint at <strong className="text-[#29d0ff]">cybercrime.gov.in</strong> with screenshots, caller numbers, and transaction UTR IDs.
              </p>
            </div>

            <div className="bg-[#0f0e1a] border-2 border-black p-3">
              <div className="font-pixel text-[10px] text-[#ffd23f] mb-1">
                3. BLOCK UPI & FREEZE CARDS
              </div>
              <p>
                Disable UPI/international card transactions in your bank app immediately, and dial <strong className="text-[#3ddc84]">##002#</strong> if you entered any call-forwarding code.
              </p>
            </div>

            <div className="bg-[#0f0e1a] border-2 border-black p-3">
              <div className="font-pixel text-[10px] text-[#ffd23f] mb-1">
                4. INFORM YOUR BANK BRANCH
              </div>
              <p>
                Call your bank’s official toll-free number (from the back of your card) to raise an unauthorized transaction dispute right away.
              </p>
            </div>
          </div>
        </PixelBox>
      </div>
    </div>
  );
};
