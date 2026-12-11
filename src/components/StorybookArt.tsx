import React, { useId } from 'react';
import { PipSpotId } from '../types/presentation';

interface ArtDefsProps {
  prefix: string;
}

const ArtDefs: React.FC<ArtDefsProps> = ({ prefix }) => (
  <defs>
    <linearGradient id={`${prefix}-sky`} x1="0" y1="0" x2="0" y2="1">
      <stop offset="0%" stopColor="#143B5C" />
      <stop offset="65%" stopColor="#225B7E" />
      <stop offset="100%" stopColor="#DCEEF8" />
    </linearGradient>
    <linearGradient id={`${prefix}-day`} x1="0" y1="0" x2="0" y2="1">
      <stop offset="0%" stopColor="#CFEAF9" />
      <stop offset="100%" stopColor="#F7FCFF" />
    </linearGradient>
    <linearGradient id={`${prefix}-pine`} x1="0" y1="0" x2="0" y2="1">
      <stop offset="0%" stopColor="#2E8B57" />
      <stop offset="100%" stopColor="#14532D" />
    </linearGradient>
    <linearGradient id={`${prefix}-red`} x1="0" y1="0" x2="0" y2="1">
      <stop offset="0%" stopColor="#EF4444" />
      <stop offset="100%" stopColor="#B91C1C" />
    </linearGradient>
    <linearGradient id={`${prefix}-gold`} x1="0" y1="0" x2="1" y2="1">
      <stop offset="0%" stopColor="#FDE68A" />
      <stop offset="50%" stopColor="#F59E0B" />
      <stop offset="100%" stopColor="#B45309" />
    </linearGradient>
  </defs>
);

interface PipPeekProps {
  spotId: PipSpotId;
  x: number;
  y: number;
  scale?: number;
  rot?: number;
  isFound?: boolean;
  onPipFound?: (spotId: PipSpotId) => void;
}

export const PipPeekHotspot: React.FC<PipPeekProps> = ({
  spotId,
  x,
  y,
  scale = 0.56,
  rot = 8,
  isFound = false,
  onPipFound,
}) => {
  const handleTrigger = (e: React.MouseEvent | React.KeyboardEvent) => {
    e.stopPropagation();
    onPipFound?.(spotId);
  };

  if (isFound) {
    return null;
  }

  return (
    <g
      className={`pip-hotspot ${isFound ? 'found' : ''}`}
      data-pip-spot={spotId}
      transform={`translate(${x}, ${y}) rotate(${rot}) scale(${scale})`}
      onClick={handleTrigger}
      onKeyDown={(e) => {
        if (e.key === 'Enter' || e.key === ' ') {
          e.preventDefault();
          handleTrigger(e);
        }
      }}
      role="button"
      tabIndex={0}
      aria-label={`Hidden Pip the Elf Spot ${spotId}`}
    >
      <g className="pip-inner">
        <circle cx="38" cy="42" r="46" fill="transparent" />
        {isFound && (
          <circle
            cx="38"
            cy="42"
            r="44"
            fill="none"
            stroke="#FBBF24"
            strokeWidth="5"
            strokeDasharray="8 6"
          />
        )}
        <path d="M10,44 Q-2,38 3,52 Z" fill="#FDE0C6" />
        <path d="M66,44 Q78,38 73,52 Z" fill="#FDE0C6" />
        <circle cx="38" cy="48" r="26" fill="#FDE0C6" />
        <ellipse cx="22" cy="54" rx="5.5" ry="3.5" fill="#FCA5A5" opacity="0.72" />
        <ellipse cx="54" cy="54" rx="5.5" ry="3.5" fill="#FCA5A5" opacity="0.72" />
        <circle cx="28" cy="46" r="3.8" fill="#1C2A22" />
        <circle cx="29.3" cy="44.8" r="1.3" fill="#FFF" />
        <circle cx="48" cy="46" r="3.8" fill="#1C2A22" />
        <circle cx="49.3" cy="44.8" r="1.3" fill="#FFF" />
        <path d="M30,57 Q38,65 46,57" stroke="#991B1B" strokeWidth="2.5" strokeLinecap="round" fill="none" />
        <path d="M10,34 Q26,-6 74,4 Q54,18 66,34 Z" fill="#165B33" />
        <path d="M28,14 Q44,12 56,22" stroke="#D62828" strokeWidth="4" strokeLinecap="round" fill="none" />
        <rect x="8" y="29" width="60" height="10" rx="5" fill="#FFFDF7" />
        <circle cx="74" cy="5" r="6.5" fill="#F59E0B" />
        <circle cx="16" cy="68" r="6" fill="#FDE0C6" />
        <circle cx="60" cy="68" r="6" fill="#FDE0C6" />
      </g>
    </g>
  );
};

export const TinyPipReferenceSvg: React.FC = () => (
  <svg viewBox="0 0 110 110" className="w-full h-full" role="img" aria-label="Tiny Sneaky Pip reference">
    <ellipse cx="55" cy="96" rx="46" ry="18" fill="#165B33" opacity="0.22" />
    <g transform="translate(30, 32) rotate(8) scale(0.62)">
      <path d="M10,44 Q-2,38 3,52 Z" fill="#FDE0C6" />
      <path d="M66,44 Q78,38 73,52 Z" fill="#FDE0C6" />
      <circle cx="38" cy="48" r="26" fill="#FDE0C6" />
      <ellipse cx="22" cy="54" rx="5.5" ry="3.5" fill="#FCA5A5" opacity="0.7" />
      <ellipse cx="54" cy="54" rx="5.5" ry="3.5" fill="#FCA5A5" opacity="0.7" />
      <circle cx="28" cy="46" r="3.8" fill="#1C2A22" />
      <circle cx="29.3" cy="44.8" r="1.3" fill="#FFF" />
      <circle cx="48" cy="46" r="3.8" fill="#1C2A22" />
      <circle cx="49.3" cy="44.8" r="1.3" fill="#FFF" />
      <path d="M30,57 Q38,65 46,57" stroke="#991B1B" strokeWidth="2.5" strokeLinecap="round" fill="none" />
      <path d="M10,34 Q26,-6 74,4 Q54,18 66,34 Z" fill="#165B33" />
      <path d="M28,14 Q44,12 56,22" stroke="#D62828" strokeWidth="4" strokeLinecap="round" fill="none" />
      <rect x="8" y="29" width="60" height="10" rx="5" fill="#FFFDF7" />
      <circle cx="74" cy="5" r="6.5" fill="#F59E0B" />
      <circle cx="16" cy="68" r="6" fill="#FDE0C6" />
      <circle cx="60" cy="68" r="6" fill="#FDE0C6" />
    </g>
  </svg>
);

