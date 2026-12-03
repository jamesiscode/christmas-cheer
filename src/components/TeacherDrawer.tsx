import React from 'react';
import {
  Compass,
  Copy,
  Download,
  Heart,
  Image as ImageIcon,
  Lock,
  LockOpen,
  MapPin,
  Music,
  PenSquare,
  Presentation,
  RotateCcw,
  School,
  Trash2,
  Upload,
  Volume2,
  VolumeX,
  X,
} from 'lucide-react';
import { SLIDE_EDIT_META } from '../data/slideDefaults';
import { PIP_SPOTS, TEACHER_NOTES } from '../data/teacherNotes';
import { DrawerTab, PostcardConfig } from '../types/presentation';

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
  postcardConfig: PostcardConfig;
  deletedCount: number;
  onClose: () => void;
  onSwitchTab: (tab: DrawerTab) => void;
  onUpdateSchoolName: (val: string) => void;
  onResetAllActivities: () => void;
  onDownloadBackup: () => void;
  onDeleteCurrentSlide: () => void;
  onRestoreDeletedSlides: () => void;
  onToggleSfx: () => void;
  onToggleMusic: () => void;
  onTogglePipLock: () => void;
  onUpdateSlideText: (key: string, val: string) => void;
  onResetCurrentSlideText: () => void;
  onResetAllCustomText: () => void;
  onUploadPostcardImage: (file: File) => void;
  onResetCustomPostcard: () => void;
  onCopyPostcardPreset: () => void;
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
  postcardConfig,
  deletedCount,
  onClose,
  onSwitchTab,
  onUpdateSchoolName,
  onResetAllActivities,
  onDownloadBackup,
  onDeleteCurrentSlide,
  onRestoreDeletedSlides,
  onToggleSfx,
  onToggleMusic,
  onTogglePipLock,
  onUpdateSlideText,
  onResetCurrentSlideText,
  onResetAllCustomText,
  onUploadPostcardImage,
  onResetCustomPostcard,
  onCopyPostcardPreset,
}) => {
  const note = TEACHER_NOTES[currentSlide] || TEACHER_NOTES[0];
  const slideFields = SLIDE_EDIT_META[currentSlide] || [];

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
              <p className="text-sm text-white leading-relaxed">{note.tip}</p>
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
                className="btn-festive w-full py-2.5 px-4 rounded-xl bg-emerald-800 hover:bg-emerald-700 text-white font-display font-bold text-sm flex items-center justify-center gap-2"
              >
                <RotateCcw className="w-4 h-4" />
                <span>Reset Games &amp; Pip Hunt for Next Group</span>
              </button>
              <button
                type="button"
                onClick={onDownloadBackup}
                className="btn-festive w-full py-2.5 px-4 rounded-xl bg-[#165B33] hover:bg-[#0F3D22] text-white font-display font-bold text-sm flex items-center justify-center gap-2"
              >
                <Download className="w-4 h-4" />
                <span>Export Lesson Customizations (JSON)</span>
              </button>
              <button
                type="button"
                onClick={onDeleteCurrentSlide}
                className="btn-festive w-full py-2.5 px-4 rounded-xl bg-red-800 hover:bg-red-700 text-white font-display font-bold text-sm flex items-center justify-center gap-2"
              >
                <Trash2 className="w-4 h-4" />
                <span>Skip This Slide (Hide From Flow)</span>
              </button>
              {deletedCount > 0 && (
                <button
                  type="button"
                  onClick={onRestoreDeletedSlides}
                  className="btn-festive w-full py-2.5 px-4 rounded-xl bg-emerald-900 hover:bg-emerald-800 text-emerald-100 font-display font-bold text-sm flex items-center justify-center gap-2"
                >
                  <RotateCcw className="w-4 h-4" />
                  <span>Restore All Skipped Slides ({deletedCount})</span>
                </button>
              )}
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
                Edit any text on <b className="text-amber-300">Slide {currentSlide + 1}</b> below. Changes update live and auto-save!
              </p>
            </div>

            {/* Per-slide text fields */}
            <div className="space-y-3">
              {slideFields.map((field) => {
                const isModified = field.key in textOverrides;
                const currentVal = isModified ? textOverrides[field.key] : field.defaultValue;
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
