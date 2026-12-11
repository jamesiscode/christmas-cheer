import React from 'react';
import { MagicMode } from '../types/presentation';
import { PipFull, RudolphGroup, SantaGroup } from './StorybookArt';

export interface ChristmasMagicBurst {
  id: number;
  mode: MagicMode;
}

type BaubleVariant = 'waves' | 'dots' | 'star' | 'chevron';

interface BaubleSpec {
  left: string;
  height: number;
  color: string;
  accent: string;
  variant: BaubleVariant;
  delay: string;
  size: number;
}

const DROPPING_BAUBLES: BaubleSpec[] = [
  { left: '6%', height: 112, color: '#D62828', accent: '#FDE68A', variant: 'waves', delay: '0.04s', size: 56 },
  { left: '19%', height: 158, color: '#F59E0B', accent: '#FFFDF7', variant: 'dots', delay: '0.18s', size: 62 },
  { left: '33%', height: 96, color: '#165B33', accent: '#FDE68A', variant: 'star', delay: '0.1s', size: 58 },
  { left: '49%', height: 138, color: '#2563EB', accent: '#E0F2FE', variant: 'chevron', delay: '0.22s', size: 60 },
  { left: '65%', height: 148, color: '#BE185D', accent: '#FCE7F3', variant: 'dots', delay: '0.14s', size: 56 },
  { left: '79%', height: 108, color: '#D62828', accent: '#FEF3C7', variant: 'star', delay: '0.07s', size: 60 },
  { left: '91%', height: 152, color: '#0F766E', accent: '#FDE68A', variant: 'waves', delay: '0.25s', size: 54 },
];

type GingerStyle = 'bowtie' | 'santahat' | 'scarf' | 'vest';

interface FloatingCastItem {
  left: string;
  bottom: string;
  delay: string;
  scale: number;
}

const GINGERBREAD_CAST: (FloatingCastItem & { style: GingerStyle; frosting: string })[] = [
  { left: '8%', bottom: '13%', delay: '0.05s', scale: 1.02, style: 'bowtie', frosting: '#FFFDF7' },
  { left: '24%', bottom: '24%', delay: '0.2s', scale: 0.94, style: 'santahat', frosting: '#FEF08A' },
  { left: '43%', bottom: '12%', delay: '0.12s', scale: 1.08, style: 'scarf', frosting: '#FFFDF7' },
  { left: '62%', bottom: '25%', delay: '0.28s', scale: 0.96, style: 'vest', frosting: '#BBF7D0' },
  { left: '80%', bottom: '14%', delay: '0.16s', scale: 1.04, style: 'bowtie', frosting: '#FECACA' },
  { left: '90%', bottom: '28%', delay: '0.32s', scale: 0.88, style: 'santahat', frosting: '#FFFDF7' },
];

type SnowmanHat = 'tophat' | 'beanie' | 'earmuffs' | 'santacap';

const SNOWMAN_CAST: (FloatingCastItem & { hat: SnowmanHat; scarf: string })[] = [
  { left: '9%', bottom: '14%', delay: '0.06s', scale: 1.04, hat: 'tophat', scarf: '#D62828' },
  { left: '27%', bottom: '26%', delay: '0.22s', scale: 0.94, hat: 'beanie', scarf: '#2563EB' },
  { left: '46%', bottom: '12%', delay: '0.12s', scale: 1.08, hat: 'earmuffs', scarf: '#165B33' },
  { left: '66%', bottom: '24%', delay: '0.26s', scale: 0.96, hat: 'santacap', scarf: '#F59E0B' },
  { left: '84%', bottom: '14%', delay: '0.16s', scale: 1.02, hat: 'tophat', scarf: '#BE185D' },
];

type CandyPalette = 'classic' | 'peppermint' | 'goldberry';