export const PipFull: React.FC<{ width?: number; height?: number; cheering?: boolean }> = ({
  width = 340,
  height = 380,
  cheering = false,
}) => {
  const p = useId().replace(/:/g, '');
  return (
    <svg viewBox="0 0 340 380" width={width} height={height} className="max-w-full max-h-full" role="img" aria-label="Pip the Christmas Elf">
      <ArtDefs prefix={p} />
      <ellipse cx="170" cy="352" rx="92" ry="18" fill="#165B33" opacity="0.14" />
      <path d="M126,315 L126,342 Q102,344 98,332 Q106,320 126,315 Z" fill="#14532D" />
      <path d="M214,315 L214,342 Q238,344 242,332 Q234,320 214,315 Z" fill="#14532D" />
      <circle cx="98" cy="330" r="5" fill="#FBBF24" />
      <circle cx="242" cy="330" r="5" fill="#FBBF24" />
      <rect x="132" y="280" width="24" height="44" rx="10" fill="#FFFDF7" stroke="#D62828" strokeWidth="4" />
      <rect x="184" y="280" width="24" height="44" rx="10" fill="#FFFDF7" stroke="#D62828" strokeWidth="4" />
      {cheering ? (
        <>
          <path d="M124,218 Q76,178 66,136" stroke="#1E7A44" strokeWidth="24" strokeLinecap="round" fill="none" />
          <circle cx="66" cy="134" r="14" fill="#FDE0C6" />
        </>
      ) : (
        <>
          <path d="M124,218 Q84,234 74,264" stroke="#1E7A44" strokeWidth="24" strokeLinecap="round" fill="none" />
          <circle cx="74" cy="264" r="14" fill="#FDE0C6" />
        </>
      )}
      <path d="M216,218 Q264,174 276,132" stroke="#1E7A44" strokeWidth="24" strokeLinecap="round" fill="none" />
      <circle cx="276" cy="130" r="14" fill="#FDE0C6" />
      <path d="M116,204 Q170,192 224,204 L240,290 Q170,308 100,290 Z" fill={`url(#${p}-pine)`} />
      <polygon points="122,202 140,224 156,206 170,228 184,206 200,224 218,202" fill="#D62828" />
      <rect x="112" y="246" width="116" height="16" rx="6" fill="#2D1E17" />
      <rect x="155" y="242" width="30" height="24" rx="5" fill="none" stroke="#FBBF24" strokeWidth="5" />
      <path d="M108,144 Q82,134 90,156 Q98,166 112,162 Z" fill="#FDE0C6" />
      <path d="M232,144 Q258,134 250,156 Q242,166 228,162 Z" fill="#FDE0C6" />
      <circle cx="170" cy="148" r="62" fill="#FDE0C6" />
      <ellipse cx="132" cy="162" rx="12" ry="8" fill="#FCA5A5" opacity="0.65" />
      <ellipse cx="208" cy="162" rx="12" ry="8" fill="#FCA5A5" opacity="0.65" />
      <path d="M118,116 Q142,102 162,120 Q180,104 202,118 Q214,108 222,120" fill="#A14A1F" />
      <circle cx="146" cy="146" r="8.5" fill="#1C2A22" />
      <circle cx="149" cy="143" r="3" fill="#FFFFFF" />
      <circle cx="194" cy="146" r="8.5" fill="#1C2A22" />
      <circle cx="197" cy="143" r="3" fill="#FFFFFF" />
      <circle cx="170" cy="156" r="4.5" fill="#F4A27E" />
      <path
        d="M148,168 Q170,190 192,168"
        stroke="#991B1B"
        strokeWidth="4.5"
        strokeLinecap="round"
        fill={cheering ? '#FCA5A5' : 'none'}
      />
      <path d="M106,112 Q140,18 258,34 Q212,68 234,112 Z" fill={`url(#${p}-pine)`} />
      <path d="M148,66 Q186,62 212,86" stroke="#D62828" strokeWidth="9" strokeLinecap="round" fill="none" opacity="0.88" />
      <rect x="102" y="100" width="136" height="22" rx="11" fill="#FFFDF7" stroke="#E5E7EB" strokeWidth="2" />
      <circle cx="258" cy="36" r="14" fill={`url(#${p}-gold)`} />
      <circle cx="262" cy="32" r="4" fill="#FEF3C7" />
    </svg>
  );
};

interface CharacterGroupProps {
  cx?: number;
  cy?: number;
  scale?: number;
  mood?: 'happy' | 'sad' | 'wink';
  glowingNose?: boolean;
  coatColor?: string;
  bellyColor?: string;
  scarfColor?: string;
  scarfAccent?: string;
  accessory?: 'bell' | 'earmuffs' | 'beanie' | 'starLights' | 'medal' | 'none';
}

export const RudolphGroup: React.FC<CharacterGroupProps> = ({
  cx = 120,
  cy = 120,
  scale = 1,
  mood = 'happy',
  glowingNose = true,
  coatColor = '#C2814C',
  bellyColor = '#F7DFC2',
  scarfColor = '#D62828',
  scarfAccent = '#FBBF24',
  accessory = 'bell',
}) => (
  <g transform={`translate(${cx}, ${cy}) scale(${scale})`}>
    {/* Body */}
    <ellipse cx="0" cy="86" rx="46" ry="52" fill={coatColor} />
    <ellipse cx="0" cy="88" rx="28" ry="36" fill={bellyColor} />

    {/* Scarf */}
    <path d="M-38,44 Q0,60 38,44 L34,64 Q0,78 -34,64 Z" fill={scarfColor} />
    <rect x="14" y="52" width="18" height="44" rx="7" fill={scarfColor} />
    <rect x="14" y="76" width="18" height="7" fill={scarfAccent} opacity="0.9" />

    {/* Collar Bell or Bowtie / Medal */}
    {accessory === 'bell' && <circle cx="0" cy="60" r="8" fill="#FBBF24" stroke="#B45309" strokeWidth="1.5" />}
    {accessory === 'starLights' && (
      <g>
        <polygon points="-14,55 0,61 -14,67" fill="#D62828" />
        <polygon points="14,55 0,61 14,67" fill="#D62828" />
        <circle cx="0" cy="61" r="4" fill="#FBBF24" />
      </g>
    )}
    {accessory === 'medal' && (
      <g>
        <polygon points="0,55 4,64 14,65 7,72 9,82 0,77 -9,82 -7,72 -14,65 -4,64" fill="#FBBF24" stroke="#B45309" strokeWidth="1.5" />
      </g>
    )}

    {/* Antlers */}
    <path
      d="M-24,-44 C-38,-72 -58,-76 -64,-92 M-42,-70 L-36,-90 M-50,-78 L-68,-74"
      stroke="#6B3E1C"
      strokeWidth="9"
      strokeLinecap="round"
      fill="none"
    />
    <path
      d="M24,-44 C38,-72 58,-76 64,-92 M42,-70 L36,-90 M50,-78 L68,-74"
      stroke="#6B3E1C"
      strokeWidth="9"
      strokeLinecap="round"
      fill="none"
    />

    {/* Optional Antler Decorations */}
    {accessory === 'earmuffs' && (
      <g>
        <circle cx="-46" cy="-76" r="7" fill="#165B33" />
        <circle cx="-54" cy="-82" r="5" fill="#D62828" />
      </g>
    )}
    {accessory === 'starLights' && (
      <g>
        <path d="M-56,-84 Q0,-46 56,-84" stroke="#165B33" strokeWidth="3" fill="none" />
        <circle cx="-38" cy="-72" r="5.5" fill="#FBBF24" className="anim-twinkle" />
        <circle cx="0" cy="-62" r="6" fill="#EF4444" className="anim-twinkle" />
        <circle cx="38" cy="-72" r="5.5" fill="#60A5FA" className="anim-twinkle" />
      </g>
    )}

    {/* Ears */}
    <ellipse cx="-52" cy="-24" rx="22" ry="12" transform="rotate(-24 -52 -24)" fill={coatColor} />
    <ellipse cx="-52" cy="-24" rx="13" ry="6" transform="rotate(-24 -52 -24)" fill="#F3C5A2" />
    <ellipse cx="52" cy="-24" rx="22" ry="12" transform="rotate(24 52 -24)" fill={coatColor} />
    <ellipse cx="52" cy="-24" rx="13" ry="6" transform="rotate(24 52 -24)" fill="#F3C5A2" />

    {/* Earmuffs Over Ears */}
    {accessory === 'earmuffs' && (
      <g>
        <path d="M-50,-16 Q0,-64 50,-16" stroke="#D62828" strokeWidth="7" fill="none" />
        <circle cx="-54" cy="-12" r="15" fill="#EF4444" stroke="#FFFDF7" strokeWidth="3" />
        <circle cx="54" cy="-12" r="15" fill="#EF4444" stroke="#FFFDF7" strokeWidth="3" />
      </g>
    )}

    {/* Head */}
    <ellipse cx="0" cy="-6" rx="50" ry="46" fill={coatColor} />
    <ellipse cx="0" cy="14" rx="34" ry="26" fill={bellyColor} />

    {/* Optional Winter Beanie */}
    {accessory === 'beanie' && (
      <g>
        <path d="M-38,-32 Q0,-76 38,-32 Z" fill="#2563EB" stroke="#1D4ED8" strokeWidth="2" />
        <rect x="-42" y="-36" width="84" height="14" rx="7" fill="#FFFDF7" />
        <circle cx="0" cy="-62" r="11" fill="#FFFDF7" />
      </g>
    )}

    {/* Eyes */}
    {mood === 'wink' ? (
      <>
        <path d="M-28,-12 Q-20,-20 -12,-12" stroke="#1C2A22" strokeWidth="4.5" strokeLinecap="round" fill="none" />
        <circle cx="20" cy="-12" r="8" fill="#1C2A22" />
        <circle cx="23" cy="-15" r="3" fill="#FFF" />
      </>
    ) : (
      <>
        <circle cx="-20" cy="-12" r="8" fill="#1C2A22" />
        <circle cx="-17" cy="-15" r="3" fill="#FFF" />
        <circle cx="20" cy="-12" r="8" fill="#1C2A22" />
        <circle cx="23" cy="-15" r="3" fill="#FFF" />
      </>
    )}

    {mood === 'sad' && <path d="M-28,6 Q-34,18 -28,22 Q-22,18 -28,6 Z" fill="#60A5FA" />}
    <ellipse cx="-32" cy="8" rx="9" ry="5.5" fill="#FCA5A5" opacity="0.6" />
    <ellipse cx="32" cy="8" rx="9" ry="5.5" fill="#FCA5A5" opacity="0.6" />

    {/* Mouth */}
    {mood === 'sad' ? (
      <path d="M-16,32 Q0,20 16,32" stroke="#5C3415" strokeWidth="4" strokeLinecap="round" fill="none" />
    ) : (
      <path d="M-18,24 Q0,40 18,24" stroke="#5C3415" strokeWidth="4" strokeLinecap="round" fill="none" />
    )}

    {/* Nose */}
    {glowingNose ? (
      <>
        <circle cx="0" cy="7" r="24" fill="#EF4444" opacity="0.28" className="anim-nose" />
        <circle cx="0" cy="7" r="14" fill="#EF4444" className="anim-nose" />
        <circle cx="-4" cy="2" r="4" fill="#FEE2E2" />
      </>
    ) : (
      <circle cx="0" cy="7" r="11" fill="#5C3415" />
    )}
  </g>
);

