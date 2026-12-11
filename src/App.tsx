import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  ChevronLeft,
  ChevronRight,
  Eye,
  LayoutGrid,
  Maximize2,
  Minimize2,
  Play,
  Plus,
  Presentation,
  RotateCcw,
  RotateCw,
  School,
  Shuffle,
  SkipForward,
  Sparkles,
  Star,
  Volume2,
  VolumeX,
  Wand2,
} from 'lucide-react';
import { ChristmasMagicBurst, ChristmasMagicLayer } from './components/ChristmasMagicLayer';
import { SlideNavigatorModal } from './components/SlideNavigatorModal';
import { SlidesDeck } from './components/SlidesDeck';
import { TeacherDrawer } from './components/TeacherDrawer';
import {
  isSongSlideIndex,
  resolveSlideSongId,
  SONG_CATALOG,
  STORAGE_SONG_SETTINGS_KEY,
} from './data/songs';
import {
  clonePostcardPreset,
  DEFAULT_POSTCARD_PRESET,
  DEFAULT_SCHOOL_NAME,
  PIP_SPOTS,
  SLIDE_PIP_MAP,
  STORAGE_POSTCARD_KEY,
  STORAGE_SCHOOL_KEY,
  STORAGE_TEXT_KEY,
  TEACHER_NOTES,
} from './data/teacherNotes';
import {
  ConfettiPiece,
  DrawerTab,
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
  SongSettings,
} from './types/presentation';
import {
  clampSongTempo,
  clampSongVolume,
  DEFAULT_SONG_VOLUME,
  SoundFX,
} from './utils/soundFx';
import { exportOfflineHtml, exportPowerPointDeck } from './utils/exportDeck';

const TOTAL_SLIDES = TEACHER_NOTES.length; // 29
const DEFAULT_CRAFT_TIMER_SECONDS = 420; // 7 minutes (Slide 26 Postcard)
const DEFAULT_PUZZLE_TIMER_SECONDS = 240; // 4 minutes (Slide 23 Puzzle)
const BAKED_STAMP_KEY = 'ycps_xmas_baked_at';
const BAKED_CONFIG =
  typeof window !== 'undefined' ? window.__YCPS_BAKED_CONFIG__ : undefined;

function detectFreshBakedLaunch(): boolean {
  if (!BAKED_CONFIG?.exportedAt) return false;
  try {
    const prev = localStorage.getItem(BAKED_STAMP_KEY);
    if (prev === BAKED_CONFIG.exportedAt) return false;
    localStorage.removeItem(STORAGE_SCHOOL_KEY);
    localStorage.removeItem(STORAGE_TEXT_KEY);
    localStorage.removeItem(STORAGE_POSTCARD_KEY);
    localStorage.removeItem(STORAGE_SONG_SETTINGS_KEY);
    localStorage.setItem(BAKED_STAMP_KEY, BAKED_CONFIG.exportedAt);
    return true;
  } catch {
    return true;
  }
}

const USE_BAKED_BASELINE = detectFreshBakedLaunch();

const DEFAULT_SONG_SETTINGS: SongSettings = {
  audioMode: 'soundfont',
  repeatMode: 'separate',
  repeatedSongId: 'jingle',
  repeatCount: 1, // Default: repeats 1x (total of 2 playthroughs)
  tempo: 0.95,
  volume: DEFAULT_SONG_VOLUME,
};

function sanitizeSongSettings(
  parsed: Partial<SongSettings> | null | undefined,
  fallback: SongSettings,
): SongSettings {
  if (!parsed || typeof parsed !== 'object') return fallback;
  const legacyMode = (parsed as { audioMode?: string }).audioMode;
  const audioMode: SongAudioMode =
    legacyMode === 'soundfont' || legacyMode === 'improved' || legacyMode === 'browser'
      ? legacyMode
      : legacyMode === 'karaoke'
        ? 'improved'
        : fallback.audioMode;
  const repeatMode: SongRepeatMode =
    parsed.repeatMode === 'repeat' || parsed.repeatMode === 'separate'
      ? parsed.repeatMode
      : fallback.repeatMode;
  const repeatedSongId: SongId =
    parsed.repeatedSongId === 'jingle' ||
    parsed.repeatedSongId === 'rudolph' ||
    parsed.repeatedSongId === 'wish'
      ? parsed.repeatedSongId
      : fallback.repeatedSongId;
  const repeatCount: SongPlayRepeatCount =
    parsed.repeatCount === 0 ||
    parsed.repeatCount === 1 ||
    parsed.repeatCount === 2 ||
    parsed.repeatCount === 3
      ? parsed.repeatCount
      : fallback.repeatCount;
  const tempo =
    typeof parsed.tempo === 'number' ? clampSongTempo(parsed.tempo) : fallback.tempo;
  const volume =
    typeof parsed.volume === 'number' ? clampSongVolume(parsed.volume) : fallback.volume;
  return { audioMode, repeatMode, repeatedSongId, repeatCount, tempo, volume };
}

function loadInitialSongSettings(): SongSettings {
  const bakedFallback = BAKED_CONFIG?.songSettings
    ? sanitizeSongSettings(BAKED_CONFIG.songSettings, DEFAULT_SONG_SETTINGS)
    : DEFAULT_SONG_SETTINGS;
  if (USE_BAKED_BASELINE) return bakedFallback;
  try {
    const raw = localStorage.getItem(STORAGE_SONG_SETTINGS_KEY);
    if (!raw) return bakedFallback;
    return sanitizeSongSettings(JSON.parse(raw) as Partial<SongSettings> | null, bakedFallback);
  } catch {
    return bakedFallback;
  }
}

function loadInitialSchool(): string {
  const bakedFallback =
    BAKED_CONFIG?.schoolName && BAKED_CONFIG.schoolName.trim()
      ? BAKED_CONFIG.schoolName.trim()
      : DEFAULT_SCHOOL_NAME;
  if (USE_BAKED_BASELINE) return bakedFallback;
  try {
    const val = localStorage.getItem(STORAGE_SCHOOL_KEY);
    if (val && val.trim()) return val.trim();
  } catch {
    // Ignore storage access errors
  }
  return bakedFallback;
}

function loadInitialOverrides(): Record<string, string> {
  const bakedFallback: Record<string, string> = {};
  if (
    BAKED_CONFIG?.textOverrides &&
    typeof BAKED_CONFIG.textOverrides === 'object' &&
    !Array.isArray(BAKED_CONFIG.textOverrides)
  ) {
    Object.entries(BAKED_CONFIG.textOverrides).forEach(([k, v]) => {
      if (typeof v === 'string') bakedFallback[k] = v;
    });
  }
  if (USE_BAKED_BASELINE) return bakedFallback;
  try {
    const raw = localStorage.getItem(STORAGE_TEXT_KEY);
    if (!raw) return bakedFallback;
    const parsed: unknown = JSON.parse(raw);
    if (!parsed || typeof parsed !== 'object' || Array.isArray(parsed)) return bakedFallback;
    const clean: Record<string, string> = {};
    Object.entries(parsed).forEach(([k, v]) => {
      if (typeof v === 'string') clean[k] = v;
    });
    return clean;
  } catch {
    // Ignore
  }
  return bakedFallback;
}

function loadInitialPostcard(): PostcardConfig {
  const bakedPreset =
    BAKED_CONFIG?.postcardConfig &&
    Array.isArray(BAKED_CONFIG.postcardConfig.fields)
      ? clonePostcardPreset(BAKED_CONFIG.postcardConfig)
      : clonePostcardPreset(DEFAULT_POSTCARD_PRESET);
  const bakedFallback: PostcardConfig = {
    ...bakedPreset,
    fields: bakedPreset.fields.map((f) => ({
      ...f,
      text: '',
      color: undefined,
      lineColors: undefined,
    })),
  };
  if (USE_BAKED_BASELINE) return bakedFallback;
  try {
    const raw = localStorage.getItem(STORAGE_POSTCARD_KEY);
    if (raw) {
      const parsed: unknown = JSON.parse(raw);
      if (parsed && typeof parsed === 'object' && Array.isArray((parsed as { fields?: unknown }).fields)) {
        const preset = clonePostcardPreset(parsed);
        return {
          ...preset,
          fields: preset.fields.map((f) => ({
            ...f,
            text: '',
            color: undefined,
            lineColors: undefined,
          })),
        };
      }
    }
  } catch {
    // Ignore
  }
  return bakedFallback;
}

function loadInitialDeletedSlides(): Set<number> {
  if (BAKED_CONFIG?.deletedSlides && Array.isArray(BAKED_CONFIG.deletedSlides)) {
    return new Set(
      BAKED_CONFIG.deletedSlides.filter(
        (n) => Number.isInteger(n) && n >= 0 && n < TOTAL_SLIDES,
      ),
    );
  }
  return new Set();
}