const CANDY_CANES: (FloatingCastItem & { palette: CandyPalette; tilt: number })[] = [
  { left: '8%', bottom: '13%', delay: '0.06s', scale: 1.04, palette: 'classic', tilt: -14 },
  { left: '23%', bottom: '26%', delay: '0.2s', scale: 0.95, palette: 'peppermint', tilt: 12 },
  { left: '39%', bottom: '12%', delay: '0.12s', scale: 1.08, palette: 'goldberry', tilt: -8 },
  { left: '56%', bottom: '25%', delay: '0.26s', scale: 0.98, palette: 'classic', tilt: 16 },
  { left: '72%', bottom: '13%', delay: '0.16s', scale: 1.05, palette: 'peppermint', tilt: -12 },
  { left: '87%', bottom: '24%', delay: '0.3s', scale: 0.92, palette: 'goldberry', tilt: 10 },
];

type TreePalette = 'classic' | 'frosted' | 'berry';

const MINI_TREES: (FloatingCastItem & { palette: TreePalette })[] = [
  { left: '8%', bottom: '12%', delay: '0.05s', scale: 1.04, palette: 'classic' },
  { left: '26%', bottom: '25%', delay: '0.2s', scale: 0.92, palette: 'frosted' },
  { left: '45%', bottom: '12%', delay: '0.12s', scale: 1.1, palette: 'berry' },
  { left: '66%', bottom: '24%', delay: '0.26s', scale: 0.95, palette: 'classic' },
  { left: '84%', bottom: '13%', delay: '0.16s', scale: 1.02, palette: 'frosted' },
];

const ELVES_CAST: (FloatingCastItem & { tunic: string; hat: string })[] = [
  { left: '9%', bottom: '13%', delay: '0.05s', scale: 1.02, tunic: '#165B33', hat: '#D62828' },
  { left: '28%', bottom: '25%', delay: '0.2s', scale: 0.94, tunic: '#D62828', hat: '#165B33' },
  { left: '48%', bottom: '12%', delay: '0.12s', scale: 1.08, tunic: '#0F766E', hat: '#F59E0B' },
  { left: '68%', bottom: '24%', delay: '0.26s', scale: 0.95, tunic: '#2563EB', hat: '#D62828' },
  { left: '85%', bottom: '13%', delay: '0.16s', scale: 1.02, tunic: '#165B33', hat: '#F59E0B' },
];

const BaubleSvg: React.FC<{ b: BaubleSpec }> = ({ b }) => (
  <svg width={b.size} height={Math.round(b.size * 1.14)} viewBox="0 0 56 64" className="-mt-1 drop-shadow-xl">
    <rect x="20" y="0" width="16" height="9" rx="3" fill="#FBBF24" />
    <circle cx="28" cy="36" r="24" fill={b.color} stroke="#FFFDF7" strokeWidth="2.2" />
    {b.variant === 'waves' && (
      <>
        <path d="M6,34 Q28,46 50,34" stroke={b.accent} strokeWidth="5" fill="none" />
        <path d="M10,24 Q28,33 46,24" stroke={b.accent} strokeWidth="3" strokeDasharray="5 4" fill="none" />
      </>
    )}
    {b.variant === 'dots' && (
      <>
        <circle cx="18" cy="30" r="3.5" fill={b.accent} />
        <circle cx="28" cy="24" r="3.5" fill={b.accent} />
        <circle cx="38" cy="31" r="3.5" fill={b.accent} />
        <circle cx="22" cy="43" r="3.5" fill={b.accent} />
        <circle cx="35" cy="44" r="3.5" fill={b.accent} />
      </>
    )}
    {b.variant === 'star' && (
      <polygon
        points="28,20 31,29 41,29 33,35 36,44 28,39 20,44 23,35 15,29 25,29"
        fill={b.accent}
      />
    )}
    {b.variant === 'chevron' && (
      <>
        <polyline points="7,31 18,38 28,31 38,38 49,31" stroke={b.accent} strokeWidth="4" fill="none" strokeLinecap="round" strokeLinejoin="round" />
        <polyline points="9,43 19,49 28,43 37,49 47,43" stroke={b.accent} strokeWidth="3" fill="none" strokeLinecap="round" strokeLinejoin="round" />
      </>
    )}
    <circle cx="19" cy="23" r="4.5" fill="#FFFFFF" opacity="0.45" />
  </svg>
);