export const SantaGroup: React.FC<{ cx?: number; cy?: number; scale?: number; worried?: boolean }> = ({
  cx = 160,
  cy = 160,
  scale = 1,
  worried = false,
}) => (
  <g transform={`translate(${cx}, ${cy}) scale(${scale})`}>
    <path d="M-64,38 Q0,20 64,38 L78,136 Q0,152 -78,136 Z" fill="#D62828" />
    <rect x="-14" y="34" width="28" height="106" fill="#FFFDF7" />
    <rect x="-68" y="88" width="136" height="20" rx="6" fill="#1C2A22" />
    <rect x="-18" y="83" width="36" height="30" rx="6" fill="none" stroke="#FBBF24" strokeWidth="6" />
    <path d="M-58,52 Q-92,30 -96,-4" stroke="#D62828" strokeWidth="26" strokeLinecap="round" fill="none" />
    <circle cx="-96" cy="-8" r="15" fill="#165B33" />
    <path d="M58,52 Q92,30 96,-4" stroke="#D62828" strokeWidth="26" strokeLinecap="round" fill="none" />
    <circle cx="96" cy="-8" r="15" fill="#165B33" />
    <circle cx="0" cy="-16" r="46" fill="#FDE0C6" />
    <path d="M-46,-10 Q-54,48 0,62 Q54,48 46,-10 Q24,6 0,2 Q-24,6 -46,-10 Z" fill="#FFFFFF" />
    <ellipse cx="-16" cy="4" rx="18" ry="9" fill="#FFFDF7" stroke="#E5E7EB" strokeWidth="1.5" />
    <ellipse cx="16" cy="4" rx="18" ry="9" fill="#FFFDF7" stroke="#E5E7EB" strokeWidth="1.5" />
    {worried ? (
      <circle cx="0" cy="18" r="6" fill="#991B1B" />
    ) : (
      <path d="M-12,16 Q0,28 12,16" stroke="#991B1B" strokeWidth="4" strokeLinecap="round" fill="#FCA5A5" />
    )}
    <circle cx="-18" cy="-22" r="6" fill="#1C2A22" />
    <circle cx="-16" cy="-24" r="2" fill="#FFF" />
    <circle cx="18" cy="-22" r="6" fill="#1C2A22" />
    <circle cx="20" cy="-24" r="2" fill="#FFF" />
    <circle cx="0" cy="-10" r="8" fill="#F87171" />
    <ellipse cx="-30" cy="-10" rx="8" ry="5" fill="#FCA5A5" opacity="0.7" />
    <ellipse cx="30" cy="-10" rx="8" ry="5" fill="#FCA5A5" opacity="0.7" />
    {worried ? (
      <path d="M-28,-38 L-10,-32 M28,-38 L10,-32" stroke="#FFFFFF" strokeWidth="5" strokeLinecap="round" />
    ) : (
      <path d="M-28,-36 Q-18,-44 -10,-36 M10,-36 Q18,-44 28,-36" stroke="#FFFFFF" strokeWidth="5" strokeLinecap="round" fill="none" />
    )}
    <path d="M-48,-38 Q-10,-106 66,-68 Q40,-48 48,-38 Z" fill="#D62828" />
    <rect x="-52" y="-48" width="104" height="20" rx="10" fill="#FFFFFF" />
    <circle cx="68" cy="-66" r="14" fill="#FFFFFF" />
  </g>
);

export const SantaCardSvg: React.FC = () => (
  <svg viewBox="0 0 280 280" className="w-full h-full" role="img" aria-label="Jolly Santa Claus">
    <SantaGroup cx={140} cy={128} scale={0.92} worried={false} />
  </svg>
);

export const RudolphCardSvg: React.FC<{
  showPip5?: boolean;
  pip5Found?: boolean;
  onPipFound?: (id: PipSpotId) => void;
}> = ({ showPip5 = false, pip5Found = false, onPipFound }) => (
  <svg viewBox="0 0 260 280" className="w-full h-full" role="img" aria-label="Rudolph the Red-Nosed Reindeer">
    <RudolphGroup cx={130} cy={134} scale={0.95} mood="happy" glowingNose={true} />
    {showPip5 && (
      <PipPeekHotspot spotId={5} x={198} y={208} scale={0.46} rot={-8} isFound={pip5Found} onPipFound={onPipFound} />
    )}
  </svg>
);

export const ReindeerSlotSvg: React.FC<{ isRudolph?: boolean; variant?: 1 | 2 | 3 | 4 | 5 }> = ({
  isRudolph = false,
  variant = 1,
}) => {
  const configs: Record<
    1 | 2 | 3 | 4 | 5,
    {
      coatColor: string;
      bellyColor: string;
      scarfColor: string;
      scarfAccent: string;
      accessory: CharacterGroupProps['accessory'];
      mood: CharacterGroupProps['mood'];
      glowing: boolean;
    }
  > = {
    1: {
      coatColor: '#B8723E',
      bellyColor: '#F7DFC2',
      scarfColor: '#165B33',
      scarfAccent: '#FFFDF7',
      accessory: 'bell',
      mood: 'wink',
      glowing: false,
    },
    2: {
      coatColor: '#D49A5A',
      bellyColor: '#FFF3DC',
      scarfColor: '#D97706',
      scarfAccent: '#FEF3C7',
      accessory: 'earmuffs',
      mood: 'happy',
      glowing: false,
    },
    3: {
      coatColor: '#8B5A3C',
      bellyColor: '#EBD3B8',
      scarfColor: '#2563EB',
      scarfAccent: '#DBEAFE',
      accessory: 'beanie',
      mood: 'happy',
      glowing: false,
    },
    4: {
      coatColor: '#C98E5B',
      bellyColor: '#FAECD8',
      scarfColor: '#15803D',
      scarfAccent: '#FBBF24',
      accessory: 'starLights',
      mood: 'happy',
      glowing: false,
    },
    5: {
      coatColor: '#C2814C',
      bellyColor: '#F7DFC2',
      scarfColor: '#D62828',
      scarfAccent: '#FBBF24',
      accessory: 'medal',
      mood: 'happy',
      glowing: true,
    },
  };

  const cfg = configs[isRudolph ? 5 : variant];

  return (
    <svg viewBox="0 0 210 210" className="w-40 h-40">
      <RudolphGroup
        cx={105}
        cy={112}
        scale={0.66}
        mood={cfg.mood}
        glowingNose={cfg.glowing}
        coatColor={cfg.coatColor}
        bellyColor={cfg.bellyColor}
        scarfColor={cfg.scarfColor}
        scarfAccent={cfg.scarfAccent}
        accessory={cfg.accessory}
      />
    </svg>
  );
};

