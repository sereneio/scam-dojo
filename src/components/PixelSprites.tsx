import React from 'react';

export type SpriteKey =
  | 'banker'
  | 'cop'
  | 'recruiter'
  | 'lottery'
  | 'upi'
  | 'sensei'
  | 'player';

interface PixelSpriteProps {
  sprite: SpriteKey;
  size?: number;
  className?: string;
}

/**
 * 32x32 crisp pixel-art SVG sprites rendered with crispEdges.
 * Distinct character art for each scammer archetype, Sensei master, and player.
 */
export const PixelSprite: React.FC<PixelSpriteProps> = ({
  sprite,
  size = 64,
  className = '',
}) => {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 32 32"
      shapeRendering="crispEdges"
      className={`shrink-0 ${className}`}
      aria-hidden="true"
    >
      {/* Background plate */}
      <rect width="32" height="32" fill="#0f0e1a" />
      <rect x="1" y="1" width="30" height="30" fill="#181633" />

      {sprite === 'banker' && (
        <>
          {/* Slick Fake Banker: headset, suit & tie, sneaky smirk */}
          <rect x="9" y="4" width="14" height="4" fill="#1a1a2e" />
          <rect x="8" y="6" width="16" height="3" fill="#252540" />
          {/* Face */}
          <rect x="9" y="8" width="14" height="12" fill="#d99b66" />
          <rect x="9" y="8" width="2" height="4" fill="#1a1a2e" />
          <rect x="21" y="8" width="2" height="4" fill="#1a1a2e" />
          {/* Eyes & Glasses */}
          <rect x="10" y="12" width="5" height="3" fill="#000" />
          <rect x="17" y="12" width="5" height="3" fill="#000" />
          <rect x="11" y="13" width="3" height="1" fill="#29d0ff" />
          <rect x="18" y="13" width="3" height="1" fill="#29d0ff" />
          <rect x="15" y="13" width="2" height="1" fill="#000" />
          {/* Headset */}
          <rect x="7" y="11" width="2" height="5" fill="#ff3b3b" />
          <rect x="8" y="16" width="5" height="1" fill="#ccc" />
          <rect x="13" y="16" width="2" height="2" fill="#ff3b3b" />
          {/* Smirk */}
          <rect x="13" y="17" width="6" height="1" fill="#703d1f" />
          <rect x="18" y="16" width="2" height="1" fill="#703d1f" />
          {/* Suit & Red Tie */}
          <rect x="6" y="21" width="20" height="10" fill="#1f2d4d" />
          <rect x="13" y="21" width="6" height="10" fill="#f4f1de" />
          <rect x="15" y="21" width="2" height="9" fill="#ff3b3b" />
          <rect x="14" y="21" width="4" height="2" fill="#ff3b3b" />
          {/* Gold badge */}
          <rect x="20" y="24" width="4" height="2" fill="#ffd23f" />
        </>
      )}

      {sprite === 'cop' && (
        <>
          {/* Fake CBI / Customs Officer: peaked khaki cap, shades, badge */}
          <rect x="7" y="3" width="18" height="4" fill="#8b6f3d" />
          <rect x="8" y="2" width="16" height="2" fill="#a3854d" />
          <rect x="15" y="4" width="2" height="2" fill="#ffd23f" />
          <rect x="6" y="7" width="20" height="2" fill="#1b1410" />
          {/* Face */}
          <rect x="9" y="9" width="14" height="11" fill="#c98856" />
          {/* Aviator shades */}
          <rect x="10" y="11" width="5" height="3" fill="#000" />
          <rect x="17" y="11" width="5" height="3" fill="#000" />
          <rect x="11" y="12" width="2" height="1" fill="#ff3b3b" />
          <rect x="18" y="12" width="2" height="1" fill="#ff3b3b" />
          <rect x="15" y="11" width="2" height="1" fill="#ffd23f" />
          {/* Heavy Mustache */}
          <rect x="11" y="15" width="10" height="2" fill="#1a120c" />
          <rect x="10" y="16" width="2" height="2" fill="#1a120c" />
          <rect x="20" y="16" width="2" height="2" fill="#1a120c" />
          <rect x="14" y="18" width="4" height="1" fill="#632e15" />
          {/* Khaki Uniform */}
          <rect x="5" y="21" width="22" height="10" fill="#8b6f3d" />
          <rect x="6" y="21" width="4" height="2" fill="#ff3b3b" />
          <rect x="22" y="21" width="4" height="2" fill="#ff3b3b" />
          <rect x="15" y="21" width="2" height="10" fill="#634d25" />
          <rect x="19" y="24" width="4" height="4" fill="#ffd23f" />
          <rect x="20" y="25" width="2" height="2" fill="#fff5b8" />
        </>
      )}

      {sprite === 'recruiter' && (
        <>
          {/* Fake HR Recruiter: flashy headphones, laptop collar, dollar eyes */}
          <rect x="8" y="4" width="16" height="5" fill="#4a1942" />
          <rect x="7" y="7" width="3" height="8" fill="#4a1942" />
          <rect x="22" y="7" width="3" height="8" fill="#4a1942" />
          {/* Face */}
          <rect x="10" y="8" width="12" height="12" fill="#e0a97d" />
          {/* Neon Headphones */}
          <rect x="7" y="9" width="2" height="6" fill="#a259ff" />
          <rect x="23" y="9" width="2" height="6" fill="#a259ff" />
          <rect x="8" y="3" width="16" height="2" fill="#a259ff" />
          {/* Eyes */}
          <rect x="11" y="12" width="3" height="2" fill="#1a1a2e" />
          <rect x="18" y="12" width="3" height="2" fill="#1a1a2e" />
          <rect x="12" y="12" width="1" height="2" fill="#3ddc84" />
          <rect x="19" y="12" width="1" height="2" fill="#3ddc84" />
          {/* Big fake smile */}
          <rect x="13" y="16" width="6" height="2" fill="#fff" />
          {/* Jacket */}
          <rect x="6" y="21" width="20" height="10" fill="#a259ff" />
          <rect x="11" y="21" width="10" height="10" fill="#1d1b3a" />
          <rect x="14" y="23" width="4" height="4" fill="#ffd23f" />
        </>
      )}

      {sprite === 'lottery' && (
        <>
          {/* Flashy Lottery Host: golden crown/hair, star shades, tux */}
          <rect x="9" y="3" width="14" height="4" fill="#ffd23f" />
          <rect x="10" y="5" width="12" height="3" fill="#ff9f1c" />
          {/* Face */}
          <rect x="9" y="8" width="14" height="12" fill="#c7844e" />
          {/* Star Shades */}
          <rect x="9" y="11" width="6" height="4" fill="#ffd23f" />
          <rect x="17" y="11" width="6" height="4" fill="#ffd23f" />
          <rect x="10" y="12" width="4" height="2" fill="#000" />
          <rect x="18" y="12" width="4" height="2" fill="#000" />
          <rect x="15" y="12" width="2" height="1" fill="#ffd23f" />
          {/* Wide Grin */}
          <rect x="12" y="16" width="8" height="2" fill="#ffffff" />
          {/* Tuxedo & Bowtie */}
          <rect x="5" y="21" width="22" height="10" fill="#171726" />
          <rect x="12" y="21" width="8" height="10" fill="#f4f1de" />
          <rect x="13" y="22" width="6" height="2" fill="#ff3b3b" />
          <rect x="15" y="22" width="2" height="2" fill="#ffd23f" />
          {/* Mic */}
          <rect x="23" y="18" width="3" height="4" fill="#999" />
          <rect x="24" y="22" width="1" height="8" fill="#444" />
        </>
      )}

      {sprite === 'upi' && (
        <>
          {/* UPI Trickster: dark purple hoodie, glowing cyan mask/visor, QR badge */}
          <rect x="6" y="3" width="20" height="18" fill="#2a1747" />
          <rect x="8" y="5" width="16" height="15" fill="#110b1f" />
          {/* Glowing Eyes */}
          <rect x="10" y="11" width="4" height="2" fill="#29d0ff" />
          <rect x="18" y="11" width="4" height="2" fill="#29d0ff" />
          {/* Bandana Mask */}
          <rect x="9" y="15" width="14" height="5" fill="#4f2d80" />
          <rect x="11" y="17" width="10" height="1" fill="#ff3b3b" />
          {/* Hoodie Torso */}
          <rect x="5" y="21" width="22" height="10" fill="#3a2063" />
          {/* Mini QR graphic on chest */}
          <rect x="12" y="23" width="8" height="7" fill="#f4f1de" />
          <rect x="13" y="24" width="2" height="2" fill="#000" />
          <rect x="17" y="24" width="2" height="2" fill="#000" />
          <rect x="15" y="26" width="2" height="2" fill="#000" />
          <rect x="13" y="28" width="2" height="1" fill="#000" />
          <rect x="17" y="28" width="2" height="1" fill="#000" />
        </>
      )}

      {sprite === 'sensei' && (
        <>
          {/* Cyber Sensei: white hair bun, cyan headband, wise white beard, gi */}
          <rect x="13" y="2" width="6" height="4" fill="#f4f1de" />
          <rect x="8" y="6" width="16" height="3" fill="#29d0ff" />
          <rect x="14" y="6" width="4" height="3" fill="#ffd23f" />
          {/* Face */}
          <rect x="9" y="9" width="14" height="9" fill="#e6b187" />
          {/* Brows & Calm Eyes */}
          <rect x="10" y="11" width="4" height="1" fill="#f4f1de" />
          <rect x="18" y="11" width="4" height="1" fill="#f4f1de" />
          <rect x="11" y="12" width="2" height="2" fill="#0f0e1a" />
          <rect x="19" y="12" width="2" height="2" fill="#0f0e1a" />
          {/* Long Wise Beard */}
          <rect x="10" y="16" width="12" height="3" fill="#f4f1de" />
          <rect x="12" y="19" width="8" height="4" fill="#f4f1de" />
          <rect x="14" y="23" width="4" height="2" fill="#dcd8c0" />
          {/* Dojo Gi */}
          <rect x="5" y="21" width="22" height="10" fill="#1d4ed8" />
          <rect x="11" y="21" width="10" height="10" fill="#29d0ff" />
          <rect x="6" y="27" width="20" height="3" fill="#000" />
          <rect x="14" y="27" width="4" height="3" fill="#ffd23f" />
        </>
      )}

      {sprite === 'player' && (
        <>
          {/* Player Hero */}
          <rect x="9" y="4" width="14" height="5" fill="#1b1b2f" />
          <rect x="9" y="9" width="14" height="11" fill="#d99b66" />
          <rect x="11" y="12" width="2" height="2" fill="#000" />
          <rect x="19" y="12" width="2" height="2" fill="#000" />
          <rect x="14" y="16" width="4" height="1" fill="#703d1f" />
          <rect x="6" y="21" width="20" height="10" fill="#3ddc84" />
          <rect x="13" y="21" width="6" height="10" fill="#0f0e1a" />
        </>
      )}
    </svg>
  );
};
