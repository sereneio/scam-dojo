import React, { useState } from 'react';
import { AlertTriangle, ArrowLeft, CheckSquare, Send } from 'lucide-react';
import { useCommunityReports, useSubmitScamReport } from '../hooks/useScamDojo';
import type { ScamChannel } from '../lib/database.types';
import { soundEngine } from '../lib/soundEngine';
import { ConnectionLostScreen, PixelLoadingScreen } from './GameStatusScreens';
import { PixelBox, PixelButton } from './PixelBox';

interface ReportScamScreenProps {
  onBack: () => void;
}

const CHANNELS: ScamChannel[] = [
  'WhatsApp',
  'SMS',
  'Phone Call',
  'UPI App',
  'Telegram/Job Portal',
  'Email',
];

export const ReportScamScreen: React.FC<ReportScamScreenProps> = ({ onBack }) => {
  const { data: reports, isLoading, error, refetch } = useCommunityReports();
  const submitReport = useSubmitScamReport();

  const [channel, setChannel] = useState<ScamChannel>('WhatsApp');
  const [message, setMessage] = useState('');
  const [submitted, setSubmitted] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    soundEngine.play('click');
    setSubmitted(false);
    try {
      await submitReport.mutateAsync({ message, channel });
      soundEngine.play('correct');
      setMessage('');
      setSubmitted(true);
    } catch {
      // handled by submitReport.error
    }
  };

  if (isLoading) {
    return <PixelLoadingScreen message="LOADING SCAM INTEL FEED..." />;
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
          <AlertTriangle className="w-5 h-5 text-[#ffd23f]" aria-hidden="true" />
          <h1 className="font-pixel text-sm sm:text-lg text-[#ffd23f]">
            REPORT A SCAM
          </h1>
        </div>
      </div>

      {/* Submission Form */}
      <PixelBox variant="panel" className="p-5 space-y-4">
        <p className="font-chat text-xl text-[#f4f1de]">
          Received a suspicious SMS, WhatsApp threat, or fake UPI message? Share it below to warn other players. All reports are anonymized—10-digit phone numbers and UPI IDs are masked automatically.
        </p>

        <form onSubmit={(e) => void handleSubmit(e)} className="space-y-4">
          <div>
            <div className="font-pixel text-[10px] text-[#29d0ff] mb-2">
              SCAM CHANNEL
            </div>
            <div className="grid grid-cols-2 sm:grid-cols-3 gap-2">
              {CHANNELS.map((ch) => (
                <PixelButton
                  key={ch}
                  type="button"
                  size="sm"
                  variant={channel === ch ? 'warning' : 'ghost'}
                  onClick={() => {
                    soundEngine.play('click');
                    setChannel(ch);
                  }}
                >
                  {ch}
                </PixelButton>
              ))}
            </div>
          </div>

          <div>
            <div className="flex items-center justify-between mb-1">
              <label
                htmlFor="scam-message-input"
                className="font-pixel text-[10px] text-[#29d0ff]"
              >
                SCAM MESSAGE RECEIVED (10–600 CHARS)
              </label>
              <span className="font-chat text-lg text-[#a6a2c4] tabular-nums">
                {message.length}/600
              </span>
            </div>
            <textarea
              id="scam-message-input"
              required
              minLength={10}
              maxLength={600}
              rows={4}
              value={message}
              onChange={(e) => setMessage(e.target.value)}
              placeholder="Paste the scam text or describe what the caller said (never include your own OTP or passwords)..."
              className="w-full bg-[#0f0e1a] border-4 border-black p-3 font-chat text-xl text-[#f4f1de]"
            />
          </div>

          {submitReport.error && (
            <div className="bg-[#3b1219] border-2 border-black p-2.5 font-chat text-lg text-[#ff9e9e]">
              {(submitReport.error as Error).message}
            </div>
          )}

          {submitted && (
            <div className="bg-[#103324] border-2 border-black p-2.5 font-chat text-lg text-[#3ddc84] flex items-center gap-2">
              <CheckSquare className="w-4 h-4 shrink-0" aria-hidden="true" />
              <span>Submitted! Your anonymized alert is now live in the community feed.</span>
            </div>
          )}

          <div className="flex flex-wrap items-center justify-between gap-3">
            <span className="font-chat text-lg text-[#a6a2c4]">
              Lost money? Call <strong className="text-[#ffd23f]">1930</strong> or visit{' '}
              <span className="text-[#29d0ff]">cybercrime.gov.in</span>
            </span>

            <PixelButton
              type="submit"
              variant="safe"
              disabled={submitReport.isPending || message.trim().length < 10}
            >
              <Send className="w-4 h-4" aria-hidden="true" />
              <span>{submitReport.isPending ? 'SUBMITTING...' : 'SUBMIT ALERT'}</span>
            </PixelButton>
          </div>
        </form>
      </PixelBox>

      {/* Anonymised Community Feed */}
      <PixelBox variant="dark" className="p-5 space-y-4">
        <div className="flex items-center justify-between border-b-4 border-black pb-2">
          <h2 className="font-pixel text-xs sm:text-sm text-[#29d0ff]">
            COMMUNITY SCAM FEED (ANONYMISED)
          </h2>
          <span className="font-chat text-lg text-[#a6a2c4] tabular-nums">
            {reports?.length ?? 0} Recent
          </span>
        </div>

        <div className="space-y-3">
          {(!reports || reports.length === 0) && (
            <p className="font-chat text-xl text-[#a6a2c4]">
              No community reports yet. Be the first to alert fellow players!
            </p>
          )}
          {reports?.map((item) => (
            <div
              key={item.id}
              className="bg-[#1d1b3a] border-2 border-black p-3.5 space-y-1.5"
            >
              <div className="flex items-center justify-between gap-2 font-pixel text-[10px]">
                <span className="text-[#ffd23f]">{item.channel}</span>
                <span className="text-[#a6a2c4] font-chat text-base">
                  {new Date(item.created_at).toLocaleDateString('en-IN', {
                    day: '2-digit',
                    month: 'short',
                    year: 'numeric',
                  })}
                </span>
              </div>
              <p className="font-chat text-xl text-[#f4f1de] break-words">
                “{item.masked_message}”
              </p>
            </div>
          ))}
        </div>
      </PixelBox>
    </div>
  );
};
