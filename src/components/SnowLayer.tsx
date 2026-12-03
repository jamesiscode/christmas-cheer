import React, { useMemo } from 'react';

const TOP_ORNAMENTS = [
  { left: '6%', stringH: 48, color: '#D62828', accent: '#FDE68A', delay: '0s' },
  { left: '16%', stringH: 30, color: '#F59E0B', accent: '#FFFDF7', delay: '0.6s' },
  { left: '78%', stringH: 36, color: '#D62828', accent: '#FEF3C7', delay: '1.1s' },
  { left: '91%', stringH: 54, color: '#22C55E', accent: '#FDE68A', delay: '0.3s' },
];

const TWINKLE_STARS = [
  { left: '11%', top: '20%', size: 12, delay: '0s' },
  { left: '28%', top: '12%', size: 15, delay: '0.7s' },
  { left: '46%', top: '16%', size: 11, delay: '1.3s' },
  { left: '64%', top: '11%', size: 14, delay: '0.4s' },
  { left: '84%', top: '22%', size: 13, delay: '1.1s' },
  { left: '53%', top: '78%', size: 12, delay: '0.9s' },
  { left: '22%', top: '82%', size: 11, delay: '1.5s' },
];

export const SnowLayer: React.FC<{ count?: number }> = ({ count = 26 }) => {
  const flakes = useMemo(
    () =>
      Array.from({ length: count }, (_, i) => ({
        id: i,
        char: i % 3 === 0 ? '❄' : '•',
        left: `${(i * 37 + 11) % 98}%`,
        fontSize: `${10 + ((i * 7) % 16)}px`,
        duration: `${6 + ((i * 5) % 8)}s`,
        delay: `-${(i * 1.7) % 12}s`,
      })),
    [count],
  );

  return (
    <div className="absolute inset-0 pointer-events-none overflow-hidden">
      {/* Gentle Twinkling Gold Stars */}
      {TWINKLE_STARS.map((st, idx) => (
        <span
          key={`star-${idx}`}
          className="absolute text-amber-200/75 anim-twinkle select-none"
          style={{ left: st.left, top: st.top, fontSize: `${st.size}px`, animationDelay: st.delay }}
        >
          ✦
        </span>
      ))}

      {/* Subtle Hanging Christmas Baubles */}
      {TOP_ORNAMENTS.map((orn, idx) => (
        <div
          key={`orn-${idx}`}
          className="absolute top-0 flex flex-col items-center anim-ornament-sway opacity-75"
          style={{ left: orn.left, animationDelay: orn.delay }}
        >
          <div className="w-[2px] bg-amber-300/60" style={{ height: `${orn.stringH}px` }} />
          <svg width="26" height="30" viewBox="0 0 26 30" className="-mt-0.5 drop-shadow">
            <rect x="9" y="0" width="8" height="4" rx="1.5" fill="#FBBF24" />
            <circle cx="13" cy="17" r="11" fill={orn.color} />
            <path d="M5,16 Q13,22 21,16" stroke={orn.accent} strokeWidth="2.5" fill="none" />
            <circle cx="9" cy="12" r="2.5" fill="#FFFFFF" opacity="0.55" />
          </svg>
        </div>
      ))}

      {/* Falling Snowflakes */}
      {flakes.map((f) => (
        <span
          key={f.id}
          className="snowflake"
          style={{
            left: f.left,
            fontSize: f.fontSize,
            animationDuration: f.duration,
            animationDelay: f.delay,
          }}
        >
          {f.char}
        </span>
      ))}
    </div>
  );
};
