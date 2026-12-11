export type PipSpotId = 1 | 2 | 3 | 4 | 5;

export type SongId = 'jingle' | 'rudolph' | 'wish';

export type SongAudioMode = 'browser' | 'improved' | 'soundfont' | 'karaoke';

export type SongRepeatMode = 'separate' | 'repeat';

export type SongPlayRepeatCount = 0 | 1 | 2 | 3;

export type SongPlaybackStatus = 'idle' | 'playing' | 'paused';

export interface SongSettings {
  audioMode: SongAudioMode;
  repeatMode: SongRepeatMode;
  repeatedSongId: SongId;
  repeatCount: SongPlayRepeatCount;
  tempo: number;
  volume: number;
}

export type DrawerTab = 'guide' | 'editor';

export type PostcardSide = 'front' | 'back';

export interface PostcardField {
  id: 'message' | 'to' | 'from';
  label: string;
  placeholder: string;
  text: string;
  color?: string;
  lineColors?: string[];
  x: number;
  y: number;
  w: number;
  size: number;
  minH: number;
  showLabel: boolean;
}

export interface PostcardConfig {
  imageUrl: string;
  showGuides: boolean;
  fields: PostcardField[];
}

export interface TeacherNote {
  slideNumber: number;
  title: string;
  mins: string;
  edb: string;
  tip: string;
  dark?: boolean;
}

export interface PipSpotInfo {
  id: PipSpotId;
  slideIndex: number; // 0-based
  slideLabel: string;
  description: string;
}

export interface SlideEditFieldMeta {
  key: string; // e.g. "0_0"
  label: string;
  defaultValue: string;
  multiline?: boolean;
}

export type MagicMode =
  | 'full'
  | 'baubles'
  | 'gingerbread'
  | 'sleigh'
  | 'snowmen'
  | 'candycanes'
  | 'trees'
  | 'elves';

export interface ConfettiPiece {
  id: number;
  left: number;
  width: number;
  height: number;
  color: string;
  delay: number;
  duration: number;
  shape: 'rect' | 'circle' | 'star' | 'glyph';
  glyph?: string;
}

export interface BakedOfflineConfig {
  schoolName?: string;
  textOverrides?: Record<string, string>;
  postcardConfig?: PostcardConfig;
  songSettings?: Partial<SongSettings>;
  deletedSlides?: number[];
  exportedAt?: string;
}

declare global {
  interface Window {
    __YCPS_OFFLINE_SOUNDFONTS__?: Record<string, string>;
    __YCPS_BAKED_CONFIG__?: BakedOfflineConfig;
  }
}