export const StorySceneSvg: React.FC<{
  pageNum: 1 | 2 | 3 | 4 | 5 | 6;
  pip2Found?: boolean;
  onPipFound?: (id: PipSpotId) => void;
}> = ({ pageNum, pip2Found = false, onPipFound }) => {
  const p = useId().replace(/:/g, '');

  if (pageNum === 1) {
    return (
      <svg viewBox="0 0 540 420" className="w-full h-full rounded-3xl" role="img" aria-label="Story Page 1: Meet Little Rudolph in snowy North Pole">
        <ArtDefs prefix={p} />
        <rect width="540" height="420" fill={`url(#${p}-day)`} />
        {/* Warm Morning Sun & Soft Distant Hills */}
        <circle cx="82" cy="64" r="36" fill="#FDE68A" opacity="0.9" />
        <circle cx="82" cy="64" r="52" fill="#FEF3C7" opacity="0.4" />
        <path d="M0,260 Q140,210 280,255 T540,240 L540,420 L0,420 Z" fill="#DDF0FA" />

        {/* Cozy North Pole Cabin on Left */}
        <g transform="translate(24, 212)">
          <rect x="64" y="-22" width="16" height="28" fill="#991B1B" />
          <circle cx="72" cy="-34" r="7" fill="#FFFFFF" opacity="0.7" />
          <circle cx="80" cy="-48" r="9" fill="#FFFFFF" opacity="0.55" />
          <rect x="6" y="14" width="84" height="58" rx="6" fill="#B45309" stroke="#78350F" strokeWidth="2.5" />
          <polygon points="-4,18 48,-16 100,18" fill="#D62828" />
          <path d="M-4,18 Q24,25 48,-14 Q74,25 100,18" stroke="#FFFFFF" strokeWidth="8" strokeLinecap="round" fill="none" />
          <rect x="20" y="34" width="22" height="22" rx="4" fill="#FDE68A" stroke="#78350F" strokeWidth="2" />
          <rect x="54" y="34" width="20" height="38" rx="4" fill="#165B33" />
        </g>

        {/* Snow Foreground */}
        <path d="M0,305 Q150,262 290,298 T540,285 L540,420 L0,420 Z" fill="#FFFFFF" />
        <path d="M0,342 Q210,310 540,346 L540,420 L0,420 Z" fill="#EEF7FC" />

        {/* Snow-dusted Pines */}
        <polygon points="452,144 510,295 394,295" fill={`url(#${p}-pine)`} />
        <path d="M430,196 Q452,206 474,196" stroke="#FFFFFF" strokeWidth="6" strokeLinecap="round" fill="none" />
        <circle cx="440" cy="236" r="6" fill="#D62828" />
        <circle cx="468" cy="252" r="6" fill="#FBBF24" />
        <polygon points="146,184 182,276 110,276" fill={`url(#${p}-pine)`} opacity="0.9" />

        {/* Striped North Pole Sign */}
        <rect x="358" y="218" width="12" height="86" fill="#FFFDF7" stroke="#D62828" strokeWidth="2.5" />
        <path d="M358,236 L370,228 M358,258 L370,250 M358,280 L370,272" stroke="#D62828" strokeWidth="5" />
        <circle cx="364" cy="212" r="8" fill="#FBBF24" />
        <rect x="320" y="220" width="88" height="30" rx="8" fill="#165B33" stroke="#FFFDF7" strokeWidth="2" />
        <text x="364" y="240" textAnchor="middle" fill="#FFFDF7" fontFamily="Fredoka" fontSize="13" fontWeight="700">NORTH POLE</text>

        {/* Meet Rudolph */}
        <RudolphGroup cx={246} cy={234} scale={1.14} mood="happy" glowingNose={true} />

        {/* Gentle Snowflakes */}
        <circle cx="170" cy="86" r="5" fill="#FFF" />
        <circle cx="290" cy="64" r="6" fill="#FFF" />
        <circle cx="408" cy="96" r="5" fill="#FFF" />
        <circle cx="492" cy="72" r="4" fill="#FFF" />
      </svg>
    );
  }

  if (pageNum === 2) {
    return (
      <svg viewBox="0 0 540 420" className="w-full h-full rounded-3xl" role="img" aria-label="Story Page 2: Two reindeer playing a ball game nearby while Rudolph sits sadly in the snow">
        <ArtDefs prefix={p} />
        <rect width="540" height="420" fill={`url(#${p}-day)`} />
        <circle cx="78" cy="62" r="30" fill="#FDE68A" opacity="0.85" />
        {/* Distant Hills & Pines */}
        <path d="M0,264 Q160,224 340,260 T540,244 L540,420 L0,420 Z" fill="#DDF0FA" />
        <polygon points="48,175 88,285 8,285" fill={`url(#${p}-pine)`} opacity="0.82" />
        <polygon points="488,154 532,286 444,286" fill={`url(#${p}-pine)`} opacity="0.88" />
        <path d="M0,296 Q160,262 320,295 T540,280 L540,420 L0,420 Z" fill="#FFFFFF" />
        <path d="M0,338 Q240,310 540,342 L540,420 L0,420 Z" fill="#EEF7FC" />

        {/* Playful Footprints in Snow */}
        <ellipse cx="332" cy="348" rx="9" ry="4" fill="#CBD5E1" />
        <ellipse cx="364" cy="356" rx="9" ry="4" fill="#CBD5E1" />
        <ellipse cx="406" cy="350" rx="9" ry="4" fill="#CBD5E1" />
        <ellipse cx="438" cy="358" rx="9" ry="4" fill="#CBD5E1" />

        {/* Two Reindeer with Distinct Accessories Playing Catch Closer to Rudolph */}
        <RudolphGroup
          cx={310}
          cy={232}
          scale={0.84}
          mood="happy"
          glowingNose={false}
          coatColor="#B8723E"
          scarfColor="#165B33"
          accessory="bell"
        />
        <RudolphGroup
          cx={454}
          cy={232}
          scale={0.84}
          mood="wink"
          glowingNose={false}
          coatColor="#8B5A3C"
          scarfColor="#2563EB"
          accessory="beanie"
        />

        {/* Toss Trajectory & Festive Red-and-Gold Striped Game Ball */}
        <path d="M326,158 Q382,74 438,158" stroke="#F59E0B" strokeWidth="4" strokeDasharray="8 6" fill="none" />
        <g className="anim-float">
          <circle cx="382" cy="108" r="21" fill="#D62828" stroke="#FFFDF7" strokeWidth="3" />
          <path d="M363,108 Q382,118 401,108" stroke="#FBBF24" strokeWidth="4" fill="none" />
          <path d="M366,97 Q382,104 398,97" stroke="#FFFDF7" strokeWidth="2.5" fill="none" />
        </g>

        {/* Playful Laugh Callout */}
        <rect x="336" y="46" width="96" height="32" rx="15" fill="#FFFDF7" stroke="#F59E0B" strokeWidth="2.5" />
        <text x="384" y="67" textAnchor="middle" fontFamily="Fredoka" fontSize="14" fontWeight="700" fill="#D62828">
          HA! HA! 🎈
        </text>

        {/* Sad Little Rudolph Nearby on Left */}
        <RudolphGroup cx={136} cy={244} scale={1.06} mood="sad" glowingNose={true} />
      </svg>
    );
  }

  if (pageNum === 3) {
    return (
      <svg viewBox="0 0 540 420" className="w-full h-full rounded-3xl" role="img" aria-label="Story Page 3: Thick swirling fog stops Santa's sleigh">
        <defs>
          <linearGradient id={`${p}-fogsky`} x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor="#334155" />
            <stop offset="55%" stopColor="#64748B" />
            <stop offset="100%" stopColor="#CBD5E1" />
          </linearGradient>
          <radialGradient id={`${p}-lantern`} cx="0.5" cy="0.5" r="0.5">
            <stop offset="0%" stopColor="#FEF08A" stopOpacity="0.95" />
            <stop offset="55%" stopColor="#FBBF24" stopOpacity="0.35" />
            <stop offset="100%" stopColor="#FBBF24" stopOpacity="0" />
          </radialGradient>
          <filter id={`${p}-mistblur`} x="-20%" y="-20%" width="140%" height="140%">
            <feGaussianBlur stdDeviation="8" />
          </filter>
        </defs>

        {/* Moody Misty Night Sky */}
        <rect width="540" height="420" fill={`url(#${p}-fogsky)`} />

        {/* Distant Faded Pines Disappearing Into Fog */}
        <polygon points="360,150 400,295 320,295" fill="#475569" opacity="0.35" />
        <polygon points="445,165 485,295 405,295" fill="#475569" opacity="0.25" />

        {/* Snow Ground */}
        <path d="M0,316 Q180,286 540,324 L540,420 L0,420 Z" fill="#E2E8F0" />
        <path d="M0,350 Q260,330 540,358 L540,420 L0,420 Z" fill="#F1F5F9" />

        {/* Back Swirling Fog Layer */}
        <g filter={`url(#${p}-mistblur)`} opacity="0.72">
          <ellipse cx="380" cy="115" rx="165" ry="52" fill="#E2E8F0" />
          <ellipse cx="420" cy="195" rx="175" ry="64" fill="#F1F5F9" />
          <ellipse cx="145" cy="96" rx="135" ry="44" fill="#CBD5E1" />
        </g>

        {/* Grounded Sleigh + Gift Sack */}
        <g transform="translate(0, 6)">
          <ellipse cx="105" cy="264" rx="40" ry="38" fill="#165B33" />
          <rect x="86" y="232" width="32" height="32" rx="4" fill="#F59E0B" />
          <rect x="64" y="246" width="28" height="28" rx="4" fill="#2563EB" />
          <path d="M56,272 L226,272 L244,328 L74,328 Q42,328 42,292 Z" fill="#B91C1C" stroke="#FDE68A" strokeWidth="3" />
          <path d="M36,342 L252,342 Q268,342 270,326" stroke="#F59E0B" strokeWidth="8" strokeLinecap="round" fill="none" />
          <SantaGroup cx={170} cy={204} scale={0.9} worried={true} />
        </g>

        {/* Santa's Small Brass Lantern Trying to Shine Into Thick Mist */}
        <circle cx="272" cy="198" r="56" fill={`url(#${p}-lantern)`} />
        <rect x="262" y="186" width="18" height="24" rx="4" fill="#FEF08A" stroke="#78350F" strokeWidth="3" />
        <path d="M262,186 Q271,176 280,186" fill="#78350F" />
        <path d="M286,196 L332,188" stroke="#FEF08A" strokeWidth="3" strokeDasharray="5 5" opacity="0.8" />

        {/* Thick Multi-Layered Front Fog Clouds & Wind Swirl Ribbons */}
        <g filter={`url(#${p}-mistblur)`} opacity="0.84">
          <ellipse cx="404" cy="248" rx="165" ry="62" fill="#F8FAFC" />
          <ellipse cx="328" cy="306" rx="150" ry="48" fill="#E2E8F0" />
          <ellipse cx="458" cy="148" rx="130" ry="46" fill="#E2E8F0" />
        </g>

        {/* Crisp Swirling Mist Curls so K3 Kids Clearly Read "Thick Swirling Fog!" */}
        <g stroke="#FFFFFF" strokeLinecap="round" fill="none" opacity="0.85">
          <path d="M288,162 C338,144 402,150 438,132 C456,122 448,100 426,108 C408,114 416,132 430,128" strokeWidth="6" />
          <path d="M254,236 C318,212 406,226 468,200 C492,190 482,162 456,174 C438,182 446,200 462,196" strokeWidth="7" />
          <path d="M214,296 C290,276 390,294 476,268 C504,260 494,234 468,244" strokeWidth="6" />
          <path d="M36,136 C96,120 156,126 196,112" strokeWidth="5" opacity="0.65" />
        </g>

        {/* Clear Visual "Can't See!" Question Bubble in the Mist */}
        <g className="anim-float">
          <rect x="332" y="218" width="152" height="44" rx="18" fill="#FFFFFF" fillOpacity="0.9" stroke="#64748B" strokeWidth="2.5" />
          <text x="408" y="247" textAnchor="middle" fontFamily="Fredoka" fontSize="22" fontWeight="700" fill="#334155">
            SO FOGGY! 🌫️
          </text>
        </g>
      </svg>
    );
  }

  if (pageNum === 4) {
    return (
      <svg viewBox="0 0 540 420" className="w-full h-full rounded-3xl" role="img" aria-label="Story Page 4: Santa sees Rudolph's bright nose cutting through the fog and asks for help">
        <defs>
          <linearGradient id={`${p}-night4`} x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor="#12304A" />
            <stop offset="65%" stopColor="#2A5876" />
            <stop offset="100%" stopColor="#D6E6F2" />
          </linearGradient>
          <linearGradient id={`${p}-beam4`} x1="1" y1="0.5" x2="0" y2="0.5">
            <stop offset="0%" stopColor="#FCA5A5" stopOpacity="0.72" />
            <stop offset="50%" stopColor="#FDE68A" stopOpacity="0.35" />
            <stop offset="100%" stopColor="#FDE68A" stopOpacity="0.04" />
          </linearGradient>
        </defs>
        <rect width="540" height="420" fill={`url(#${p}-night4)`} />
        <circle cx="80" cy="64" r="3.5" fill="#FEF3C7" className="anim-twinkle" />
        <circle cx="195" cy="48" r="4.5" fill="#FEF3C7" className="anim-twinkle" />
        <circle cx="430" cy="68" r="4" fill="#FEF3C7" className="anim-twinkle" />

        {/* Swirling Wisps of Fog Breaking Up */}
        <path d="M28,118 C92,102 150,114 204,98" stroke="#E2E8F0" strokeWidth="5" strokeLinecap="round" fill="none" opacity="0.45" />
        <path d="M350,122 C410,108 468,118 512,102" stroke="#E2E8F0" strokeWidth="5" strokeLinecap="round" fill="none" opacity="0.45" />

        <path d="M0,320 Q270,290 540,325 L540,420 L0,420 Z" fill="#F8FAFC" />

        {/* Bright Light Cone Shining Across From Rudolph's Nose */}
        <polygon points="354,236 85,105 85,342" fill={`url(#${p}-beam4)`} />

        {/* Santa Amazed + Golden Lightbulb Idea Moment */}
        <SantaGroup cx={160} cy={214} scale={0.94} worried={false} />
        <g transform="translate(264, 134)" className="anim-twinkle">
          <circle cx="0" cy="0" r="22" fill="#FEF08A" opacity="0.35" />
          <circle cx="0" cy="-2" r="13" fill="#FBBF24" stroke="#FFFDF7" strokeWidth="2.5" />
          <rect x="-5" y="10" width="10" height="6" rx="2" fill="#92400E" />
          <path d="M-22,-10 L-16,-6 M22,-10 L16,-6 M0,-24 L0,-18" stroke="#FEF08A" strokeWidth="3" strokeLinecap="round" />
        </g>

        <RudolphGroup cx={370} cy={232} scale={0.96} mood="happy" glowingNose={true} />
      </svg>
    );
  }

  if (pageNum === 5) {
    return (
      <svg viewBox="0 0 540 420" className="w-full h-full rounded-3xl" role="img" aria-label="Story Page 5: Rudolph guides Santa's flying sleigh over a snowy village">
        <ArtDefs prefix={p} />
        <rect width="540" height="420" fill={`url(#${p}-sky)`} />
        {/* Crescent Moon & Twinkling Stars */}
        <circle cx="468" cy="76" r="36" fill="#FEF3C7" />
        <circle cx="452" cy="68" r="32" fill="#184366" />
        <circle cx="78" cy="64" r="4" fill="#FDE68A" className="anim-twinkle" />
        <circle cx="210" cy="44" r="5" fill="#FDE68A" className="anim-twinkle" />
        <circle cx="332" cy="86" r="4" fill="#FDE68A" className="anim-twinkle" />
        <circle cx="144" cy="112" r="3.5" fill="#FEF3C7" className="anim-twinkle" />

        {/* Snowy Village Hills & Cozy Lit Houses */}
        <path d="M0,362 Q270,334 540,366 L540,420 L0,420 Z" fill="#FFFFFF" />
        {/* House 1 */}
        <g transform="translate(54, 332)">
          <rect x="4" y="6" width="52" height="42" fill="#D97706" rx="3" />
          <polygon points="-2,8 30,-16 62,8" fill="#D62828" />
          <rect x="14" y="18" width="12" height="14" rx="2" fill="#FEF08A" />
          <rect x="34" y="18" width="12" height="14" rx="2" fill="#FEF08A" />
        </g>
        {/* Outdoor Pine */}
        <polygon points="244,316 268,366 220,366" fill="#165B33" />
        <circle cx="244" cy="312" r="5" fill="#FBBF24" />
        {/* House 2 */}
        <g transform="translate(412, 334)">
          <rect x="4" y="6" width="56" height="40" fill="#165B33" rx="3" />
          <polygon points="-2,8 32,-16 66,8" fill="#D62828" />
          <rect x="14" y="18" width="14" height="14" rx="2" fill="#FEF08A" />
          <rect x="36" y="18" width="14" height="14" rx="2" fill="#FEF08A" />
        </g>

        {/* Golden Magic Stardust Wake */}
        <path d="M12,248 Q130,214 250,196" stroke="#FDE68A" strokeWidth="5" strokeDasharray="10 8" fill="none" opacity="0.85" />
        <circle cx="38" cy="238" r="4" fill="#FEF08A" />
        <circle cx="72" cy="222" r="5" fill="#FBBF24" />

        {/* Santa's Flying Sleigh + Gift Bag + Reindeer Team */}
        <g className="anim-float">
          <ellipse cx="108" cy="190" rx="40" ry="38" fill="#991B1B" />
          <rect x="92" y="160" width="24" height="22" rx="4" fill="#FBBF24" />
          <SantaGroup cx={178} cy={164} scale={0.54} worried={false} />
          <path d="M72,208 L224,208 L212,248 L88,248 Q64,248 72,208 Z" fill="#D62828" stroke="#FDE68A" strokeWidth="2.5" />
          <path d="M64,262 L234,262 Q246,262 248,248" stroke="#FBBF24" strokeWidth="6" strokeLinecap="round" fill="none" />
          <line x1="224" y1="220" x2="386" y2="188" stroke="#FBBF24" strokeWidth="4" />

          {/* Helper Reindeer Behind Rudolph */}
          <RudolphGroup cx={304} cy={184} scale={0.54} mood="happy" glowingNose={false} coatColor="#B8723E" scarfColor="#165B33" />

          {/* Bright Red Spotlight Beam Through Remaining Fog */}
          <polygon points="416,182 540,112 540,262" fill="#FCA5A5" opacity="0.34" />

          {/* Rudolph Leading Out Front */}
          <RudolphGroup cx={404} cy={176} scale={0.68} mood="happy" glowingNose={true} />
        </g>
      </svg>
    );
  }

  return (
    <svg viewBox="0 0 540 420" className="w-full h-full rounded-3xl" role="img" aria-label="Story Page 6: All friends cheering for Rudolph">
      <ArtDefs prefix={p} />
      <rect width="540" height="420" fill={`url(#${p}-sky)`} />
      <circle cx="84" cy="108" r="4" fill="#FDE68A" className="anim-twinkle" />
      <circle cx="468" cy="112" r="4" fill="#FEF3C7" className="anim-twinkle" />
      <path d="M0,312 Q270,280 540,315 L540,420 L0,420 Z" fill="#FFFFFF" />

      {/* Party Bunting & Glowing Bulbs */}
      <path d="M0,62 Q270,116 540,62" stroke="#FBBF24" strokeWidth="4" fill="none" />
      <polygon points="86,74 106,102 124,80" fill="#D62828" />
      <polygon points="168,86 188,114 206,90" fill="#2563EB" />
      <polygon points="248,92 268,120 288,92" fill="#22C55E" />
      <polygon points="332,90 352,114 370,86" fill="#D62828" />
      <polygon points="414,80 434,104 452,74" fill="#F59E0B" />

      {/* Festive Gift Boxes on Snow */}
      <rect x="34" y="294" width="44" height="38" rx="6" fill="#D62828" />
      <rect x="50" y="294" width="10" height="38" fill="#FBBF24" />
      <rect x="166" y="302" width="38" height="32" rx="6" fill="#165B33" />
      <rect x="180" y="302" width="10" height="32" fill="#FFFDF7" />

      {/* Cheering Distinct Reindeer Friends + Hero Rudolph Wearing Gold Star Medal */}
      <RudolphGroup cx={116} cy={250} scale={0.68} mood="wink" glowingNose={false} coatColor="#B8723E" scarfColor="#165B33" accessory="bell" />
      <RudolphGroup cx={422} cy={250} scale={0.68} mood="happy" glowingNose={false} coatColor="#8B5A3C" scarfColor="#2563EB" accessory="beanie" />
      <RudolphGroup cx={270} cy={222} scale={1.06} mood="happy" glowingNose={true} accessory="medal" />

      {/* Pip Spot #2 Peeking at Bottom Right */}
      <PipPeekHotspot spotId={2} x={470} y={320} scale={0.5} rot={10} isFound={pip2Found} onPipFound={onPipFound} />
      <text x="270" y="60" textAnchor="middle" fontFamily="Fredoka" fontSize="34" fontWeight="700" fill="#FEF3C7">
        ★ HOORAY, RUDOLPH! ★
      </text>
    </svg>
  );
};