const GingerbreadSvg: React.FC<{ style: GingerStyle; frosting: string }> = ({ style, frosting }) => (
  <svg width="86" height="96" viewBox="0 0 84 96" className="drop-shadow-lg">
    {style === 'santahat' && (
      <g>
        <path d="M24,18 Q42,-2 62,16 L54,22 L28,22 Z" fill="#D62828" />
        <rect x="24" y="16" width="34" height="7" rx="3.5" fill="#FFFDF7" />
        <circle cx="63" cy="16" r="5" fill="#FFFDF7" />
      </g>
    )}
    <circle cx="42" cy="28" r="16" fill="#B45309" stroke="#78350F" strokeWidth="2.5" />
    <path
      d="M15,48 Q27,44 31,50 L31,66 L21,86 Q16,92 25,92 L35,74 L49,74 L59,92 Q68,92 63,86 L53,66 L53,50 Q57,44 69,48 Q75,52 71,58 Q65,62 57,56 L57,44 Q42,40 27,44 L27,56 Q19,62 13,58 Q9,52 15,48 Z"
      fill="#B45309"
      stroke="#78350F"
      strokeWidth="2.5"
      strokeLinejoin="round"
    />
    {/* Icing cuffs */}
    <path d="M16,52 Q21,55 24,51" stroke={frosting} strokeWidth="3" strokeLinecap="round" fill="none" />
    <path d="M60,51 Q63,55 68,52" stroke={frosting} strokeWidth="3" strokeLinecap="round" fill="none" />

    <circle cx="36" cy="26" r="2.6" fill="#FFFDF7" />
    <circle cx="48" cy="26" r="2.6" fill="#FFFDF7" />
    <circle cx="32" cy="31" r="2.5" fill="#FCA5A5" opacity="0.7" />
    <circle cx="52" cy="31" r="2.5" fill="#FCA5A5" opacity="0.7" />
    <path d="M35,33 Q42,39 49,33" stroke="#FFFDF7" strokeWidth="2.5" strokeLinecap="round" fill="none" />

    {style === 'bowtie' && (
      <>
        <polygon points="34,43 42,47 34,51" fill="#D62828" />
        <polygon points="50,43 42,47 50,51" fill="#D62828" />
        <circle cx="42" cy="57" r="3.5" fill="#165B33" />
        <circle cx="42" cy="67" r="3.5" fill="#D62828" />
      </>
    )}
    {style === 'santahat' && (
      <>
        <circle cx="42" cy="52" r="3.5" fill="#22C55E" />
        <circle cx="42" cy="63" r="3.5" fill="#FBBF24" />
      </>
    )}
    {style === 'scarf' && (
      <>
        <rect x="29" y="41" width="26" height="8" rx="4" fill="#165B33" />
        <path d="M46,47 L52,65 L44,67 L40,49 Z" fill="#D62828" />
        <circle cx="42" cy="60" r="3.2" fill="#FFFDF7" />
      </>
    )}
    {style === 'vest' && (
      <>
        <path d="M31,44 L42,58 L53,44 L53,70 L31,70 Z" fill="#165B33" opacity="0.88" />
        <polygon points="42,52 44,57 49,57 45,60 46,65 42,62 38,65 39,60 35,57 40,57" fill="#FBBF24" />
      </>
    )}
  </svg>
);

