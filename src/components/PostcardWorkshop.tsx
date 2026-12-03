import React, { useRef, useState } from 'react';
import { Clock, Eraser, Minus, Pencil, Plus, Repeat, RotateCcw, Sparkles } from 'lucide-react';
import { POSTCARD_BACK_IMG, POSTCARD_FRONT_IMG } from '../data/postcardAssets';
import { PostcardConfig, PostcardField, PostcardSide } from '../types/presentation';

interface PostcardWorkshopProps {
  heading: string;
  wordBankTitle: string;
  wordBankItems: string[];
  postcardSide: PostcardSide;
  postcardConfig: PostcardConfig;
  canRepositionFields: boolean;
  timerSeconds: number;
  timerRunning: boolean;
  onFlipSide: () => void;
  onToggleTimer: () => void;
  onResetTimer: () => void;
  onAdjustTimer: (deltaSeconds: number) => void;
  onUpdateFieldText: (id: PostcardField['id'], text: string) => void;
  onUpdateFieldPos: (id: PostcardField['id'], x: number, y: number) => void;
  onClearPostcardFields: () => void;
  onToast: (msg: string) => void;
  onPlayClick: () => void;
}

export const PostcardWorkshop: React.FC<PostcardWorkshopProps> = ({
  heading,
  wordBankTitle,
  wordBankItems,
  postcardSide,
  postcardConfig,
  canRepositionFields,
  timerSeconds,
  timerRunning,
  onFlipSide,
  onToggleTimer,
  onResetTimer,
  onAdjustTimer,
  onUpdateFieldText,
  onUpdateFieldPos,
  onClearPostcardFields,
  onToast,
  onPlayClick,
}) => {
  const cardRef = useRef<HTMLDivElement | null>(null);
  const [dragOverId, setDragOverId] = useState<PostcardField['id'] | null>(null);
  const [focusedFieldId, setFocusedFieldId] = useState<PostcardField['id']>('message');

  const mins = String(Math.floor(Math.max(0, timerSeconds) / 60)).padStart(2, '0');
  const secs = String(Math.max(0, timerSeconds) % 60).padStart(2, '0');

  const getField = (id: PostcardField['id']): PostcardField => {
    const found = postcardConfig.fields.find((f) => f.id === id);
    if (found) return found;
    if (id === 'message') {
      return { id: 'message', label: 'Message', placeholder: 'Merry Christmas!', text: '', x: 12, y: 20, w: 42, size: 22, minH: 150, showLabel: true };
    }
    if (id === 'to') {
      return { id: 'to', label: 'To', placeholder: 'Mom and Dad', text: '', x: 54, y: 40, w: 40, size: 24, minH: 34, showLabel: false };
    }
    return { id: 'from', label: 'From', placeholder: '(Your Name)', text: '', x: 54, y: 64, w: 40, size: 24, minH: 34, showLabel: false };
  };

  const msgF = getField('message');
  const toF = getField('to');
  const fromF = getField('from');

  const handleChipClick = (phrase: string, index: number) => {
    onPlayClick();
    let targetId: PostcardField['id'] = focusedFieldId;
    if (focusedFieldId === 'message' && index >= 2) {
      targetId = 'to';
    } else if (focusedFieldId === 'to' && index < 2) {
      targetId = 'message';
    }

    const current = getField(targetId).text.trim();
    const nextText =
      targetId === 'message' && current && !current.includes(phrase)
        ? `${current}\n${phrase}`
        : phrase;

    onUpdateFieldText(targetId, nextText);
    if (postcardSide !== 'back') onFlipSide();
    onToast(`Added “${phrase}” to ${targetId === 'message' ? 'Message' : targetId === 'to' ? 'To' : 'From'}!`);
  };

  const handleDropOnField = (e: React.DragEvent, id: PostcardField['id']) => {
    e.preventDefault();
    e.stopPropagation();
    setDragOverId(null);
    const phrase = e.dataTransfer.getData('text/plain');
    if (!phrase) return;

    const current = getField(id).text.trim();
    const nextText =
      id === 'message' && current && !current.includes(phrase)
        ? `${current}\n${phrase}`
        : phrase;

    onUpdateFieldText(id, nextText);
    onPlayClick();
    onToast(`Added: ${phrase}`);
  };

  const handleMouseDownFieldDrag = (e: React.MouseEvent, field: PostcardField) => {
    if (!canRepositionFields) return;
    if ((e.target as HTMLElement).tagName === 'TEXTAREA' || (e.target as HTMLElement).tagName === 'INPUT') {
      return;
    }
    e.preventDefault();
    const rect = cardRef.current?.getBoundingClientRect();
    if (!rect) return;
    const startX = e.clientX;
    const startY = e.clientY;
    const origX = field.x;
    const origY = field.y;

    const onMove = (ev: MouseEvent) => {
      const nextX = Math.max(0, Math.min(80, Math.round(origX + ((ev.clientX - startX) / rect.width) * 100)));
      const nextY = Math.max(0, Math.min(85, Math.round(origY + ((ev.clientY - startY) / rect.height) * 100)));
      onUpdateFieldPos(field.id, nextX, nextY);
    };

    const onUp = () => {
      window.removeEventListener('mousemove', onMove);
      window.removeEventListener('mouseup', onUp);
    };

    window.addEventListener('mousemove', onMove);
    window.addEventListener('mouseup', onUp);
  };

  const activeBackImg = postcardConfig.imageUrl || POSTCARD_BACK_IMG;

  return (
    <div className="slide-container">
      <div className="flex items-center justify-between mb-3 gap-3">
        <h2 className="anim-up font-display text-[36px] font-bold text-[#165B33] leading-tight">
          {heading}
        </h2>
        <div className="flex items-center gap-2.5">
          <button
            type="button"
            onClick={onFlipSide}
            className="btn-festive px-4 py-1.5 rounded-xl bg-[#165B33] text-white font-display font-bold text-sm flex items-center gap-1.5 shadow-sm"
          >
            <Repeat className="w-4 h-4" />
            <span>{postcardSide === 'back' ? 'Flip to Front 🎨' : 'Flip to Back ✏️'}</span>
          </button>

          {/* Craft Countdown Timer */}
          <div className="flex items-center gap-1.5 px-2.5 py-1.5 rounded-xl bg-[#FEF2F2] border-2 border-red-200">
            <Clock className="w-4 h-4 text-[#D62828]" />
            <button
              type="button"
              onClick={() => onAdjustTimer(-30)}
              disabled={timerSeconds <= 0}
              title="Decrease by 30 seconds"
              aria-label="Decrease timer by 30 seconds"
              className="w-6 h-6 rounded-lg bg-white text-[#D62828] hover:bg-red-100 disabled:opacity-40 disabled:cursor-not-allowed flex items-center justify-center border border-red-200 cursor-pointer"
            >
              <Minus className="w-3.5 h-3.5" />
            </button>
            <span className="font-display font-bold text-xl text-[#1C2A22] w-14 text-center tabular-nums">
              {mins}:{secs}
            </span>
            <button
              type="button"
              onClick={() => onAdjustTimer(30)}
              title="Increase by 30 seconds"
              aria-label="Increase timer by 30 seconds"
              className="w-6 h-6 rounded-lg bg-white text-[#165B33] hover:bg-emerald-100 flex items-center justify-center border border-emerald-200 cursor-pointer"
            >
              <Plus className="w-3.5 h-3.5" />
            </button>
            <button
              type="button"
              onClick={onToggleTimer}
              className="px-2.5 py-1 rounded-lg bg-[#D62828] hover:bg-[#B91C1C] text-white font-bold text-xs cursor-pointer"
            >
              {timerRunning ? 'Pause' : 'Start'}
            </button>
            <button
              type="button"
              onClick={onResetTimer}
              title="Reset 7:00 Timer"
              className="p-1.5 rounded-lg bg-white text-[#4A5D52] hover:bg-slate-50 font-bold text-xs border border-slate-200 cursor-pointer"
            >
              <RotateCcw className="w-3.5 h-3.5" />
            </button>
          </div>
        </div>
      </div>

      <div className="flex-1 flex items-stretch gap-5 min-h-0">
        {/* Left Word Bank */}
        <div className="flex-[0.52] bg-[#F5EFE6] rounded-3xl p-4 flex flex-col justify-between border-2 border-[#E2D9CC]">
          <div>
            <h3 className="font-display text-2xl font-bold text-[#165B33] mb-1 text-center flex items-center justify-center gap-1.5">
              <Sparkles className="w-5 h-5 text-amber-500" />
              <span>{wordBankTitle}</span>
            </h3>
            <p className="text-[11px] font-extrabold text-center text-[#6B7280] mb-2.5">
              Drag or tap any phrase to model on screen!
            </p>
            <div className="space-y-2 font-display text-[20px] font-bold">
              {[
                { color: '#D62828', text: wordBankItems[0] || 'Merry Christmas!' },
                { color: '#165B33', text: wordBankItems[1] || 'I love you.' },
                { color: '#2563EB', text: wordBankItems[2] || 'Mom and Dad' },
                { color: '#D97706', text: wordBankItems[3] || 'Auntie and Uncle' },
                { color: '#7C3AED', text: wordBankItems[4] || 'Grandma and Grandpa' },
              ].map((item, idx) => (
                <button
                  key={idx}
                  type="button"
                  draggable
                  onDragStart={(e) => {
                    e.dataTransfer.setData('text/plain', item.text);
                    e.dataTransfer.effectAllowed = 'copy';
                  }}
                  onClick={() => handleChipClick(item.text, idx)}
                  className="btn-festive w-full text-left bg-white px-3.5 py-2 rounded-xl shadow-sm border border-black/5 hover:border-amber-400 flex items-center justify-between gap-2"
                  style={{ color: item.color }}
                >
                  <span className="truncate">{item.text}</span>
                  <Pencil className="w-3.5 h-3.5 opacity-40 shrink-0" />
                </button>
              ))}
            </div>
          </div>

          <button
            type="button"
            onClick={() => {
              onClearPostcardFields();
              onPlayClick();
              onToast('Postcard message cleared!');
            }}
            className="btn-festive mt-2 w-full py-2 px-3 rounded-xl bg-white/80 hover:bg-white text-[#4A5D52] border border-[#D8CFC2] font-display font-bold text-sm flex items-center justify-center gap-1.5"
          >
            <Eraser className="w-4 h-4 text-[#D62828]" />
            <span>Clear Postcard</span>
          </button>
        </div>

        {/* Right Interactive Postcard Canvas */}
        <div
          ref={cardRef}
          className="flex-[1.48] h-full bg-white border-2 border-[#D8CFC2] rounded-3xl shadow-lg overflow-hidden relative"
        >
          {postcardSide === 'front' ? (
            <>
              <img
                src={POSTCARD_FRONT_IMG}
                alt="Christmas postcard front"
                className="w-full h-full object-contain bg-white"
              />
              <button
                type="button"
                onClick={onFlipSide}
                className="absolute bottom-3 right-3 btn-festive px-4 py-2 rounded-xl bg-[#165B33] text-white font-display font-bold text-sm shadow-lg flex items-center gap-2"
              >
                <Repeat className="w-4 h-4" />
                <span>Flip to Back ✏️</span>
              </button>
            </>
          ) : (
            <>
              <img
                src={activeBackImg}
                alt="Christmas postcard back"
                className={`w-full h-full object-contain bg-white ${postcardConfig.imageUrl ? 'opacity-85' : 'opacity-40'}`}
              />

              {/* Message Overlay */}
              {[msgF, toF, fromF].map((field) => {
                const isDragOver = dragOverId === field.id;
                return (
                  <div
                    key={field.id}
                    onMouseDown={(e) => handleMouseDownFieldDrag(e, field)}
                    onDragOver={(e) => {
                      e.preventDefault();
                      e.dataTransfer.dropEffect = 'copy';
                      setDragOverId(field.id);
                    }}
                    onDragLeave={() => setDragOverId((prev) => (prev === field.id ? null : prev))}
                    onDrop={(e) => handleDropOnField(e, field.id)}
                    className={`absolute px-2.5 py-1 rounded-xl transition-all ${
                      canRepositionFields
                        ? 'cursor-move border-2 border-dashed border-amber-500/90 bg-[#FFFDF7]/85 shadow-md'
                        : 'border-2 border-transparent'
                    } ${isDragOver ? 'outline-dashed outline-3 outline-[#D62828] bg-amber-50/85' : ''}`}
                    style={{
                      left: `${field.x}%`,
                      top: `${field.y}%`,
                      width: `${field.w}%`,
                    }}
                  >
                    {(field.showLabel || canRepositionFields) && (
                      <span className="inline-block px-1.5 py-0.5 rounded bg-amber-100/95 text-amber-900 font-extrabold text-[10px] uppercase mb-0.5 select-none">
                        {field.label} {canRepositionFields ? '(Drag Box)' : ''}
                      </span>
                    )}
                    {field.id === 'message' ? (
                      <textarea
                        value={field.text}
                        onFocus={() => setFocusedFieldId('message')}
                        onChange={(e) => onUpdateFieldText('message', e.target.value)}
                        placeholder={field.placeholder}
                        rows={4}
                        className="w-full bg-transparent resize-none font-display font-bold leading-tight outline-none rounded-md placeholder:text-[#1C2A22]/35"
                        style={{
                          fontSize: `${field.size}px`,
                          color: '#1C2A22',
                          minHeight: `${field.minH}px`,
                        }}
                      />
                    ) : (
                      <input
                        type="text"
                        value={field.text}
                        onFocus={() => setFocusedFieldId(field.id)}
                        onChange={(e) => onUpdateFieldText(field.id, e.target.value)}
                        placeholder={field.placeholder}
                        className="w-full bg-transparent font-display font-bold leading-tight outline-none rounded-md placeholder:text-[#1C2A22]/35"
                        style={{
                          fontSize: `${field.size}px`,
                          color: '#1C2A22',
                          minHeight: `${field.minH}px`,
                        }}
                      />
                    )}
                  </div>
                );
              })}

              <button
                type="button"
                onClick={onFlipSide}
                className="absolute bottom-3 right-3 btn-festive px-4 py-2 rounded-xl bg-[#165B33] text-white font-display font-bold text-sm shadow-lg flex items-center gap-2"
              >
                <Repeat className="w-4 h-4" />
                <span>Flip to Front 🎨</span>
              </button>
            </>
          )}
        </div>
      </div>
    </div>
  );
};