export default function App() {
  // Stage & UI state
  const [stageScale, setStageScale] = useState(1);
  const [deletedSlides, setDeletedSlides] = useState<Set<number>>(loadInitialDeletedSlides);
  const [currentSlide, setCurrentSlide] = useState(() => {
    const initialDeleted = loadInitialDeletedSlides();
    for (let i = 0; i < TOTAL_SLIDES; i++) {
      if (!initialDeleted.has(i)) return i;
    }
    return 0;
  });
  const [notesOpen, setNotesOpen] = useState(false);
  const [drawerTab, setDrawerTab] = useState<DrawerTab>('guide');
  const [menuOpen, setMenuOpen] = useState(false);
  const [isFullscreen, setIsFullscreen] = useState(false);
  const [exportingFormat, setExportingFormat] = useState<'html' | 'pptx' | null>(null);

  // Audio & lock controls
  const [soundEnabled, setSoundEnabled] = useState(true);
  const [sfxEnabled, setSfxEnabled] = useState(true);
  const [musicEnabled, setMusicEnabled] = useState(true);
  const [pipLockEnabled, setPipLockEnabled] = useState(true);
  const [songSettings, setSongSettings] = useState<SongSettings>(loadInitialSongSettings);

  // School & Live Text Customizations
  const [schoolName, setSchoolName] = useState<string>(loadInitialSchool);
  const [textOverrides, setTextOverrides] = useState<Record<string, string>>(loadInitialOverrides);
  const [postcardConfig, setPostcardConfig] = useState<PostcardConfig>(loadInitialPostcard);

  // Activity state
  const [pipFound, setPipFound] = useState<Set<PipSpotId>>(() => new Set());
  const [playingSong, setPlayingSong] = useState<SongId | null>(null);
  const [activeLyricLine, setActiveLyricLine] = useState<number | null>(null);
  const [songPlaybackStatus, setSongPlaybackStatus] = useState<SongPlaybackStatus>('idle');
  const [songCurrentPass, setSongCurrentPass] = useState<number | null>(null);
  const [songLoading, setSongLoading] = useState(false);
  const songPausedOffsetRef = useRef(0);
  const tempoResyncTimerRef = useRef<number | null>(null);
  const [playedSongSlides, setPlayedSongSlides] = useState<Set<number>>(() => new Set());
  const [storyCheckSolved, setStoryCheckSolved] = useState<{ 1: boolean; 2: boolean }>({ 1: false, 2: false });
  const [actionRound, setActionRound] = useState(0);
  const [usedActions, setUsedActions] = useState<number[]>([]);
  const [actionActiveIdx, setActionActiveIdx] = useState<number | null>(null);
  const [isSpinningAction, setIsSpinningAction] = useState(false);
  const spinTimersRef = useRef<number[]>([]);
  const [quiz1ClueStep, setQuiz1ClueStep] = useState(0);
  const [reindeerOrder, setReindeerOrder] = useState<number[]>([]);
  const [oddSolved, setOddSolved] = useState(false);
  const [patternSolved, setPatternSolved] = useState(false);
  const [finaleOpened, setFinaleOpened] = useState(false);

  // Postcard workshop & puzzle timer state
  const [postcardSide, setPostcardSide] = useState<PostcardSide>('back');
  const [timerSeconds, setTimerSeconds] = useState(DEFAULT_CRAFT_TIMER_SECONDS);
  const [timerRunning, setTimerRunning] = useState(false);
  const [puzzleTimerSeconds, setPuzzleTimerSeconds] = useState(DEFAULT_PUZZLE_TIMER_SECONDS);
  const [puzzleTimerRunning, setPuzzleTimerRunning] = useState(false);

  // Toast, confetti & Christmas Magic burst
  const [toastMsg, setToastMsg] = useState<string | null>(null);
  const toastTimerRef = useRef<number | null>(null);
  const [confetti, setConfetti] = useState<ConfettiPiece[]>([]);
  const confettiCounterRef = useRef(0);
  const confettiTimersRef = useRef<number[]>([]);
  const [magicBurst, setMagicBurst] = useState<ChristmasMagicBurst | null>(null);
  const magicCounterRef = useRef(0);
  const magicTimerRef = useRef<number | null>(null);
  const [resetNonce, setResetNonce] = useState(0);

  const clearSpinTimers = useCallback(() => {
    spinTimersRef.current.forEach((id) => window.clearTimeout(id));
    spinTimersRef.current = [];
  }, []);

  const clearConfettiTimers = useCallback(() => {
    confettiTimersRef.current.forEach((id) => window.clearTimeout(id));
    confettiTimersRef.current = [];
  }, []);

  // Sync audio preferences to SoundFX singleton
  useEffect(() => {
    SoundFX.soundEnabled = soundEnabled;
    SoundFX.sfxEnabled = sfxEnabled;
    SoundFX.musicEnabled = musicEnabled;
    SoundFX.songAudioMode = songSettings.audioMode;
    SoundFX.songTempo = songSettings.tempo;
    SoundFX.setSongVolume(songSettings.volume);
    if (!soundEnabled || !musicEnabled) {
      SoundFX.stopAllSongs();
      songPausedOffsetRef.current = 0;
      setSongLoading(false);
      setPlayingSong(null);
      setActiveLyricLine(null);
      setSongPlaybackStatus('idle');
      setSongCurrentPass(null);
    }
  }, [
    soundEnabled,
    sfxEnabled,
    musicEnabled,
    songSettings.audioMode,
    songSettings.tempo,
    songSettings.volume,
  ]);

  // Preload offline SoundFont instruments before the teacher reaches a song slide
  useEffect(() => {
    if (songSettings.audioMode === 'soundfont' && (isSongSlideIndex(currentSlide) || notesOpen)) {
      SoundFX.preloadSoundfontBand().catch(() => {});
    }
  }, [currentSlide, notesOpen, songSettings.audioMode]);

  // Clean up audio & timers on unmount
  useEffect(() => {
    return () => {
      SoundFX.stopAllSongs();
      clearSpinTimers();
      clearConfettiTimers();
      if (tempoResyncTimerRef.current) window.clearTimeout(tempoResyncTimerRef.current);
      if (magicTimerRef.current) window.clearTimeout(magicTimerRef.current);
      if (toastTimerRef.current) window.clearTimeout(toastTimerRef.current);
    };
  }, [clearConfettiTimers, clearSpinTimers]);

  const isOfflineFileMode =
    typeof window !== 'undefined' && window.location.protocol === 'file:';

  // Scale 1280x720 stage uncapped for smartboards, keeping a 60px bottom safe strip online for Netlify's badge
  useEffect(() => {
    const isBrowserFullscreen = () => {
      const doc = document as Document & { webkitFullscreenElement?: Element | null };
      if (document.fullscreenElement || doc.webkitFullscreenElement) return true;
      return (
        window.innerWidth >= window.screen.width - 4 &&
        window.innerHeight >= window.screen.height - 4
      );
    };

    const updateScale = () => {
      const vw = window.innerWidth;
      const vh = window.innerHeight;
      const fs = isBrowserFullscreen();
      setIsFullscreen(fs);
      const padX = fs ? 0 : 12;
      const padTop = fs ? 0 : 12;
      const bottomSafe = isOfflineFileMode ? (fs ? 0 : 12) : 60;
      const scale = Math.min(
        (vw - padX) / 1280,
        (vh - padTop - bottomSafe) / 720,
      );
      setStageScale(Math.max(0.25, scale));
    };

    updateScale();
    window.addEventListener('resize', updateScale);
    window.addEventListener('orientationchange', updateScale);
    document.addEventListener('fullscreenchange', updateScale);
    document.addEventListener('webkitfullscreenchange', updateScale);
    return () => {
      window.removeEventListener('resize', updateScale);
      window.removeEventListener('orientationchange', updateScale);
      document.removeEventListener('fullscreenchange', updateScale);
      document.removeEventListener('webkitfullscreenchange', updateScale);
    };
  }, [isOfflineFileMode]);

  const showToast = useCallback((msg: string) => {
    setToastMsg(msg);
    if (toastTimerRef.current) window.clearTimeout(toastTimerRef.current);
    toastTimerRef.current = window.setTimeout(() => {
      setToastMsg(null);
    }, 2800);
  }, []);

  const launchConfetti = useCallback((count = 28) => {
    const colors = ['#D62828', '#165B33', '#F59E0B', '#3B82F6', '#EC4899', '#FEF08A'];
    const shapes: ConfettiPiece['shape'][] = ['rect', 'circle', 'star', 'glyph'];
    const glyphs = ['★', '❄', '✦', '♪'];
    const batch: ConfettiPiece[] = Array.from({ length: count }, (_, i) => {
      const shape = shapes[(i + confettiCounterRef.current) % shapes.length];
      return {
        id: ++confettiCounterRef.current,
        left: (i * 97 + Math.floor(Math.random() * 23)) % 100,
        width: shape === 'glyph' ? 18 : 8 + (i % 7),
        height: shape === 'glyph' ? 18 : 8 + ((i * 3) % 9),
        color: colors[i % colors.length],
        delay: (i % 7) * 0.05,
        duration: 1.8 + (i % 5) * 0.22,
        shape,
        glyph: shape === 'glyph' ? glyphs[i % glyphs.length] : undefined,
      };
    });
    setConfetti((prev) => [...prev, ...batch]);
    const timerId = window.setTimeout(() => {
      confettiTimersRef.current = confettiTimersRef.current.filter((id) => id !== timerId);
      const ids = new Set(batch.map((b) => b.id));
      setConfetti((prev) => prev.filter((p) => !ids.has(p.id)));
    }, 3100);
    confettiTimersRef.current.push(timerId);
  }, []);

  const triggerChristmasMagic = useCallback(
    (
      mode: MagicMode = 'full',
      toastText?: string,
      options?: { confettiCount?: number; skipSound?: boolean },
    ) => {
      if (!options?.skipSound) {
        SoundFX.playMagicBurst(mode);
      }
      const count = options?.confettiCount ?? (mode === 'full' ? 42 : 20);
      launchConfetti(count);
      setMagicBurst({ id: ++magicCounterRef.current, mode });
      if (magicTimerRef.current) window.clearTimeout(magicTimerRef.current);
      magicTimerRef.current = window.setTimeout(() => {
        setMagicBurst(null);
      }, 3900);
      if (toastText) {
        showToast(toastText);
      } else if (mode === 'full') {
        showToast('✨ Merry Christmas Magic! 🦌🎅🍪');
      }
    },
    [launchConfetti, showToast],
  );

  // 7-Minute Craft Timer interval (pure updater + completion effect)
  useEffect(() => {
    if (!timerRunning) return;
    const id = window.setInterval(() => {
      setTimerSeconds((prev) => (prev <= 1 ? 0 : prev - 1));
    }, 1000);
    return () => window.clearInterval(id);
  }, [timerRunning]);

  useEffect(() => {
    if (timerRunning && timerSeconds === 0) {
      setTimerRunning(false);
      SoundFX.playFanfare();
      showToast('⏰ Craft time is up! Well done, everyone!');
    }
  }, [timerRunning, timerSeconds, showToast]);

  // Puzzle Countdown Timer interval (pure updater + completion effect)
  useEffect(() => {
    if (!puzzleTimerRunning) return;
    const id = window.setInterval(() => {
      setPuzzleTimerSeconds((prev) => (prev <= 1 ? 0 : prev - 1));
    }, 1000);
    return () => window.clearInterval(id);
  }, [puzzleTimerRunning]);

  useEffect(() => {
    if (puzzleTimerRunning && puzzleTimerSeconds === 0) {
      setPuzzleTimerRunning(false);
      SoundFX.playFanfare();
      showToast('⏰ Puzzle time is up! Well done, everyone!');
    }
  }, [puzzleTimerRunning, puzzleTimerSeconds, showToast]);

  const stopSongPlayback = useCallback(() => {
    if (tempoResyncTimerRef.current) {
      window.clearTimeout(tempoResyncTimerRef.current);
      tempoResyncTimerRef.current = null;
    }
    SoundFX.stopAllSongs();
    songPausedOffsetRef.current = 0;
    setSongLoading(false);
    setPlayingSong(null);
    setActiveLyricLine(null);
    setSongPlaybackStatus('idle');
    setSongCurrentPass(null);
  }, []);

  const startSongFromOffset = useCallback(
    (songId: SongId, startOffsetSec: number, tempoOverride?: number) => {
      if (!soundEnabled || !musicEnabled) {
        showToast('🔇 Unmute sound & music to play the melody!');
        return;
      }
      const started = SoundFX.playSong(
        songId,
        (line, passNum) => {
          setActiveLyricLine(line);
          setSongCurrentPass(passNum);
          if (line === null) {
            songPausedOffsetRef.current = 0;
            setSongLoading(false);
            setPlayingSong(null);
            setSongPlaybackStatus('idle');
          }
        },
        {
          mode: songSettings.audioMode,
          repeatCount: songSettings.repeatCount,
          startOffsetSec,
          tempo: tempoOverride ?? songSettings.tempo,
          onLoadingChange: (loading) => setSongLoading(loading),
        },
      );
      if (started) {
        setPlayingSong(songId);
        setSongPlaybackStatus('playing');
        if (isSongSlideIndex(currentSlide)) {
          setPlayedSongSlides((prev) => {
            if (prev.has(currentSlide)) return prev;
            const next = new Set(prev);
            next.add(currentSlide);
            return next;
          });
        }
      } else {
        songPausedOffsetRef.current = 0;
        setSongLoading(false);
        setPlayingSong(null);
        setActiveLyricLine(null);
        setSongPlaybackStatus('idle');
        setSongCurrentPass(null);
        showToast('🔇 Audio playback is unavailable in this browser');
      }
    },
    [
      currentSlide,
      musicEnabled,
      showToast,
      songSettings.audioMode,
      songSettings.repeatCount,
      songSettings.tempo,
      soundEnabled,
    ],
  );

  const handlePlaySong = useCallback(
    (songId: SongId) => {
      songPausedOffsetRef.current = 0;
      startSongFromOffset(songId, 0);
    },
    [startSongFromOffset],
  );

  const handlePauseSong = useCallback(() => {
    if (songPlaybackStatus !== 'playing' || !playingSong) return;
    if (tempoResyncTimerRef.current) {
      window.clearTimeout(tempoResyncTimerRef.current);
      tempoResyncTimerRef.current = null;
    }
    songPausedOffsetRef.current = SoundFX.pauseSong();
    SoundFX.playClick();
    setSongLoading(false);
    setSongPlaybackStatus('paused');
  }, [playingSong, songPlaybackStatus]);

  const handleResumeSong = useCallback(() => {
    if (songPlaybackStatus !== 'paused' || !playingSong) return;
    startSongFromOffset(playingSong, songPausedOffsetRef.current);
  }, [playingSong, songPlaybackStatus, startSongFromOffset]);

  const handleRestartSong = useCallback(() => {
    if (!playingSong) return;
    songPausedOffsetRef.current = 0;
    startSongFromOffset(playingSong, 0);
  }, [playingSong, startSongFromOffset]);

  const saveSongSettings = useCallback((next: SongSettings) => {
    try {
      localStorage.setItem(STORAGE_SONG_SETTINGS_KEY, JSON.stringify(next));
    } catch {
      // Ignore storage access errors
    }
  }, []);

  const handleChangeSongAudioMode = useCallback(
    (audioMode: SongAudioMode) => {
      stopSongPlayback();
      SoundFX.playClick();
      if (audioMode === 'soundfont') {
        SoundFX.preloadSoundfontBand().catch(() => {});
      }
      setSongSettings((prev) => {
        const next: SongSettings = { ...prev, audioMode };
        saveSongSettings(next);
        return next;
      });
      showToast(
        audioMode === 'soundfont'
          ? '🎹 Song audio: Holiday Band (SoundFont)!'
          : audioMode === 'improved'
            ? '🎶 Song audio: Improved Browser Audio!'
            : '🎵 Song audio: Classic Browser Audio',
      );
    },
    [saveSongSettings, showToast, stopSongPlayback],
  );

  const handleChangeSongTempo = useCallback(
    (rawTempo: number, immediate = true) => {
      const tempo = clampSongTempo(rawTempo);
      SoundFX.songTempo = tempo;
      setSongSettings((prev) => {
        const next: SongSettings = { ...prev, tempo };
        saveSongSettings(next);
        return next;
      });

      if (playingSong && songPlaybackStatus === 'playing') {
        if (tempoResyncTimerRef.current) {
          window.clearTimeout(tempoResyncTimerRef.current);
          tempoResyncTimerRef.current = null;
        }
        const applyLiveTempo = () => {
          const baseOffset = SoundFX.getCurrentBaseOffsetSec();
          startSongFromOffset(playingSong, baseOffset, tempo);
        };
        if (immediate) {
          applyLiveTempo();
        } else {
          tempoResyncTimerRef.current = window.setTimeout(applyLiveTempo, 65);
        }
      }
    },
    [playingSong, saveSongSettings, songPlaybackStatus, startSongFromOffset],
  );

  const handleChangeSongVolume = useCallback(
    (rawVolume: number) => {
      const volume = clampSongVolume(rawVolume);
      SoundFX.setSongVolume(volume);
      setSongSettings((prev) => {
        const next: SongSettings = { ...prev, volume };
        saveSongSettings(next);
        return next;
      });
    },
    [saveSongSettings],
  );

  const handleChangeSongRepeatMode = useCallback(
    (repeatMode: SongRepeatMode) => {
      stopSongPlayback();
      SoundFX.playClick();
      setSongSettings((prev) => {
        const next: SongSettings = { ...prev, repeatMode };
        saveSongSettings(next);
        if (repeatMode === 'repeat') {
          showToast(
            `🔁 Repeating "${SONG_CATALOG[next.repeatedSongId].shortTitle}" across all 3 song slides!`,
          );
        } else {
          showToast('🎵 Switched back to 3 separate Christmas songs');
        }
        return next;
      });
    },
    [saveSongSettings, showToast, stopSongPlayback],
  );

  const handleChangeRepeatedSongId = useCallback(
    (repeatedSongId: SongId) => {
      stopSongPlayback();
      SoundFX.playClick();
      setSongSettings((prev) => {
        const next: SongSettings = { ...prev, repeatMode: 'repeat', repeatedSongId };
        saveSongSettings(next);
        return next;
      });
      showToast(`🔁 Practice song set to "${SONG_CATALOG[repeatedSongId].title}"`);
    },
    [saveSongSettings, showToast, stopSongPlayback],
  );

  const handleChangeSongRepeatCount = useCallback(
    (repeatCount: SongPlayRepeatCount) => {
      stopSongPlayback();
      SoundFX.playClick();
      setSongSettings((prev) => {
        const next: SongSettings = { ...prev, repeatCount };
        saveSongSettings(next);
        return next;
      });
      showToast(
        repeatCount === 0
          ? '🎵 Each song will play 1× (no repeat)'
          : `🔁 Each song will repeat ${repeatCount}× (${repeatCount + 1}× total)`,
      );
    },
    [saveSongSettings, showToast, stopSongPlayback],
  );

  // Active slide & Pip Spot projections accounting for skipped slides
  const activeSlidesList = useMemo(
    () => Array.from({ length: TOTAL_SLIDES }, (_, i) => i).filter((i) => !deletedSlides.has(i)),
    [deletedSlides],
  );
  const firstActiveSlide = activeSlidesList[0] ?? 0;
  const lastActiveSlide = activeSlidesList[activeSlidesList.length - 1] ?? TOTAL_SLIDES - 1;
  const hasPrevActive = currentSlide > firstActiveSlide;

  const requiredPipSpots = useMemo(
    () => PIP_SPOTS.filter((spot) => !deletedSlides.has(spot.slideIndex)),
    [deletedSlides],
  );
  const remainingPipCount = useMemo(
    () => requiredPipSpots.filter((spot) => !pipFound.has(spot.id)).length,
    [pipFound, requiredPipSpots],
  );
  const allRequiredPipsFound = remainingPipCount === 0;

  const runSlideTransitionSideEffects = useCallback(
    (fromIdx: number, toIdx: number) => {
      stopSongPlayback();

      // Auto-pause Puzzle Timer when leaving Slide 23 (index 22)
      if (fromIdx === 22 && toIdx !== 22 && puzzleTimerRunning) {
        setPuzzleTimerRunning(false);
        showToast('Puzzle timer auto-paused ⏸️');
      }

      // Auto-pause Craft Timer when leaving Slide 26 (index 25)
      if (fromIdx === 25 && toIdx !== 25 && timerRunning) {
        setTimerRunning(false);
        showToast('Craft timer auto-paused ⏸️');
      }

      // Cancel active spin if navigating away from Slide 16
      if (fromIdx === 15 && toIdx !== 15) {
        clearSpinTimers();
        setIsSpinningAction(false);
      }

      // Reset transient Slide 16 round state when entering Slide 16 fresh
      if (toIdx === 15 && fromIdx !== 15) {
        clearSpinTimers();
        setIsSpinningAction(false);
        setActionRound(0);
        setUsedActions([]);
        setActionActiveIdx(null);
      }

      // Default to back side when entering Postcard Workshop
      if (toIdx === 25 && fromIdx !== 25) {
        setPostcardSide('back');
      }

      if (toIdx !== fromIdx) {
        SoundFX.playSlideTransition(toIdx);
      }
    },
    [clearSpinTimers, puzzleTimerRunning, showToast, stopSongPlayback, timerRunning],
  );

  // Navigate to a slide safely skipping deleted slides
  const goToSlide = useCallback(
    (targetIdx: number, direction: 1 | -1 = 1) => {
      let idx = Math.max(0, Math.min(TOTAL_SLIDES - 1, targetIdx));
      if (deletedSlides.has(idx)) {
        let probe = idx;
        while (probe >= 0 && probe < TOTAL_SLIDES && deletedSlides.has(probe)) {
          probe += direction;
        }
        if (probe < 0 || probe >= TOTAL_SLIDES) {
          probe = idx;
          while (probe >= 0 && probe < TOTAL_SLIDES && deletedSlides.has(probe)) {
            probe -= direction;
          }
        }
        if (probe >= 0 && probe < TOTAL_SLIDES) idx = probe;
      }

      runSlideTransitionSideEffects(currentSlide, idx);
      setCurrentSlide(idx);
    },
    [currentSlide, deletedSlides, runSlideTransitionSideEffects],
  );

  // Auto-reveal Pip on Slide 28 when all active Pips have been found
  useEffect(() => {
    if (currentSlide === 27 && allRequiredPipsFound && !finaleOpened) {
      setFinaleOpened(true);
      if (magicBurst?.mode !== 'sleigh') {
        triggerChristmasMagic(
          'elves',
          '🎉 HOORAY! All Pips found — Pip is big again!',
          { confettiCount: 40 },
        );
      }
    }
  }, [allRequiredPipsFound, currentSlide, finaleOpened, magicBurst?.mode, triggerChristmasMagic]);

  // Smart Activity Handlers
  const handlePipFound = useCallback(
    (spotId: PipSpotId) => {
      const isNew = !pipFound.has(spotId);
      const next = new Set(pipFound);
      next.add(spotId);
      setPipFound(next);

      const allFoundNow = requiredPipSpots.every((spot) => next.has(spot.id));
      if (isNew && allFoundNow) {
        SoundFX.playFinalPipMagic();
        triggerChristmasMagic('sleigh', `⭐ ALL PIPS FOUND! Watch Santa fly! (${next.size}/5 🌟) 🧝‍♂️`, {
          confettiCount: 38,
          skipSound: true,
        });
      } else {
        SoundFX.playPipSparkle();
        const spotModes: MagicMode[] = ['baubles', 'gingerbread', 'candycanes', 'trees'];
        const mode = spotModes[(spotId - 1) % spotModes.length];
        triggerChristmasMagic(
          mode,
          isNew
            ? `⭐ YOU FOUND PIP! (${next.size}/5 Gold Stars!) 🧝‍♂️`
            : `Hi Pip! Spot #${spotId} already collected! (${next.size}/5 ⭐)`,
          { confettiCount: isNew ? 24 : 12, skipSound: true },
        );
      }
    },
    [pipFound, requiredPipSpots, triggerChristmasMagic],
  );

  const handleAnswerStoryCheck = useCallback(
    (qNum: 1 | 2, isCorrect: boolean) => {
      if (isCorrect) {
        setStoryCheckSolved((prev) => ({ ...prev, [qNum]: true }));
        SoundFX.playSuccess();
        triggerChristmasMagic(qNum === 1 ? 'baubles' : 'trees', undefined, {
          confettiCount: 18,
          skipSound: true,
        });
      } else {
        SoundFX.playTryAgain();
      }
    },
    [triggerChristmasMagic],
  );

  const handleSpinAction = useCallback(() => {
    if (isSpinningAction) return;
    if (actionRound >= 5) {
      showToast('🎉 All 5 actions done! Press Next to continue!');
      return;
    }
    const pool = [0, 1, 2, 3, 4].filter((i) => !usedActions.includes(i));
    if (pool.length === 0) {
      setActionRound(5);
      showToast('🎉 All 5 actions done! Press Next to continue!');
      return;
    }
    const targetIdx = pool[Math.floor(Math.random() * pool.length)];
    const startIdx = actionActiveIdx !== null ? actionActiveIdx : 0;
    const offset = (targetIdx - startIdx + 5) % 5;
    const totalSteps = 10 + (offset === 0 ? 5 : offset);

    clearSpinTimers();
    setIsSpinningAction(true);

    let elapsed = 0;
    for (let step = 1; step <= totalSteps; step++) {
      const delay = Math.round(62 + Math.pow(step / totalSteps, 1.85) * 235);
      elapsed += delay;
      const isFinal = step === totalSteps;
      const cardIdx = (startIdx + step) % 5;

      const timerId = window.setTimeout(() => {
        setActionActiveIdx(cardIdx);
        if (!isFinal) {
          SoundFX.playSpinTick(step);
        } else {
          setUsedActions((prev) => [...prev, targetIdx]);
          setActionRound((r) => r + 1);
          setIsSpinningAction(false);
          SoundFX.playSpinLand();
        }
      }, elapsed);

      spinTimersRef.current.push(timerId);
    }
  }, [
    actionActiveIdx,
    actionRound,
    clearSpinTimers,
    isSpinningAction,
    showToast,
    usedActions,
  ]);

  const handleSelectAction = useCallback(
    (idx: number) => {
      if (isSpinningAction) return;
      setActionActiveIdx(idx);
      SoundFX.playSpinLand();
    },
    [isSpinningAction],
  );

  const handleRevealNextClue = useCallback(() => {
    if (quiz1ClueStep < 3) {
      const nextStep = quiz1ClueStep + 1;
      setQuiz1ClueStep(nextStep);
      SoundFX.playClueReveal(nextStep);
    } else if (!deletedSlides.has(18)) {
      goToSlide(18, 1);
      SoundFX.playSantaHoHoHo();
      triggerChristmasMagic('sleigh', '🎅 It’s SANTA CLAUS!', {
        confettiCount: 28,
        skipSound: true,
      });
    } else if (currentSlide >= lastActiveSlide) {
      SoundFX.playClick();
      goToSlide(firstActiveSlide, 1);
    } else {
      goToSlide(currentSlide + 1, 1);
    }
  }, [currentSlide, deletedSlides, firstActiveSlide, goToSlide, lastActiveSlide, quiz1ClueStep, triggerChristmasMagic]);

  const handleRevealReindeerSlot = useCallback(
    (num: number) => {
      if (reindeerOrder.includes(num)) return;
      const next = [...reindeerOrder, num];
      setReindeerOrder(next);
      SoundFX.playReindeerCount(next.length);
      if (next.length === 5) {
        showToast('🎉 5 Reindeer Counted! High Five! ✋');
      }
    },
    [reindeerOrder, showToast],
  );

  const handleAddNextReindeer = useCallback(() => {
    for (let num = 1; num <= 5; num++) {
      if (!reindeerOrder.includes(num)) {
        handleRevealReindeerSlot(num);
        return;
      }
    }
  }, [handleRevealReindeerSlot, reindeerOrder]);

  const handleResetReindeer = useCallback(() => {
    setReindeerOrder([]);
    SoundFX.playClick();
    showToast('Reindeer count reset!');
  }, [showToast]);

  const handleCheckOddOneOut = useCallback(
    (isCorrect: boolean) => {
      if (isCorrect) {
        setOddSolved(true);
        triggerChristmasMagic('snowmen', undefined, { confettiCount: 24 });
      } else {
        SoundFX.playTryAgain();
      }
    },
    [triggerChristmasMagic],
  );

  const handleCheckPattern = useCallback(
    (isCorrect: boolean) => {
      if (isCorrect) {
        setPatternSolved(true);
        triggerChristmasMagic('trees', undefined, { confettiCount: 24 });
      } else {
        SoundFX.playTryAgain();
      }
    },
    [triggerChristmasMagic],
  );

  const handleOpenFinaleGift = useCallback(() => {
    if (finaleOpened) return;
    if (pipLockEnabled && !allRequiredPipsFound) {
      const foundRequired = requiredPipSpots.length - remainingPipCount;
      showToast(`🔍 Find all ${requiredPipSpots.length} Pips first! (${foundRequired}/${requiredPipSpots.length} ⭐)`);
      SoundFX.playTryAgain();
      return;
    }
    setFinaleOpened(true);
    triggerChristmasMagic('elves', '🎉 HOORAY! Pip is big again!', {
      confettiCount: 40,
    });
  }, [allRequiredPipsFound, finaleOpened, pipLockEnabled, remainingPipCount, requiredPipSpots.length, showToast, triggerChristmasMagic]);

  const savePostcardConfig = useCallback((cfg: PostcardConfig): boolean => {
    try {
      localStorage.setItem(STORAGE_POSTCARD_KEY, JSON.stringify(cfg));
      return true;
    } catch {
      return false;
    }
  }, []);

  // Complete Reset for Next Group (Fixed & thorough!)
  const handleResetAllActivities = useCallback(() => {
    stopSongPlayback();
    clearSpinTimers();
    clearConfettiTimers();
    setConfetti([]);
    setIsSpinningAction(false);
    setPipFound(new Set());
    setPlayedSongSlides(new Set());
    setStoryCheckSolved({ 1: false, 2: false });
    setActionRound(0);
    setUsedActions([]);
    setActionActiveIdx(null);
    setQuiz1ClueStep(0);
    setReindeerOrder([]);
    setOddSolved(false);
    setPatternSolved(false);
    setFinaleOpened(false);
    setPostcardSide('back');
    setTimerRunning(false);
    setTimerSeconds(DEFAULT_CRAFT_TIMER_SECONDS);
    setPuzzleTimerRunning(false);
    setPuzzleTimerSeconds(DEFAULT_PUZZLE_TIMER_SECONDS);
    setDeletedSlides(new Set());
    setResetNonce((n) => n + 1);
    if (magicTimerRef.current) window.clearTimeout(magicTimerRef.current);
    setMagicBurst(null);
    // Clear typed message/to/from text while keeping custom postcard background & positions
    setPostcardConfig((prev) => {
      const next = {
        ...prev,
        fields: prev.fields.map((f) => ({ ...f, text: '', color: undefined, lineColors: undefined })),
      };
      savePostcardConfig(next);
      return next;
    });
    SoundFX.playClick();
    setCurrentSlide(0);
    showToast('✅ All games, Pip Hunt & postcard reset for the next group!');
  }, [clearConfettiTimers, clearSpinTimers, savePostcardConfig, showToast, stopSongPlayback]);

  // Smart Presenter Clicker Forward Action
  const nextSlide = useCallback(() => {
    if (document.activeElement instanceof HTMLButtonElement) {
      document.activeElement.blur();
    }

    if (isSongSlideIndex(currentSlide) && !playedSongSlides.has(currentSlide)) {
      const effectiveSongId = resolveSlideSongId(
        currentSlide,
        songSettings.repeatMode,
        songSettings.repeatedSongId,
      );
      handlePlaySong(effectiveSongId);
      return;
    }

    // Pip Lock check on slides with hidden Pip (3, 11, 16, 22, 26)
    const pipId = SLIDE_PIP_MAP[currentSlide];
    if (pipLockEnabled && pipId && !pipFound.has(pipId)) {
      showToast('🕵️ Shh… Pip is hiding on this slide! Find Pip first!');
      SoundFX.playTryAgain();
      return;
    }

    if (currentSlide === 13) {
      if (!storyCheckSolved[1]) {
        handleAnswerStoryCheck(1, true);
        return;
      }
      if (!storyCheckSolved[2]) {
        handleAnswerStoryCheck(2, true);
        return;
      }
    }
    if (currentSlide === 15 && actionRound < 5) {
      handleSpinAction();
      return;
    }
    if (currentSlide === 17) {
      handleRevealNextClue();
      return;
    }
    if (currentSlide === 19 && reindeerOrder.length < 5) {
      handleAddNextReindeer();
      return;
    }
    if (currentSlide === 20 && !oddSolved) {
      handleCheckOddOneOut(true);
      return;
    }
    if (currentSlide === 21 && !patternSolved) {
      handleCheckPattern(true);
      return;
    }
    if (currentSlide === 27 && !finaleOpened) {
      handleOpenFinaleGift();
      return;
    }

    SoundFX.playClick();
    if (currentSlide >= lastActiveSlide) {
      handleResetAllActivities();
    } else {
      goToSlide(currentSlide + 1, 1);
    }
  }, [
    actionRound,
    currentSlide,
    finaleOpened,
    goToSlide,
    handleAddNextReindeer,
    handleAnswerStoryCheck,
    handleCheckOddOneOut,
    handleCheckPattern,
    handleOpenFinaleGift,
    handlePlaySong,
    handleResetAllActivities,
    handleRevealNextClue,
    handleSpinAction,
    lastActiveSlide,
    oddSolved,
    patternSolved,
    pipFound,
    pipLockEnabled,
    playedSongSlides,
    reindeerOrder.length,
    showToast,
    songSettings.repeatMode,
    songSettings.repeatedSongId,
    storyCheckSolved,
  ]);

  // Bypass current slide's action and advance directly to the next slide
  const skipSlideAction = useCallback(() => {
    if (document.activeElement instanceof HTMLButtonElement) {
      document.activeElement.blur();
    }
    SoundFX.playClick();
    if (currentSlide >= lastActiveSlide) {
      handleResetAllActivities();
    } else {
      goToSlide(currentSlide + 1, 1);
    }
  }, [currentSlide, goToSlide, handleResetAllActivities, lastActiveSlide]);

  // Smart Presenter Clicker Back Action
  const prevSlide = useCallback(() => {
    if (document.activeElement instanceof HTMLButtonElement) {
      document.activeElement.blur();
    }
    if (currentSlide === 17 && quiz1ClueStep > 0) {
      setQuiz1ClueStep((s) => Math.max(0, s - 1));
      SoundFX.playClick();
      return;
    }
    if (currentSlide === 19 && reindeerOrder.length > 0) {
      setReindeerOrder((prev) => prev.slice(0, -1));
      SoundFX.playClick();
      return;
    }
    SoundFX.playClick();
    if (currentSlide > firstActiveSlide) {
      goToSlide(currentSlide - 1, -1);
    }
  }, [currentSlide, firstActiveSlide, goToSlide, quiz1ClueStep, reindeerOrder.length]);

  const handleUpdatePostcardText = useCallback(
    (
      id: PostcardField['id'],
      text: string,
      colorOpts?: { color?: string; lineColors?: string[] },
    ) => {
      setPostcardConfig((prev) => {
        const next: PostcardConfig = {
          ...prev,
          fields: prev.fields.map((f) => {
            if (f.id !== id) return f;
            if (text === '') {
              return { ...f, text: '', color: undefined, lineColors: undefined };
            }
            if (colorOpts) {
              return { ...f, text, color: colorOpts.color, lineColors: colorOpts.lineColors };
            }
            return { ...f, text };
          }),
        };
        savePostcardConfig(next);
        return next;
      });
    },
    [savePostcardConfig],
  );

  const handleUpdatePostcardPos = useCallback(
    (id: PostcardField['id'], x: number, y: number) => {
      setPostcardConfig((prev) => {
        const next: PostcardConfig = {
          ...prev,
          fields: prev.fields.map((f) => (f.id === id ? { ...f, x, y } : f)),
        };
        savePostcardConfig(next);
        return next;
      });
    },
    [savePostcardConfig],
  );

  const handleClearPostcardFields = useCallback(() => {
    setPostcardConfig((prev) => {
      const next: PostcardConfig = {
        ...prev,
        fields: prev.fields.map((f) => ({ ...f, text: '', color: undefined, lineColors: undefined })),
      };
      savePostcardConfig(next);
      return next;
    });
  }, [savePostcardConfig]);

  const handleUploadPostcardImage = useCallback(
    (file: File) => {
      if (!file.type.startsWith('image/')) {
        showToast('⚠️ Please choose an image file (PNG, JPG, WebP, etc.)');
        return;
      }
      if (file.size > 10 * 1024 * 1024) {
        showToast('⚠️ Image is too large (max 10 MB)');
        return;
      }
      const reader = new FileReader();
      reader.onerror = () => {
        showToast('⚠️ Could not read image file — please try another image');
      };
      reader.onload = () => {
        if (typeof reader.result === 'string') {
          let savedOk = true;
          setPostcardConfig((prev) => {
            const next = { ...prev, imageUrl: reader.result as string };
            savedOk = savePostcardConfig(next);
            return next;
          });
          setPostcardSide('back');
          showToast(
            savedOk
              ? '🖼️ Custom postcard image uploaded & saved!'
              : '🖼️ Image applied for this session (too large to save across reloads)',
          );
        }
      };
      reader.readAsDataURL(file);
    },
    [savePostcardConfig, showToast],
  );

  const handleResetCustomPostcard = useCallback(() => {
    const fresh = clonePostcardPreset(DEFAULT_POSTCARD_PRESET);
    setPostcardConfig(fresh);
    savePostcardConfig(fresh);
    showToast('Postcard layout & image reset to default!');
  }, [savePostcardConfig, showToast]);

  const handleCopyPostcardPreset = useCallback(() => {
    const exportObj = {
      imageUrl: postcardConfig.imageUrl.startsWith('data:')
        ? 'CUSTOM_UPLOADED_IMAGE'
        : postcardConfig.imageUrl,
      showGuides: postcardConfig.showGuides,
      fields: postcardConfig.fields,
    };
    const snippet = JSON.stringify(exportObj, null, 2);
    if (navigator.clipboard && navigator.clipboard.writeText) {
      navigator.clipboard
        .writeText(snippet)
        .then(() => showToast('📋 Copied postcard preset JSON to clipboard!'))
        .catch(() => showToast('Preset ready! Use Export Lesson Customizations to save.'));
    } else {
      showToast('Use Export Lesson Customizations in the Guide tab to save!');
    }
  }, [postcardConfig, showToast]);

  // Text Overrides & School Name
  const handleUpdateSchoolName = useCallback((val: string) => {
    setSchoolName(val);
    const clean = val.trim() || DEFAULT_SCHOOL_NAME;
    try {
      localStorage.setItem(STORAGE_SCHOOL_KEY, clean);
    } catch {
      // Ignore
    }
  }, []);

  const handleUpdateSlideText = useCallback((key: string, val: string) => {
    setTextOverrides((prev) => {
      const next = { ...prev, [key]: val };
      try {
        localStorage.setItem(STORAGE_TEXT_KEY, JSON.stringify(next));
      } catch {
        // Ignore
      }
      return next;
    });
  }, []);

  const handleResetCurrentSlideText = useCallback(() => {
    const targetSlideIdx =
      songSettings.repeatMode === 'repeat' && isSongSlideIndex(currentSlide)
        ? SONG_CATALOG[songSettings.repeatedSongId].originalSlideIdx
        : currentSlide;
    const prefix = `${targetSlideIdx}_`;
    setTextOverrides((prev) => {
      const next = { ...prev };
      Object.keys(next).forEach((k) => {
        if (k.startsWith(prefix)) delete next[k];
      });
      try {
        localStorage.setItem(STORAGE_TEXT_KEY, JSON.stringify(next));
      } catch {
        // Ignore
      }
      return next;
    });
    showToast(`Reset text on Slide ${currentSlide + 1}!`);
  }, [currentSlide, showToast, songSettings.repeatMode, songSettings.repeatedSongId]);

  const handleResetAllCustomText = useCallback(() => {
    setTextOverrides({});
    try {
      localStorage.removeItem(STORAGE_TEXT_KEY);
    } catch {
      // Ignore
    }
    showToast('Restored all default slide text!');
  }, [showToast]);

  // Slide Skip / Restore
  const handleDeleteCurrentSlide = useCallback(() => {
    const activeSlides = TOTAL_SLIDES - deletedSlides.size;
    if (activeSlides <= 1) {
      showToast('At least one slide must stay active!');
      return;
    }
    const nextDeleted = new Set(deletedSlides);
    nextDeleted.add(currentSlide);
    setDeletedSlides(nextDeleted);
    showToast(`🗑️ Slide ${currentSlide + 1} skipped from lesson flow`);

    let nextIdx = currentSlide + 1;
    while (nextIdx < TOTAL_SLIDES && nextDeleted.has(nextIdx)) nextIdx++;
    if (nextIdx < TOTAL_SLIDES) {
      runSlideTransitionSideEffects(currentSlide, nextIdx);
      setCurrentSlide(nextIdx);
      return;
    }
    let prevIdx = currentSlide - 1;
    while (prevIdx >= 0 && nextDeleted.has(prevIdx)) prevIdx--;
    if (prevIdx >= 0) {
      runSlideTransitionSideEffects(currentSlide, prevIdx);
      setCurrentSlide(prevIdx);
    }
  }, [currentSlide, deletedSlides, runSlideTransitionSideEffects, showToast]);

  const handleRestoreDeletedSlides = useCallback(() => {
    setDeletedSlides(new Set());
    showToast('♻️ All skipped slides restored');
  }, [showToast]);

  const handleDownloadBackup = useCallback(() => {
    try {
      const backup = {
        schoolName: schoolName.trim() || DEFAULT_SCHOOL_NAME,
        textOverrides,
        postcardConfig,
        songSettings,
        deletedSlides: Array.from(deletedSlides),
        exportedAt: new Date().toISOString(),
      };
      const blob = new Blob([JSON.stringify(backup, null, 2)], { type: 'application/json' });
      const url = URL.createObjectURL(blob);
      const link = document.createElement('a');
      link.href = url;
      link.download = 'merry_christmas_esl_backup.json';
      document.body.appendChild(link);
      link.click();
      document.body.removeChild(link);
      window.setTimeout(() => URL.revokeObjectURL(url), 1500);
      showToast('⬇️ Lesson customizations downloaded!');
    } catch {
      showToast('Export failed — please try again');
    }
  }, [deletedSlides, postcardConfig, schoolName, showToast, songSettings, textOverrides]);

  const handleImportBackup = useCallback(
    (file: File) => {
      if (file.size > 15 * 1024 * 1024) {
        showToast('⚠️ JSON file is too large (max 15 MB)');
        return;
      }
      const reader = new FileReader();
      reader.onerror = () => {
        showToast('⚠️ Could not read JSON file — please try again');
      };
      reader.onload = () => {
        try {
          if (typeof reader.result !== 'string') {
            throw new Error('Empty file');
          }
          const raw: unknown = JSON.parse(reader.result);
          if (!raw || typeof raw !== 'object' || Array.isArray(raw)) {
            throw new Error('Invalid format');
          }
          const data = raw as Record<string, unknown>;
          const hasRecognizedKey =
            typeof data.schoolName === 'string' ||
            (data.textOverrides !== undefined &&
              typeof data.textOverrides === 'object' &&
              !Array.isArray(data.textOverrides)) ||
            (data.postcardConfig !== undefined &&
              typeof data.postcardConfig === 'object' &&
              Array.isArray((data.postcardConfig as { fields?: unknown }).fields)) ||
            (data.songSettings !== undefined && typeof data.songSettings === 'object') ||
            Array.isArray(data.deletedSlides);

          if (!hasRecognizedKey) {
            throw new Error('Unrecognized JSON');
          }

          if (typeof data.schoolName === 'string' && data.schoolName.trim()) {
            const cleanSchool = data.schoolName.trim();
            setSchoolName(cleanSchool);
            try {
              localStorage.setItem(STORAGE_SCHOOL_KEY, cleanSchool);
            } catch {
              // Ignore storage error
            }
          }

          if (
            data.textOverrides &&
            typeof data.textOverrides === 'object' &&
            !Array.isArray(data.textOverrides)
          ) {
            const cleanOverrides: Record<string, string> = {};
            Object.entries(data.textOverrides as Record<string, unknown>).forEach(([k, v]) => {
              if (typeof v === 'string') cleanOverrides[k] = v;
            });
            setTextOverrides(cleanOverrides);
            try {
              localStorage.setItem(STORAGE_TEXT_KEY, JSON.stringify(cleanOverrides));
            } catch {
              // Ignore storage error
            }
          }

          if (data.songSettings && typeof data.songSettings === 'object') {
            stopSongPlayback();
            const cleanSongs = sanitizeSongSettings(
              data.songSettings as Partial<SongSettings>,
              DEFAULT_SONG_SETTINGS,
            );
            setSongSettings(cleanSongs);
            saveSongSettings(cleanSongs);
          }

          if (
            data.postcardConfig &&
            typeof data.postcardConfig === 'object' &&
            Array.isArray((data.postcardConfig as { fields?: unknown }).fields)
          ) {
            const preset = clonePostcardPreset(data.postcardConfig);
            setPostcardConfig(preset);
            savePostcardConfig(preset);
          }

          if (Array.isArray(data.deletedSlides)) {
            const validDeleted = data.deletedSlides.filter(
              (n): n is number =>
                typeof n === 'number' && Number.isInteger(n) && n >= 0 && n < TOTAL_SLIDES,
            );
            const nextDeleted = new Set(validDeleted);
            if (nextDeleted.size < TOTAL_SLIDES) {
              setDeletedSlides(nextDeleted);
              if (nextDeleted.has(currentSlide)) {
                for (let i = 0; i < TOTAL_SLIDES; i++) {
                  if (!nextDeleted.has(i)) {
                    setCurrentSlide(i);
                    break;
                  }
                }
              }
            }
          }

          SoundFX.playSuccess();
          showToast('✅ Lesson customizations imported & applied!');
        } catch {
          showToast('⚠️ Invalid JSON backup — choose a file exported from this lesson.');
        }
      };
      reader.readAsText(file);
    },
    [currentSlide, savePostcardConfig, saveSongSettings, showToast, stopSongPlayback],
  );

  const handleExportOfflineHtml = useCallback(async () => {
    if (exportingFormat) return;
    setExportingFormat('html');
    showToast('📦 Bundling Offline HTML with fonts, instruments & your edits...');
    try {
      await exportOfflineHtml({
        schoolName: schoolName.trim() || DEFAULT_SCHOOL_NAME,
        textOverrides,
        postcardConfig,
        songSettings,
        deletedSlides: Array.from(deletedSlides),
      });
      showToast('✅ Single-File Offline HTML downloaded! Double-click to run with zero Wi-Fi.');
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'Offline HTML export failed.';
      showToast(`⚠️ ${msg}`);
    } finally {
      setExportingFormat(null);
    }
  }, [deletedSlides, exportingFormat, postcardConfig, schoolName, showToast, songSettings, textOverrides]);

  const handleExportPptx = useCallback(async () => {
    if (exportingFormat) return;
    setExportingFormat('pptx');
    showToast('📊 Building PowerPoint (.pptx) with slides & Teacher Notes...');
    try {
      await exportPowerPointDeck({
        schoolName: schoolName.trim() || DEFAULT_SCHOOL_NAME,
        textOverrides,
        postcardConfig,
        songSettings,
        deletedSlides: Array.from(deletedSlides),
      });
      showToast('✅ PowerPoint (.pptx) downloaded!');
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'PowerPoint export failed.';
      showToast(`⚠️ ${msg}`);
    } finally {
      setExportingFormat(null);
    }
  }, [deletedSlides, exportingFormat, postcardConfig, schoolName, showToast, songSettings, textOverrides]);

  const toggleFullscreen = useCallback(() => {
    const doc = document as Document & {
      webkitFullscreenElement?: Element | null;
      webkitExitFullscreen?: () => Promise<void> | void;
    };
    const rootEl = document.documentElement as HTMLElement & {
      webkitRequestFullscreen?: () => Promise<void> | void;
    };
    const activeFs = document.fullscreenElement || doc.webkitFullscreenElement;

    if (!activeFs) {
      const req = rootEl.requestFullscreen
        ? rootEl.requestFullscreen()
        : rootEl.webkitRequestFullscreen
          ? Promise.resolve(rootEl.webkitRequestFullscreen())
          : null;
      if (req) {
        req.catch(() => {
          showToast('Tip: Press F11 or open the standalone / Offline HTML tab for full smartboard mode!');
        });
      } else {
        showToast('Tip: Press F11 for full smartboard mode!');
      }
    } else if (document.exitFullscreen) {
      document.exitFullscreen().catch(() => {});
    } else if (doc.webkitExitFullscreen) {
      doc.webkitExitFullscreen();
    }
  }, [showToast]);

  // Keyboard shortcuts
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.ctrlKey || e.metaKey || e.altKey) return;
      const target = e.target as HTMLElement | null;
      const isEditing =
        target &&
        (target.tagName === 'INPUT' ||
          target.tagName === 'TEXTAREA' ||
          target.tagName === 'SELECT' ||
          target.isContentEditable);
      if (isEditing) {
        if (e.key === 'Escape' && notesOpen) setNotesOpen(false);
        return;
      }
      if (e.key === 'Escape') {
        if (menuOpen) setMenuOpen(false);
        if (notesOpen) setNotesOpen(false);
        return;
      }
      if (menuOpen) return;

      const isInteractiveTarget = Boolean(
        target?.closest('button, a, select, [role="button"], [tabindex]:not([tabindex="-1"])'),
      );

      if (e.key === 'ArrowRight' || e.key === 'PageDown' || (e.key === ' ' && !isInteractiveTarget)) {
        e.preventDefault();
        nextSlide();
      } else if (e.key === 'ArrowLeft' || e.key === 'PageUp') {
        e.preventDefault();
        prevSlide();
      } else if (e.key.toLowerCase() === 'n') {
        setNotesOpen((o) => !o);
      } else if (e.key.toLowerCase() === 'm') {
        setMenuOpen((o) => !o);
      } else if (e.key.toLowerCase() === 'f') {
        toggleFullscreen();
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [menuOpen, nextSlide, notesOpen, prevSlide, toggleFullscreen]);

  // Touch swipe navigation
  const touchStartX = useRef(0);
  const touchStartY = useRef(0);
  const touchTracking = useRef(false);
  useEffect(() => {
    const onTouchStart = (e: TouchEvent) => {
      if (menuOpen || notesOpen || e.touches.length !== 1) {
        touchTracking.current = false;
        return;
      }
      const target = e.target as HTMLElement | null;
      if (
        target &&
        (target.tagName === 'INPUT' ||
          target.tagName === 'TEXTAREA' ||
          target.tagName === 'SELECT' ||
          target.isContentEditable ||
          target.closest('.postcard-draggable, [draggable="true"]'))
      ) {
        touchTracking.current = false;
        return;
      }
      touchTracking.current = true;
      touchStartX.current = e.touches[0].screenX;
      touchStartY.current = e.touches[0].screenY;
    };
    const onTouchCancel = () => {
      touchTracking.current = false;
    };
    const onTouchEnd = (e: TouchEvent) => {
      if (!touchTracking.current) return;
      touchTracking.current = false;
      if (menuOpen || notesOpen || e.changedTouches.length !== 1) return;
      const deltaX = e.changedTouches[0].screenX - touchStartX.current;
      const deltaY = e.changedTouches[0].screenY - touchStartY.current;
      if (Math.abs(deltaX) > 75 && Math.abs(deltaX) > Math.abs(deltaY) * 1.5) {
        if (deltaX < 0) nextSlide();
        else prevSlide();
      }
    };
    window.addEventListener('touchstart', onTouchStart, { passive: true });
    window.addEventListener('touchcancel', onTouchCancel, { passive: true });
    window.addEventListener('touchend', onTouchEnd, { passive: true });
    return () => {
      window.removeEventListener('touchstart', onTouchStart);
      window.removeEventListener('touchcancel', onTouchCancel);
      window.removeEventListener('touchend', onTouchEnd);
    };
  }, [menuOpen, nextSlide, notesOpen, prevSlide]);

  const currentActivePos = Math.max(1, activeSlidesList.indexOf(currentSlide) + 1);
  const activeTotal = Math.max(1, activeSlidesList.length);
  const progressPct = (currentActivePos / activeTotal) * 100;
  const isDarkSlide = Boolean(TEACHER_NOTES[currentSlide]?.dark);

  // Smart Next Button Cue
  const renderNextCue = () => {
    if (isSongSlideIndex(currentSlide) && !playedSongSlides.has(currentSlide)) {
      return (
        <>
          <Play className="w-5 h-5 fill-current" />
          <span>Play</span>
        </>
      );
    }
    if (currentSlide === 13) {
      if (!storyCheckSolved[1]) {
        return (
          <>
            <span>Reveal Q1</span>
            <Wand2 className="w-5 h-5" />
          </>
        );
      }
      if (!storyCheckSolved[2]) {
        return (
          <>
            <span>Reveal Q2</span>
            <Wand2 className="w-5 h-5" />
          </>
        );
      }
    }
    if (currentSlide === 15 && actionRound < 5) {
      return (
        <>
          <Shuffle className="w-5 h-5" />
          <span>Spin</span>
        </>
      );
    }
    if (currentSlide === 17) {
      if (quiz1ClueStep < 3) {
        return (
          <>
            <span>Clue {quiz1ClueStep + 1}</span>
            <Eye className="w-5 h-5" />
          </>
        );
      }
      if (!deletedSlides.has(18)) {
        return (
          <>
            <span>Reveal!</span>
            <Wand2 className="w-5 h-5" />
          </>
        );
      }
    }
    if (currentSlide === 19 && reindeerOrder.length < 5) {
      return (
        <>
          <span>Reindeer {reindeerOrder.length + 1}</span>
          <Plus className="w-5 h-5" />
        </>
      );
    }
    if (currentSlide === 20 && !oddSolved) {
      return (
        <>
          <span>Reveal Answer</span>
          <Eye className="w-5 h-5" />
        </>
      );
    }
    if (currentSlide === 21 && !patternSolved) {
      return (
        <>
          <span>Reveal Answer</span>
          <Eye className="w-5 h-5" />
        </>
      );
    }
    if (currentSlide === 27 && !finaleOpened) {
      return (
        <>
          <span>Make Pip Big!</span>
          <Wand2 className="w-5 h-5" />
        </>
      );
    }
    if (currentSlide >= lastActiveSlide) {
      return (
        <>
          <span>Restart</span>
          <RotateCw className="w-5 h-5" />
        </>
      );
    }
    return (
      <>
        <span>Next</span>
        <ChevronRight className="w-5 h-5" />
      </>
    );
  };

  const displaySchoolName = schoolName.trim() || DEFAULT_SCHOOL_NAME;

  return (
    <div
      id="stage-viewport"
      className={`${isFullscreen ? 'is-fullscreen' : ''} ${
        !isOfflineFileMode ? 'has-bottom-clearance' : ''
      }`.trim()}
    >
      <div
        id="stage-scaler"
        className={isDarkSlide ? 'dark-hud' : ''}
        style={{ transform: `scale(${stageScale})` }}
      >
        {/* TOP HUD */}
        <header
          id="top-hud"
          className="absolute top-3 left-0 right-0 h-[38px] z-30 flex items-center justify-between px-7 pointer-events-none"
        >
          <div className="flex items-center gap-2 pointer-events-auto">
            <button
              type="button"
              onClick={() => setMenuOpen(true)}
              className="hud-chip btn-festive px-3 py-1.5 rounded-full text-xs font-extrabold flex items-center gap-2 shadow-sm"
              title="Slide Navigator (M)"
            >
              <LayoutGrid className="w-3.5 h-3.5" />
              <span>
                {currentActivePos} / {activeTotal}
              </span>
            </button>
            <div className="hud-chip px-3 py-1.5 rounded-full text-xs font-extrabold hidden sm:flex items-center gap-1.5 shadow-sm">
              <School className="w-3.5 h-3.5 text-[#D62828]" />
              <span>{displaySchoolName}</span>
            </div>
          </div>

          <div className="flex items-center gap-2 pointer-events-auto">
            {/* Pip Hunt HUD jumping cleanly to Slide 28 Finale (index 27) */}
            <button
              type="button"
              onClick={() => goToSlide(27, 1)}
              className="hud-chip btn-festive px-3 py-1.5 rounded-full text-xs font-extrabold flex items-center gap-2 shadow-sm"
              title="Pip Mystery Progress (Jump to Finale)"
            >
              <span className="flex items-center gap-1">
                <Sparkles className="w-3.5 h-3.5 text-[#D62828]" />
                Pip Hunt:
              </span>
              <span className="flex items-center gap-0.5 text-amber-400">
                {[1, 2, 3, 4, 5].map((i) => (
                  <Star
                    key={i}
                    className={`w-3.5 h-3.5 ${
                      i <= pipFound.size ? 'fill-amber-400 text-amber-400' : 'text-amber-300'
                    }`}
                  />
                ))}
              </span>
              <span className="font-display font-bold">{pipFound.size}/5</span>
            </button>

            {/* Quick Reset Button */}
            <button
              type="button"
              onClick={handleResetAllActivities}
              className="hud-chip btn-festive px-3 py-1.5 rounded-full text-xs font-extrabold flex items-center gap-1.5 shadow-sm"
              title="Reset Games, Timer & Pip Hunt"
            >
              <RotateCcw className="w-3.5 h-3.5 text-[#D62828]" />
              <span>Reset</span>
            </button>

            {/* Sound Mute Toggle */}
            <button
              type="button"
              onClick={() => {
                setSoundEnabled((prev) => {
                  const next = !prev;
                  showToast(next ? 'Sound On! 🔊' : 'Sound Muted 🔇');
                  return next;
                });
              }}
              className="hud-chip btn-festive w-9 h-9 rounded-full flex items-center justify-center shadow-sm"
              title="Mute / Unmute Sound"
              aria-label="Toggle Sound"
            >
              {soundEnabled ? (
                <Volume2 className="w-4 h-4" />
              ) : (
                <VolumeX className="w-4 h-4 text-red-500" />
              )}
            </button>

            {/* Teacher Guide Toggle */}
            <button
              type="button"
              onClick={() => setNotesOpen((o) => !o)}
              className="hud-chip btn-festive px-3 py-1.5 rounded-full text-xs font-extrabold flex items-center gap-1.5 shadow-sm"
              title="Teacher & HK EDB Guide (N)"
            >
              <Presentation className="w-3.5 h-3.5 text-[#D97706]" />
              <span>Teacher Guide</span>
            </button>

            {/* Fullscreen Toggle */}
            <button
              type="button"
              onClick={toggleFullscreen}
              className="hud-chip btn-festive px-3 py-1.5 rounded-full text-xs font-extrabold flex items-center gap-1.5 shadow-sm whitespace-nowrap"
              title="Toggle Smartboard Fullscreen (F)"
              aria-label="Toggle Fullscreen"
            >
              {isFullscreen ? (
                <>
                  <Minimize2 className="w-3.5 h-3.5 shrink-0" />
                  <span>Exit Full</span>
                </>
              ) : (
                <>
                  <Maximize2 className="w-3.5 h-3.5 shrink-0" />
                  <span>Fullscreen</span>
                </>
              )}
            </button>
          </div>
        </header>

        {/* TOAST PILL */}
        <div
          className={`absolute top-14 left-1/2 -translate-x-1/2 bg-[#1C2A22] text-[#FEF3C7] px-5 py-2.5 rounded-full font-display text-lg font-semibold shadow-xl z-60 pointer-events-none whitespace-nowrap max-w-[92%] overflow-hidden text-ellipsis transition-all duration-200 ${
            toastMsg ? 'opacity-100 translate-y-0' : 'opacity-0 -translate-y-4'
          }`}
        >
          {toastMsg || ''}
        </div>

        {/* CONFETTI LAYER */}
        <div className="absolute inset-0 pointer-events-none overflow-hidden z-45">
          {confetti.map((bit) =>
            bit.shape === 'glyph' ? (
              <div
                key={bit.id}
                className="confetti-bit font-display font-bold flex items-center justify-center leading-none"
                style={{
                  left: `${bit.left}%`,
                  fontSize: `${bit.width}px`,
                  color: bit.color,
                  animationDelay: `${bit.delay}s`,
                  animationDuration: `${bit.duration}s`,
                  textShadow: '0 1px 2px rgba(0,0,0,0.2)',
                }}
              >
                {bit.glyph}
              </div>
            ) : (
              <div
                key={bit.id}
                className="confetti-bit"
                style={{
                  left: `${bit.left}%`,
                  width: `${bit.width}px`,
                  height: `${bit.height}px`,
                  background: bit.color,
                  borderRadius: bit.shape === 'circle' ? '9999px' : '3px',
                  clipPath:
                    bit.shape === 'star'
                      ? 'polygon(50% 0%, 61% 35%, 98% 35%, 68% 57%, 79% 91%, 50% 70%, 21% 91%, 32% 57%, 2% 35%, 39% 35%)'
                      : undefined,
                  animationDelay: `${bit.delay}s`,
                  animationDuration: `${bit.duration}s`,
                }}
              />
            ),
          )}
        </div>

        {/* CHRISTMAS MAGIC OVERLAY LAYER */}
        <ChristmasMagicLayer burst={magicBurst} />

        {/* ACTIVE SLIDE */}
        <main className="w-full h-full relative">
          <SlidesDeck
            currentSlide={currentSlide}
            resetNonce={resetNonce}
            schoolName={displaySchoolName}
            textOverrides={textOverrides}
            pipFound={pipFound}
            pipLockEnabled={pipLockEnabled}
            allRequiredPipsFound={allRequiredPipsFound}
            remainingPipCount={remainingPipCount}
            playingSong={playingSong}
            activeLyricLine={activeLyricLine}
            songPlaybackStatus={songPlaybackStatus}
            songCurrentPass={songCurrentPass}
            songLoading={songLoading}
            songAudioMode={songSettings.audioMode}
            songRepeatMode={songSettings.repeatMode}
            repeatedSongId={songSettings.repeatedSongId}
            songRepeatCount={songSettings.repeatCount}
            songTempo={songSettings.tempo}
            songVolume={songSettings.volume}
            storyCheckSolved={storyCheckSolved}
            actionActiveIdx={actionActiveIdx}
            usedActions={usedActions}
            isSpinningAction={isSpinningAction}
            quiz1ClueStep={quiz1ClueStep}
            reindeerOrder={reindeerOrder}
            oddSolved={oddSolved}
            patternSolved={patternSolved}
            finaleOpened={finaleOpened}
            postcardSide={postcardSide}
            postcardConfig={postcardConfig}
            canRepositionPostcard={notesOpen && drawerTab === 'editor'}
            timerSeconds={timerSeconds}
            timerRunning={timerRunning}
            puzzleTimerSeconds={puzzleTimerSeconds}
            puzzleTimerRunning={puzzleTimerRunning}
            onNextSlide={nextSlide}
            onPipFound={handlePipFound}
            onPlaySong={handlePlaySong}
            onPauseSong={handlePauseSong}
            onResumeSong={handleResumeSong}
            onRestartSong={handleRestartSong}
            onStopSong={stopSongPlayback}
            onChangeSongTempo={handleChangeSongTempo}
            onChangeSongVolume={handleChangeSongVolume}
            onAnswerStoryCheck={handleAnswerStoryCheck}
            onSpinAction={handleSpinAction}
            onSelectAction={handleSelectAction}
            onRevealNextClue={handleRevealNextClue}
            onRevealReindeerSlot={handleRevealReindeerSlot}
            onAddNextReindeer={handleAddNextReindeer}
            onResetReindeer={handleResetReindeer}
            onCheckOddOneOut={handleCheckOddOneOut}
            onCheckPattern={(ok) => handleCheckPattern(ok)}
            onOpenFinaleGift={handleOpenFinaleGift}
            onFlipPostcard={() => {
              setPostcardSide((s) => (s === 'back' ? 'front' : 'back'));
              SoundFX.playClick();
            }}
            onToggleTimer={() => {
              if (timerRunning) {
                setTimerRunning(false);
                showToast('Craft timer paused ⏸️');
              } else {
                if (timerSeconds <= 0) setTimerSeconds(DEFAULT_CRAFT_TIMER_SECONDS);
                setTimerRunning(true);
                showToast('Craft timer started ⏱️');
              }
            }}
            onResetTimer={() => {
              setTimerRunning(false);
              setTimerSeconds(DEFAULT_CRAFT_TIMER_SECONDS);
              SoundFX.playClick();
              showToast('Craft timer reset to 07:00');
            }}
            onAdjustTimer={(delta) => {
              SoundFX.playClick();
              const next = Math.max(0, Math.min(3600, timerSeconds + delta));
              setTimerSeconds(next);
              if (next === 0 && timerRunning) setTimerRunning(false);
            }}
            onTogglePuzzleTimer={() => {
              if (puzzleTimerRunning) {
                setPuzzleTimerRunning(false);
                showToast('Puzzle timer paused ⏸️');
              } else {
                if (puzzleTimerSeconds <= 0) setPuzzleTimerSeconds(DEFAULT_PUZZLE_TIMER_SECONDS);
                setPuzzleTimerRunning(true);
                showToast('Puzzle timer started ⏱️');
              }
            }}
            onResetPuzzleTimer={() => {
              setPuzzleTimerRunning(false);
              setPuzzleTimerSeconds(DEFAULT_PUZZLE_TIMER_SECONDS);
              SoundFX.playClick();
              showToast('Puzzle timer reset to 04:00');
            }}
            onAdjustPuzzleTimer={(delta) => {
              SoundFX.playClick();
              const next = Math.max(0, Math.min(3600, puzzleTimerSeconds + delta));
              setPuzzleTimerSeconds(next);
              if (next === 0 && puzzleTimerRunning) setPuzzleTimerRunning(false);
            }}
            onUpdatePostcardText={handleUpdatePostcardText}
            onUpdatePostcardPos={handleUpdatePostcardPos}
            onClearPostcardFields={handleClearPostcardFields}
            onCelebration={launchConfetti}
            onChristmasMagic={triggerChristmasMagic}
            onToast={showToast}
            onPlaySound={(type) => {
              if (type === 'click') SoundFX.playClick();
              else if (type === 'success') SoundFX.playSuccess();
              else if (type === 'sparkle') SoundFX.playPipSparkle();
              else if (type === 'fanfare') SoundFX.playFanfare();
              else if (type === 'santa') SoundFX.playSantaHoHoHo();
              else SoundFX.playTryAgain();
            }}
          />
        </main>

        {/* BOTTOM NAVIGATION BAR */}
        <footer className="absolute bottom-3 left-0 right-0 h-[48px] z-30 flex items-center justify-between px-7 pointer-events-none">
          {hasPrevActive ? (
            <button
              type="button"
              onClick={prevSlide}
              className="hud-chip btn-festive px-5 py-2 rounded-2xl font-display font-bold text-lg flex items-center gap-2 shadow pointer-events-auto"
            >
              <ChevronLeft className="w-5 h-5" />
              <span>Back</span>
            </button>
          ) : (
            <div />
          )}

          <div className="flex items-center gap-2.5 pointer-events-auto">
            {((currentSlide === 15 && actionRound < 5) ||
              (isSongSlideIndex(currentSlide) && !playedSongSlides.has(currentSlide)) ||
              (currentSlide === 27 && !finaleOpened && pipLockEnabled && !allRequiredPipsFound)) && (
              <button
                type="button"
                onClick={skipSlideAction}
                title="Skip current slide action and move to the next slide"
                className="hud-chip btn-festive px-4 py-2 rounded-2xl font-display font-bold text-lg flex items-center gap-1.5 shadow"
              >
                <span>Skip</span>
                <SkipForward className="w-5 h-5" />
              </button>
            )}
            <button
              type="button"
              onClick={nextSlide}
              className="btn-festive px-6 py-2 rounded-2xl bg-[#D62828] hover:bg-[#B91C1C] text-white font-display font-bold text-lg flex items-center gap-2 shadow-md"
            >
              {renderNextCue()}
            </button>
          </div>
        </footer>

        {/* PROGRESS BAR */}
        <div className="absolute bottom-0 left-0 right-0 h-[5px] bg-[#165B33]/15 z-35">
          <div
            className="h-full transition-all duration-300"
            style={{
              width: `${progressPct}%`,
              background: 'linear-gradient(90deg, #D62828, #F59E0B, #165B33)',
            }}
          />
        </div>
      </div>

      {/* TEACHER & EDB GUIDE DRAWER */}
      <TeacherDrawer
        isOpen={notesOpen}
        activeTab={drawerTab}
        currentSlide={currentSlide}
        totalSlides={TOTAL_SLIDES}
        schoolName={schoolName}
        textOverrides={textOverrides}
        sfxEnabled={sfxEnabled}
        musicEnabled={musicEnabled}
        pipLockEnabled={pipLockEnabled}
        songAudioMode={songSettings.audioMode}
        songRepeatMode={songSettings.repeatMode}
        repeatedSongId={songSettings.repeatedSongId}
        songRepeatCount={songSettings.repeatCount}
        songTempo={songSettings.tempo}
        postcardConfig={postcardConfig}
        deletedCount={deletedSlides.size}
        onClose={() => setNotesOpen(false)}
        onSwitchTab={setDrawerTab}
        onUpdateSchoolName={handleUpdateSchoolName}
        onResetAllActivities={handleResetAllActivities}
        onDownloadBackup={handleDownloadBackup}
        onImportBackup={handleImportBackup}
        onDeleteCurrentSlide={handleDeleteCurrentSlide}
        onRestoreDeletedSlides={handleRestoreDeletedSlides}
        onToggleSfx={() => {
          setSfxEnabled((prev) => {
            const next = !prev;
            showToast(next ? '🔊 Sound effects on' : '🔇 Sound effects off');
            return next;
          });
        }}
        onToggleMusic={() => {
          setMusicEnabled((prev) => {
            const next = !prev;
            showToast(next ? '🎵 Song music on' : '🎵 Song music off');
            return next;
          });
        }}
        onTogglePipLock={() => {
          setPipLockEnabled((prev) => {
            const next = !prev;
            showToast(next ? '🔒 Pip Lock on — find Pip to advance' : '🔓 Pip Lock off — free navigation');
            return next;
          });
        }}
        onChangeSongAudioMode={handleChangeSongAudioMode}
        onChangeSongRepeatMode={handleChangeSongRepeatMode}
        onChangeRepeatedSongId={handleChangeRepeatedSongId}
        onChangeSongRepeatCount={handleChangeSongRepeatCount}
        onChangeSongTempo={handleChangeSongTempo}
        onUpdateSlideText={handleUpdateSlideText}
        onResetCurrentSlideText={handleResetCurrentSlideText}
        onResetAllCustomText={handleResetAllCustomText}
        onUploadPostcardImage={handleUploadPostcardImage}
        onResetCustomPostcard={handleResetCustomPostcard}
        onCopyPostcardPreset={handleCopyPostcardPreset}
        exportingFormat={exportingFormat}
        isOfflineFileMode={isOfflineFileMode}
        onExportOfflineHtml={handleExportOfflineHtml}
        onExportPptx={handleExportPptx}
      />

      {/* SLIDE NAVIGATOR MODAL */}
      <SlideNavigatorModal
        isOpen={menuOpen}
        currentSlide={currentSlide}
        schoolName={displaySchoolName}
        deletedSlides={deletedSlides}
        songRepeatMode={songSettings.repeatMode}
        repeatedSongId={songSettings.repeatedSongId}
        onClose={() => setMenuOpen(false)}
        onSelectSlide={(idx) => goToSlide(idx, idx > currentSlide ? 1 : -1)}
        onRestoreSlide={(idx) => {
          setDeletedSlides((prev) => {
            const next = new Set(prev);
            next.delete(idx);
            return next;
          });
          showToast(`♻️ Restored Slide ${idx + 1}`);
        }}
        onRestoreAll={handleRestoreDeletedSlides}
      />
    </div>
  );
}