export const ChristmasTreeSvg: React.FC<{
  includePip1?: boolean;
  pip1Found?: boolean;
  onPipFound?: (id: PipSpotId) => void;
}> = ({ includePip1 = false, pip1Found = false, onPipFound }) => {
  const p = useId().replace(/:/g, '');
  return (
    <svg viewBox="0 0 260 280" className="w-full h-full" role="img" aria-label="Decorated Christmas Tree">
      <ArtDefs prefix={p} />
      <ellipse cx="130" cy="256" rx="72" ry="12" fill="#165B33" opacity="0.16" />
      <rect x="112" y="218" width="36" height="38" rx="6" fill="#7C4A22" />
      <polygon points="130,36 186,118 74,118" fill={`url(#${p}-pine)`} />
      <polygon points="130,84 206,174 54,174" fill={`url(#${p}-pine)`} />
      <polygon points="130,136 226,228 34,228" fill={`url(#${p}-pine)`} />
      <path d="M98,116 Q130,126 162,116" stroke="#FFFDF7" strokeWidth="5" strokeLinecap="round" fill="none" opacity="0.7" />
      <path d="M74,172 Q130,184 186,172" stroke="#FFFDF7" strokeWidth="5" strokeLinecap="round" fill="none" opacity="0.7" />
      <path d="M96,104 Q130,120 166,98" stroke="#FBBF24" strokeWidth="4" fill="none" strokeDasharray="6 5" />
      <path d="M76,160 Q130,182 184,154" stroke="#FBBF24" strokeWidth="4" fill="none" strokeDasharray="6 5" />
      <circle cx="114" cy="100" r="8" fill="#D62828" />
      <circle cx="150" cy="110" r="7" fill="#FBBF24" />
      <circle cx="102" cy="154" r="9" fill="#3B82F6" />
      <circle cx="144" cy="150" r="9" fill="#D62828" />
      <circle cx="176" cy="204" r="9" fill="#FBBF24" />
      <circle cx="90" cy="204" r="9" fill="#D62828" />
      <circle cx="132" cy="202" r="8" fill="#FFFDF7" />
      <polygon
        points="130,12 138,30 158,32 142,44 147,62 130,52 113,62 118,44 102,32 122,30"
        fill={`url(#${p}-gold)`}
        className="anim-twinkle"
        style={{ transformOrigin: '130px 38px' }}
      />
      {includePip1 && (
        <PipPeekHotspot spotId={1} x={174} y={172} scale={0.56} rot={12} isFound={pip1Found} onPipFound={onPipFound} />
      )}
    </svg>
  );
};

