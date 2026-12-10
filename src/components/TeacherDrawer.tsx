import React from 'react';
import {
  Compass,
  Copy,
  Download,
  FileDown,
  Gauge,
  Heart,
  Image as ImageIcon,
  Loader2,
  Lock,
  LockOpen,
  MapPin,
  Minus,
  Music,
  PenSquare,
  Plus,
  Presentation,
  Repeat,
  RotateCcw,
  School,
  Trash2,
  Upload,
  Volume2,
  VolumeX,
  WifiOff,
  X,
} from 'lucide-react';
import { SLIDE_EDIT_META } from '../data/slideDefaults';
import {
  getResolvedTeacherNote,
  isSongSlideIndex,
  resolveSlideSongId,
  SONG_CATALOG,
  SONG_IDS,
} from '../data/songs';
import { DEFAULT_SCHOOL_NAME, PIP_SPOTS } from '../data/teacherNotes';
import {
  DrawerTab,
  PostcardConfig,
  SongAudioMode,
  SongId,
  SongPlayRepeatCount,
  SongRepeatMode,
} from '../types/presentation';

interface TeacherDrawerProps {
  isOpen: boolean;
  activeTab: DrawerTab;
  currentSlide: number;
  totalSlides: number;
  schoolName: string;
  textOverrides: Record<string, string>;
  sfxEnabled: boolean;
  musicEnabled: boolean;
  pipLockEnabled: boolean;
  songAudioMode: SongAudioMode;
  songRepeatMode: SongRepeatMode;
  repeatedSongId: SongId;
  songRepeatCount: SongPlayRepeatCount;
  songTempo: number;
  postcardConfig: PostcardConfig;
  deletedCount: number;
  onClose: () => void;
  onSwitchTab: (tab: DrawerTab) => void;
  onUpdateSchoolName: (val: string) => void;
  onResetAllActivities: () => void;
  onDownloadBackup: () => void;
  onImportBackup: (file: File) => void;
  onDeleteCurrentSlide: () => void;
  onRestoreDeletedSlides: () => void;
  onToggleSfx: () => void;
  onToggleMusic: () => void;
  onTogglePipLock: () => void;
  onChangeSongAudioMode: (mode: SongAudioMode) => void;
  onChangeSongRepeatMode: (mode: SongRepeatMode) => void;
  onChangeRepeatedSongId: (songId: SongId) => void;
  onChangeSongRepeatCount: (count: SongPlayRepeatCount) => void;
  onChangeSongTempo: (tempo: number, immediate?: boolean) => void;
  onUpdateSlideText: (key: string, val: string) => void;
  onResetCurrentSlideText: () => void;
  onResetAllCustomText: () => void;
  onUploadPostcardImage: (file: File) => void;
  onResetCustomPostcard: () => void;
  onCopyPostcardPreset: () => void;
  exportingFormat: 'html' | 'pptx' | null;
  isOfflineFileMode: boolean;
  onExportOfflineHtml: () => void;
  onExportPptx: () => void;
}

