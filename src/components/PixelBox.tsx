import React from 'react';

export type PixelVariant =
  | 'panel'
  | 'dark'
  | 'danger'
  | 'safe'
  | 'warning'
  | 'purple'
  | 'cyan';

interface PixelBoxProps extends React.HTMLAttributes<HTMLDivElement> {
  variant?: PixelVariant;
  borderColor?: string;
  children: React.ReactNode;
}

const VARIANT_STYLES: Record<PixelVariant, { bg: string; border: string; highlight: string }> = {
  panel: {
    bg: 'bg-[#1d1b3a]',
    border: '#000000',
    highlight: 'rgba(255, 255, 255, 0.14)',
  },
  dark: {
    bg: 'bg-[#0f0e1a]',
    border: '#000000',
    highlight: 'rgba(255, 255, 255, 0.08)',
  },
  danger: {
    bg: 'bg-[#3b1219]',
    border: '#000000',
    highlight: 'rgba(255, 59, 59, 0.3)',
  },
  safe: {
    bg: 'bg-[#103324]',
    border: '#000000',
    highlight: 'rgba(61, 220, 132, 0.25)',
  },
  warning: {
    bg: 'bg-[#382d0b]',
    border: '#000000',
    highlight: 'rgba(255, 210, 63, 0.3)',
  },
  purple: {
    bg: 'bg-[#2a1747]',
    border: '#000000',
    highlight: 'rgba(162, 89, 255, 0.3)',
  },
  cyan: {
    bg: 'bg-[#0f2b3d]',
    border: '#000000',
    highlight: 'rgba(41, 208, 255, 0.28)',
  },
};

/**
 * Reusable 8-bit container with stair-stepped pixel corners via layered box-shadows.
 * Zero border-radius, zero blur shadows.
 */
export const PixelBox: React.FC<PixelBoxProps> = ({
  variant = 'panel',
  borderColor,
  className = '',
  style,
  children,
  ...rest
}) => {
  const theme = VARIANT_STYLES[variant];
  const outerBorder = borderColor || theme.border;

  return (
    <div
      className={`relative ${theme.bg} text-[var(--text)] ${className}`}
      style={{
        margin: '4px',
        boxShadow: [
          `0 -4px 0 0 ${outerBorder}`,
          `0 4px 0 0 ${outerBorder}`,
          `-4px 0 0 0 ${outerBorder}`,
          `4px 0 0 0 ${outerBorder}`,
          `inset 4px 4px 0 0 ${theme.highlight}`,
          `inset -4px -4px 0 0 rgba(0,0,0,0.45)`,
          `6px 6px 0 2px #000000`,
        ].join(', '),
        ...style,
      }}
      {...rest}
    >
      {children}
    </div>
  );
};

interface PixelButtonProps extends React.ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: 'primary' | 'danger' | 'safe' | 'warning' | 'purple' | 'ghost';
  size?: 'sm' | 'md' | 'lg';
}

const BTN_STYLES: Record<NonNullable<PixelButtonProps['variant']>, string> = {
  primary:
    'bg-[#29d0ff] text-[#0f0e1a] hover:bg-[#5ce0ff] active:bg-[#1ab5e0]',
  danger:
    'bg-[#ff3b3b] text-[#f4f1de] hover:bg-[#ff5e5e] active:bg-[#d92626]',
  safe:
    'bg-[#3ddc84] text-[#0f0e1a] hover:bg-[#66e89f] active:bg-[#2bb86a]',
  warning:
    'bg-[#ffd23f] text-[#0f0e1a] hover:bg-[#ffe06b] active:bg-[#e6b820]',
  purple:
    'bg-[#a259ff] text-[#f4f1de] hover:bg-[#b87dff] active:bg-[#8438e6]',
  ghost:
    'bg-[#1d1b3a] text-[#f4f1de] hover:bg-[#2b2854] active:bg-[#141229]',
};