export const GiftBoxSvg: React.FC<{
  includePip3?: boolean;
  pip3Found?: boolean;
  onPipFound?: (id: PipSpotId) => void;
}> = ({ includePip3 = false, pip3Found = false, onPipFound }) => {
  const p = useId().replace(/:/g, '');
  return (
    <svg viewBox="0 0 260 260" className="w-full h-full" role="img" aria-label="Red Christmas Gift Box">
      <ArtDefs prefix={p} />
      <ellipse cx="130" cy="236" rx="76" ry="12" fill="#165B33" opacity="0.14" />
      <rect x="52" y="102" width="156" height="128" rx="14" fill={`url(#${p}-red)`} />
      <rect x="42" y="76" width="176" height="36" rx="10" fill="#EF4444" stroke="#B91C1C" strokeWidth="2" />
      <rect x="114" y="76" width="32" height="154" fill={`url(#${p}-gold)`} />
      <rect x="52" y="152" width="156" height="24" fill={`url(#${p}-gold)`} />
      <path d="M130,78 C96,24 54,48 76,78 Z" fill={`url(#${p}-gold)`} />
      <path d="M130,78 C164,24 206,48 184,78 Z" fill={`url(#${p}-gold)`} />
      <circle cx="130" cy="76" r="14" fill="#F59E0B" stroke="#FEF3C7" strokeWidth="3" />
      {includePip3 && (
        <PipPeekHotspot spotId={3} x={190} y={60} scale={0.5} rot={10} isFound={pip3Found} onPipFound={onPipFound} />
      )}
    </svg>
  );
};