const MagicSnowmanSvg: React.FC<{ hat: SnowmanHat; scarf: string }> = ({ hat, scarf }) => (
  <svg width="84" height="98" viewBox="0 0 84 98" className="drop-shadow-lg">
    {/* Twig arms */}
    <path d="M22,58 L6,44 M11,48 L7,39" stroke="#78350F" strokeWidth="3.2" strokeLinecap="round" />
    <path d="M62,58 L78,44 M73,48 L77,39" stroke="#78350F" strokeWidth="3.2" strokeLinecap="round" />
    {/* Snow body */}
    <circle cx="42" cy="72" r="21" fill="#FFFDF7" stroke="#CBD5E1" strokeWidth="2" />
    <circle cx="42" cy="48" r="16" fill="#FFFDF7" stroke="#CBD5E1" strokeWidth="2" />
    <circle cx="42" cy="27" r="13" fill="#FFFDF7" stroke="#CBD5E1" strokeWidth="2" />
    {/* Face */}
    <circle cx="37" cy="24" r="2" fill="#1E293B" />
    <circle cx="47" cy="24" r="2" fill="#1E293B" />
    <polygon points="42,27 54,30 42,32" fill="#F97316" />
    <path d="M36,33 Q42,37 48,33" stroke="#1E293B" strokeWidth="1.8" fill="none" strokeLinecap="round" />
    {/* Scarf */}
    <rect x="28" y="37" width="28" height="7" rx="3.5" fill={scarf} />
    <path d="M48,42 L56,57 L48,59 L43,43 Z" fill={scarf} />
    {/* Buttons */}
    <circle cx="42" cy="52" r="2.3" fill="#1E293B" />
    <circle cx="42" cy="61" r="2.3" fill="#1E293B" />
    <circle cx="42" cy="71" r="2.3" fill="#1E293B" />
    {/* Hat variants */}
    {hat === 'tophat' && (
      <g>
        <rect x="25" y="13" width="34" height="4.5" rx="2" fill="#1E293B" />
        <rect x="30" y="2" width="24" height="12" rx="2" fill="#1E293B" />
        <rect x="30" y="10" width="24" height="3.5" fill="#D62828" />
      </g>
    )}
    {hat === 'beanie' && (
      <g>
        <path d="M29,19 Q42,2 55,19 Z" fill="#D62828" />
        <rect x="27" y="15" width="30" height="6" rx="3" fill="#FFFDF7" stroke="#E2E8F0" strokeWidth="1" />
        <circle cx="42" cy="5" r="4.5" fill="#FFFDF7" />
      </g>
    )}
    {hat === 'earmuffs' && (
      <g>
        <path d="M28,25 Q42,6 56,25" stroke="#165B33" strokeWidth="3.5" fill="none" />
        <circle cx="28" cy="27" r="5" fill="#165B33" />
        <circle cx="56" cy="27" r="5" fill="#165B33" />
      </g>
    )}
    {hat === 'santacap' && (
      <g>
        <path d="M29,18 Q44,0 58,15 L52,20 L30,20 Z" fill="#D62828" />
        <rect x="27" y="15" width="29" height="5.5" rx="2.75" fill="#FFFDF7" />
        <circle cx="59" cy="15" r="4.5" fill="#FFFDF7" />
      </g>
    )}
  </svg>
);

const MagicCandyCaneSvg: React.FC<{ palette: CandyPalette; tilt: number }> = ({ palette, tilt }) => {
  const stripe1 = palette === 'peppermint' ? '#165B33' : '#D62828';
  const stripe2 = palette === 'peppermint' ? '#D62828' : palette === 'goldberry' ? '#F59E0B' : '#D62828';
  return (
    <svg
      width="68"
      height="92"
      viewBox="0 0 68 92"
      className="drop-shadow-lg"
      style={{ transform: `rotate(${tilt}deg)` }}
    >
      <path d="M48,28 C48,10 20,10 20,28 L20,82" stroke="#FFFDF7" strokeWidth="14" strokeLinecap="round" fill="none" />
      <path
        d="M48,28 C48,10 20,10 20,28 L20,82"
        stroke={stripe1}
        strokeWidth="14"
        strokeLinecap="round"
        strokeDasharray="9 14"
        fill="none"
      />
      <path
        d="M48,28 C48,10 20,10 20,28 L20,82"
        stroke={stripe2}
        strokeWidth="5"
        strokeLinecap="round"
        strokeDasharray="4 19"
        strokeDashoffset="9"
        fill="none"
      />
      {/* Ribbon bow */}
      <polygon points="10,48 20,53 10,58" fill="#FBBF24" />
      <polygon points="30,48 20,53 30,58" fill="#FBBF24" />
      <circle cx="20" cy="53" r="3" fill="#D62828" />
    </svg>
  );
};

