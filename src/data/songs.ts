import { SongId, SongRepeatMode, TeacherNote } from '../types/presentation';
import { TEACHER_NOTES } from './teacherNotes';

export const STORAGE_SONG_SETTINGS_KEY = 'ycps_xmas_song_settings_v1';

export const SONG_SLIDE_INDICES = [4, 12, 26] as const;

export const SONG_IDS: SongId[] = ['jingle', 'rudolph', 'wish'];

export interface SongMeta {
  id: SongId;
  title: string;
  shortTitle: string;
  actionTip: string;
  lyrics: string[];
  originalSlideIdx: 4 | 12 | 26;
  titleKey: string;
  tipKey: string;
  lyricKeys: string[];
  cardBg: string;
  cardBorder: string;
  badgeText: string;
  tipIcon: 'bell' | 'hand' | 'sparkles';
  tipTextColor: string;
  lastLineHighlight: boolean;
  teacherTip: string;
  scheduleStopDesc: string;
}

export const SONG_CATALOG: Record<SongId, SongMeta> = {
  jingle: {
    id: 'jingle',
    title: 'Jingle Bells',
    shortTitle: 'Jingle Bells',
    actionTip: 'Action: Shake bells & steer Santa’s sleigh!',
    lyrics: [
      'Jingle bells,',
      'Jingle bells,',
      'Jingle all the way!',
      'Oh, what fun it is to ride,',
      'In a one-horse open sleigh — HEY!',
    ],
    originalSlideIdx: 4,
    titleKey: '4_0',
    tipKey: '4_1',
    lyricKeys: ['4_2', '4_3', '4_4', '4_5', '4_6'],
    cardBg: '#FFFBEB',
    cardBorder: 'border-amber-200',
    badgeText: 'Sing & Shake!',
    tipIcon: 'bell',
    tipTextColor: 'text-[#B45309]',
    lastLineHighlight: false,
    teacherTip:
      'Press “Play Melody & Sing!” to launch the karaoke highlight! Have kids shake imaginary bells on “Jingle bells!” and steer a sleigh on “One-horse open sleigh!”',
    scheduleStopDesc: 'Phonics + Jingle Bells + Move Break',
  },
  rudolph: {
    id: 'rudolph',
    title: 'Rudolph the Red-Nosed Reindeer',
    shortTitle: 'Rudolph Song',
    actionTip: 'Action: Make antlers & tap your nose!',
    lyrics: [
      'Rudolph the Red-Nosed Reindeer,',
      'Had a very shiny nose!',
      'And if you ever saw it,',
      'You would even say it GLOWS! ✨',
    ],
    originalSlideIdx: 12,
    titleKey: '12_0',
    tipKey: '12_1',
    lyricKeys: ['12_2', '12_3', '12_4', '12_5'],
    cardBg: '#FEF2F2',
    cardBorder: 'border-red-200',
    badgeText: 'Tap Your Nose!',
    tipIcon: 'hand',
    tipTextColor: 'text-[#D62828]',
    lastLineHighlight: true,
    teacherTip:
      'Press “Play Melody & Sing!” and tap noses gently on “very shiny nose!” Great repetition of story vocabulary.',
    scheduleStopDesc: 'Phonics + Rudolph Song + Move Break',
  },
  wish: {
    id: 'wish',
    title: 'We Wish You a Merry Christmas!',
    shortTitle: 'We Wish You…',
    actionTip: 'Action: Wave & clap together!',
    lyrics: [
      'We wish you a Merry Christmas,',
      'We wish you a Merry Christmas,',
      'We wish you a Merry Christmas,',
      'And a Happy New Year! 🎉',
    ],
    originalSlideIdx: 26,
    titleKey: '26_0',
    tipKey: '26_1',
    lyricKeys: ['26_2', '26_3', '26_4', '26_5'],
    cardBg: '#EEF5F0',
    cardBorder: 'border-emerald-200',
    badgeText: 'Families Sing Along!',
    tipIcon: 'sparkles',
    tipTextColor: 'text-[#165B33]',
    lastLineHighlight: true,
    teacherTip: 'Invite visiting parents to clap and sing along!',
    scheduleStopDesc: 'Phonics + We Wish You… + Move Break',
  },
};

export function resolveSlideSongId(
  slideIdx: number,
  repeatMode: SongRepeatMode,
  repeatedSongId: SongId,
): SongId {
  if (repeatMode === 'repeat') {
    return repeatedSongId;
  }
  if (slideIdx === 4) return 'jingle';
  if (slideIdx === 12) return 'rudolph';
  return 'wish';
}

export function isSongSlideIndex(slideIdx: number): slideIdx is 4 | 12 | 26 {
  return slideIdx === 4 || slideIdx === 12 || slideIdx === 26;
}

export function getResolvedTeacherNote(
  slideIdx: number,
  repeatMode: SongRepeatMode,
  repeatedSongId: SongId,
): TeacherNote {
  const base = TEACHER_NOTES[slideIdx] || TEACHER_NOTES[0];
  if (repeatMode !== 'repeat') {
    return base;
  }

  const song = SONG_CATALOG[repeatedSongId];
  if (slideIdx === 4) {
    return {
      ...base,
      title: `Song 1 (Repeat): ${song.shortTitle}`,
      tip: `Practice Round 1 of 3 (${song.title}). ${song.teacherTip}`,
    };
  }
  if (slideIdx === 12) {
    return {
      ...base,
      title: `Song 2 (Repeat): ${song.shortTitle}`,
      tip: `Practice Round 2 of 3 (${song.title}) — repeat together so students build confidence! ${song.teacherTip}`,
    };
  }
  if (slideIdx === 26) {
    const pipHint =
      repeatedSongId === 'wish'
        ? '(PIP SPOT #5 is peeking at the top-right above the carolers!)'
        : repeatedSongId === 'jingle'
          ? '(PIP SPOT #5 is peeking at the top-right above the jingle bells!)'
          : '(PIP SPOT #5 is peeking from the bottom-right corner next to Rudolph!)';
    return {
      ...base,
      title: `Song 3 (Repeat): ${song.shortTitle}`,
      tip: `Practice Round 3 of 3 (${song.title}) — invite visiting parents to sing along! ${pipHint}`,
    };
  }
  return base;
}
