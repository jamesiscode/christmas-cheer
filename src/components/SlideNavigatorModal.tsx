import React from 'react';
import { EyeOff, RotateCcw, X } from 'lucide-react';
import { getResolvedTeacherNote } from '../data/songs';
import { TEACHER_NOTES } from '../data/teacherNotes';
import { SongId, SongRepeatMode } from '../types/presentation';

interface SlideNavigatorModalProps {
  isOpen: boolean;
  currentSlide: number;
  schoolName: string;
  deletedSlides: Set<number>;
  songRepeatMode: SongRepeatMode;
  repeatedSongId: SongId;
  onClose: () => void;
  onSelectSlide: (idx: number) => void;
  onRestoreSlide: (idx: number) => void;
  onRestoreAll: () => void;
}

export const SlideNavigatorModal: React.FC<SlideNavigatorModalProps> = ({
  isOpen,
  currentSlide,
  schoolName,
  deletedSlides,
  songRepeatMode,
  repeatedSongId,
  onClose,
  onSelectSlide,
  onRestoreSlide,
  onRestoreAll,
}) => {
  if (!isOpen) return null;

  const activeCount = TEACHER_NOTES.length - deletedSlides.size;

  return (
    <div
      className="fixed inset-0 z-90 flex items-center justify-center p-6 bg-[#0A1A11]/80 backdrop-blur-sm"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div className="bg-[#FFFDF7] rounded-3xl max-w-4xl w-full max-h-[84vh] flex flex-col overflow-hidden shadow-2xl border-4 border-[#165B33]">
        <div className="px-6 py-4 bg-[#165B33] text-white flex items-center justify-between gap-4">
          <div>
            <h3 className="font-display text-2xl font-bold">
              Open Day Slide Navigator ({activeCount} / {TEACHER_NOTES.length} Active)
            </h3>
            <p className="text-xs text-emerald-200 font-bold">
              {schoolName} • Click any slide to jump
            </p>
          </div>
          <div className="flex items-center gap-2">
            {deletedSlides.size > 0 && (
              <button
                type="button"
                onClick={onRestoreAll}
                className="px-3 py-1.5 rounded-xl bg-amber-400 hover:bg-amber-300 text-[#1C2A22] font-display font-bold text-xs flex items-center gap-1.5 cursor-pointer"
              >
                <RotateCcw className="w-3.5 h-3.5" />
                <span>Restore Skipped ({deletedSlides.size})</span>
              </button>
            )}
            <button
              type="button"
              onClick={onClose}
              aria-label="Close slide navigator"
              className="w-10 h-10 rounded-full bg-white/15 hover:bg-white/25 flex items-center justify-center cursor-pointer"
            >
              <X className="w-5 h-5" />
            </button>
          </div>
        </div>

        <div className="p-5 grid grid-cols-2 sm:grid-cols-4 gap-3 overflow-y-auto">
          {TEACHER_NOTES.map((baseNote, idx) => {
            const note = getResolvedTeacherNote(idx, songRepeatMode, repeatedSongId);
            const isActive = idx === currentSlide;
            const isDeleted = deletedSlides.has(idx);
            return (
              <div
                key={baseNote.slideNumber}
                className={`rounded-2xl border-2 p-3 transition relative ${
                  isDeleted
                    ? 'border-dashed border-slate-300 bg-slate-100/80 opacity-65'
                    : isActive
                      ? 'border-[#D62828] bg-[#FEF2F2] shadow-sm'
                      : 'border-[#E2D9CC] bg-white hover:border-[#165B33]'
                }`}
              >
                {isDeleted ? (
                  <div className="flex flex-col justify-between h-full gap-2">
                    <div>
                      <div className="flex items-center justify-between text-[11px] font-extrabold text-slate-500 mb-1">
                        <span>Slide {idx + 1}</span>
                        <span className="inline-flex items-center gap-1 text-red-600">
                          <EyeOff className="w-3 h-3" />
                          Skipped
                        </span>
                      </div>
                      <p className="font-display text-sm font-bold text-slate-600 line-through leading-tight">
                        {note.title}
                      </p>
                    </div>
                    <button
                      type="button"
                      onClick={() => onRestoreSlide(idx)}
                      className="text-[11px] font-extrabold text-[#165B33] hover:underline text-left cursor-pointer"
                    >
                      Restore Slide
                    </button>
                  </div>
                ) : (
                  <button
                    type="button"
                    onClick={() => {
                      onSelectSlide(idx);
                      onClose();
                    }}
                    className="btn-festive text-left w-full h-full flex flex-col justify-between"
                  >
                    <div className="flex items-center justify-between text-[11px] font-extrabold text-[#B45309] mb-1 w-full">
                      <span>Slide {idx + 1}</span>
                      <span>{note.mins.split('–')[0].trim()}</span>
                    </div>
                    <p className="font-display text-base font-bold text-[#1C2A22] leading-tight">
                      {note.title}
                    </p>
                  </button>
                )}
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
};