export const PixelButton: React.FC<PixelButtonProps> = ({
  variant = 'primary',
  size = 'md',
  className = '',
  disabled,
  children,
  ...rest
}) => {
  const sizeClass =
    size === 'sm'
      ? 'px-3 py-2 text-[10px] min-h-[40px]'
      : size === 'lg'
        ? 'px-5 py-3.5 text-xs sm:text-sm min-h-[52px]'
        : 'px-4 py-2.5 text-[11px] sm:text-xs min-h-[48px]';

  return (
    <button
      disabled={disabled}
      className={`font-pixel inline-flex items-center justify-center gap-2 border-4 border-black uppercase tracking-wider select-none cursor-pointer transition-transform duration-75 ${sizeClass} ${
        disabled
          ? 'bg-[#2a2845] text-[#6d698f] cursor-not-allowed opacity-70'
          : `${BTN_STYLES[variant]} active:translate-x-[3px] active:translate-y-[3px]`
      } ${className}`}
      style={{
        boxShadow: disabled
          ? '2px 2px 0 #000'
          : 'inset 3px 3px 0 rgba(255,255,255,0.28), inset -3px -3px 0 rgba(0,0,0,0.32), 4px 4px 0 #000',
      }}
      {...rest}
    >
      {children}
    </button>
  );
};

interface PixelProgressBarProps {
  value: number;
  max?: number;
  label?: string;
  colorClass?: string;
  segments?: number;
}

export const PixelProgressBar: React.FC<PixelProgressBarProps> = ({
  value,
  max = 100,
  label,
  colorClass = 'bg-[#29d0ff]',
  segments = 10,
}) => {
  const pct = Math.max(0, Math.min(100, Math.round((value / max) * 100)));
  const filledSegments = Math.round((pct / 100) * segments);

  return (
    <div className="w-full">
      {label && (
        <div className="flex items-center justify-between text-sm font-chat mb-1">
          <span>{label}</span>
          <span className="tabular-nums font-pixel text-[10px]">{pct}%</span>
        </div>
      )}
      <div
        className="grid gap-1 p-1 bg-[#0b0a14] border-2 border-black"
        style={{
          gridTemplateColumns: `repeat(${segments}, minmax(0, 1fr))`,
          boxShadow: '2px 2px 0 #000',
        }}
        role="progressbar"
        aria-valuenow={pct}
        aria-valuemin={0}
        aria-valuemax={100}
      >
        {Array.from({ length: segments }).map((_, idx) => (
          <div
            key={idx}
            className={`h-3 ${
              idx < filledSegments ? colorClass : 'bg-[#1c1a33]'
            }`}
          />
        ))}
      </div>
    </div>
  );
};

export const PixelHeart: React.FC<{ filled: boolean; size?: number }> = ({
  filled,
  size = 24,
}) => (
  <svg
    width={size}
    height={size}
    viewBox="0 0 11 10"
    shapeRendering="crispEdges"
    aria-hidden="true"
  >
    <path
      d="M2 0h2v1h1v1h1V1h1V0h2v1h1v1h1v3h-1v1H9v1H8v1H7v1H6v1H5V9H4V8H3V7H2V6H1V5H0V2h1V1h1V0z"
      fill="#000000"
    />
    <path
      d="M2 1h2v1h1v1h1V2h1V1h2v1h1v2H9v1H8v1H7v1H6v1H5V7H4V6H3V5H2V4H1V2h1V1z"
      fill={filled ? '#ff3b3b' : '#2e2b4f'}
    />
    {filled && <rect x="2" y="2" width="1" height="1" fill="#ff9e9e" />}
  </svg>
);

export const PixelStar: React.FC<{ filled: boolean; size?: number }> = ({
  filled,
  size = 18,
}) => (
  <svg
    width={size}
    height={size}
    viewBox="0 0 9 9"
    shapeRendering="crispEdges"
    aria-hidden="true"
  >
    <rect x="4" y="0" width="1" height="9" fill={filled ? '#ffd23f' : '#3d3966'} />
    <rect x="3" y="2" width="3" height="5" fill={filled ? '#ffd23f' : '#3d3966'} />
    <rect x="0" y="3" width="9" height="2" fill={filled ? '#ffd23f' : '#3d3966'} />
    <rect x="2" y="5" width="5" height="2" fill={filled ? '#ffd23f' : '#3d3966'} />
    <rect x="1" y="7" width="2" height="2" fill={filled ? '#ffd23f' : '#3d3966'} />
    <rect x="6" y="7" width="2" height="2" fill={filled ? '#ffd23f' : '#3d3966'} />
    {filled && <rect x="4" y="2" width="1" height="2" fill="#fff5b8" />}
  </svg>
);
