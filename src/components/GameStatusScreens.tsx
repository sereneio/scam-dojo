import React, { useEffect, useState } from 'react';
import { PixelBox, PixelButton, PixelProgressBar } from './PixelBox';
import { PixelSprite } from './PixelSprites';

export const PixelLoadingScreen: React.FC<{ message?: string }> = ({
  message = 'LOADING CARTRIDGE...',
}) => {
  const [progress, setProgress] = useState(25);

  useEffect(() => {
    const id = window.setInterval(() => {
      setProgress((prev) => (prev >= 95 ? 30 : prev + 15));
    }, 180);
    return () => window.clearInterval(id);
  }, []);

  return (
    <div className="min-h-[60vh] flex items-center justify-center p-4">
      <PixelBox variant="panel" className="w-full max-w-md p-6 text-center space-y-5">
        <div className="flex justify-center">
          <PixelSprite sprite="sensei" size={64} />
        </div>
        <h2 className="font-pixel text-xs sm:text-sm text-[#ffd23f] leading-relaxed">
          {message}
        </h2>
        <PixelProgressBar value={progress} max={100} colorClass="bg-[#3ddc84]" segments={10} />
        <p className="font-chat text-lg text-[#a6a2c4]">
          Preparing secure dojo session...
        </p>
      </PixelBox>
    </div>
  );
};

interface ConnectionLostScreenProps {
  errorMessage?: string;
  onRetry: () => void;
  onBackHome?: () => void;
}

export const ConnectionLostScreen: React.FC<ConnectionLostScreenProps> = ({
  errorMessage,
  onRetry,
  onBackHome,
}) => {
  return (
    <div className="min-h-[65vh] flex items-center justify-center p-4">
      <PixelBox variant="danger" className="w-full max-w-lg p-6 sm:p-8 text-center space-y-5">
        <div className="font-pixel text-base sm:text-xl text-[#ff3b3b] tracking-wider">
          GAME OVER
        </div>
        <div className="font-pixel text-xs sm:text-sm text-[#ffd23f]">
          CONNECTION LOST
        </div>
        <div className="flex justify-center py-2">
          <PixelSprite sprite="upi" size={72} />
        </div>
        <p className="font-chat text-xl text-[#f4f1de]">
          Could not reach the Scam Dojo server. Check your network and try inserting the cartridge again.
        </p>
        {errorMessage && (
          <div className="bg-[#0f0e1a] border-2 border-black p-3 font-chat text-lg text-[#ff9e9e] break-words">
            {errorMessage}
          </div>
        )}
        <div className="flex flex-col sm:flex-row gap-3 justify-center pt-2">
          <PixelButton variant="warning" onClick={onRetry}>
            RETRY CONNECTION
          </PixelButton>
          {onBackHome && (
            <PixelButton variant="ghost" onClick={onBackHome}>
              BACK TO TITLE
            </PixelButton>
          )}
        </div>
      </PixelBox>
    </div>
  );
};
