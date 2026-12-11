import React, { useEffect, useRef, useState } from 'react';
import {
  ArrowRight,
  Bell,
  BookOpen,
  Check,
  Cloud,
  Eye,
  Frown,
  Gauge,
  Hand,
  Heart,
  HeartHandshake,
  HelpCircle,
  Home,
  Laugh,
  Lightbulb,
  Lock,
  MailOpen,
  Megaphone,
  Minus,
  Music,
  Palette,
  Pause,
  Pencil,
  PersonStanding,
  Play,
  Plus,
  RotateCcw,
  Search,
  Shirt,
  Shuffle,
  Smile,
  Snowflake,
  Sparkles,
  Square,
  Star,
  ThumbsUp,
  Volume2,
  VolumeX,
  Wand2,
  Wind,
} from 'lucide-react';
import { getSlideText } from '../data/slideDefaults';
import { resolveSlideSongId, SONG_CATALOG } from '../data/songs';
import { PIP_SPOTS } from '../data/teacherNotes';
import { DEFAULT_SONG_VOLUME } from '../utils/soundFx';
import {
  MagicMode,
  PipSpotId,
  PostcardConfig,
  PostcardField,
  PostcardSide,
  SongAudioMode,
  SongId,
  SongPlaybackStatus,
  SongPlayRepeatCount,
  SongRepeatMode,
} from '../types/presentation';
import { CountdownTimer } from './CountdownTimer';
import { PostcardWorkshop } from './PostcardWorkshop';
import { SnowLayer } from './SnowLayer';
import {
  CarolersSvg,
  ChristmasPuzzleSvg,
  ChristmasTreeSvg,
  GiftBoxSvg,
  JingleBellsSvg,
  MittensSvg,
  PipFull,
  ReindeerSlotSvg,
  RudolphCardSvg,
  SantaCardSvg,
  SnowmanSvg,
  StorySceneSvg,
  SunSvg,
  TinyPipReferenceSvg,
} from './StorybookArt';

export interface SlidesDeckProps {
  currentSlide: number;
  resetNonce: number;
  schoolName: string;
  textOverrides: Record<string, string>;
  pipFound: Set<PipSpotId>;
  pipLockEnabled: boolean;
  allRequiredPipsFound: boolean;
  remainingPipCount: number;
  playingSong: SongId | null;
  activeLyricLine: number | null;
  songPlaybackStatus: SongPlaybackStatus;
  songCurrentPass: number | null;
  songLoading: boolean;
  songAudioMode: SongAudioMode;
  songRepeatMode: SongRepeatMode;
  repeatedSongId: SongId;
  songRepeatCount: SongPlayRepeatCount;
  songTempo: number;
  songVolume: number;
  storyCheckSolved: { 1: boolean; 2: boolean };
  actionActiveIdx: number | null;
  usedActions: number[];
  isSpinningAction: boolean;
  quiz1ClueStep: number;
  reindeerOrder: number[];
  oddSolved: boolean;
  patternSolved: boolean;
  finaleOpened: boolean;
  postcardSide: PostcardSide;
  postcardConfig: PostcardConfig;
  canRepositionPostcard: boolean;
  timerSeconds: number;
  timerRunning: boolean;
  puzzleTimerSeconds: number;
  puzzleTimerRunning: boolean;
  onNextSlide: () => void;
  onPipFound: (spotId: PipSpotId) => void;
  onPlaySong: (songId: SongId) => void;
  onPauseSong: () => void;
  onResumeSong: () => void;
  onRestartSong: () => void;
  onStopSong: () => void;
  onChangeSongTempo: (tempo: number, immediate?: boolean) => void;
  onChangeSongVolume: (volume: number) => void;
  onAnswerStoryCheck: (qNum: 1 | 2, isCorrect: boolean) => void;
  onSpinAction: () => void;
  onSelectAction: (idx: number) => void;
  onRevealNextClue: () => void;
  onRevealReindeerSlot: (num: number) => void;
  onAddNextReindeer: () => void;
  onResetReindeer: () => void;
  onCheckOddOneOut: (isCorrect: boolean) => void;
  onCheckPattern: (isCorrect: boolean) => void;
  onOpenFinaleGift: () => void;
  onFlipPostcard: () => void;
  onToggleTimer: () => void;
  onResetTimer: () => void;
  onAdjustTimer: (deltaSeconds: number) => void;
  onTogglePuzzleTimer: () => void;
  onResetPuzzleTimer: () => void;
  onAdjustPuzzleTimer: (deltaSeconds: number) => void;
  onUpdatePostcardText: (
    id: PostcardField['id'],
    text: string,
    colorOpts?: { color?: string; lineColors?: string[] },
  ) => void;
  onUpdatePostcardPos: (id: PostcardField['id'], x: number, y: number) => void;
  onClearPostcardFields: () => void;
  onCelebration: (count?: number) => void;
  onChristmasMagic: (mode?: MagicMode, toast?: string) => void;
  onToast: (msg: string) => void;
  onPlaySound: (type: 'click' | 'success' | 'sparkle' | 'fanfare' | 'tryAgain' | 'santa') => void;
}

const ACTION_CARDS = [
  { idx: 0, titleKey: '15_1', descKey: '15_2', color: '#165B33', bg: '#EEF5F0' },
  { idx: 1, titleKey: '15_3', descKey: '15_4', color: '#2563EB', bg: '#EFF6FF' },
  { idx: 2, titleKey: '15_5', descKey: '15_6', color: '#0284C7', bg: '#E0F2FE' },
  { idx: 3, titleKey: '15_7', descKey: '15_8', color: '#D97706', bg: '#FFFBEB' },
  { idx: 4, titleKey: '15_9', descKey: '15_10', color: '#D62828', bg: '#FEF2F2' },
];