const MagicTreeSvg: React.FC<{ palette: TreePalette }> = ({ palette }) => {
  const treeDark = palette === 'frosted' ? '#15803D' : palette === 'berry' ? '#065F46' : '#165B33';
  const treeLight = palette === 'frosted' ? '#22C55E' : palette === 'berry' ? '#10B981' : '#1E7A45';
  const orb1 = palette === 'frosted' ? '#38BDF8' : '#D62828';
  const orb2 = palette === 'frosted' ? '#E2E8F0' : '#FBBF24';
  return (
    <svg width="86" height="102" viewBox="0 0 86 102" className="drop-shadow-lg">
      <rect x="36" y="80" width="14" height="16" rx="2" fill="#78350F" />
      <polygon points="43,14 14,50 72,50" fill={treeLight} />
      <polygon points="43,32 10,68 76,68" fill={treeDark} />
      <polygon points="43,48 6,84 80,84" fill={treeLight} />
      {palette === 'frosted' && (
        <>
          <path d="M27,36 Q43,43 59,36" stroke="#FFFFFF" strokeWidth="3.5" fill="none" strokeLinecap="round" />
          <path d="M18,56 Q43,64 68,56" stroke="#FFFFFF" strokeWidth="3.5" fill="none" strokeLinecap="round" />
        </>
      )}
      <path d="M24,44 Q43,53 62,44" stroke="#FDE68A" strokeWidth="2.5" strokeDasharray="3 4" fill="none" />
      <path d="M16,66 Q43,76 70,66" stroke="#FDE68A" strokeWidth="2.5" strokeDasharray="3 4" fill="none" />
      <circle cx="35" cy="41" r="4" fill={orb1} />
      <circle cx="51" cy="45" r="4" fill={orb2} />
      <circle cx="28" cy="61" r="4.5" fill={orb2} />
      <circle cx="45" cy="64" r="4.5" fill={orb1} />
      <circle cx="60" cy="60" r="4" fill={orb2} />
      <circle cx="26" cy="76" r="4.5" fill={orb1} />
      <circle cx="57" cy="76" r="4.5" fill={orb1} />
      <polygon points="43,3 46,11 55,11 48,16 50,24 43,19 36,24 38,16 31,11 40,11" fill="#FBBF24" />
    </svg>
  );
};

