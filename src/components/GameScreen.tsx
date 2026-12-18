import React, { useEffect, useRef, useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { ArrowLeft, ShieldAlert, Sparkles } from 'lucide-react';
import { useSettings } from '../context/SettingsContext';
import { RED_FLAG_LABELS, type RedFlagTag } from '../data/seedScenarios';
import type {
  GameSessionRow,
  PublicChoiceRow,
  SubmitChoiceResponse,
  TurnPayload,
} from '../lib/database.types';
import { gameApi, type ScenarioSummary } from '../lib/gameApi';
import { soundEngine } from '../lib/soundEngine';
import {
  PixelBox,
  PixelButton,
  PixelHeart,
  PixelProgressBar,
} from './PixelBox';
import { PixelSprite } from './PixelSprites';

export interface ChoiceLogItem {
  turnOrder: number;
  scammerMessage: string;
  chosenText: string;
  isTrap: boolean;
  moneyDelta: number;
  xpDelta: number;
  feedback: string;
  redFlagTag: RedFlagTag;
}

export interface FinishedRunSummary {
  scenario: ScenarioSummary;
  status: 'won' | 'lost';
  finalMoney: number;
  finalLives: number;
  earnedXp: number;
  history: ChoiceLogItem[];
}

interface ChatMessage {
  id: string;
  sender: 'scammer' | 'player';
  text: string;
  isTrap?: boolean;
}

interface GameScreenProps {
  scenario: ScenarioSummary;
  initialSession: GameSessionRow;
  initialTurn: TurnPayload;
  onExit: () => void;
  onFinish: (summary: FinishedRunSummary) => void;
  onConnectionError: (message: string) => void;
}

const SCAMMER_CALLER_NAMES: Record<ScenarioSummary['sprite_key'], string> = {
  banker: 'Rajesh Verma · SBI KYC Desk',
  cop: 'Insp. Vikram · Mumbai Cyber/CBI',
  recruiter: 'Priya Nair · WFH Hiring HR',
  lottery: 'Rana Singh · KBC Bumper Draw',
  upi: 'Major Arvind · OLX Buyer',
};

export const GameScreen: React.FC<GameScreenProps> = ({
  scenario,
  initialSession,
  initialTurn,
  onExit,
  onFinish,
  onConnectionError,
}) => {
  const { reducedMotion } = useSettings();

  const [sessionId] = useState(initialSession.id);
  const [money, setMoney] = useState(initialSession.money);
  const [lives, setLives] = useState(initialSession.lives);
  const [pressure, setPressure] = useState(initialSession.pressure);
  const [xp, setXp] = useState(initialSession.xp);

  const [currentTurn, setCurrentTurn] = useState<TurnPayload>(initialTurn);
  const [messages, setMessages] = useState<ChatMessage[]>([
    {
      id: `scam-${initialTurn.id}`,
      sender: 'scammer',
      text: initialTurn.scammer_message,
    },
  ]);

  // Typewriter state for latest scammer message
  const [typedChars, setTypedChars] = useState<number>(
    reducedMotion ? initialTurn.scammer_message.length : 0,
  );
  const [isTyping, setIsTyping] = useState<boolean>(!reducedMotion);

  // Submission & Sensei feedback popup
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [pendingResult, setPendingResult] = useState<SubmitChoiceResponse | null>(null);
  const [history, setHistory] = useState<ChoiceLogItem[]>([]);
  const [rateLimitNotice, setRateLimitNotice] = useState<string | null>(null);

  // Juice effects
  const [shakeActive, setShakeActive] = useState(false);
  const [flashTone, setFlashTone] = useState<'red' | 'green' | null>(null);
  const [walletTrend, setWalletTrend] = useState<'down' | 'up' | null>(null);
  const [floatingTag, setFloatingTag] = useState<{
    id: number;
    text: string;
    tone: 'danger' | 'safe';
  } | null>(null);

  const chatEndRef = useRef<HTMLDivElement | null>(null);

  // Typewriter effect for currentTurn.scammer_message
  useEffect(() => {
    const fullText = currentTurn.scammer_message;
    if (reducedMotion) {
      setTypedChars(fullText.length);
      setIsTyping(false);
      return;
    }

    setTypedChars(0);
    setIsTyping(true);

    const intervalId = window.setInterval(() => {
      setTypedChars((prev) => {
        const next = Math.min(fullText.length, prev + 2);
        if (next < fullText.length && next % 4 === 0) {
          soundEngine.play('blip');
        }
        if (next >= fullText.length) {
          window.clearInterval(intervalId);
          setIsTyping(false);
        }
        return next;
      });
    }, 24);

    return () => window.clearInterval(intervalId);
  }, [currentTurn.id, currentTurn.scammer_message, reducedMotion]);

  // Auto-scroll chat feed
  useEffect(() => {
    chatEndRef.current?.scrollIntoView({ behavior: reducedMotion ? 'auto' : 'smooth' });
  }, [messages.length, typedChars, reducedMotion]);

  const skipTyping = () => {
    if (isTyping) {
      setTypedChars(currentTurn.scammer_message.length);
      setIsTyping(false);
    }
  };

  const handleChoose = async (choice: PublicChoiceRow) => {
    if (isSubmitting || pendingResult) return;
    setRateLimitNotice(null);
    setIsSubmitting(true);
    soundEngine.play('click');

    // Append player bubble immediately for UI responsiveness (never money/score!)
    setMessages((prev) => [
      ...prev,
      {
        id: `player-${currentTurn.id}-${choice.id}`,
        sender: 'player',
        text: choice.text,
      },
    ]);

    try {
      const res = await gameApi.submitChoice(sessionId, choice.id);

      setMoney(res.new_money);
      setLives(res.new_lives);
      setPressure(res.new_pressure);
      setXp(res.new_xp);

      setHistory((prev) => [
        ...prev,
        {
          turnOrder: currentTurn.turn_order,
          scammerMessage: currentTurn.scammer_message,
          chosenText: choice.text,
          isTrap: res.is_trap,
          moneyDelta: res.money_delta,
          xpDelta: res.xp_delta,
          feedback: res.feedback,
          redFlagTag: res.red_flag_tag,
        },
      ]);

      if (res.is_trap) {
        soundEngine.play('trap');
        setWalletTrend('down');
        setFlashTone('red');
        if (!reducedMotion) {
          setShakeActive(true);
        }
        setFloatingTag({
          id: Date.now(),
          text:
            res.money_delta < 0
              ? `-₹${Math.abs(res.money_delta).toLocaleString('en-IN')}`
              : '-1 LIFE',
          tone: 'danger',
        });
      } else {
        soundEngine.play('correct');
        setWalletTrend('up');
        setFlashTone('green');
        setFloatingTag({
          id: Date.now(),
          text: `+${res.xp_delta} XP`,
          tone: 'safe',
        });
      }

      window.setTimeout(() => {
        setShakeActive(false);
        setFlashTone(null);
        setWalletTrend(null);
      }, 450);

      setPendingResult(res);
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'Network error';
      if (msg.includes('RATE_LIMIT_EXCEEDED')) {
        setRateLimitNotice('Hold on! Wait half a second between choices.');
        setMessages((prev) => prev.slice(0, -1));
      } else {
        onConnectionError(msg);
      }
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleContinueFromSensei = () => {
    if (!pendingResult) return;
    soundEngine.play('click');

    if (pendingResult.status === 'won' || pendingResult.status === 'lost' || !pendingResult.next_turn) {
      const finalStatus = pendingResult.status === 'active' ? 'won' : pendingResult.status;
      soundEngine.play(finalStatus === 'won' ? 'victory' : 'gameover');
      onFinish({
        scenario,
        status: finalStatus,
        finalMoney: pendingResult.new_money,
        finalLives: pendingResult.new_lives,
        earnedXp: pendingResult.new_xp,
        history,
      });
      return;
    }

    const next = pendingResult.next_turn;
    setPendingResult(null);
    setCurrentTurn(next);
    setMessages((prev) => [
      ...prev,
      {
        id: `scam-${next.id}`,
        sender: 'scammer',
        text: next.scammer_message,
      },
    ]);
  };

  // Keyboard support: 1/2/3 to pick choices, Enter to continue Sensei popup
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (pendingResult) {
        if (e.key === 'Enter' || e.key === ' ') {
          e.preventDefault();
          handleContinueFromSensei();
        }
        return;
      }

      if (isTyping || isSubmitting) {
        if (e.key === 'Enter' && isTyping) {
          e.preventDefault();
          skipTyping();
        }
        return;
      }

      if (e.key === '1' || e.key === '2' || e.key === '3') {
        const index = Number(e.key) - 1;
        const choice = currentTurn.choices[index];
        if (choice) {
          e.preventDefault();
          void handleChoose(choice);
        }
      }
    };

    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  });

  const pressureLabel =
    pressure >= 75
      ? 'PANIC!'
      : pressure >= 50
        ? 'HIGH'
        : pressure >= 25
          ? 'TENSE'
          : 'CALM';

  const pressureColor =
    pressure >= 75
      ? 'bg-[#ff3b3b]'
      : pressure >= 50
        ? 'bg-[#ffd23f]'
        : 'bg-[#a259ff]';

  return (
    <div
      className={`max-w-3xl mx-auto px-2 sm:px-4 py-3 sm:py-5 space-y-4 relative ${
        shakeActive ? 'animate-pixel-shake' : ''
      }`}
    >
      {/* Screen Flash Overlay */}
      {flashTone && (
        <div
          className={`fixed inset-0 z-40 pointer-events-none ${
            flashTone === 'red' ? 'bg-[#ff3b3b]/25' : 'bg-[#3ddc84]/20'
          }`}
        />
      )}

      {/* HUD TOP BAR */}
      <PixelBox variant="panel" className="p-3 sm:p-4">
        <div className="flex flex-wrap items-center justify-between gap-3 mb-3">
          <PixelButton variant="ghost" size="sm" onClick={onExit}>
            <ArrowLeft className="w-4 h-4" aria-hidden="true" />
            <span>QUIT</span>
          </PixelButton>

          <div className="font-pixel text-[10px] sm:text-xs text-[#29d0ff]">
            TURN {currentTurn.turn_order} · {scenario.scam_type}
          </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 items-center">
          {/* Wallet */}
          <div className="relative bg-[#0f0e1a] border-2 border-black px-3 py-2 flex items-center justify-between">
            <span className="font-pixel text-[10px] text-[#a6a2c4]">WALLET</span>
            <span
              className={`font-pixel text-xs sm:text-sm tabular-nums ${
                walletTrend === 'down'
                  ? 'text-[#ff3b3b]'
                  : walletTrend === 'up'
                    ? 'text-[#3ddc84]'
                    : money <= 15000
                      ? 'text-[#ff3b3b]'
                      : 'text-[#3ddc84]'
              }`}
            >
              ₹{money.toLocaleString('en-IN')}
            </span>

            {floatingTag && (
              <span
                key={floatingTag.id}
                className={`animate-float-step pointer-events-none absolute -top-4 right-2 font-pixel text-xs px-2 py-0.5 border-2 border-black ${
                  floatingTag.tone === 'danger'
                    ? 'bg-[#ff3b3b] text-[#f4f1de]'
                    : 'bg-[#3ddc84] text-[#0f0e1a]'
                }`}
              >
                {floatingTag.text}
              </span>
            )}
          </div>

          {/* 3 Trust Lives */}
          <div className="bg-[#0f0e1a] border-2 border-black px-3 py-2 flex items-center justify-between">
            <span className="font-pixel text-[10px] text-[#a6a2c4]">
              TRUST ({lives}/3)
            </span>
            <div className="flex items-center gap-1.5" aria-label={`${lives} of 3 trust lives left`}>
              {[1, 2, 3].map((i) => (
                <PixelHeart key={i} filled={i <= lives} size={22} />
              ))}
            </div>
          </div>

          {/* Scammer Pressure Bar */}
          <div className="bg-[#0f0e1a] border-2 border-black px-3 py-1.5">
            <PixelProgressBar
              value={pressure}
              max={100}
              label={`PRESSURE: ${pressureLabel}`}
              colorClass={pressureColor}
              segments={8}
            />
          </div>
        </div>
      </PixelBox>

      {/* PHONE-STYLE CHAT FRAME */}
      <PixelBox variant="dark" className="p-0 overflow-hidden">
        {/* Pixel Phone Speaker Notch & Scammer Caller Header */}
        <div className="bg-[#16142b] border-b-4 border-black px-3 sm:px-4 py-3">
          <div className="w-16 h-1.5 bg-[#0a0914] mx-auto mb-2.5 border border-[#2f2c57]" />
          <div className="flex items-center justify-between gap-3">
            <div className="flex items-center gap-3 min-w-0">
              <div className="border-2 border-black bg-[#0f0e1a] p-0.5 shrink-0">
                <PixelSprite sprite={scenario.sprite_key} size={44} />
              </div>
              <div className="min-w-0">
                <div className="font-pixel text-[10px] sm:text-xs text-[#ffd23f] truncate">
                  {SCAMMER_CALLER_NAMES[scenario.sprite_key]}
                </div>
                <div className="font-chat text-base sm:text-lg text-[#ff3b3b]">
                  Unknown Caller · Incoming Chat
                </div>
              </div>
            </div>
            <div className="font-pixel text-[10px] text-[#3ddc84] tabular-nums shrink-0">
              {xp} XP
            </div>
          </div>
        </div>

        {/* Chat Messages Feed */}
        <div
          className="p-3 sm:p-4 space-y-3 max-h-[340px] sm:max-h-[370px] overflow-y-auto bg-[#0f0e1a]"
          aria-live="polite"
          onClick={skipTyping}
        >
          {messages.map((msg, index) => {
            const isLatestScammer =
              msg.sender === 'scammer' && index === messages.length - 1;
            const visibleText = isLatestScammer
              ? msg.text.slice(0, typedChars)
              : msg.text;

            if (msg.sender === 'scammer') {
              return (
                <div key={msg.id} className="flex items-start gap-2.5 max-w-[92%]">
                  <div className="border-2 border-black bg-[#1d1b3a] p-0.5 shrink-0 hidden sm:block">
                    <PixelSprite sprite={scenario.sprite_key} size={32} />
                  </div>
                  <div
                    className="bg-[#2a1747] border-4 border-black px-3.5 py-2.5 font-chat text-xl sm:text-[22px] text-[#f4f1de] leading-snug"
                    style={{ boxShadow: '4px 4px 0 #000' }}
                  >
                    {visibleText}
                    {isLatestScammer && isTyping && (
                      <span className="inline-block ml-1 text-[#ffd23f] animate-pixel-blink">
                        ▌
                      </span>
                    )}
                  </div>
                </div>
              );
            }

            return (
              <div key={msg.id} className="flex justify-end">
                <div
                  className="max-w-[88%] bg-[#0f2b3d] border-4 border-black px-3.5 py-2.5 font-chat text-xl sm:text-[22px] text-[#f4f1de] leading-snug"
                  style={{ boxShadow: '4px 4px 0 #000' }}
                >
                  {msg.text}
                </div>
              </div>
            );
          })}

          {isTyping && (
            <div className="font-chat text-base text-[#a6a2c4]">
              Tap message or press Enter to fast-forward...
            </div>
          )}

          <div ref={chatEndRef} />
        </div>

        {/* 3 REPLY CHOICES */}
        <div className="bg-[#181633] border-t-4 border-black p-3 sm:p-4 space-y-2.5">
          <div className="flex items-center justify-between">
            <span className="font-pixel text-[10px] text-[#29d0ff]">
              CHOOSE YOUR REPLY (KEYS 1 / 2 / 3)
            </span>
            {isSubmitting && (
              <span className="font-pixel text-[10px] text-[#ffd23f]">
                VERIFYING...
              </span>
            )}
          </div>

          {rateLimitNotice && (
            <div className="bg-[#3b1219] border-2 border-black px-3 py-1.5 font-chat text-lg text-[#ffd23f]">
              {rateLimitNotice}
            </div>
          )}

          <div className="space-y-2.5">
            {currentTurn.choices.map((choice, idx) => (
              <button
                key={choice.id}
                disabled={isSubmitting || Boolean(pendingResult)}
                onClick={() => void handleChoose(choice)}
                className="w-full text-left min-h-[52px] bg-[#1d1b3a] hover:bg-[#2a2754] active:translate-x-[2px] active:translate-y-[2px] disabled:opacity-60 border-4 border-black px-3.5 py-2.5 flex items-start gap-3 cursor-pointer transition-colors"
                style={{
                  boxShadow:
                    'inset 3px 3px 0 rgba(255,255,255,0.12), 4px 4px 0 #000',
                }}
              >
                <span className="font-pixel text-xs bg-[#ffd23f] text-[#0f0e1a] border-2 border-black px-2 py-1 shrink-0 mt-0.5">
                  {idx + 1}
                </span>
                <span className="font-chat text-xl sm:text-[22px] text-[#f4f1de] leading-snug">
                  {choice.text}
                </span>
              </button>
            ))}
          </div>
        </div>
      </PixelBox>

      {/* SENSEI POP-UP AFTER EACH CHOICE */}
      <AnimatePresence>
        {pendingResult && (
          <motion.div
            initial={reducedMotion ? false : { opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={reducedMotion ? undefined : { opacity: 0 }}
            transition={{ duration: 0.14, ease: 'linear' }}
            className="fixed inset-0 z-50 bg-black/80 flex items-center justify-center p-3 sm:p-4"
            role="dialog"
            aria-modal="true"
            aria-label="Sensei Feedback"
          >
            <motion.div
              initial={reducedMotion ? false : { scale: 0.92, y: 12 }}
              animate={{ scale: 1, y: 0 }}
              transition={{ duration: 0.16, ease: 'linear' }}
              className="w-full max-w-lg"
            >
              <PixelBox
                variant={pendingResult.is_trap ? 'danger' : 'safe'}
                className="p-5 sm:p-6 space-y-4"
              >
                <div className="flex items-start gap-4">
                  <div className="border-4 border-black bg-[#0f0e1a] p-1 shrink-0">
                    <PixelSprite sprite="sensei" size={64} />
                  </div>

                  <div className="space-y-1.5 min-w-0 flex-1">
                    <div className="flex items-center gap-2 font-pixel text-xs sm:text-sm">
                      {pendingResult.is_trap ? (
                        <>
                          <ShieldAlert className="w-5 h-5 text-[#ff3b3b] shrink-0" aria-hidden="true" />
                          <span className="text-[#ff3b3b]">TRAP TRIGGERED!</span>
                        </>
                      ) : (
                        <>
                          <Sparkles className="w-5 h-5 text-[#3ddc84] shrink-0" aria-hidden="true" />
                          <span className="text-[#3ddc84]">SMART DEFENCE!</span>
                        </>
                      )}
                    </div>

                    <div className="font-chat text-lg text-[#ffd23f]">
                      RED FLAG: {RED_FLAG_LABELS[pendingResult.red_flag_tag]?.label ?? pendingResult.red_flag_tag}
                    </div>
                  </div>
                </div>

                <div className="bg-[#0f0e1a] border-4 border-black p-3.5 font-chat text-xl sm:text-[22px] text-[#f4f1de] leading-snug">
                  “{pendingResult.feedback}”
                </div>

                {/* Delta Summary Strip */}
                <div className="grid grid-cols-3 gap-2 text-center font-pixel text-[10px]">
                  <div className="bg-[#0f0e1a] border-2 border-black p-2">
                    <div className="text-[#a6a2c4] mb-1">WALLET</div>
                    <div className={pendingResult.money_delta < 0 ? 'text-[#ff3b3b]' : 'text-[#3ddc84]'}>
                      {pendingResult.money_delta < 0
                        ? `-₹${Math.abs(pendingResult.money_delta).toLocaleString('en-IN')}`
                        : '₹0 LOST'}
                    </div>
                  </div>
                  <div className="bg-[#0f0e1a] border-2 border-black p-2">
                    <div className="text-[#a6a2c4] mb-1">XP</div>
                    <div className="text-[#ffd23f]">+{pendingResult.xp_delta} XP</div>
                  </div>
                  <div className="bg-[#0f0e1a] border-2 border-black p-2">
                    <div className="text-[#a6a2c4] mb-1">LIVES</div>
                    <div className="text-[#f4f1de]">{pendingResult.new_lives}/3</div>
                  </div>
                </div>

                <PixelButton
                  variant={pendingResult.is_trap ? 'warning' : 'safe'}
                  size="lg"
                  className="w-full"
                  onClick={handleContinueFromSensei}
                >
                  {pendingResult.status === 'active'
                    ? 'CONTINUE [ENTER]'
                    : 'SEE RESULTS [ENTER]'}
                </PixelButton>
              </PixelBox>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
};