export const SlidesDeck: React.FC<SlidesDeckProps> = (props) => {
  const {
    currentSlide,
    resetNonce,
    schoolName,
    textOverrides,
    pipFound,
    pipLockEnabled,
    allRequiredPipsFound,
    remainingPipCount,
    playingSong,
    activeLyricLine,
    songPlaybackStatus,
    songCurrentPass,
    songLoading,
    songAudioMode,
    songRepeatMode,
    repeatedSongId,
    songRepeatCount,
    songTempo,
    songVolume,
    storyCheckSolved,
    actionActiveIdx,
    usedActions,
    isSpinningAction,
    quiz1ClueStep,
    reindeerOrder,
    oddSolved,
    patternSolved,
    finaleOpened,
  } = props;

  // Local transient UI feedback states (wiggle / pop) keyed smoothly
  const [tinyPipPopped, setTinyPipPopped] = useState(0);
  const [phonicsPopIdx, setPhonicsPopIdx] = useState<number | null>(null);
  const [movePopIdx, setMovePopIdx] = useState<number | null>(null);
  const [storyWrong, setStoryWrong] = useState<{ 1: boolean; 2: boolean }>({ 1: false, 2: false });
  const [storyMsg, setStoryMsg] = useState<{ 1: string; 2: string }>({ 1: '', 2: '' });
  const [oddWrongId, setOddWrongId] = useState<string | null>(null);
  const [oddMsg, setOddMsg] = useState<string>('');
  const [patternWrong, setPatternWrong] = useState(false);
  const [patternMsg, setPatternMsg] = useState<string>('');

  const popTimerRef = useRef<number | null>(null);
  const wrongTimersRef = useRef<Record<string, number>>({});
  const lastNonZeroVolumeRef = useRef<number>(
    songVolume > 0 ? songVolume : DEFAULT_SONG_VOLUME,
  );

  useEffect(() => {
    if (songVolume > 0) {
      lastNonZeroVolumeRef.current = songVolume;
    }
  }, [songVolume]);

  const clearTransientTimers = () => {
    if (popTimerRef.current !== null) {
      window.clearTimeout(popTimerRef.current);
      popTimerRef.current = null;
    }
    Object.values(wrongTimersRef.current).forEach((id) => window.clearTimeout(id));
    wrongTimersRef.current = {};
  };

  useEffect(() => {
    return () => {
      clearTransientTimers();
    };
  }, []);

  useEffect(() => {
    clearTransientTimers();
    setPhonicsPopIdx(null);
    setMovePopIdx(null);
    setStoryWrong({ 1: false, 2: false });
    setStoryMsg({ 1: '', 2: '' });
    setOddWrongId(null);
    setOddMsg('');
    setPatternWrong(false);
    setPatternMsg('');
  }, [currentSlide, resetNonce]);

  const scheduleWrongTimer = (key: string, fn: () => void, ms = 480) => {
    if (wrongTimersRef.current[key]) {
      window.clearTimeout(wrongTimersRef.current[key]);
    }
    wrongTimersRef.current[key] = window.setTimeout(() => {
      delete wrongTimersRef.current[key];
      fn();
    }, ms);
  };

  const t = (key: string) => getSlideText(textOverrides, currentSlide, key);

  const renderSongSlide = (slideIdx: 4 | 12 | 26) => {
    const effectiveSongId = resolveSlideSongId(slideIdx, songRepeatMode, repeatedSongId);
    const songMeta = SONG_CATALOG[effectiveSongId];
    const isThisSongActive = playingSong === effectiveSongId && songPlaybackStatus !== 'idle';
    const isPlaying = isThisSongActive && songPlaybackStatus === 'playing';
    const isPaused = isThisSongActive && songPlaybackStatus === 'paused';
    const isCountIn = isPlaying && activeLyricLine === 0;
    const totalPasses = songRepeatCount + 1;
    const roundNum = slideIdx === 4 ? 1 : slideIdx === 12 ? 2 : 3;

    const slideBadge =
      songRepeatMode === 'repeat'
        ? roundNum === 1
          ? `Practice Song (1/3) • ${songMeta.badgeText}`
          : roundNum === 2
            ? `Practice Song (2/3) • Repeat & Sing!`
            : `Practice Song (3/3) • Families Sing Along!`
        : `Song ${roundNum} • ${songMeta.badgeText}`;

    const songTitle = getSlideText(textOverrides, songMeta.originalSlideIdx, songMeta.titleKey);
    const actionTip = getSlideText(textOverrides, songMeta.originalSlideIdx, songMeta.tipKey);
    const lyricFontClass =
      effectiveSongId === 'jingle'
        ? 'text-[31px] space-y-2'
        : effectiveSongId === 'rudolph'
          ? 'text-[29px] space-y-2'
          : 'text-[30px] space-y-2';

    const TipIcon =
      songMeta.tipIcon === 'bell' ? Bell : songMeta.tipIcon === 'hand' ? Hand : Sparkles;

    const showPip5OnSlide = slideIdx === 26;

    const tempoPct = Math.round(songTempo * 100);
    const tempoLabel =
      tempoPct <= 85 ? 'Slow' : tempoPct >= 112 ? 'Fast' : 'Normal';
    const volumePct = Math.round(songVolume * 100);
    const isSongMuted = volumePct === 0;

    return (
      <section className="slide-container">
        <div className="flex items-center justify-between mb-3 gap-4">
          <div>
            <div className="flex items-center gap-2 flex-wrap">
              <span className="text-sm font-extrabold uppercase tracking-wider text-[#D62828]">
                {slideBadge}
              </span>
              {songRepeatMode === 'repeat' && (
                <span className="text-[11px] font-extrabold uppercase tracking-wider px-2.5 py-0.5 rounded-full bg-amber-100 text-[#B45309] border border-amber-300/70">
                  Same Song Practice
                </span>
              )}
              {songAudioMode === 'soundfont' && (
                <span className="text-[11px] font-extrabold uppercase tracking-wider px-2.5 py-0.5 rounded-full bg-emerald-100 text-[#165B33] border border-emerald-300/70">
                  Holiday Band · SoundFont
                </span>
              )}
              {songAudioMode === 'improved' && (
                <span className="text-[11px] font-extrabold uppercase tracking-wider px-2.5 py-0.5 rounded-full bg-emerald-100 text-[#165B33] border border-emerald-300/70">
                  Ensemble Audio
                </span>
              )}
              {totalPasses > 1 && (
                <span className="text-[11px] font-extrabold uppercase tracking-wider px-2.5 py-0.5 rounded-full bg-red-100 text-[#D62828] border border-red-200">
                  {isThisSongActive && songCurrentPass
                    ? `Sing ${songCurrentPass} / ${totalPasses}`
                    : `Plays ${totalPasses}×`}
                </span>
              )}
            </div>
            <h2 className="anim-up font-display text-[42px] font-bold text-[#165B33] leading-tight">
              {songTitle}
            </h2>
          </div>
          <div className="flex items-center gap-2.5 shrink-0">
            {songLoading && isThisSongActive && (
              <span className="px-3.5 py-2 rounded-2xl bg-emerald-100 border border-emerald-300 text-[#165B33] font-display text-base font-bold animate-pulse">
                Warming up band…
              </span>
            )}
            {!songLoading && isCountIn && (
              <span className="px-3.5 py-2 rounded-2xl bg-amber-100 border border-amber-300 text-[#B45309] font-display text-lg font-bold animate-pulse">
                Ready… 1, 2, Sing!
              </span>
            )}
            {isPaused && (
              <span className="px-3 py-2 rounded-2xl bg-amber-100 border border-amber-300 text-[#B45309] font-display text-base font-bold">
                Paused
              </span>
            )}
            {!isThisSongActive ? (
              <button
                type="button"
                onClick={() => props.onPlaySong(effectiveSongId)}
                className="btn-festive px-6 py-3 rounded-2xl font-display text-xl font-bold shadow-md flex items-center gap-2 bg-[#D62828] text-white"
              >
                <Music className="w-5 h-5" />
                <span>Play Melody &amp; Sing!</span>
              </button>
            ) : (
              <>
                <button
                  type="button"
                  onClick={isPlaying ? props.onPauseSong : props.onResumeSong}
                  className={`btn-festive px-4 py-3 rounded-2xl font-display text-lg font-bold shadow-md flex items-center gap-1.5 ${
                    isPlaying ? 'bg-[#D97706] text-white' : 'bg-[#165B33] text-white'
                  }`}
                >
                  {isPlaying ? (
                    <>
                      <Pause className="w-5 h-5 fill-current" />
                      <span>Pause</span>
                    </>
                  ) : (
                    <>
                      <Play className="w-5 h-5 fill-current" />
                      <span>Resume</span>
                    </>
                  )}
                </button>
                <button
                  type="button"
                  onClick={props.onRestartSong}
                  title="Restart song from beginning"
                  className="btn-festive px-4 py-3 rounded-2xl font-display text-lg font-bold shadow-md flex items-center gap-1.5 bg-white text-[#165B33] border-2 border-[#165B33]/25 hover:bg-emerald-50"
                >
                  <RotateCcw className="w-5 h-5" />
                  <span>Restart</span>
                </button>
                <button
                  type="button"
                  onClick={props.onStopSong}
                  title="Stop song"
                  className="btn-festive px-4 py-3 rounded-2xl font-display text-lg font-bold shadow-md flex items-center gap-1.5 bg-[#D62828] text-white"
                >
                  <Square className="w-4 h-4 fill-current" />
                  <span>Stop</span>
                </button>
              </>
            )}
          </div>
        </div>
        <div className="flex-1 flex items-center gap-8">
          <div
            className={`anim-up delay-1 flex-[0.8] h-[440px] rounded-3xl p-5 flex flex-col items-center justify-center border-2 ${songMeta.cardBorder}`}
            style={{ backgroundColor: songMeta.cardBg }}
          >
            <div className={effectiveSongId === 'wish' ? 'w-full h-[350px]' : 'w-72 h-72'}>
              {effectiveSongId === 'jingle' && (
                <JingleBellsSvg
                  showPip5={showPip5OnSlide}
                  pip5Found={pipFound.has(5)}
                  onPipFound={props.onPipFound}
                />
              )}
              {effectiveSongId === 'rudolph' && (
                <RudolphCardSvg
                  showPip5={showPip5OnSlide}
                  pip5Found={pipFound.has(5)}
                  onPipFound={props.onPipFound}
                />
              )}
              {effectiveSongId === 'wish' && (
                <CarolersSvg
                  showPip5={showPip5OnSlide}
                  pip5Found={pipFound.has(5)}
                  onPipFound={props.onPipFound}
                />
              )}
            </div>
            <p
              className={`mt-2 px-4 py-1.5 rounded-full bg-white font-extrabold text-base shadow-sm flex items-center gap-1.5 ${songMeta.tipTextColor}`}
            >
              <TipIcon
                className={`w-4 h-4 ${songMeta.tipIcon === 'sparkles' ? 'text-amber-500' : ''}`}
              />
              <span>{actionTip}</span>
            </p>
          </div>
          <div className="anim-up delay-2 flex-[1.2] h-[440px] flex flex-col justify-between gap-2.5">
            <div
              className={`flex-1 bg-[#F5EFE6] rounded-3xl px-7 py-4 flex flex-col justify-center font-display font-bold text-[#1C2A22] ${lyricFontClass}`}
            >
              {songMeta.lyricKeys.map((k, idx) => {
                const isLastHighlight =
                  songMeta.lastLineHighlight && idx === songMeta.lyricKeys.length - 1;
                return (
                  <p
                    key={k}
                    className={`lyric-line ${isLastHighlight ? 'text-[#D62828]' : ''} ${
                      isThisSongActive && activeLyricLine === idx + 1 ? 'karaoke-active' : ''
                    }`}
                  >
                    {getSlideText(textOverrides, songMeta.originalSlideIdx, k)}
                  </p>
                );
              })}
            </div>

            {/* Live Facilitator Tempo & Volume Controls */}
            <div className="bg-[#F5EFE6] border border-[#E4DACB] rounded-2xl px-4 py-2 space-y-1.5">
              {/* Tempo row */}
              <div className="flex items-center justify-between gap-3">
                <div className="flex items-center gap-2 shrink-0 min-w-[148px]">
                  <Gauge className="w-4 h-4 text-[#165B33]" />
                  <span className="font-display font-bold text-sm text-[#165B33] whitespace-nowrap">
                    Tempo
                  </span>
                  <span className="text-xs font-extrabold tabular-nums text-[#B45309] whitespace-nowrap">
                    {tempoPct}% · {tempoLabel}
                  </span>
                </div>

                <div className="flex items-center gap-1.5 flex-1 max-w-[230px]">
                  <button
                    type="button"
                    aria-label="Decrease song tempo"
                    disabled={songTempo <= 0.7}
                    onClick={() => props.onChangeSongTempo(songTempo - 0.05, true)}
                    className="w-7 h-7 rounded-lg bg-white border border-[#D8CFC2] text-[#165B33] hover:bg-emerald-50 disabled:opacity-40 flex items-center justify-center cursor-pointer shrink-0"
                  >
                    <Minus className="w-3.5 h-3.5" />
                  </button>
                  <input
                    type="range"
                    aria-label="Song tempo slider"
                    min={0.7}
                    max={1.3}
                    step={0.05}
                    value={songTempo}
                    onChange={(e) => props.onChangeSongTempo(Number(e.target.value), false)}
                    className="w-full accent-[#165B33] cursor-pointer h-2"
                  />
                  <button
                    type="button"
                    aria-label="Increase song tempo"
                    disabled={songTempo >= 1.3}
                    onClick={() => props.onChangeSongTempo(songTempo + 0.05, true)}
                    className="w-7 h-7 rounded-lg bg-white border border-[#D8CFC2] text-[#165B33] hover:bg-emerald-50 disabled:opacity-40 flex items-center justify-center cursor-pointer shrink-0"
                  >
                    <Plus className="w-3.5 h-3.5" />
                  </button>
                </div>

                <div className="flex items-center gap-1 shrink-0">
                  {[
                    { label: 'Slow', val: 0.8 },
                    { label: 'Normal', val: 1.0 },
                    { label: 'Fast', val: 1.15 },
                  ].map((preset) => {
                    const active = Math.abs(songTempo - preset.val) < 0.025;
                    return (
                      <button
                        key={preset.label}
                        type="button"
                        onClick={() => props.onChangeSongTempo(preset.val, true)}
                        className={`px-2.5 py-1 rounded-lg font-display font-bold text-xs transition cursor-pointer whitespace-nowrap ${
                          active
                            ? 'bg-[#165B33] text-white shadow-sm'
                            : 'bg-white text-[#1C2A22] border border-[#D8CFC2] hover:bg-emerald-50'
                        }`}
                      >
                        {preset.label}
                      </button>
                    );
                  })}
                </div>
              </div>

              {/* Volume row */}
              <div className="pt-1.5 border-t border-[#E4DACB]/80 flex items-center justify-between gap-3">
                <div className="flex items-center gap-2 shrink-0 min-w-[148px]">
                  <button
                    type="button"
                    aria-label={isSongMuted ? 'Unmute song volume' : 'Mute song volume'}
                    onClick={() =>
                      props.onChangeSongVolume(
                        isSongMuted ? lastNonZeroVolumeRef.current : 0,
                      )
                    }
                    className={`w-6 h-6 rounded-md flex items-center justify-center transition cursor-pointer shrink-0 ${
                      isSongMuted
                        ? 'bg-red-100 text-[#D62828] hover:bg-red-200'
                        : 'text-[#165B33] hover:bg-white'
                    }`}
                  >
                    {isSongMuted ? (
                      <VolumeX className="w-4 h-4" />
                    ) : (
                      <Volume2 className="w-4 h-4" />
                    )}
                  </button>
                  <span className="font-display font-bold text-sm text-[#165B33] whitespace-nowrap">
                    Volume
                  </span>
                  <span
                    className={`text-xs font-extrabold tabular-nums whitespace-nowrap ${
                      isSongMuted ? 'text-[#D62828]' : 'text-[#B45309]'
                    }`}
                  >
                    {isSongMuted ? 'Muted' : `${volumePct}%`}
                  </span>
                </div>

                <div className="flex items-center gap-1.5 flex-1 max-w-[230px]">
                  <button
                    type="button"
                    aria-label="Decrease song volume"
                    disabled={songVolume <= 0}
                    onClick={() => props.onChangeSongVolume(songVolume - 0.1)}
                    className="w-7 h-7 rounded-lg bg-white border border-[#D8CFC2] text-[#165B33] hover:bg-emerald-50 disabled:opacity-40 flex items-center justify-center cursor-pointer shrink-0"
                  >
                    <Minus className="w-3.5 h-3.5" />
                  </button>
                  <input
                    type="range"
                    aria-label="Song volume slider"
                    min={0}
                    max={1}
                    step={0.05}
                    value={songVolume}
                    onChange={(e) => props.onChangeSongVolume(Number(e.target.value))}
                    className="w-full accent-[#D62828] cursor-pointer h-2"
                  />
                  <button
                    type="button"
                    aria-label="Increase song volume"
                    disabled={songVolume >= 1}
                    onClick={() => props.onChangeSongVolume(songVolume + 0.1)}
                    className="w-7 h-7 rounded-lg bg-white border border-[#D8CFC2] text-[#165B33] hover:bg-emerald-50 disabled:opacity-40 flex items-center justify-center cursor-pointer shrink-0"
                  >
                    <Plus className="w-3.5 h-3.5" />
                  </button>
                </div>

                <div className="flex items-center gap-1 shrink-0">
                  {[
                    { label: 'Quiet', val: 0.4 },
                    { label: 'Med', val: 0.75 },
                    { label: 'Max', val: 1.0 },
                  ].map((preset) => {
                    const active = Math.abs(songVolume - preset.val) < 0.03;
                    return (
                      <button
                        key={preset.label}
                        type="button"
                        onClick={() => props.onChangeSongVolume(preset.val)}
                        className={`px-2.5 py-1 rounded-lg font-display font-bold text-xs transition cursor-pointer whitespace-nowrap ${
                          active
                            ? 'bg-[#D62828] text-white shadow-sm'
                            : 'bg-white text-[#1C2A22] border border-[#D8CFC2] hover:bg-red-50'
                        }`}
                      >
                        {preset.label}
                      </button>
                    );
                  })}
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>
    );
  };

  // Render active slide cleanly by index (0..28)
  switch (currentSlide) {
    /* 1. WELCOME (DARK SNOW) */
    case 0:
      return (
        <section className="slide-container dark-ground">
          <SnowLayer count={26} />
          <div className="flex-1 flex items-center justify-between gap-10 relative z-10">
            <div className="flex-[1.25] space-y-6">
              <div className="anim-up inline-flex items-center gap-2 px-4 py-1.5 rounded-full bg-amber-400/20 border border-amber-300/50 text-amber-200 font-extrabold text-sm tracking-wide">
                <Sparkles className="w-4 h-4" />
                <span>{schoolName} • Open Day</span>
              </div>
              <h1 className="anim-up delay-1 font-display text-[54px] leading-[1.08] font-bold text-[#FFFDF7] drop-shadow">
                {t('0_0')}
              </h1>
              <div className="anim-up delay-2 pt-3 flex items-center gap-4">
                <button
                  type="button"
                  onClick={props.onNextSlide}
                  className="btn-festive px-8 py-4 rounded-2xl bg-[#D62828] hover:bg-[#EF4444] text-white font-display text-2xl font-bold shadow-xl flex items-center gap-3"
                >
                  <Play className="w-6 h-6 fill-current" />
                  <span>Let’s Start!</span>
                </button>
                <button
                  type="button"
                  onClick={() => props.onChristmasMagic('full')}
                  className="btn-festive px-5 py-4 rounded-2xl bg-white/15 hover:bg-white/25 text-amber-200 font-display text-xl font-bold border border-white/25 flex items-center gap-2"
                >
                  <Wand2 className="w-5 h-5" />
                  <span>Christmas Magic!</span>
                </button>
              </div>
            </div>
            <div className="anim-up delay-2 flex-[0.75] flex items-center justify-center">
              <div className="w-[400px] h-[400px] rounded-full bg-white/10 border-4 border-amber-300/35 p-5 flex items-center justify-center anim-float shadow-2xl">
                <RudolphCardSvg />
              </div>
            </div>
          </div>
        </section>
      );

    /* 2. VISUAL SCHEDULE */
    case 1: {
      const stops = [
        { Icon: Music, color: '#D62828', bg: '#FEF2F2', num: '1', tKey: '1_2', dKey: '1_3' },
        { Icon: BookOpen, color: '#165B33', bg: '#EEF5F0', num: '2', tKey: '1_4', dKey: '1_5' },
        { Icon: PersonStanding, color: '#D97706', bg: '#FFFBEB', num: '3', tKey: '1_6', dKey: '1_7' },
        { Icon: HelpCircle, color: '#2563EB', bg: '#EFF6FF', num: '4', tKey: '1_8', dKey: '1_9' },
        { Icon: MailOpen, color: '#165B33', bg: '#EEF5F0', num: '5', tKey: '1_10', dKey: '1_11' },
        { Icon: Sparkles, color: '#D62828', bg: '#FEF2F2', num: '★', tKey: '1_12', dKey: '1_13' },
      ];
      return (
        <section className="slide-container">
          <h2 className="anim-up font-display text-[44px] font-bold text-[#165B33] mb-1">
            {t('1_0')}
          </h2>
          <p className="anim-up delay-1 text-[21px] font-bold text-[#4A5D52] mb-6">{t('1_1')}</p>
          <div className="flex-1 grid grid-cols-3 gap-5">
            {stops.map(({ Icon, color, bg, num, tKey, dKey }, i) => {
              const hasCustomStop1Desc =
                dKey === '1_3' && Object.prototype.hasOwnProperty.call(textOverrides, '1_3');
              const stopDesc =
                dKey === '1_3' && !hasCustomStop1Desc && songRepeatMode === 'repeat'
                  ? SONG_CATALOG[repeatedSongId].scheduleStopDesc
                  : t(dKey);
              return (
                <div
                  key={num}
                  className={`anim-up delay-${(i % 4) + 1} rounded-3xl p-5 flex items-center gap-4 border-2 border-black/5 shadow-sm`}
                  style={{ background: bg }}
                >
                  <div
                    className="w-16 h-16 rounded-2xl text-white flex items-center justify-center shadow shrink-0"
                    style={{ background: color }}
                  >
                    <Icon className="w-8 h-8" />
                  </div>
                  <div>
                    <span className="text-xs font-extrabold uppercase tracking-wider" style={{ color }}>
                      Stop {num}
                    </span>
                    <h3 className="font-display text-[26px] font-bold text-[#1C2A22] leading-tight">
                      {t(tKey)}
                    </h3>
                    <p className="text-[16px] font-bold text-[#4A5D52]">{stopDesc}</p>
                  </div>
                </div>
              );
            })}
          </div>
        </section>
      );
    }

    /* 3. MEET SNEAKY PIP! */
    case 2:
      return (
        <section className="slide-container">
          <h2 className="anim-up font-display text-[44px] font-bold text-[#165B33] mb-4">
            {t('2_0')}
          </h2>
          <div className="flex-1 flex items-center gap-10">
            <div className="anim-up delay-1 flex-[0.95] h-[460px] bg-[#EEF5F0] rounded-3xl p-6 flex items-center justify-around gap-4 relative overflow-hidden border-2 border-emerald-200/70">
              <div className="flex flex-col items-center">
                <div className="w-[215px] h-[265px] flex items-center justify-center anim-float">
                  <PipFull width={210} height={250} cheering />
                </div>
                <span className="mt-2 px-4 py-1 rounded-full bg-white text-[#165B33] font-display font-bold text-lg shadow-sm border border-emerald-200">
                  Big Pip!
                </span>
              </div>
              <div className="flex flex-col items-center text-amber-500">
                <ArrowRight className="w-10 h-10 stroke-[3]" />
                <span className="font-display text-xs font-bold uppercase tracking-wider text-amber-700 mt-1">
                  Hides Tiny!
                </span>
              </div>
              <button
                type="button"
                key={tinyPipPopped}
                onClick={() => {
                  props.onPlaySound('sparkle');
                  setTinyPipPopped((n) => n + 1);
                  props.onToast('Great eyes! Look for tiny Pip just like that in 5 slides! 🧝‍♂️⭐');
                }}
                className="btn-festive anim-pop flex flex-col items-center bg-white rounded-3xl p-5 border-4 border-dashed border-amber-400 shadow-md w-[178px]"
              >
                <span className="text-xs font-extrabold uppercase tracking-wider text-[#D62828] mb-2">
                  Look for this!
                </span>
                <div className="w-24 h-24 rounded-2xl bg-[#EEF5F0] flex items-center justify-center relative overflow-hidden">
                  <TinyPipReferenceSvg />
                </div>
                <span className="mt-3 font-display font-bold text-base text-[#1C2A22] text-center leading-tight">
                  Tiny Sneaky Pip!
                </span>
                <span className="text-[11px] font-extrabold text-amber-600 mt-1">Tap to practice!</span>
              </button>
            </div>

            <div className="anim-up delay-2 flex-[1.05] flex flex-col justify-center">
              <span className="font-extrabold text-lg uppercase tracking-wider text-[#D62828] mb-2">
                {t('2_1')}
              </span>
              <h3 className="font-display text-[38px] font-bold text-[#1C2A22] leading-tight mb-6">
                {t('2_2')}
              </h3>
              <div className="space-y-4">
                <div className="flex items-center gap-4 bg-[#F5EFE6] p-4 rounded-2xl">
                  <div className="w-12 h-12 rounded-xl bg-[#165B33] text-white flex items-center justify-center shrink-0">
                    <Search className="w-6 h-6" />
                  </div>
                  <p className="text-[22px] font-bold">{t('2_3')}</p>
                </div>
                <div className="flex items-center gap-4 bg-[#FEF2F2] p-4 rounded-2xl">
                  <div className="w-12 h-12 rounded-xl bg-[#D62828] text-white flex items-center justify-center shrink-0">
                    <Megaphone className="w-6 h-6" />
                  </div>
                  <p className="text-[22px] font-bold">{t('2_4')}</p>
                </div>
                <div className="flex items-center gap-4 bg-[#FFFBEB] p-4 rounded-2xl">
                  <div className="w-12 h-12 rounded-xl bg-[#D97706] text-white flex items-center justify-center shrink-0">
                    <Star className="w-6 h-6 fill-current" />
                  </div>
                  <p className="text-[22px] font-bold">{t('2_5')}</p>
                </div>
              </div>
            </div>
          </div>
        </section>
      );

    /* 4. PHONICS & TPR WARM-UP (PIP SPOT #1) */
    case 3: {
      const cards = [
        { letter: 'Ss', sound: '/s/', wKey: '3_2', aKey: '3_3', color: '#D62828', bg: '#FEF2F2', art: <SantaCardSvg /> },
        { letter: 'Rr', sound: '/r/', wKey: '3_4', aKey: '3_5', color: '#B45309', bg: '#FFFBEB', art: <RudolphCardSvg /> },
        {
          letter: 'Tt',
          sound: '/t/',
          wKey: '3_6',
          aKey: '3_7',
          color: '#165B33',
          bg: '#EEF5F0',
          art: <ChristmasTreeSvg includePip1 pip1Found={pipFound.has(1)} onPipFound={props.onPipFound} />,
        },
        { letter: 'Gg', sound: '/g/', wKey: '3_8', aKey: '3_9', color: '#2563EB', bg: '#EFF6FF', art: <GiftBoxSvg /> },
      ];
      return (
        <section className="slide-container">
          <h2 className="anim-up font-display text-[42px] font-bold text-[#165B33] mb-1">
            {t('3_0')}
          </h2>
          <p className="anim-up delay-1 text-[20px] font-bold text-[#B45309] mb-4">{t('3_1')}</p>
          <div className="flex-1 grid grid-cols-4 gap-5">
            {cards.map((c, i) => (
              <div
                key={c.letter}
                className={`relative anim-up delay-${i + 1} btn-festive rounded-3xl p-4 flex flex-col items-center justify-between border-2 border-black/5 shadow-sm text-center ${
                  phonicsPopIdx === i ? 'scale-105 border-amber-400' : ''
                }`}
                style={{ background: c.bg }}
              >
                <button
                  type="button"
                  aria-label={`${c.letter}, ${c.sound}, ${t(c.wKey)}`}
                  onClick={() => {
                    props.onPlaySound('success');
                    setPhonicsPopIdx(i);
                    if (popTimerRef.current !== null) window.clearTimeout(popTimerRef.current);
                    popTimerRef.current = window.setTimeout(() => {
                      popTimerRef.current = null;
                      setPhonicsPopIdx(null);
                    }, 450);
                    props.onToast(`${c.letter} — ${c.sound} — ${t(c.wKey)}!`);
                  }}
                  className="absolute inset-0 rounded-3xl cursor-pointer z-0 focus:outline-none focus-visible:ring-4 focus-visible:ring-amber-400"
                />
                <div className="relative z-10 pointer-events-none flex items-baseline gap-2">
                  <span className="font-display text-[52px] font-bold leading-none" style={{ color: c.color }}>
                    {c.letter}
                  </span>
                  <span className="text-lg font-extrabold text-[#4A5D52]">{c.sound}</span>
                </div>
                <div
                  className={`relative w-44 h-44 bg-white rounded-2xl p-2 flex items-center justify-center shadow-inner my-2 ${
                    c.letter === 'Tt' ? 'z-20 pointer-events-auto' : 'z-10 pointer-events-none'
                  }`}
                >
                  {c.art}
                </div>
                <div className="relative z-10 pointer-events-none">
                  <h3 className="font-display text-[30px] font-bold text-[#1C2A22]">{t(c.wKey)}</h3>
                  <p className="text-[16px] font-extrabold text-[#4A5D52] mt-0.5">{t(c.aKey)}</p>
                </div>
              </div>
            ))}
          </div>
        </section>
      );
    }

    /* 5. SONG 1 */
    case 4:
      return renderSongSlide(4);

    /* 6. MOVE BREAK 1 — SLEIGH STRETCH */
    case 5: {
      const moves = [
        { Icon: Star, color: '#D97706', bg: '#FFFBEB', tKey: '5_1', dKey: '5_2' },
        { Icon: Wind, color: '#165B33', bg: '#EEF5F0', tKey: '5_3', dKey: '5_4' },
        { Icon: Snowflake, color: '#2563EB', bg: '#EFF6FF', tKey: '5_5', dKey: '5_6' },
      ];
      return (
        <section className="slide-container">
          <div className="text-center mb-5">
            <span className="inline-block px-4 py-1 rounded-full bg-amber-100 text-amber-800 font-extrabold text-sm uppercase tracking-wider mb-1">
              Movement Break 1 • Stand Up!
            </span>
            <h2 className="anim-up font-display text-[44px] font-bold text-[#165B33]">{t('5_0')}</h2>
          </div>
          <div className="flex-1 grid grid-cols-3 gap-6">
            {moves.map(({ Icon, color, bg, tKey, dKey }, i) => (
              <button
                key={tKey}
                type="button"
                onClick={() => {
                  props.onPlaySound('success');
                  setMovePopIdx(i);
                  if (popTimerRef.current !== null) window.clearTimeout(popTimerRef.current);
                  popTimerRef.current = window.setTimeout(() => {
                    popTimerRef.current = null;
                    setMovePopIdx(null);
                  }, 450);
                }}
                className={`anim-up delay-${i + 1} btn-festive rounded-3xl p-7 flex flex-col items-center justify-center text-center border-2 border-black/5 shadow-sm ${
                  movePopIdx === i ? 'scale-105 border-amber-400' : ''
                }`}
                style={{ background: bg }}
              >
                <div
                  className="w-24 h-24 rounded-3xl text-white flex items-center justify-center mb-5 shadow-md"
                  style={{ background: color }}
                >
                  <Icon className="w-12 h-12" />
                </div>
                <h3 className="font-display text-[30px] font-bold text-[#1C2A22] mb-2">{t(tKey)}</h3>
                <p className="text-[20px] font-bold text-[#4A5D52] leading-snug">{t(dKey)}</p>
              </button>
            ))}
          </div>
        </section>
      );
    }

    /* 7. STORY PAGE 1 */
    case 6:
      return (
        <section className="slide-container">
          <div className="flex items-center justify-between mb-3">
            <span className="px-4 py-1 rounded-full bg-[#EEF5F0] text-[#165B33] font-extrabold text-sm uppercase">
              Story Time • Page 1 of 6
            </span>
            <button
              type="button"
              onClick={() => {
                props.onPlaySound('sparkle');
                props.onToast('Chant together: Shine, shine, red nose, shine! 🔴✨');
              }}
              className="btn-festive px-4 py-1.5 rounded-full bg-[#FEF2F2] border border-red-200 text-[#D62828] font-display font-bold text-base flex items-center gap-1.5"
            >
              <Sparkles className="w-4 h-4" />
              <span>Chant: “Shine, shine, red nose, shine!”</span>
            </button>
          </div>
          <div className="flex-1 flex items-center gap-8">
            <div className="anim-up delay-1 flex-[1.08] h-[465px] rounded-3xl overflow-hidden shadow-lg border-4 border-white">
              <StorySceneSvg pageNum={1} />
            </div>
            <div className="anim-up delay-2 flex-[0.92] space-y-5">
              <h2 className="font-display text-[42px] font-bold text-[#165B33] leading-tight">
                {t('6_0')}
              </h2>
              <p className="text-[25px] font-bold leading-snug text-[#1C2A22]">{t('6_1')}</p>
              <p className="text-[25px] font-bold leading-snug text-[#1C2A22]">{t('6_2')}</p>
              <div className="p-4 rounded-2xl bg-[#FFFBEB] border-2 border-amber-200 flex items-center gap-3">
                <Hand className="w-7 h-7 text-[#D97706] shrink-0" />
                <p className="text-[20px] font-extrabold text-[#92400E]">{t('6_3')}</p>
              </div>
            </div>
          </div>
        </section>
      );

    /* 8. STORY PAGE 2 */
    case 7:
      return (
        <section className="slide-container">
          <div className="flex items-center justify-between mb-3">
            <span className="px-4 py-1 rounded-full bg-[#EEF5F0] text-[#165B33] font-extrabold text-sm uppercase">
              Story Time • Page 2 of 6
            </span>
            <span className="text-sm font-extrabold text-[#4A5D52] flex items-center gap-1.5">
              <Heart className="w-4 h-4 text-[#D62828] fill-current" />
              Empathy Moment
            </span>
          </div>
          <div className="flex-1 flex items-center gap-8">
            <div className="anim-up delay-1 flex-[1.08] h-[465px] rounded-3xl overflow-hidden shadow-lg border-4 border-white">
              <StorySceneSvg pageNum={2} />
            </div>
            <div className="anim-up delay-2 flex-[0.92] space-y-5">
              <h2 className="font-display text-[42px] font-bold text-[#165B33] leading-tight">
                {t('7_0')}
              </h2>
              <p className="text-[25px] font-bold leading-snug text-[#1C2A22]">{t('7_1')}</p>
              <p className="text-[25px] font-bold leading-snug text-[#1C2A22]">{t('7_2')}</p>
              <div className="p-4 rounded-2xl bg-[#EFF6FF] border-2 border-blue-200 flex items-center gap-3">
                <Frown className="w-8 h-8 text-blue-500 shrink-0" />
                <p className="text-[20px] font-extrabold text-blue-900">{t('7_3')}</p>
              </div>
            </div>
          </div>
        </section>
      );

    /* 9. STORY PAGE 3 */
    case 8:
      return (
        <section className="slide-container">
          <div className="flex items-center justify-between mb-3">
            <span className="px-4 py-1 rounded-full bg-[#EEF5F0] text-[#165B33] font-extrabold text-sm uppercase">
              Story Time • Page 3 of 6
            </span>
            <span className="text-sm font-extrabold text-[#B45309] flex items-center gap-1.5">
              <Lightbulb className="w-4 h-4" />
              Prediction Question
            </span>
          </div>
          <div className="flex-1 flex items-center gap-8">
            <div className="anim-up delay-1 flex-[1.08] h-[465px] rounded-3xl overflow-hidden shadow-lg border-4 border-white">
              <StorySceneSvg pageNum={3} />
            </div>
            <div className="anim-up delay-2 flex-[0.92] space-y-5">
              <h2 className="font-display text-[42px] font-bold text-[#D62828] leading-tight">
                {t('8_0')}
              </h2>
              <p className="text-[25px] font-bold leading-snug text-[#1C2A22]">{t('8_1')}</p>
              <p className="text-[25px] font-bold leading-snug text-[#1C2A22]">{t('8_2')}</p>
              <div className="p-4 rounded-2xl bg-[#FEF2F2] border-2 border-red-200 flex items-center gap-3">
                <HelpCircle className="w-8 h-8 text-[#D62828] shrink-0" />
                <p className="text-[20px] font-extrabold text-[#991B1B]">{t('8_3')}</p>
              </div>
            </div>
          </div>
        </section>
      );

    /* 10. STORY PAGE 4 */
    case 9:
      return (
        <section className="slide-container">
          <div className="flex items-center justify-between mb-3">
            <span className="px-4 py-1 rounded-full bg-[#EEF5F0] text-[#165B33] font-extrabold text-sm uppercase">
              Story Time • Page 4 of 6
            </span>
            <button
              type="button"
              onClick={() => {
                props.onChristmasMagic('sleigh', 'YES, SANTA!! 🎅🔴');
              }}
              className="btn-festive px-4 py-1.5 rounded-full bg-[#165B33] text-white font-display font-bold text-base flex items-center gap-1.5"
            >
              <Megaphone className="w-4 h-4" />
              <span>Shout: “YES, SANTA!”</span>
            </button>
          </div>
          <div className="flex-1 flex items-center gap-8">
            <div className="anim-up delay-1 flex-[1.08] h-[465px] rounded-3xl overflow-hidden shadow-lg border-4 border-white">
              <StorySceneSvg pageNum={4} />
            </div>
            <div className="anim-up delay-2 flex-[0.92] space-y-5">
              <h2 className="font-display text-[42px] font-bold text-[#165B33] leading-tight">
                {t('9_0')}
              </h2>
              <p className="text-[25px] font-bold leading-snug text-[#1C2A22]">{t('9_1')}</p>
              <p className="text-[25px] font-bold leading-snug text-[#1C2A22]">{t('9_2')}</p>
              <div className="p-4 rounded-2xl bg-[#EEF5F0] border-2 border-emerald-200 flex items-center gap-3">
                <ThumbsUp className="w-8 h-8 text-[#165B33] shrink-0" />
                <p className="text-[22px] font-extrabold text-[#165B33]">{t('9_3')}</p>
              </div>
            </div>
          </div>
        </section>
      );

    /* 11. STORY PAGE 5 */
    case 10:
      return (
        <section className="slide-container">
          <div className="flex items-center justify-between mb-3">
            <span className="px-4 py-1 rounded-full bg-[#EEF5F0] text-[#165B33] font-extrabold text-sm uppercase">
              Story Time • Page 5 of 6
            </span>
            <span className="text-sm font-extrabold text-[#165B33] flex items-center gap-1.5">
              <Wind className="w-4 h-4" />
              Spread Your Wings!
            </span>
          </div>
          <div className="flex-1 flex items-center gap-8">
            <div className="anim-up delay-1 flex-[1.08] h-[465px] rounded-3xl overflow-hidden shadow-lg border-4 border-white">
              <StorySceneSvg pageNum={5} />
            </div>
            <div className="anim-up delay-2 flex-[0.92] space-y-5">
              <h2 className="font-display text-[42px] font-bold text-[#165B33] leading-tight">
                {t('10_0')}
              </h2>
              <p className="text-[25px] font-bold leading-snug text-[#1C2A22]">{t('10_1')}</p>
              <p className="text-[25px] font-bold leading-snug text-[#1C2A22]">{t('10_2')}</p>
              <div className="p-4 rounded-2xl bg-[#FFFBEB] border-2 border-amber-200 flex items-center gap-3">
                <Sparkles className="w-8 h-8 text-[#D97706] shrink-0" />
                <p className="text-[21px] font-extrabold text-[#92400E]">{t('10_3')}</p>
              </div>
            </div>
          </div>
        </section>
      );

    /* 12. STORY PAGE 6 (PIP SPOT #2) */
    case 11:
      return (
        <section className="slide-container">
          <div className="flex items-center justify-between mb-3">
            <span className="px-4 py-1 rounded-full bg-[#EEF5F0] text-[#165B33] font-extrabold text-sm uppercase">
              Story Time • Page 6 of 6
            </span>
            <span className="text-sm font-extrabold text-[#D62828] flex items-center gap-1.5">
              <Star className="w-4 h-4 fill-current" />
              The Happy Ending!
            </span>
          </div>
          <div className="flex-1 flex items-center gap-8">
            <div className="anim-up delay-1 flex-[1.08] h-[465px] rounded-3xl overflow-hidden shadow-lg border-4 border-white">
              <StorySceneSvg pageNum={6} pip2Found={pipFound.has(2)} onPipFound={props.onPipFound} />
            </div>
            <div className="anim-up delay-2 flex-[0.92] space-y-5">
              <h2 className="font-display text-[42px] font-bold text-[#D62828] leading-tight">
                {t('11_0')}
              </h2>
              <p className="text-[25px] font-bold leading-snug text-[#1C2A22]">{t('11_1')}</p>
              <p className="text-[25px] font-bold leading-snug text-[#1C2A22]">{t('11_2')}</p>
              <div className="p-4 rounded-2xl bg-[#EEF5F0] border-2 border-emerald-300 flex items-center gap-3">
                <Heart className="w-8 h-8 text-[#D62828] fill-current shrink-0" />
                <p className="text-[20px] font-extrabold text-[#165B33]">{t('11_3')}</p>
              </div>
            </div>
          </div>
        </section>
      );

    /* 13. SONG 2 */
    case 12:
      return renderSongSlide(12);

    /* 14. QUICK STORY CHECK */
    case 13:
      return (
        <section className="slide-container">
          <h2 className="anim-up font-display text-[42px] font-bold text-[#165B33] mb-1">
            {t('13_0')}
          </h2>
          <p className="anim-up delay-1 text-[20px] font-bold text-[#B45309] mb-4">{t('13_1')}</p>
          <div className="flex-1 grid grid-cols-2 gap-7">
            {/* Q1 */}
            <div className="anim-up delay-1 bg-[#EEF5F0] rounded-3xl p-6 flex flex-col justify-between">
              <h3 className="font-display text-[28px] font-bold text-[#1C2A22] text-center mb-4">
                {t('13_2')}
              </h3>
              <div className="grid grid-cols-2 gap-4 flex-1">
                <button
                  type="button"
                  onClick={() => {
                    if (storyCheckSolved[1]) return;
                    props.onAnswerStoryCheck(1, false);
                    setStoryWrong((p) => ({ ...p, 1: true }));
                    setStoryMsg((p) => ({ ...p, 1: 'Good try! Think about the end of the story!' }));
                    scheduleWrongTimer('story1', () => setStoryWrong((p) => ({ ...p, 1: false })));
                  }}
                  className={`btn-festive bg-white rounded-2xl p-4 flex flex-col items-center justify-center border-2 border-transparent ${
                    storyWrong[1] ? 'anim-wiggle border-red-300' : ''
                  }`}
                >
                  <Frown className="w-16 h-16 text-blue-400 mb-3" />
                  <span className="font-display text-2xl font-bold">Sad</span>
                </button>
                <button
                  type="button"
                  onClick={() => {
                    props.onAnswerStoryCheck(1, true);
                    setStoryMsg((p) => ({ ...p, 1: 'Yes! Rudolph felt SO HAPPY! 🎉' }));
                  }}
                  className={`btn-festive rounded-2xl p-4 flex flex-col items-center justify-center border-2 ${
                    storyCheckSolved[1] ? 'border-[#165B33] bg-emerald-50 shadow-md' : 'bg-white border-transparent'
                  }`}
                >
                  <Smile className="w-16 h-16 text-amber-500 mb-3" />
                  <span className="font-display text-2xl font-bold">Happy!</span>
                </button>
              </div>
              <p className="text-center font-display text-xl font-bold text-[#165B33] h-7 mt-3">
                {storyCheckSolved[1] ? 'Yes! Rudolph felt SO HAPPY! 🎉' : storyMsg[1]}
              </p>
            </div>

            {/* Q2 */}
            <div className="anim-up delay-2 bg-[#F5EFE6] rounded-3xl p-6 flex flex-col justify-between">
              <h3 className="font-display text-[28px] font-bold text-[#1C2A22] text-center mb-4">
                {t('13_3')}
              </h3>
              <div className="grid grid-cols-2 gap-4 flex-1">
                <button
                  type="button"
                  onClick={() => {
                    props.onAnswerStoryCheck(2, true);
                    setStoryMsg((p) => ({ ...p, 2: 'Yes! His shiny RED NOSE lit the way! 🔴✨' }));
                  }}
                  className={`btn-festive rounded-2xl p-4 flex flex-col items-center justify-center border-2 ${
                    storyCheckSolved[2] ? 'border-[#165B33] bg-emerald-50 shadow-md' : 'bg-white border-transparent'
                  }`}
                >
                  <div className="w-16 h-16 rounded-full bg-[#D62828] shadow-lg anim-nose mb-3" />
                  <span className="font-display text-2xl font-bold">Red Nose!</span>
                </button>
                <button
                  type="button"
                  onClick={() => {
                    if (storyCheckSolved[2]) return;
                    props.onAnswerStoryCheck(2, false);
                    setStoryWrong((p) => ({ ...p, 2: true }));
                    setStoryMsg((p) => ({ ...p, 2: 'Good try! Think about the end of the story!' }));
                    scheduleWrongTimer('story2', () => setStoryWrong((p) => ({ ...p, 2: false })));
                  }}
                  className={`btn-festive bg-white rounded-2xl p-4 flex flex-col items-center justify-center border-2 border-transparent ${
                    storyWrong[2] ? 'anim-wiggle border-red-300' : ''
                  }`}
                >
                  <Snowflake className="w-16 h-16 text-sky-400 mb-3" />
                  <span className="font-display text-2xl font-bold">Snowball</span>
                </button>
              </div>
              <p className="text-center font-display text-xl font-bold text-[#165B33] h-7 mt-3">
                {storyCheckSolved[2] ? 'Yes! His shiny RED NOSE lit the way! 🔴✨' : storyMsg[2]}
              </p>
            </div>
          </div>
        </section>
      );

    /* 15. YCPS KINDNESS STAR CIRCLE */
    case 14: {
      const vals = [
        { Icon: Smile, color: '#D97706', bg: '#FFFBEB', tKey: '14_1', dKey: '14_2' },
        { Icon: HeartHandshake, color: '#D62828', bg: '#FEF2F2', tKey: '14_3', dKey: '14_4' },
        { Icon: MailOpen, color: '#165B33', bg: '#EEF5F0', tKey: '14_5', dKey: '14_6' },
      ];
      return (
        <section className="slide-container">
          <div className="text-center mb-5">
            <span className="inline-flex items-center gap-1.5 px-4 py-1 rounded-full bg-[#FEF2F2] text-[#D62828] font-extrabold text-sm uppercase tracking-wider mb-1">
              <Heart className="w-4 h-4 fill-current" />
              Positive Values • Be Kind Like Rudolph!
            </span>
            <h2 className="anim-up font-display text-[44px] font-bold text-[#165B33]">{t('14_0')}</h2>
          </div>
          <div className="flex-1 grid grid-cols-3 gap-6">
            {vals.map(({ Icon, color, bg, tKey, dKey }, i) => (
              <button
                key={tKey}
                type="button"
                onClick={() => {
                  const modes: MagicMode[] = ['gingerbread', 'candycanes', 'elves'];
                  props.onChristmasMagic(modes[i % modes.length], `⭐ ${t(tKey)}!`);
                }}
                className={`anim-up delay-${i + 1} btn-festive rounded-3xl p-7 flex flex-col items-center justify-center text-center border-2 border-black/5 shadow-sm`}
                style={{ background: bg }}
              >
                <div
                  className="w-24 h-24 rounded-full text-white flex items-center justify-center mb-5 shadow-md"
                  style={{ background: color }}
                >
                  <Icon className="w-12 h-12" />
                </div>
                <h3 className="font-display text-[30px] font-bold text-[#1C2A22] mb-2">{t(tKey)}</h3>
                <p className="text-[20px] font-bold text-[#4A5D52] leading-snug">{t(dKey)}</p>
              </button>
            ))}
          </div>
        </section>
      );
    }

    /* 16. MOVE BREAK 2 — CHRISTMAS ACTIONS + FREEZE OVERLAY */
    case 15: {
      const icons = [Sparkles, Laugh, Snowflake, Bell, Star];
      return (
        <section className="slide-container relative">
          <div className="flex items-center justify-between mb-3">
            <div>
              <span className="text-sm font-extrabold uppercase tracking-wider text-[#D62828]">
                Movement Break 2 • Stand Up!
              </span>
              <h2 className="anim-up font-display text-[42px] font-bold text-[#165B33] leading-tight">
                {t('15_0')}
              </h2>
            </div>
            <div className="flex items-center gap-2.5">
              <button
                type="button"
                disabled={isSpinningAction}
                onClick={props.onSpinAction}
                className={`btn-festive px-6 py-3 rounded-2xl bg-[#165B33] text-white font-display text-xl font-bold shadow flex items-center gap-2 ${
                  isSpinningAction ? 'opacity-80 cursor-wait' : ''
                }`}
              >
                <Shuffle className={`w-5 h-5 ${isSpinningAction ? 'animate-spin' : ''}`} />
                <span>{isSpinningAction ? 'Spinning…' : 'SPIN ACTION!'}</span>
              </button>
            </div>
          </div>

          <div className="flex-1 grid grid-cols-5 gap-4 my-2">
            {ACTION_CARDS.map((card, i) => {
              const Icon = icons[i];
              const active = actionActiveIdx === card.idx;
              const done = usedActions.includes(card.idx) && !active;
              return (
                <button
                  key={card.idx}
                  type="button"
                  disabled={isSpinningAction}
                  onClick={() => props.onSelectAction(card.idx)}
                  className={`relative btn-festive rounded-3xl p-4 flex flex-col items-center justify-center text-center border-4 shadow-sm transition-all duration-100 ${
                    active
                      ? 'border-amber-400 scale-105 shadow-xl ring-4 ring-amber-300/60'
                      : done
                        ? 'border-emerald-300/80 opacity-85'
                        : 'border-transparent'
                  }`}
                  style={{ background: card.bg }}
                >
                  {done && (
                    <span className="absolute top-2.5 right-2.5 w-6 h-6 rounded-full bg-[#165B33] text-white flex items-center justify-center shadow-sm">
                      <Check className="w-3.5 h-3.5" />
                    </span>
                  )}
                  <div
                    className={`w-20 h-20 rounded-3xl text-white flex items-center justify-center mb-3 shadow transition-transform ${
                      active ? 'scale-110' : ''
                    }`}
                    style={{ background: card.color }}
                  >
                    <Icon className="w-10 h-10" />
                  </div>
                  <h3 className="font-display text-[24px] font-bold text-[#1C2A22]">{t(card.titleKey)}</h3>
                  <p className="text-[16px] font-bold text-[#4A5D52] mt-1">{t(card.descKey)}</p>
                </button>
              );
            })}
          </div>

          <p className="text-center font-display text-[28px] font-bold text-[#165B33] h-10 mt-1">
            {isSpinningAction
              ? '🎲 Watch it spin… where will it stop?! 👀'
              : actionActiveIdx !== null
                ? `Great! Now try: ${t(ACTION_CARDS[actionActiveIdx].titleKey)}! 🎵`
                : 'Press “SPIN ACTION!” to spin the wheel! 🎵'}
          </p>
        </section>
      );
    }

    /* 17. GAME TIME RALLY SLIDE (PIP SPOT #3) */
    case 16:
      return (
        <section className="slide-container">
          <div className="flex-1 flex items-center justify-center gap-10">
            <div className="anim-up flex-[0.88] h-[440px] bg-[#EEF5F0] rounded-3xl p-6 flex items-center justify-center border-2 border-emerald-200">
              <div className="w-72 h-72 anim-float">
                <GiftBoxSvg includePip3 pip3Found={pipFound.has(3)} onPipFound={props.onPipFound} />
              </div>
            </div>
            <div className="anim-up delay-1 flex-[1.12] space-y-5">
              <span className="inline-block px-4 py-1 rounded-full bg-amber-100 text-amber-800 font-extrabold text-sm uppercase tracking-wider">
                Ready, Set, Play!
              </span>
              <h2 className="font-display text-[54px] font-bold text-[#165B33] leading-tight">
                {t('16_0')}
              </h2>
              <p className="text-[24px] font-bold text-[#4A5D52] leading-snug">{t('16_1')}</p>
              <div className="pt-2">
                <p className="font-display text-[26px] font-bold text-[#165B33]">
                  One game at a time — press <span className="text-[#D62828]">Next</span> to begin!
                </p>
              </div>
            </div>
          </div>
        </section>
      );

    /* 18. QUIZ 1 — WHO AM I? */
    case 17:
      return (
        <section className="slide-container">
          <div className="flex items-center justify-between mb-4">
            <div>
              <h2 className="anim-up font-display text-[42px] font-bold text-[#165B33]">{t('17_0')}</h2>
              <p className="anim-up delay-1 text-[20px] font-bold text-[#B45309]">{t('17_1')}</p>
            </div>
            <button
              type="button"
              onClick={props.onRevealNextClue}
              className="btn-festive px-6 py-3 rounded-2xl bg-[#D62828] text-white font-display text-xl font-bold shadow flex items-center gap-2"
            >
              {quiz1ClueStep < 3 ? <Eye className="w-5 h-5" /> : <Wand2 className="w-5 h-5" />}
              <span>{quiz1ClueStep < 3 ? `Clue ${quiz1ClueStep + 1}` : 'Reveal Santa!'}</span>
            </button>
          </div>
          <div className="flex-1 flex items-center gap-8">
            <div className="anim-up delay-1 flex-[0.72] h-[420px] rounded-3xl bg-[#165B33] text-white flex flex-col items-center justify-center shadow-lg">
              <span className="font-display text-[170px] leading-none font-bold text-amber-300 anim-float">?</span>
              <p className="font-display text-2xl font-bold text-emerald-100 mt-2">Mystery Friend</p>
            </div>
            <div className="flex-[1.28] flex flex-col justify-center space-y-5">
              {[
                { step: 1, key: '17_2', Icon: Shirt, bg: '#FEF2F2', border: 'border-red-200', badge: '#D62828' },
                { step: 2, key: '17_3', Icon: Cloud, bg: '#EEF5F0', border: 'border-emerald-200', badge: '#165B33' },
                { step: 3, key: '17_4', Icon: Laugh, bg: '#FFFBEB', border: 'border-amber-200', badge: '#D97706' },
              ].map(({ step, key, Icon, bg, border, badge }) => {
                const visible = quiz1ClueStep >= step;
                return (
                  <div
                    key={step}
                    className={`transition-all duration-300 p-5 rounded-2xl border-2 ${border} flex items-center gap-4 ${
                      visible ? 'opacity-100 anim-pop' : 'opacity-0 pointer-events-none'
                    }`}
                    style={{ background: bg }}
                  >
                    <div
                      className="w-14 h-14 rounded-2xl text-white flex items-center justify-center shrink-0"
                      style={{ background: badge }}
                    >
                      <Icon className="w-7 h-7" />
                    </div>
                    <p className="font-display text-[32px] font-semibold text-[#1C2A22]">{t(key)}</p>
                  </div>
                );
              })}
            </div>
          </div>
        </section>
      );

    /* 19. QUIZ 1 REVEAL — SANTA CLAUS! */
    case 18:
      return (
        <section className="slide-container">
          <div className="flex-1 flex items-center justify-center gap-10">
            <div className="anim-up flex-[0.9] h-[470px] rounded-3xl bg-[#FEF2F2] border-4 border-red-200 p-6 flex items-center justify-center shadow-lg">
              <div className="w-[380px] h-[380px] anim-float">
                <SantaCardSvg />
              </div>
            </div>
            <div className="anim-up delay-1 flex-[1.1] space-y-5">
              <span className="inline-block px-4 py-1.5 rounded-full bg-amber-100 text-amber-800 font-extrabold text-base uppercase">
                Ta-da! You Guessed It!
              </span>
              <h2 className="font-display text-[64px] font-bold text-[#D62828] leading-none">{t('18_0')}</h2>
              <p className="font-display text-[32px] font-semibold text-[#165B33]">{t('18_1')}</p>
              <button
                type="button"
                onClick={() => {
                  props.onPlaySound('santa');
                  props.onChristmasMagic('sleigh', 'HO, HO, HO! Merry Christmas! 🎅');
                }}
                className="btn-festive px-7 py-3.5 rounded-2xl bg-[#165B33] text-white font-display text-2xl font-bold shadow flex items-center gap-2.5"
              >
                <Laugh className="w-7 h-7" />
                <span>Laugh “HO, HO, HO!” Together!</span>
              </button>
            </div>
          </div>
        </section>
      );

    /* 20. QUIZ 2 — COUNT THE REINDEER */
    case 19: {
      const colors = ['#165B33', '#D62828', '#D97706', '#165B33', '#D62828'];
      const count = reindeerOrder.length;
      return (
        <section className="slide-container">
          <div className="flex items-center justify-between mb-2">
            <div>
              <h2 className="anim-up font-display text-[42px] font-bold text-[#165B33]">{t('19_0')}</h2>
              <p className="anim-up delay-1 text-[20px] font-bold text-[#B45309]">{t('19_1')}</p>
            </div>
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={props.onAddNextReindeer}
                className="btn-festive px-6 py-3 rounded-2xl bg-[#D62828] text-white font-display text-xl font-bold shadow flex items-center gap-2"
              >
                {count < 5 ? <Plus className="w-5 h-5" /> : <Check className="w-5 h-5" />}
                <span>{count < 5 ? `Reindeer ${count + 1}` : 'All 5 Counted!'}</span>
              </button>
              <button
                type="button"
                onClick={props.onResetReindeer}
                title="Reset Reindeer Count"
                className="btn-festive px-3.5 py-3 rounded-2xl bg-[#EEF5F0] text-[#165B33] font-bold flex items-center gap-1.5"
              >
                <RotateCcw className="w-5 h-5" />
                <span className="text-sm font-display">Reset</span>
              </button>
            </div>
          </div>

          <div className="flex-1 flex flex-col justify-center items-center gap-6">
            <div className="grid grid-cols-5 gap-4 w-full">
              {[1, 2, 3, 4, 5].map((num) => {
                const revealed = reindeerOrder.includes(num);
                if (revealed) {
                  return (
                    <div
                      key={num}
                      className="btn-festive h-[290px] rounded-3xl border-[3px] border-emerald-300 bg-white shadow-md p-3 flex flex-col items-center justify-center anim-pop"
                    >
                      <ReindeerSlotSvg isRudolph={num === 5} variant={num as 1 | 2 | 3 | 4 | 5} />
                      <p
                        className="font-display text-[44px] font-bold leading-none mt-1"
                        style={{ color: colors[num - 1] }}
                      >
                        {num}
                      </p>
                    </div>
                  );
                }
                return (
                  <button
                    key={num}
                    type="button"
                    onClick={() => props.onRevealReindeerSlot(num)}
                    title={`Tap box ${num} to reveal Reindeer #${num}`}
                    className="btn-festive h-[290px] rounded-3xl border-[3px] border-dashed border-emerald-300 bg-[#F5EFE6]/70 hover:bg-amber-50 hover:border-amber-400 p-3 flex flex-col items-center justify-center transition-all"
                  >
                    <span className="font-display text-6xl font-bold text-emerald-900/25">{num}</span>
                    <span className="text-xs font-extrabold uppercase tracking-wider text-emerald-800/40 mt-2">
                      Tap Box!
                    </span>
                  </button>
                );
              })}
            </div>

            <div className="h-14 flex items-center justify-center">
              {count === 5 ? (
                <p className="font-display text-[32px] font-bold text-[#165B33] anim-pop">
                  Hooray! Show <span className="text-[#D62828]">FIVE</span> fingers! ✋
                </p>
              ) : count > 0 ? (
                <p className="font-display text-[28px] font-bold text-[#1C2A22]">
                  Count out loud: {Array.from({ length: count }, (_, i) => i + 1).join('… ')}!
                </p>
              ) : (
                <p className="font-display text-[28px] font-bold text-[#4A5D52]">{t('19_2')}</p>
              )}
            </div>
          </div>
        </section>
      );
    }

    /* 21. PUZZLE 1 — ODD ONE OUT */
    case 20: {
      const options = [
        { id: 'A', key: '20_2', art: <SnowmanSvg />, correct: false, bg: '#EEF5F0' },
        { id: 'B', key: '20_3', art: <ChristmasTreeSvg />, correct: false, bg: '#F5EFE6' },
        { id: 'C', key: '20_4', art: <SunSvg />, correct: true, bg: '#EEF5F0' },
        { id: 'D', key: '20_5', art: <GiftBoxSvg />, correct: false, bg: '#F5EFE6' },
      ];
      return (
        <section className="slide-container">
          <h2 className="anim-up font-display text-[42px] font-bold text-[#165B33] mb-1">{t('20_0')}</h2>
          <p className="anim-up delay-1 text-[21px] font-bold text-[#B45309] mb-4">{t('20_1')}</p>
          <div className="flex-1 grid grid-cols-4 gap-5 items-stretch">
            {options.map((opt, i) => {
              const label = t(opt.key);
              const isSolvedChoice = opt.correct && oddSolved;
              const isWiggling = oddWrongId === opt.id;
              return (
                <button
                  key={opt.id}
                  type="button"
                  onClick={() => {
                    if (oddSolved && !opt.correct) return;
                    props.onCheckOddOneOut(opt.correct);
                    if (opt.correct) {
                      setOddMsg('⭐ YES! Hot Sun is for Summer — Snowman, Tree & Gift are for Winter Christmas!');
                    } else {
                      setOddWrongId(opt.id);
                      setOddMsg(`Hmm, ${label} belongs to Christmas! Look closely — which one is HOT?`);
                      scheduleWrongTimer('odd', () => setOddWrongId(null));
                    }
                  }}
                  className={`anim-up delay-${i + 1} btn-festive rounded-3xl p-5 flex flex-col items-center justify-between border-4 text-center ${
                    isSolvedChoice
                      ? 'border-[#165B33] bg-[#DCFCE7]'
                      : isWiggling
                        ? 'anim-wiggle border-red-300'
                        : 'border-transparent'
                  }`}
                  style={isSolvedChoice ? undefined : { background: opt.bg }}
                >
                  <div className="w-48 h-48 bg-white rounded-2xl p-3 flex items-center justify-center shadow-sm">
                    {opt.art}
                  </div>
                  <span className="font-display text-[28px] font-bold text-[#1C2A22] mt-3">{label}</span>
                </button>
              );
            })}
          </div>
          <div className="h-11 mt-4 flex items-center justify-center font-display text-[25px] font-bold text-[#165B33]">
            {oddSolved
              ? '⭐ YES! Hot Sun is for Summer — Snowman, Tree & Gift are for Winter Christmas!'
              : oddMsg}
          </div>
        </section>
      );
    }

    /* 22. PUZZLE 2 — ABAB PATTERN */
    case 21:
      return (
        <section className="slide-container">
          <h2 className="anim-up font-display text-[42px] font-bold text-[#165B33] mb-1">{t('21_0')}</h2>
          <p className="anim-up delay-1 text-[21px] font-bold text-[#B45309] mb-5">{t('21_1')}</p>
          <div className="flex-1 flex flex-col justify-center items-center gap-8">
            <div className="flex items-center justify-center gap-5 w-full">
              <div className="w-44 h-44 rounded-3xl bg-[#EEF5F0] p-3 shadow-sm">
                <ChristmasTreeSvg />
              </div>
              <div className="w-44 h-44 rounded-3xl bg-[#F5EFE6] p-3 shadow-sm">
                <GiftBoxSvg />
              </div>
              <div className="w-44 h-44 rounded-3xl bg-[#EEF5F0] p-3 shadow-sm">
                <ChristmasTreeSvg />
              </div>
              <div className="w-44 h-44 rounded-3xl bg-[#F5EFE6] p-3 shadow-sm">
                <GiftBoxSvg />
              </div>
              {patternSolved ? (
                <div className="w-44 h-44 rounded-3xl bg-[#EEF5F0] border-4 border-[#165B33] p-3 shadow-lg anim-pop">
                  <ChristmasTreeSvg />
                </div>
              ) : (
                <div className="w-44 h-44 rounded-3xl bg-white border-4 border-dashed border-[#D97706] flex items-center justify-center font-display text-[86px] font-bold text-[#D97706] transition-all">
                  ?
                </div>
              )}
            </div>

            <div className="flex items-center justify-center gap-10">
              <button
                type="button"
                onClick={() => {
                  props.onCheckPattern(true);
                  setPatternMsg('🎉 YES! Tree, Gift, Tree, Gift, CHRISTMAS TREE!');
                }}
                className={`btn-festive border-[3px] rounded-2xl px-8 py-4 flex items-center gap-4 shadow ${
                  patternSolved ? 'bg-emerald-100 border-[#165B33]' : 'bg-[#EEF5F0] border-emerald-300'
                }`}
              >
                <div className="w-16 h-16 bg-white rounded-xl p-1">
                  <ChristmasTreeSvg />
                </div>
                <span className="font-display text-[30px] font-bold text-[#1C2A22]">{t('21_2')}</span>
              </button>
              <button
                type="button"
                onClick={() => {
                  if (patternSolved) return;
                  props.onCheckPattern(false);
                  setPatternWrong(true);
                  setPatternMsg('Nice try! Chant the pattern again: Tree, Gift, Tree, Gift…');
                  scheduleWrongTimer('pattern', () => setPatternWrong(false));
                }}
                className={`btn-festive bg-[#F5EFE6] border-[3px] border-amber-300 rounded-2xl px-8 py-4 flex items-center gap-4 shadow ${
                  patternWrong ? 'anim-wiggle' : ''
                }`}
              >
                <div className="w-16 h-16 bg-white rounded-xl p-1">
                  <SnowmanSvg />
                </div>
                <span className="font-display text-[30px] font-bold text-[#1C2A22]">{t('21_3')}</span>
              </button>
            </div>
            <p className="font-display text-[26px] font-bold text-[#165B33] h-8">
              {patternSolved ? '🎉 YES! Tree, Gift, Tree, Gift, CHRISTMAS TREE!' : patternMsg}
            </p>
          </div>
        </section>
      );

    /* 23. GROUP PUZZLE (PIP SPOT #4) */
    case 22:
      return (
        <section className="slide-container">
          <div className="flex items-center justify-between mb-3 gap-3">
            <div>
              <span className="text-sm font-extrabold uppercase tracking-wider text-[#D62828]">
                Teamwork • Problem Solving
              </span>
              <h2 className="anim-up font-display text-[42px] font-bold text-[#165B33] leading-tight">
                {t('22_0')}
              </h2>
            </div>
            <div className="flex items-center gap-3">
              <span className="inline-block px-4 py-1.5 rounded-full bg-amber-100 text-amber-800 font-extrabold text-sm uppercase tracking-wider">
                Work Together!
              </span>
              <CountdownTimer
                seconds={props.puzzleTimerSeconds}
                running={props.puzzleTimerRunning}
                onToggle={props.onTogglePuzzleTimer}
                onReset={props.onResetPuzzleTimer}
                onAdjust={props.onAdjustPuzzleTimer}
                resetTitle="Reset 4:00 Timer"
              />
            </div>
          </div>
          <div className="flex-1 flex items-center gap-10">
            <div className="anim-up flex-[1.1] h-[440px] rounded-3xl bg-[#EEF5F0] border-2 border-emerald-200 p-5 flex items-center justify-center shadow-lg">
              <ChristmasPuzzleSvg pip4Found={pipFound.has(4)} onPipFound={props.onPipFound} />
            </div>
            <div className="anim-up delay-1 flex-[0.9] space-y-5">
              <span className="inline-block px-4 py-1.5 rounded-full bg-emerald-100 text-emerald-800 font-extrabold text-sm uppercase tracking-wider">
                Group Activity
              </span>
              <p className="text-[24px] font-bold text-[#1C2A22] leading-snug">{t('22_1')}</p>
              <div className="space-y-2 text-[20px] font-bold text-[#4A5D52]">
                <p>• Look carefully at the picture.</p>
                <p>• Find the corner pieces first.</p>
                <p>• Help your friends and take turns.</p>
              </div>
              <p className="font-display text-[28px] font-bold text-[#D62828]">{t('22_2')}</p>
            </div>
          </div>
        </section>
      );

    /* 24. FINGER WARM-UP */
    case 23:
      return (
        <section className="slide-container">
          <div className="flex-1 flex items-center gap-10">
            <div className="anim-up flex-[0.82] h-[460px] bg-[#FEF2F2] rounded-3xl p-6 flex items-center justify-center border-2 border-red-200">
              <div className="w-80 h-80 anim-float">
                <MittensSvg />
              </div>
            </div>
            <div className="anim-up delay-1 flex-[1.18] space-y-5">
              <span className="inline-block px-4 py-1 rounded-full bg-emerald-100 text-[#165B33] font-extrabold text-sm uppercase tracking-wider">
                Movement Break 3 • Pre-Writing Warm-Up
              </span>
              <h2 className="font-display text-[44px] font-bold text-[#165B33] leading-tight">
                {t('23_0')}
              </h2>
              <div className="space-y-3.5">
                {[
                  { n: '1', key: '23_1', bg: '#EEF5F0', badge: '#165B33' },
                  { n: '2', key: '23_2', bg: '#FFFBEB', badge: '#D97706' },
                  { n: '3', key: '23_3', bg: '#FEF2F2', badge: '#D62828' },
                ].map((s) => (
                  <div key={s.n} className="flex items-center gap-4 p-4 rounded-2xl" style={{ background: s.bg }}>
                    <span
                      className="w-11 h-11 rounded-xl text-white font-display text-2xl font-bold flex items-center justify-center shrink-0"
                      style={{ background: s.badge }}
                    >
                      {s.n}
                    </span>
                    <p className="text-[22px] font-bold">{t(s.key)}</p>
                  </div>
                ))}
              </div>
            </div>
          </div>
        </section>
      );

    /* 25. POSTCARD STEPS (3 EASY STEPS) */
    case 24: {
      const steps = [
        { n: '1', Icon: Pencil, color: '#D97706', bg: '#FFFBEB', tKey: '24_2', dKey: '24_3' },
        { n: '2', Icon: Palette, color: '#165B33', bg: '#EEF5F0', tKey: '24_4', dKey: '24_5' },
        { n: '3', Icon: Home, color: '#2563EB', bg: '#EFF6FF', tKey: '24_6', dKey: '24_7' },
      ];
      return (
        <section className="slide-container">
          <h2 className="anim-up font-display text-[44px] font-bold text-[#165B33] mb-1">{t('24_0')}</h2>
          <p className="anim-up delay-1 text-[21px] font-bold text-[#B45309] mb-5">{t('24_1')}</p>
          <div className="flex-1 grid grid-cols-3 gap-5">
            {steps.map(({ n, Icon, color, bg, tKey, dKey }, i) => (
              <div
                key={n}
                className={`anim-up delay-${i + 1} rounded-3xl p-6 flex flex-col items-center justify-between text-center border-2 border-black/5 shadow-sm`}
                style={{ background: bg }}
              >
                <span
                  className="px-4 py-1 rounded-full text-white font-display text-lg font-bold"
                  style={{ background: color }}
                >
                  Step {n}
                </span>
                <div
                  className="w-24 h-24 rounded-3xl bg-white flex items-center justify-center shadow-sm my-3"
                  style={{ color }}
                >
                  <Icon className="w-12 h-12" />
                </div>
                <div>
                  <h3 className="font-display text-[28px] font-bold text-[#1C2A22] mb-1">{t(tKey)}</h3>
                  <p className="text-[18px] font-bold text-[#4A5D52] leading-snug">{t(dKey)}</p>
                </div>
              </div>
            ))}
          </div>
        </section>
      );
    }

    /* 26. POSTCARD WORKSHOP */
    case 25:
      return (
        <PostcardWorkshop
          heading={t('25_0')}
          wordBankTitle={t('25_1')}
          wordBankItems={[t('25_2'), t('25_3'), t('25_4'), t('25_5'), t('25_6')]}
          postcardSide={props.postcardSide}
          postcardConfig={props.postcardConfig}
          canRepositionFields={props.canRepositionPostcard}
          timerSeconds={props.timerSeconds}
          timerRunning={props.timerRunning}
          onFlipSide={props.onFlipPostcard}
          onToggleTimer={props.onToggleTimer}
          onResetTimer={props.onResetTimer}
          onAdjustTimer={props.onAdjustTimer}
          onUpdateFieldText={props.onUpdatePostcardText}
          onUpdateFieldPos={props.onUpdatePostcardPos}
          onClearPostcardFields={props.onClearPostcardFields}
          onToast={props.onToast}
          onPlayClick={() => props.onPlaySound('click')}
        />
      );

    /* 27. SONG 3 (PIP SPOT #5) */
    case 26:
      return renderSongSlide(26);

    /* 28. BIG FINALE: PIP IS BIG AGAIN! */
    case 27: {
      const unlocked = allRequiredPipsFound || !pipLockEnabled;
      return (
        <section className="slide-container">
          <div className="flex items-center justify-between mb-3">
            <div>
              <span className="text-sm font-extrabold uppercase tracking-wider text-[#D62828]">
                Mystery Solved!
              </span>
              <h2 className="anim-up font-display text-[44px] font-bold text-[#165B33] leading-tight">
                {t('27_0')}
              </h2>
            </div>
            <div className="flex items-center gap-2">
              {unlocked && !finaleOpened ? (
                <button
                  type="button"
                  onClick={props.onOpenFinaleGift}
                  className="btn-festive px-6 py-3 rounded-2xl bg-[#D62828] text-white font-display text-xl font-bold shadow-lg flex items-center gap-2"
                >
                  <Wand2 className="w-5 h-5" />
                  <span>Make Pip Big!</span>
                </button>
              ) : !finaleOpened ? (
                <p className="px-4 py-2 rounded-xl bg-amber-100 text-amber-900 font-extrabold text-sm flex items-center gap-1.5">
                  <Lock className="w-4 h-4" />
                  <span>
                    Find {remainingPipCount} more Pip{remainingPipCount === 1 ? '' : 's'} first!
                  </span>
                </p>
              ) : (
                <span className="px-4 py-2 rounded-xl bg-emerald-100 text-[#165B33] font-display font-bold text-base">
                  🎉 Pip Is Big Again!
                </span>
              )}
            </div>
          </div>

          <div className="flex-1 flex items-center gap-8">
            <button
              type="button"
              onClick={props.onOpenFinaleGift}
              className="btn-festive flex-1 h-[450px] rounded-3xl bg-[#FFFBEB] border-4 border-amber-300 p-6 flex flex-col items-center justify-center relative overflow-hidden shadow-lg"
            >
              {!finaleOpened ? (
                <div className="flex flex-col items-center">
                  <div className="w-60 h-60 rounded-full bg-white border-4 border-dashed border-amber-400 shadow-inner flex items-center justify-center relative anim-float">
                    <div className="w-36 h-36 flex items-center justify-center">
                      <TinyPipReferenceSvg />
                    </div>
                    <Sparkles className="w-9 h-9 text-amber-400 absolute top-4 right-5 anim-twinkle" />
                    <Star className="w-8 h-8 text-[#D62828] fill-[#D62828] absolute bottom-5 left-5 anim-twinkle" />
                  </div>
                  <p className="font-display text-2xl font-bold text-[#D62828] mt-5">
                    {unlocked
                      ? 'Tap the Magic Star Ring to Make Pip Big Again!'
                      : 'Did you find all 5 of Pip’s hiding spots?'}
                  </p>
                </div>
              ) : (
                <div className="flex flex-col items-center anim-pop">
                  <div className="w-72 h-80">
                    <PipFull width={290} height={320} cheering />
                  </div>
                  <p className="font-display text-3xl font-bold text-[#165B33] -mt-2">
                    HOORAY!! I’m Big Pip again! 🎉
                  </p>
                </div>
              )}
            </button>

            <div className="flex-[0.9] bg-[#EEF5F0] rounded-3xl p-6 space-y-3 border-2 border-emerald-200">
              <h3 className="font-display text-[28px] font-bold text-[#165B33] mb-2">{t('27_1')}</h3>
              {PIP_SPOTS.map((spot) => {
                const isFound = pipFound.has(spot.id);
                return (
                  <div
                    key={spot.id}
                    className={`flex items-center gap-3 bg-white px-4 py-3 rounded-2xl shadow-sm border-2 ${
                      isFound ? 'border-amber-400' : 'border-transparent'
                    }`}
                  >
                    <Star
                      className={`w-6 h-6 shrink-0 ${
                        isFound ? 'text-amber-400 fill-amber-400' : 'text-amber-300'
                      }`}
                    />
                    <span className="font-display text-[20px] font-bold text-[#1C2A22]">
                      {spot.description}
                    </span>
                  </div>
                );
              })}
            </div>
          </div>
        </section>
      );
    }

    /* 29. FAREWELL / GOODBYE */
    case 28:
    default:
      return (
        <section className="slide-container dark-ground">
          <SnowLayer count={26} />
          <div className="flex-1 flex items-center justify-between gap-10 relative z-10">
            <div className="flex-[1.12] space-y-5">
              <span className="inline-flex items-center gap-2 px-4 py-1.5 rounded-full bg-amber-400/20 border border-amber-300/50 text-amber-200 font-extrabold text-sm">
                <Heart className="w-4 h-4 text-red-400 fill-current" />
                Thank You for Visiting Today!
              </span>
              <h2 className="anim-up font-display text-[66px] leading-[1.04] font-bold text-[#FFFDF7]">
                {t('28_0')}
              </h2>
              <p className="anim-up delay-1 font-display text-[30px] font-semibold text-amber-300">
                {schoolName}
              </p>
              <p className="anim-up delay-2 text-[22px] text-emerald-100 font-bold leading-snug max-w-xl">
                {t('28_1')}
              </p>
              <div className="anim-up delay-3 pt-2 flex items-center gap-4">
                <button
                  type="button"
                  onClick={() => props.onChristmasMagic('full')}
                  className="btn-festive px-7 py-3.5 rounded-2xl bg-amber-400 text-[#1C2A22] font-display text-2xl font-bold shadow-xl flex items-center gap-2"
                >
                  <Star className="w-6 h-6 fill-current" />
                  <span>Final Cheer!</span>
                </button>
              </div>
            </div>
            <div className="anim-up delay-2 flex-[0.88] flex items-center justify-center gap-2">
              <div className="w-56 h-64 anim-float">
                <SantaCardSvg />
              </div>
              <div className="w-56 h-64 anim-float" style={{ animationDelay: '0.5s' }}>
                <PipFull width={220} height={250} cheering />
              </div>
            </div>
          </div>
        </section>
      );
  }
};