const MagicElfSvg: React.FC<{ tunic: string; hat: string }> = ({ tunic, hat }) => (
  <svg width="86" height="96" viewBox="0 0 86 96" className="drop-shadow-lg">
    {/* Cheering raised arms */}
    <path d="M26,56 L11,36" stroke={tunic} strokeWidth="8" strokeLinecap="round" />
    <path d="M60,56 L75,36" stroke={tunic} strokeWidth="8" strokeLinecap="round" />
    <circle cx="10" cy="34" r="5" fill="#FDE68A" />
    <circle cx="76" cy="34" r="5" fill="#FDE68A" />
    {/* Boots */}
    <ellipse cx="32" cy="88" rx="8" ry="5" fill="#78350F" />
    <ellipse cx="54" cy="88" rx="8" ry="5" fill="#78350F" />
    {/* Body / Tunic */}
    <path d="M27,50 L59,50 L64,83 L22,83 Z" fill={tunic} stroke={tunic} strokeWidth="2" strokeLinejoin="round" />
    <rect x="24" y="65" width="38" height="6" fill="#1C2A22" />
    <rect x="38" y="64" width="10" height="8" rx="1.5" fill="#FBBF24" />
    {/* Head & Elf Ears */}
    <polygon points="24,33 16,28 24,39" fill="#FCD34D" />
    <polygon points="62,33 70,28 62,39" fill="#FCD34D" />
    <circle cx="43" cy="36" r="14" fill="#FDE68A" />
    <circle cx="38" cy="35" r="2.2" fill="#1E293B" />
    <circle cx="48" cy="35" r="2.2" fill="#1E293B" />
    <circle cx="34" cy="39" r="2.5" fill="#FCA5A5" />
    <circle cx="52" cy="39" r="2.5" fill="#FCA5A5" />
    <path d="M38,41 Q43,46 48,41" stroke="#D62828" strokeWidth="2.2" strokeLinecap="round" fill="none" />
    {/* Pointy Elf Hat */}
    <path d="M27,27 Q43,2 60,27 Z" fill={hat} />
    <rect x="25" y="23" width="36" height="6" rx="3" fill="#FFFDF7" />
    <circle cx="43" cy="6" r="4.5" fill="#FBBF24" />
  </svg>
);