export const TeacherDrawer: React.FC<TeacherDrawerProps> = ({
  isOpen,
  activeTab,
  currentSlide,
  totalSlides,
  schoolName,
  textOverrides,
  sfxEnabled,
  musicEnabled,
  pipLockEnabled,
  songAudioMode,
  songRepeatMode,
  repeatedSongId,
  songRepeatCount,
  songTempo,
  postcardConfig,
  deletedCount,
  onClose,
  onSwitchTab,
  onUpdateSchoolName,
  onResetAllActivities,
  onDownloadBackup,
  onImportBackup,
  onDeleteCurrentSlide,
  onRestoreDeletedSlides,
  onToggleSfx,
  onToggleMusic,
  onTogglePipLock,
  onChangeSongAudioMode,
  onChangeSongRepeatMode,
  onChangeRepeatedSongId,
  onChangeSongRepeatCount,
  onChangeSongTempo,
  onUpdateSlideText,
  onResetCurrentSlideText,
  onResetAllCustomText,
  onUploadPostcardImage,
  onResetCustomPostcard,
  onCopyPostcardPreset,
  exportingFormat,
  isOfflineFileMode,
  onExportOfflineHtml,
  onExportPptx,
}) => {
  const note = getResolvedTeacherNote(currentSlide, songRepeatMode, repeatedSongId);
  const isRepeatedSongSlide = songRepeatMode === 'repeat' && isSongSlideIndex(currentSlide);
  const activeSongMeta = isRepeatedSongSlide
    ? SONG_CATALOG[resolveSlideSongId(currentSlide, songRepeatMode, repeatedSongId)]
    : null;
  const editMetaSlideIdx = activeSongMeta ? activeSongMeta.originalSlideIdx : currentSlide;
  const slideFields = SLIDE_EDIT_META[editMetaSlideIdx] || [];
  const activeSchoolName = schoolName.trim() || DEFAULT_SCHOOL_NAME;
  const resolvedTip = note.tip.replace(DEFAULT_SCHOOL_NAME, activeSchoolName);

  return (
    <aside
      aria-label="Teacher and HK EDB Guide"
      className={`fixed top-0 right-0 w-[390px] max-w-[92vw] h-screen bg-[#0F2E1D] text-[#FFFDF7] z-80 shadow-2xl flex flex-col transition-transform duration-300 ease-out ${
        isOpen ? 'translate-x-0' : 'translate-x-[102%]'
      }`}
    >
      {/* Header */}
      <div className="p-4 border-b border-emerald-800 flex items-center justify-between bg-[#0B2316]">
        <div>
          <h3 className="font-display text-xl font-bold text-amber-300 flex items-center gap-2">
            <Presentation className="w-5 h-5" />
            <span>Teacher &amp; EDB Guide</span>
          </h3>
          <p className="text-xs text-emerald-200 font-bold">
            Press <kbd className="px-1.5 py-0.5 bg-emerald-900 rounded">N</kbd> to toggle • Clicker-Ready
          </p>
        </div>
        <button
          type="button"
          onClick={onClose}
          aria-label="Close Teacher Guide"
          className="w-9 h-9 rounded-xl bg-emerald-900 hover:bg-emerald-800 text-white flex items-center justify-center cursor-pointer"
        >
          <X className="w-5 h-5" />
        </button>
      </div>

      {/* Tabs */}
      <div className="px-4 pt-3 pb-2 bg-[#0D281A] grid grid-cols-2 gap-2">
        <button
          type="button"
          onClick={() => onSwitchTab('guide')}
          className={`py-1.5 rounded-lg font-display font-bold text-sm transition flex items-center justify-center gap-1.5 cursor-pointer ${
            activeTab === 'guide'
              ? 'bg-amber-400 text-[#1C2A22]'
              : 'text-emerald-200 hover:text-white'
          }`}
        >
          <Compass className="w-4 h-4" />
          <span>Lesson Guide</span>
        </button>
        <button
          type="button"
          onClick={() => onSwitchTab('editor')}
          className={`py-1.5 rounded-lg font-display font-bold text-sm transition flex items-center justify-center gap-1.5 cursor-pointer ${
            activeTab === 'editor'
              ? 'bg-amber-400 text-[#1C2A22]'
              : 'text-emerald-200 hover:text-white'
          }`}
        >
          <PenSquare className="w-4 h-4" />
          <span>Edit Slide Text</span>
        </button>
      </div>

      {/* Scrollable Body */}
      <div className="flex-1 overflow-y-auto p-4 space-y-4">
        {activeTab === 'guide' ? (
          <div className="space-y-4">
            {/* Current Slide Note */}
            <div className="p-3.5 rounded-2xl bg-emerald-900/70 border border-emerald-700/80">
              <div className="flex items-center justify-between mb-1">
                <span className="text-xs font-extrabold uppercase tracking-wider text-amber-300">
                  Slide {currentSlide + 1} / {totalSlides}
                </span>
                <span className="text-xs font-extrabold px-2 py-0.5 rounded-full bg-amber-400/20 text-amber-200">
                  {note.mins}
                </span>
              </div>
              <h4 className="font-display text-lg font-bold text-white mb-2">{note.title}</h4>
              <p className="text-xs font-extrabold uppercase tracking-wider text-emerald-300 mb-1">
                HK EDB Curriculum Focus
              </p>
              <p className="text-sm text-emerald-100 leading-snug mb-3">{note.edb}</p>
              <p className="text-xs font-extrabold uppercase tracking-wider text-amber-300 mb-1">
                Teacher Cue &amp; Classroom Tip
              </p>
              <p className="text-sm text-white leading-relaxed">{resolvedTip}</p>
            </div>

            {/* Values */}
            <div className="p-3.5 rounded-2xl bg-amber-500/15 border border-amber-400/40">
              <p className="text-xs font-extrabold uppercase tracking-wider text-amber-300 mb-1 flex items-center gap-1.5">
                <Heart className="w-3.5 h-3.5 fill-current" />
                <span>YCPS Catholic Values &amp; Parent Bridge</span>
              </p>
              <p className="text-xs text-emerald-100 leading-relaxed">
                Highlight <b>Love, Kindness &amp; Gratitude</b> (愛、仁慈、感恩). During postcard craft, invite visiting parents to whisper gentle praise in English or Cantonese while children trace or draw!
              </p>
            </div>

            {/* Sing-Along Song Settings */}
            <div className="p-3.5 rounded-2xl bg-emerald-950/85 border border-emerald-700/80 space-y-3">
              <div className="flex items-center justify-between">
                <p className="text-xs font-extrabold uppercase tracking-wider text-amber-300 flex items-center gap-1.5">
                  <Music className="w-3.5 h-3.5" />
                  <span>Sing-Along Song Settings</span>
                </p>
                <span className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-emerald-900 text-emerald-200">
                  Auto-saves
                </span>
              </div>

              {/* 1. Audio Sound Option */}
              <div className="space-y-1.5">
                <p className="text-[11px] font-extrabold uppercase tracking-wider text-emerald-300">
                  Song Audio Style
                </p>
                <div className="grid grid-cols-1 gap-1.5">
                  <button
                    type="button"
                    onClick={() => onChangeSongAudioMode('browser')}
                    className={`w-full text-left px-3 py-2 rounded-xl border transition cursor-pointer ${
                      songAudioMode === 'browser'
                        ? 'bg-amber-400 text-[#1C2A22] border-amber-300 shadow-sm'
                        : 'bg-emerald-900/50 text-emerald-100 border-emerald-800 hover:bg-emerald-900'
                    }`}
                  >
                    <p className="font-display font-bold text-xs leading-tight">1. Browser Audio</p>
                    <p
                      className={`text-[11px] leading-snug mt-0.5 ${
                        songAudioMode === 'browser' ? 'text-[#1C2A22]/80 font-semibold' : 'text-emerald-200/80'
                      }`}
                    >
                      Original simple single-note melody tones
                    </p>
                  </button>

                  <button
                    type="button"
                    onClick={() => onChangeSongAudioMode('improved')}
                    className={`w-full text-left px-3 py-2 rounded-xl border transition cursor-pointer ${
                      songAudioMode === 'improved'
                        ? 'bg-amber-400 text-[#1C2A22] border-amber-300 shadow-sm'
                        : 'bg-emerald-900/50 text-emerald-100 border-emerald-800 hover:bg-emerald-900'
                    }`}
                  >
                    <p className="font-display font-bold text-xs leading-tight">2. Improved Browser Audio</p>
                    <p
                      className={`text-[11px] leading-snug mt-0.5 ${
                        songAudioMode === 'improved' ? 'text-[#1C2A22]/80 font-semibold' : 'text-emerald-200/80'
                      }`}
                    >
                      Count-in beat, sleigh bells, warm chords &amp; fuller melody
                    </p>
                  </button>

                  <button
                    type="button"
                    onClick={() => onChangeSongAudioMode('soundfont')}
                    className={`w-full text-left px-3 py-2 rounded-xl border transition cursor-pointer ${
                      songAudioMode === 'soundfont'
                        ? 'bg-amber-400 text-[#1C2A22] border-amber-300 shadow-sm'
                        : 'bg-emerald-900/50 text-emerald-100 border-emerald-800 hover:bg-emerald-900'
                    }`}
                  >
                    <p className="font-display font-bold text-xs leading-tight">3. Holiday Band (SoundFont)</p>
                    <p
                      className={`text-[11px] leading-snug mt-0.5 ${
                        songAudioMode === 'soundfont' ? 'text-[#1C2A22]/80 font-semibold' : 'text-emerald-200/80'
                      }`}
                    >
                      Real Grand Piano, Celesta, Strings, Upright Bass &amp; sleigh bells (Offline)
                    </p>
                  </button>
                </div>
              </div>

              {/* 2. Sing-Along Tempo (Works across all 3 styles, synced with slide bar) */}
              <div className="space-y-2 pt-2 border-t border-emerald-800/80">
                <div className="flex items-center justify-between">
                  <p className="text-[11px] font-extrabold uppercase tracking-wider text-emerald-300 flex items-center gap-1">
                    <Gauge className="w-3 h-3" />
                    <span>Sing-Along Tempo (All Styles)</span>
                  </p>
                  <span className="text-xs font-extrabold tabular-nums text-amber-300">
                    {Math.round(songTempo * 100)}%
                  </span>
                </div>
                <div className="flex items-center gap-1.5">
                  <button
                    type="button"
                    aria-label="Decrease song tempo"
                    disabled={songTempo <= 0.7}
                    onClick={() => onChangeSongTempo(songTempo - 0.05, true)}
                    className="w-7 h-7 rounded-lg bg-emerald-900/80 border border-emerald-700 text-emerald-100 hover:bg-emerald-800 disabled:opacity-40 flex items-center justify-center cursor-pointer shrink-0"
                  >
                    <Minus className="w-3.5 h-3.5" />
                  </button>
                  <input
                    type="range"
                    aria-label="Sing-Along Tempo slider"
                    min={0.7}
                    max={1.3}
                    step={0.05}
                    value={songTempo}
                    onChange={(e) => onChangeSongTempo(Number(e.target.value), false)}
                    className="w-full accent-amber-400 cursor-pointer h-2"
                  />
                  <button
                    type="button"
                    aria-label="Increase song tempo"
                    disabled={songTempo >= 1.3}
                    onClick={() => onChangeSongTempo(songTempo + 0.05, true)}
                    className="w-7 h-7 rounded-lg bg-emerald-900/80 border border-emerald-700 text-emerald-100 hover:bg-emerald-800 disabled:opacity-40 flex items-center justify-center cursor-pointer shrink-0"
                  >
                    <Plus className="w-3.5 h-3.5" />
                  </button>
                </div>
                <div className="grid grid-cols-3 gap-1.5">
                  {[
                    { label: 'Slow 80%', val: 0.8 },
                    { label: 'Normal 100%', val: 1.0 },
                    { label: 'Fast 115%', val: 1.15 },
                  ].map((preset) => {
                    const selected = Math.abs(songTempo - preset.val) < 0.025;
                    return (
                      <button
                        key={preset.label}
                        type="button"
                        onClick={() => onChangeSongTempo(preset.val, true)}
                        className={`px-2 py-1.5 rounded-xl border font-display font-bold text-[11px] transition cursor-pointer ${
                          selected
                            ? 'bg-amber-400 text-[#1C2A22] border-amber-300 shadow-sm'
                            : 'bg-emerald-900/50 text-emerald-100 border-emerald-800 hover:bg-emerald-900'
                        }`}
                      >
                        {preset.label}
                      </button>
                    );
                  })}
                </div>
              </div>

              {/* 2. Sing-Along Repeat Count (1x to 4x total) */}
              <div className="space-y-1.5 pt-2 border-t border-emerald-800/80">
                <p className="text-[11px] font-extrabold uppercase tracking-wider text-emerald-300">
                  Sing-Along Repeats (Per Slide)
                </p>
                <div className="grid grid-cols-4 gap-1.5">
                  {([0, 1, 2, 3] as SongPlayRepeatCount[]).map((count) => {
                    const selected = songRepeatCount === count;
                    const label = count === 0 ? 'No Repeat' : `Repeat ${count}×`;
                    const sub = `${count + 1}× Total`;
                    return (
                      <button
                        key={count}
                        type="button"
                        onClick={() => onChangeSongRepeatCount(count)}
                        className={`px-1.5 py-2 rounded-xl border text-center transition cursor-pointer ${
                          selected
                            ? 'bg-amber-400 text-[#1C2A22] border-amber-300 shadow-sm'
                            : 'bg-emerald-900/50 text-emerald-100 border-emerald-800 hover:bg-emerald-900'
                        }`}
                      >
                        <p className="font-display font-bold text-[11px] leading-tight">{label}</p>
                        <p
                          className={`text-[10px] leading-tight mt-0.5 ${
                            selected ? 'text-[#1C2A22]/80 font-bold' : 'text-emerald-200/75'
                          }`}
                        >
                          {sub}
                        </p>
                      </button>
                    );
                  })}
                </div>
                <p className="text-[11px] text-emerald-200/85 leading-snug">
                  Count-in plays once at the start; repeats flow straight into the song.
                </p>
              </div>

              {/* 3. Repeat Same Song vs 3 Separate Songs */}
              <div className="space-y-1.5 pt-2 border-t border-emerald-800/80">
                <p className="text-[11px] font-extrabold uppercase tracking-wider text-emerald-300 flex items-center gap-1">
                  <Repeat className="w-3 h-3" />
                  <span>Lesson Song Plan (Slides 5, 13 &amp; 27)</span>
                </p>
                <div className="grid grid-cols-2 gap-1.5">
                  <button
                    type="button"
                    onClick={() => onChangeSongRepeatMode('separate')}
                    className={`px-2.5 py-2 rounded-xl border font-display font-bold text-xs transition cursor-pointer ${
                      songRepeatMode === 'separate'
                        ? 'bg-amber-400 text-[#1C2A22] border-amber-300'
                        : 'bg-emerald-900/50 text-emerald-100 border-emerald-800 hover:bg-emerald-900'
                    }`}
                  >
                    3 Separate Songs
                  </button>
                  <button
                    type="button"
                    onClick={() => onChangeSongRepeatMode('repeat')}
                    className={`px-2.5 py-2 rounded-xl border font-display font-bold text-xs transition cursor-pointer ${
                      songRepeatMode === 'repeat'
                        ? 'bg-amber-400 text-[#1C2A22] border-amber-300'
                        : 'bg-emerald-900/50 text-emerald-100 border-emerald-800 hover:bg-emerald-900'
                    }`}
                  >
                    Repeat Same Song
                  </button>
                </div>

                {songRepeatMode === 'repeat' && (
                  <div className="pt-1.5 space-y-1.5">
                    <p className="text-[11px] font-bold text-amber-200">
                      Choose which song students practice on all 3 song slides:
                    </p>
                    <div className="grid grid-cols-3 gap-1.5">
                      {SONG_IDS.map((sid) => {
                        const meta = SONG_CATALOG[sid];
                        const selected = repeatedSongId === sid;
                        return (
                          <button
                            key={sid}
                            type="button"
                            onClick={() => onChangeRepeatedSongId(sid)}
                            className={`px-2 py-2 rounded-xl border font-display font-bold text-[11px] leading-tight transition cursor-pointer ${
                              selected
                                ? 'bg-[#D62828] text-white border-red-400 shadow-sm'
                                : 'bg-emerald-900/60 text-emerald-100 border-emerald-800 hover:bg-emerald-800'
                            }`}
                          >
                            {meta.shortTitle}
                          </button>
                        );
                      })}
                    </div>
                    <p className="text-[11px] text-emerald-200/90 leading-snug">
                      Slides 5, 13 &amp; 27 now all show <b>{SONG_CATALOG[repeatedSongId].title}</b>!
                    </p>
                  </div>
                )}
              </div>
            </div>

            {/* School Name Customizer */}
            <div className="p-3.5 rounded-2xl bg-emerald-950/80 border border-emerald-800 space-y-2">
              <label
                htmlFor="school-name-input"
                className="text-xs font-extrabold uppercase tracking-wider text-amber-300 flex items-center gap-1.5"
              >
                <School className="w-3.5 h-3.5" />
                <span>School Name (Live Across Deck)</span>
              </label>
              <input
                id="school-name-input"
                type="text"
                value={schoolName}
                onChange={(e) => onUpdateSchoolName(e.target.value)}
                className="w-full px-3 py-2 rounded-xl bg-white text-[#1C2A22] font-bold text-sm focus:outline-none focus:ring-2 focus:ring-amber-400"
              />
            </div>

            {/* Quick Open Day Actions */}
            <div className="space-y-2">
              <button
                type="button"
                onClick={onResetAllActivities}
                className="btn-festive w-full py-2.5 px-4 rounded-xl bg-emerald-800 hover:bg-emerald-700 text-white font-display font-bold text-sm flex items-center justify-center gap-2 whitespace-nowrap"
              >
                <RotateCcw className="w-4 h-4 shrink-0" />
                <span>Reset Games &amp; Pip Hunt for Next Group</span>
              </button>
              <button
                type="button"
                onClick={onDeleteCurrentSlide}
                className="btn-festive w-full py-2.5 px-4 rounded-xl bg-red-800 hover:bg-red-700 text-white font-display font-bold text-sm flex items-center justify-center gap-2 whitespace-nowrap"
              >
                <Trash2 className="w-4 h-4 shrink-0" />
                <span>Skip This Slide (Hide From Flow)</span>
              </button>
              {deletedCount > 0 && (
                <button
                  type="button"
                  onClick={onRestoreDeletedSlides}
                  className="btn-festive w-full py-2.5 px-4 rounded-xl bg-emerald-900 hover:bg-emerald-800 text-emerald-100 font-display font-bold text-sm flex items-center justify-center gap-2 whitespace-nowrap"
                >
                  <RotateCcw className="w-4 h-4 shrink-0" />
                  <span>Restore All Skipped Slides ({deletedCount})</span>
                </button>
              )}
            </div>

            {/* Offline & Export Options */}
            <div className="p-3.5 rounded-2xl bg-emerald-950/90 border border-amber-400/35 space-y-3">
              <div>
                <p className="text-xs font-extrabold uppercase tracking-wider text-amber-300 flex items-center gap-1.5">
                  <WifiOff className="w-3.5 h-3.5 shrink-0" />
                  <span>Offline &amp; Export Options</span>
                </p>
                <p className="text-[11px] text-emerald-200/90 leading-snug mt-1">
                  Download a portable copy with your school name, text edits, song settings, custom postcard &amp; skipped slides baked in.
                </p>
              </div>

              {/* Single-File Offline HTML */}
              <div className="p-2.5 rounded-xl bg-emerald-900/50 border border-emerald-800 space-y-2">
                <button
                  type="button"
                  disabled={exportingFormat !== null || isOfflineFileMode}
                  onClick={onExportOfflineHtml}
                  className={`btn-festive w-full py-2.5 px-3 rounded-xl font-display font-bold text-sm flex items-center justify-center gap-2 whitespace-nowrap transition ${
                    isOfflineFileMode
                      ? 'bg-emerald-950 text-emerald-400/70 border border-emerald-800 cursor-not-allowed'
                      : 'bg-amber-400 hover:bg-amber-300 text-[#1C2A22] shadow-sm disabled:opacity-60'
                  }`}
                >
                  {exportingFormat === 'html' ? (
                    <Loader2 className="w-4 h-4 shrink-0 animate-spin" />
                  ) : (
                    <FileDown className="w-4 h-4 shrink-0" />
                  )}
                  <span>
                    {isOfflineFileMode
                      ? 'Already Running Offline HTML'
                      : exportingFormat === 'html'
                        ? 'Bundling Offline HTML...'
                        : 'Export Single-File Offline HTML'}
                  </span>
                </button>
                <div className="text-[11px] text-emerald-100/90 leading-relaxed space-y-1">
                  <p>
                    <b className="text-amber-300">Zero Wi-Fi (~4.5 MB):</b> No paired JSON needed. Keeps all games, timers, Pip Hunt, animations &amp; Holiday Band SoundFonts.
                  </p>
                  <p className="text-amber-200/90">
                    <b>Variations &amp; limits:</b> Open via desktop Chrome or Edge; click once on-screen before first audio cue; any edits made inside the offline file won&apos;t save back into the `.html`.
                  </p>
                </div>
              </div>

              {/* PowerPoint (.pptx) */}
              <div className="p-2.5 rounded-xl bg-emerald-900/50 border border-emerald-800 space-y-2">
                <button
                  type="button"
                  disabled={exportingFormat !== null}
                  onClick={onExportPptx}
                  className="btn-festive w-full py-2.5 px-3 rounded-xl bg-[#0B5CAD] hover:bg-[#094A8F] text-white font-display font-bold text-sm flex items-center justify-center gap-2 whitespace-nowrap shadow-sm disabled:opacity-60"
                >
                  {exportingFormat === 'pptx' ? (
                    <Loader2 className="w-4 h-4 shrink-0 animate-spin" />
                  ) : (
                    <Presentation className="w-4 h-4 shrink-0" />
                  )}
                  <span>
                    {exportingFormat === 'pptx'
                      ? 'Building PowerPoint (.pptx)...'
                      : 'Export PowerPoint (.pptx)'}
                  </span>
                </button>
                <div className="text-[11px] text-emerald-100/90 leading-relaxed space-y-1">
                  <p>
                    <b className="text-sky-300">Static 16:9 deck:</b> Includes active slides, custom text, illustrations, postcard layout &amp; EDB cues + quiz answers in Speaker Notes.
                  </p>
                  <p className="text-amber-200/90">
                    <b>Variations &amp; limits:</b> No built-in SoundFont audio/karaoke highlight, no live countdown timers, spin wheel, Pip lock or snowfall/confetti; falls back to system fonts unless Fredoka &amp; Nunito are installed.
                  </p>
                </div>
              </div>

              {/* JSON Backup Export & Import */}
              <div className="pt-1 space-y-1.5">
                <div className="grid grid-cols-2 gap-2">
                  <button
                    type="button"
                    onClick={onDownloadBackup}
                    className="btn-festive py-2 px-2.5 rounded-xl bg-[#165B33] hover:bg-[#0F3D22] border border-emerald-700 text-white font-display font-bold text-xs flex items-center justify-center gap-1.5 whitespace-nowrap"
                  >
                    <Download className="w-3.5 h-3.5 shrink-0" />
                    <span>Export JSON</span>
                  </button>
                  <label className="btn-festive py-2 px-2.5 rounded-xl bg-emerald-900 hover:bg-emerald-800 border border-emerald-600 text-amber-200 font-display font-bold text-xs flex items-center justify-center gap-1.5 whitespace-nowrap cursor-pointer">
                    <Upload className="w-3.5 h-3.5 shrink-0" />
                    <span>Import JSON</span>
                    <input
                      type="file"
                      accept=".json,application/json"
                      className="hidden"
                      onChange={(e) => {
                        const file = e.target.files?.[0];
                        if (file) onImportBackup(file);
                        e.target.value = '';
                      }}
                    />
                  </label>
                </div>
                <p className="text-[11px] text-emerald-200/85 leading-snug">
                  Save or reload your school name, text edits, song settings, postcard &amp; skipped slides as a lightweight `.json` file.
                </p>
              </div>
            </div>

            {/* Pip Spots Cheat Sheet */}
            <div className="p-3 rounded-xl bg-emerald-950/60 border border-emerald-800/80 text-xs text-emerald-200 space-y-1">
              <p className="font-extrabold text-amber-300 uppercase tracking-wider mb-1 flex items-center gap-1">
                <MapPin className="w-3.5 h-3.5" />
                <span>5 Hidden Pip Locations</span>
              </p>
              {PIP_SPOTS.map((s) => (
                <p key={s.id}>
                  <b>{s.id}.</b> {s.description}
                </p>
              ))}
            </div>
          </div>
        ) : (
          <div className="space-y-3">
            {/* Audio & Lock Toggles */}
            <div className="p-2.5 rounded-xl bg-emerald-900/60 border border-emerald-700/80 grid grid-cols-3 gap-1.5">
              <button
                type="button"
                onClick={onToggleSfx}
                className={`btn-festive px-2 py-2 rounded-xl font-display font-bold text-[11px] flex items-center justify-center gap-1 ${
                  sfxEnabled ? 'bg-emerald-800 text-emerald-100' : 'bg-slate-700 text-slate-300'
                }`}
              >
                {sfxEnabled ? <Volume2 className="w-3.5 h-3.5" /> : <VolumeX className="w-3.5 h-3.5" />}
                <span>SFX: {sfxEnabled ? 'ON' : 'OFF'}</span>
              </button>
              <button
                type="button"
                onClick={onToggleMusic}
                className={`btn-festive px-2 py-2 rounded-xl font-display font-bold text-[11px] flex items-center justify-center gap-1 ${
                  musicEnabled ? 'bg-amber-500 text-[#1C2A22]' : 'bg-slate-700 text-slate-300'
                }`}
              >
                <Music className="w-3.5 h-3.5" />
                <span>Music: {musicEnabled ? 'ON' : 'OFF'}</span>
              </button>
              <button
                type="button"
                onClick={onTogglePipLock}
                className={`btn-festive px-2 py-2 rounded-xl font-display font-bold text-[11px] flex items-center justify-center gap-1 ${
                  pipLockEnabled ? 'bg-sky-700 text-white' : 'bg-slate-700 text-slate-200'
                }`}
              >
                {pipLockEnabled ? <Lock className="w-3.5 h-3.5" /> : <LockOpen className="w-3.5 h-3.5" />}
                <span>Pip Lock: {pipLockEnabled ? 'ON' : 'OFF'}</span>
              </button>
            </div>

            <div className="p-3 rounded-xl bg-emerald-900/60 border border-emerald-700/80">
              <p className="text-xs font-bold text-emerald-100 leading-snug">
                {activeSongMeta ? (
                  <>
                    Editing shared practice song <b className="text-amber-300">{activeSongMeta.shortTitle}</b> (updates Slides 5, 13 &amp; 27 live!).
                  </>
                ) : (
                  <>
                    Edit any text on <b className="text-amber-300">Slide {currentSlide + 1}</b> below. Changes update live and auto-save!
                  </>
                )}
              </p>
            </div>

            {/* Per-slide text fields */}
            <div className="space-y-3">
              {slideFields.map((field) => {
                const hasOwn = Object.prototype.hasOwnProperty.call(textOverrides, field.key);
                const overrideVal = hasOwn ? textOverrides[field.key] : undefined;
                const isModified = typeof overrideVal === 'string';
                const currentVal = isModified ? overrideVal : field.defaultValue;
                return (
                  <div
                    key={field.key}
                    className={`p-2.5 rounded-xl bg-emerald-950/75 border ${
                      isModified ? 'border-amber-400/70' : 'border-emerald-800'
                    }`}
                  >
                    <div className="flex items-center justify-between mb-1">
                      <label
                        htmlFor={`edit-field-${field.key}`}
                        className="text-[11px] font-extrabold uppercase tracking-wider text-amber-300"
                      >
                        {field.label}
                      </label>
                      {isModified && (
                        <span className="text-[10px] px-1.5 py-0.5 rounded bg-amber-400/20 text-amber-200 font-bold">
                          Edited
                        </span>
                      )}
                    </div>
                    {field.multiline ? (
                      <textarea
                        id={`edit-field-${field.key}`}
                        rows={2}
                        value={currentVal}
                        onChange={(e) => onUpdateSlideText(field.key, e.target.value)}
                        className="w-full px-2.5 py-1.5 rounded-lg bg-white text-[#1C2A22] font-bold text-xs leading-snug focus:outline-none focus:ring-2 focus:ring-amber-400"
                      />
                    ) : (
                      <input
                        id={`edit-field-${field.key}`}
                        type="text"
                        value={currentVal}
                        onChange={(e) => onUpdateSlideText(field.key, e.target.value)}
                        className="w-full px-2.5 py-1.5 rounded-lg bg-white text-[#1C2A22] font-bold text-xs focus:outline-none focus:ring-2 focus:ring-amber-400"
                      />
                    )}
                  </div>
                );
              })}
            </div>

            {/* Custom Postcard Setup (Visible on Slide 26, index 25) */}
            {currentSlide === 25 && (
              <div className="pt-3 border-t border-emerald-700 space-y-3">
                <div className="p-3 rounded-xl bg-amber-500/15 border border-amber-400/50">
                  <p className="text-[11px] font-extrabold uppercase tracking-wider text-amber-300 mb-1 flex items-center gap-1.5">
                    <ImageIcon className="w-3.5 h-3.5" />
                    <span>Custom Postcard Image &amp; Fill-In Preset</span>
                  </p>
                  <p className="text-[11px] text-emerald-100 leading-snug mb-2">
                    Upload your school’s own postcard graphic. It auto-saves and lets you drag the Message / To / From boxes right onto your image!
                  </p>
                  <div className="flex items-center gap-2">
                    <label className="btn-festive flex-1 text-center py-1.5 px-2.5 rounded-lg bg-amber-400 text-[#1C2A22] font-display font-bold text-xs cursor-pointer flex items-center justify-center gap-1.5">
                      <Upload className="w-3.5 h-3.5" />
                      <span>Upload Image</span>
                      <input
                        type="file"
                        accept="image/*"
                        className="hidden"
                        onChange={(e) => {
                          const file = e.target.files?.[0];
                          if (file) onUploadPostcardImage(file);
                          e.target.value = '';
                        }}
                      />
                    </label>
                    <button
                      type="button"
                      onClick={onResetCustomPostcard}
                      className="btn-festive py-1.5 px-2.5 rounded-lg bg-emerald-950 text-emerald-200 border border-emerald-700 font-bold text-xs"
                    >
                      Use Default
                    </button>
                  </div>
                </div>

                <div className="space-y-1.5">
                  {postcardConfig.fields.map((f) => (
                    <div
                      key={f.id}
                      className="flex items-center justify-between gap-2 bg-emerald-900/40 rounded-lg px-3 py-2 border border-emerald-700/60"
                    >
                      <span className="text-[11px] font-bold text-emerald-100 capitalize">{f.id}</span>
                      <span className="text-[11px] text-emerald-200/80">
                        x:{f.x}% &nbsp; y:{f.y}%
                      </span>
                    </div>
                  ))}
                </div>

                <button
                  type="button"
                  onClick={onCopyPostcardPreset}
                  className="btn-festive w-full py-2 px-3 rounded-xl bg-emerald-800 hover:bg-emerald-700 text-amber-200 border border-amber-400/40 font-display font-bold text-xs flex items-center justify-center gap-1.5"
                >
                  <Copy className="w-3.5 h-3.5" />
                  <span>Copy Postcard Preset JSON</span>
                </button>
              </div>
            )}

            <div className="pt-3 border-t border-emerald-700 flex items-center justify-between gap-2">
              <button
                type="button"
                onClick={onResetCurrentSlideText}
                className="btn-festive flex-1 py-2 px-3 rounded-xl bg-emerald-900 hover:bg-emerald-800 text-emerald-100 font-bold text-xs"
              >
                Reset This Slide
              </button>
              <button
                type="button"
                onClick={onResetAllCustomText}
                className="btn-festive flex-1 py-2 px-3 rounded-xl bg-red-900/70 hover:bg-red-800 text-red-100 font-bold text-xs"
              >
                Reset All Text
              </button>
            </div>
          </div>
        )}
      </div>
    </aside>
  );
};