export const SnowmanSvg: React.FC = () => (
  <svg viewBox="0 0 260 280" className="w-full h-full" role="img" aria-label="Smiling Snowman with Red Scarf">
    <ellipse cx="130" cy="256" rx="72" ry="12" fill="#165B33" opacity="0.14" />
    <path d="M68,166 L26,138 M192,166 L234,138" stroke="#7C4A22" strokeWidth="7" strokeLinecap="round" />
    <circle cx="130" cy="196" r="56" fill="#FFFFFF" stroke="#CBD5E1" strokeWidth="3" />
    <circle cx="130" cy="112" r="40" fill="#FFFFFF" stroke="#CBD5E1" strokeWidth="3" />
    <path d="M96,142 Q130,156 164,142 L160,158 Q130,172 100,158 Z" fill="#D62828" />
    <rect x="142" y="146" width="18" height="44" rx="7" fill="#B91C1C" />
    <circle cx="130" cy="184" r="6" fill="#1C2A22" />
    <circle cx="130" cy="206" r="6" fill="#1C2A22" />
    <circle cx="116" cy="104" r="5.5" fill="#1C2A22" />
    <circle cx="144" cy="104" r="5.5" fill="#1C2A22" />
    <polygon points="130,112 162,120 130,126" fill="#F97316" />
    <path d="M114,126 Q130,138 146,126" stroke="#1C2A22" strokeWidth="3.5" strokeLinecap="round" fill="none" />
    <rect x="92" y="68" width="76" height="12" rx="6" fill="#1C2A22" />
    <rect x="104" y="26" width="52" height="46" rx="8" fill="#1C2A22" />
    <rect x="104" y="56" width="52" height="10" fill="#D62828" />
  </svg>
);

export const SunSvg: React.FC = () => (
  <svg viewBox="0 0 260 260" className="w-full h-full" role="img" aria-label="Bright Summer Sun">
    <g stroke="#F59E0B" strokeWidth="10" strokeLinecap="round">
      <line x1="130" y1="18" x2="130" y2="44" />
      <line x1="130" y1="216" x2="130" y2="242" />
      <line x1="18" y1="130" x2="44" y2="130" />
      <line x1="216" y1="130" x2="242" y2="130" />
      <line x1="50" y1="50" x2="70" y2="70" />
      <line x1="190" y1="190" x2="210" y2="210" />
      <line x1="210" y1="50" x2="190" y2="70" />
      <line x1="70" y1="190" x2="50" y2="210" />
    </g>
    <circle cx="130" cy="130" r="66" fill="#FBBF24" stroke="#F59E0B" strokeWidth="5" />
    <circle cx="108" cy="120" r="7" fill="#1C2A22" />
    <circle cx="152" cy="120" r="7" fill="#1C2A22" />
    <ellipse cx="94" cy="136" rx="9" ry="5" fill="#F97316" opacity="0.5" />
    <ellipse cx="166" cy="136" rx="9" ry="5" fill="#F97316" opacity="0.5" />
    <path d="M108,144 Q130,164 152,144" stroke="#92400E" strokeWidth="5" strokeLinecap="round" fill="none" />
  </svg>
);

export const JingleBellsSvg: React.FC<{
  showPip5?: boolean;
  pip5Found?: boolean;
  onPipFound?: (id: PipSpotId) => void;
}> = ({ showPip5 = false, pip5Found = false, onPipFound }) => {
  const p = useId().replace(/:/g, '');
  return (
    <svg viewBox="0 0 340 340" className="w-full h-full" role="img" aria-label="Golden Christmas Jingle Bells">
      <ArtDefs prefix={p} />
      <g className="anim-bell">
        <path d="M170,84 Q112,34 86,88 Q126,112 170,92 Z" fill="#165B33" />
        <path d="M170,84 Q228,34 254,88 Q214,112 170,92 Z" fill="#165B33" />
        <g transform="rotate(-18 148 118)">
          <path d="M112,110 Q148,86 184,110 L204,228 Q148,248 92,228 Z" fill={`url(#${p}-gold)`} stroke="#B45309" strokeWidth="3" />
          <circle cx="148" cy="242" r="16" fill="#D97706" />
          <path d="M126,130 L114,204" stroke="#FEF3C7" strokeWidth="8" strokeLinecap="round" opacity="0.65" />
        </g>
        <g transform="rotate(18 192 118)">
          <path d="M156,110 Q192,86 228,110 L248,228 Q192,248 136,228 Z" fill={`url(#${p}-gold)`} stroke="#B45309" strokeWidth="3" />
          <circle cx="192" cy="242" r="16" fill="#D97706" />
          <path d="M174,130 L166,204" stroke="#FEF3C7" strokeWidth="8" strokeLinecap="round" opacity="0.65" />
        </g>
        <path d="M170,94 C122,42 84,82 124,114 Z" fill="#D62828" />
        <path d="M170,94 C218,42 256,82 216,114 Z" fill="#D62828" />
        <circle cx="170" cy="96" r="14" fill="#EF4444" />
        <circle cx="154" cy="112" r="8" fill="#B91C1C" />
        <circle cx="186" cy="112" r="8" fill="#B91C1C" />
      </g>
      <text x="46" y="130" fontSize="38" fill="#D62828" className="anim-float">♪</text>
      <text x="270" y="148" fontSize="42" fill="#165B33" className="anim-float">♫</text>
      {showPip5 && (
        <PipPeekHotspot spotId={5} x={270} y={34} scale={0.48} rot={10} isFound={pip5Found} onPipFound={onPipFound} />
      )}
    </svg>
  );
};