export const ChristmasMagicLayer: React.FC<{ burst: ChristmasMagicBurst | null }> = ({ burst }) => {
  if (!burst) return null;

  const { mode } = burst;
  const showBaubles = mode === 'baubles' || mode === 'full';
  const showSleigh = mode === 'sleigh' || mode === 'full';

  return (
    <div key={burst.id} className="absolute inset-0 pointer-events-none overflow-hidden z-50">
      {/* 1. Varied Dropping Christmas Decoration Balls */}
      {showBaubles &&
        DROPPING_BAUBLES.map((b, idx) => (
          <div
            key={`bauble-${idx}`}
            className="absolute top-0 flex flex-col items-center anim-bauble-drop"
            style={{ left: b.left, animationDelay: b.delay }}
          >
            <div className="w-[3px] bg-amber-300 shadow" style={{ height: `${b.height}px` }} />
            <BaubleSvg b={b} />
          </div>
        ))}

      {/* 2. Flying Santa Sleigh + Reindeer + Rudolph */}
      {showSleigh && (
        <div className="absolute top-[230px] left-0 anim-sleigh-fly">
          <svg width="450" height="175" viewBox="0 0 450 175" className="drop-shadow-2xl">
            <path
              d="M0,118 Q95,90 190,104"
              stroke="#FDE68A"
              strokeWidth="6"
              strokeDasharray="10 8"
              fill="none"
              opacity="0.92"
            />
            <circle cx="28" cy="112" r="5" fill="#FDE68A" />
            <circle cx="62" cy="96" r="4" fill="#FEF3C7" />
            <circle cx="96" cy="108" r="6" fill="#FBBF24" />
            <SantaGroup cx={155} cy={72} scale={0.44} worried={false} />
            <path d="M78,108 L196,108 L186,142 L92,142 Q72,142 78,108 Z" fill="#D62828" stroke="#FDE68A" strokeWidth="3" />
            <path d="M68,154 L206,154 Q220,154 224,140" stroke="#FBBF24" strokeWidth="6" strokeLinecap="round" fill="none" />
            <line x1="196" y1="114" x2="310" y2="86" stroke="#FBBF24" strokeWidth="4" />
            <polygon points="354,76 448,20 448,136" fill="#FCA5A5" opacity="0.34" />
            <RudolphGroup cx={274} cy={80} scale={0.45} mood="happy" glowingNose={false} />
            <RudolphGroup cx={340} cy={74} scale={0.56} mood="happy" glowingNose={true} />
          </svg>
        </div>
      )}

      {/* 3. Varied Gingerbread Men */}
      {mode === 'gingerbread' &&
        GINGERBREAD_CAST.map((g, idx) => (
          <div
            key={`gb-${idx}`}
            className="absolute anim-magic-rise"
            style={{ left: g.left, bottom: g.bottom, animationDelay: g.delay, transform: `scale(${g.scale})` }}
          >
            <GingerbreadSvg style={g.style} frosting={g.frosting} />
          </div>
        ))}

      {/* 4. Varied Happy Snowmen */}
      {mode === 'snowmen' &&
        SNOWMAN_CAST.map((s, idx) => (
          <div
            key={`sm-${idx}`}
            className="absolute anim-magic-rise"
            style={{ left: s.left, bottom: s.bottom, animationDelay: s.delay, transform: `scale(${s.scale})` }}
          >
            <MagicSnowmanSvg hat={s.hat} scarf={s.scarf} />
          </div>
        ))}

      {/* 5. Varied Candy Canes */}
      {mode === 'candycanes' &&
        CANDY_CANES.map((c, idx) => (
          <div
            key={`cc-${idx}`}
            className="absolute anim-magic-rise"
            style={{ left: c.left, bottom: c.bottom, animationDelay: c.delay, transform: `scale(${c.scale})` }}
          >
            <MagicCandyCaneSvg palette={c.palette} tilt={c.tilt} />
          </div>
        ))}

      {/* 6. Varied Decorated Christmas Trees */}
      {mode === 'trees' &&
        MINI_TREES.map((tr, idx) => (
          <div
            key={`tr-${idx}`}
            className="absolute anim-magic-rise"
            style={{ left: tr.left, bottom: tr.bottom, animationDelay: tr.delay, transform: `scale(${tr.scale})` }}
          >
            <MagicTreeSvg palette={tr.palette} />
          </div>
        ))}

      {/* 7. Cheering Christmas Elves */}
      {mode === 'elves' &&
        ELVES_CAST.map((el, idx) => (
          <div
            key={`elf-${idx}`}
            className="absolute anim-magic-rise"
            style={{ left: el.left, bottom: el.bottom, animationDelay: el.delay, transform: `scale(${el.scale})` }}
          >
            {idx === 2 ? (
              <PipFull width={92} height={106} cheering />
            ) : (
              <MagicElfSvg tunic={el.tunic} hat={el.hat} />
            )}
          </div>
        ))}

      {/* 8. Full Grand Finale Mix (Slide 1 & Slide 29) */}
      {mode === 'full' && (
        <>
          <div className="absolute anim-magic-rise" style={{ left: '7%', bottom: '13%', animationDelay: '0.06s' }}>
            <GingerbreadSvg style="santahat" frosting="#FFFDF7" />
          </div>
          <div className="absolute anim-magic-rise" style={{ left: '22%', bottom: '20%', animationDelay: '0.18s' }}>
            <MagicSnowmanSvg hat="tophat" scarf="#D62828" />
          </div>
          <div className="absolute anim-magic-rise" style={{ left: '38%', bottom: '12%', animationDelay: '0.12s' }}>
            <MagicTreeSvg palette="classic" />
          </div>
          <div className="absolute anim-magic-rise" style={{ left: '54%', bottom: '18%', animationDelay: '0.24s' }}>
            <MagicCandyCaneSvg palette="peppermint" tilt={12} />
          </div>
          <div className="absolute anim-magic-rise" style={{ left: '68%', bottom: '13%', animationDelay: '0.14s' }}>
            <MagicElfSvg tunic="#165B33" hat="#D62828" />
          </div>
          <div className="absolute anim-magic-rise" style={{ left: '84%', bottom: '19%', animationDelay: '0.28s' }}>
            <GingerbreadSvg style="bowtie" frosting="#FEF08A" />
          </div>
        </>
      )}
    </div>
  );
};