export const MittensSvg: React.FC = () => {
  const p = useId().replace(/:/g, '');
  return (
    <svg viewBox="0 0 340 320" className="w-full h-full" role="img" aria-label="Cozy Red and Green Knitted Winter Mittens">
      <ArtDefs prefix={p} />
      <path d="M110,72 Q170,22 230,72" stroke="#D97706" strokeWidth="5" strokeDasharray="7 5" fill="none" />
      <g transform="translate(105, 166) rotate(-14)">
        <rect x="-42" y="-96" width="84" height="32" rx="12" fill="#FFFDF7" stroke="#CBD5E1" strokeWidth="3" />
        <path d="M-40,-68 L40,-68 L44,32 C44,78 -44,78 -44,32 Z" fill={`url(#${p}-red)`} />
        <path d="M36,-22 C74,-34 80,14 42,24 Z" fill={`url(#${p}-red)`} />
        <text x="0" y="18" textAnchor="middle" fontSize="40" fill="#FFFDF7" opacity="0.9">❄</text>
      </g>
      <g transform="translate(235, 174) rotate(14)">
        <rect x="-42" y="-96" width="84" height="32" rx="12" fill="#FFFDF7" stroke="#CBD5E1" strokeWidth="3" />
        <path d="M-40,-68 L40,-68 L44,32 C44,78 -44,78 -44,32 Z" fill={`url(#${p}-pine)`} />
        <path d="M-36,-22 C-74,-34 -80,14 -42,24 Z" fill={`url(#${p}-pine)`} />
        <text x="0" y="18" textAnchor="middle" fontSize="38" fill="#FDE68A" opacity="0.95">★</text>
      </g>
      <circle cx="52" cy="70" r="6" fill="#60A5FA" className="anim-twinkle" />
      <circle cx="292" cy="76" r="7" fill="#FBBF24" className="anim-twinkle" />
      <circle cx="170" cy="276" r="6" fill="#D62828" className="anim-twinkle" />
    </svg>
  );
};

export const CarolersSvg: React.FC<{
  showPip5?: boolean;
  pip5Found?: boolean;
  onPipFound?: (id: PipSpotId) => void;
}> = ({ showPip5 = true, pip5Found = false, onPipFound }) => {
  const p = useId().replace(/:/g, '');
  return (
    <svg viewBox="0 0 380 340" className="w-full h-full" role="img" aria-label="Happy Children Singing Christmas Carols">
      <ArtDefs prefix={p} />
      <rect width="380" height="340" rx="22" fill={`url(#${p}-sky)`} />
      <path d="M0,265 Q190,245 380,265 L380,340 L0,340 Z" fill="#FFFFFF" />
      <g transform="translate(105, 195)">
        <rect x="-32" y="20" width="64" height="72" rx="22" fill="#D62828" />
        <circle cx="0" cy="-16" r="34" fill="#FDE0C6" />
        <path d="M-32,-26 Q0,-64 32,-26 Z" fill="#165B33" />
        <circle cx="0" cy="-54" r="9" fill="#FBBF24" />
        <circle cx="-11" cy="-18" r="4" fill="#1C2A22" />
        <circle cx="11" cy="-18" r="4" fill="#1C2A22" />
        <ellipse cx="0" cy="-2" rx="6" ry="8" fill="#991B1B" />
        <rect x="-24" y="42" width="48" height="30" rx="4" fill="#FEF3C7" stroke="#D97706" strokeWidth="2" />
      </g>
      <g transform="translate(190, 185)">
        <rect x="-34" y="20" width="68" height="78" rx="22" fill="#165B33" />
        <circle cx="0" cy="-16" r="36" fill="#FDE0C6" />
        <path d="M-34,-24 Q0,-68 34,-24 Z" fill="#D62828" />
        <circle cx="0" cy="-58" r="10" fill="#FFFFFF" />
        <circle cx="-12" cy="-18" r="4.5" fill="#1C2A22" />
        <circle cx="12" cy="-18" r="4.5" fill="#1C2A22" />
        <ellipse cx="0" cy="-2" rx="7" ry="9" fill="#991B1B" />
        <rect x="-26" y="42" width="52" height="32" rx="4" fill="#FFFDF7" stroke="#D62828" strokeWidth="2" />
      </g>
      <g transform="translate(275, 195)">
        <rect x="-32" y="20" width="64" height="72" rx="22" fill="#D97706" />
        <circle cx="0" cy="-16" r="34" fill="#FDE0C6" />
        <path d="M-32,-26 Q0,-64 32,-26 Z" fill="#2563EB" />
        <circle cx="0" cy="-54" r="9" fill="#FFFFFF" />
        <circle cx="-11" cy="-18" r="4" fill="#1C2A22" />
        <circle cx="11" cy="-18" r="4" fill="#1C2A22" />
        <ellipse cx="0" cy="-2" rx="6" ry="8" fill="#991B1B" />
        <rect x="-24" y="42" width="48" height="30" rx="4" fill="#FEF3C7" stroke="#165B33" strokeWidth="2" />
      </g>
      <text x="72" y="88" fontSize="34" fill="#FDE68A" className="anim-float">♪</text>
      <text x="190" y="64" fontSize="38" fill="#FEF3C7" className="anim-float">♫</text>
      <text x="300" y="92" fontSize="34" fill="#FDE68A" className="anim-float">♪</text>
      {showPip5 && (
        <PipPeekHotspot spotId={5} x={320} y={60} scale={0.5} rot={8} isFound={pip5Found} onPipFound={onPipFound} />
      )}
    </svg>
  );
};

export const ChristmasPuzzleSvg: React.FC<{ pip4Found?: boolean; onPipFound?: (id: PipSpotId) => void }> = ({
  pip4Found = false,
  onPipFound,
}) => (
  <svg viewBox="0 0 360 360" className="w-full h-full" role="img" aria-label="Christmas jigsaw puzzle">
    <rect x="10" y="10" width="340" height="340" rx="24" fill="#FFFDF7" stroke="#165B33" strokeWidth="6" />
    {/* Subtle jigsaw cut lines */}
    <path d="M180,10 V150 Q196,162 180,174 V350 M10,180 H150 Q162,164 174,180 H350" stroke="#D8CFC2" strokeWidth="3" strokeDasharray="6 4" fill="none" />
    <polygon points="180,120 232,208 128,208" fill="#165B33" />
    <rect x="168" y="208" width="24" height="26" rx="4" fill="#7C4A22" />
    <circle cx="180" cy="96" r="10" fill="#F59E0B" />
    <rect x="236" y="236" width="64" height="52" rx="10" fill="#D62828" />
    <rect x="262" y="236" width="12" height="52" fill="#F59E0B" />
    <circle cx="96" cy="262" r="26" fill="#FFFFFF" stroke="#CBD5E1" strokeWidth="3" />
    <circle cx="96" cy="222" r="18" fill="#FFFFFF" stroke="#CBD5E1" strokeWidth="3" />
    <polygon points="96,214 112,220 96,226" fill="#F97316" />
    <PipPeekHotspot spotId={4} x={300} y={300} scale={0.5} rot={12} isFound={pip4Found} onPipFound={onPipFound} />
  </svg>
);
