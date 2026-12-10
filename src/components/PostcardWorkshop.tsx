import React, { useEffect, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { Eraser, GripVertical, Repeat, Sparkles } from 'lucide-react';
import { POSTCARD_BACK_IMG, POSTCARD_FRONT_IMG } from '../data/postcardAssets';
import { PostcardConfig, PostcardField, PostcardSide } from '../types/presentation';
import { CountdownTimer } from './CountdownTimer';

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
  onUpdateFieldText: (
    id: PostcardField['id'],
    text: string,
    colorOpts?: { color?: string; lineColors?: string[] },
  ) => void;
  onUpdateFieldPos: (id: PostcardField['id'], x: number, y: number) => void;
  onClearPostcardFields: () => void;
  onToast: (msg: string) => void;
  onPlayClick: () => void;
}

const DEFAULT_INK = '#1C2A22';

const WORD_BANK_STYLES = [
  { color: '#D62828', fallback: 'Merry Christmas!' },
  { color: '#165B33', fallback: 'I love you.' },
  { color: '#2563EB', fallback: 'Mom and Dad' },
  { color: '#D97706', fallback: 'Auntie and Uncle' },
  { color: '#7C3AED', fallback: 'Grandma and Grandpa' },
] as const;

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
  const fieldRefs = useRef<Partial<Record<PostcardField['id'], HTMLDivElement | null>>>({});
  const dragCleanupRef = useRef<(() => void) | null>(null);
  const wordDragCleanupRef = useRef<(() => void) | null>(null);
  const suppressNextClickRef = useRef(false);
  const postcardSideRef = useRef(postcardSide);
  const [dragOverId, setDragOverId] = useState<PostcardField['id'] | null>(null);
  const [focusedFieldId, setFocusedFieldId] = useState<PostcardField['id']>('message');
  const [draggingPhrase, setDraggingPhrase] = useState<{
    text: string;
    color: string;
    x: number;
    y: number;
  } | null>(null);

  useEffect(() => {
    postcardSideRef.current = postcardSide;
  }, [postcardSide]);

  useEffect(() => {
    return () => {
      dragCleanupRef.current?.();
      dragCleanupRef.current = null;
      wordDragCleanupRef.current?.();
      wordDragCleanupRef.current = null;
    };
  }, []);

  useEffect(() => {
    if (!canRepositionFields) {
      dragCleanupRef.current?.();
      dragCleanupRef.current = null;
    }
  }, [canRepositionFields]);

  const wordBankBoxes = WORD_BANK_STYLES.map((entry, idx) => ({
    color: entry.color,
    text: wordBankItems[idx] || entry.fallback,
  }));

  const findWordBankColor = (phrase: string): string | undefined => {
    const trimmed = phrase.trim();
    if (!trimmed) return undefined;
    return wordBankBoxes.find((item) => item.text.trim() === trimmed)?.color;
  };

  const getField = (id: PostcardField['id']): PostcardField => {
    const found = postcardConfig.fields.find((f) => f.id === id);
    if (found) return found;
    if (id === 'message') {
      return {
        id: 'message',
        label: 'Message',
        placeholder: 'Merry Christmas!',
        text: '',
        x: 12,
        y: 20,
        w: 42,
        size: 22,
        minH: 150,
        showLabel: false,
      };
    }
    if (id === 'to') {
      return {
        id: 'to',
        label: 'To',
        placeholder: 'Mom and Dad',
        text: '',
        x: 54,
        y: 40,
        w: 40,
        size: 24,
        minH: 34,
        showLabel: false,
      };
    }
    return {
      id: 'from',
      label: 'From',
      placeholder: '(Your Name)',
      text: '',
      x: 54,
      y: 64,
      w: 40,
      size: 24,
      minH: 34,
      showLabel: false,
    };
  };

  const msgF = getField('message');
  const toF = getField('to');
  const fromF = getField('from');

  const resolveLineColors = (field: PostcardField, lines: string[]): string[] =>
    lines.map((_, idx) => field.lineColors?.[idx] || field.color || DEFAULT_INK);

  const applyPhraseToField = (
    id: PostcardField['id'],
    phrase: string,
    phraseColor?: string,
  ): { nextText: string; color?: string; lineColors?: string[]; alreadyPresent: boolean } => {
    const field = getField(id);
    const current = field.text.trim();
    const resolvedColor = phraseColor || findWordBankColor(phrase) || field.color;

    if (id !== 'message') {
      return {
        nextText: phrase,
        color: resolvedColor,
        lineColors: undefined,
        alreadyPresent: false,
      };
    }
    if (!current) {
      return {
        nextText: phrase,
        color: resolvedColor,
        lineColors: resolvedColor ? [resolvedColor] : undefined,
        alreadyPresent: false,
      };
    }
    const existingLines = field.text.split('\n').map((line) => line.trim());
    if (existingLines.includes(phrase.trim())) {
      return {
        nextText: field.text,
        color: field.color,
        lineColors: field.lineColors,
        alreadyPresent: true,
      };
    }
    const baseLines = field.text.replace(/\n+$/, '').split('\n');
    const baseColors = resolveLineColors(field, baseLines);
    return {
      nextText: `${baseLines.join('\n')}\n${phrase}`,
      color: resolvedColor || field.color,
      lineColors: [...baseColors, resolvedColor || DEFAULT_INK],
      alreadyPresent: false,
    };
  };

  const handleChipClick = (phrase: string, color: string, index: number) => {
    onPlayClick();
    let targetId: PostcardField['id'] = index >= 2 ? 'to' : 'message';
    if (focusedFieldId === 'message' && index < 2) {
      targetId = 'message';
    } else if (focusedFieldId === 'to' && index >= 2) {
      targetId = 'to';
    }

    const result = applyPhraseToField(targetId, phrase, color);
    if (!result.alreadyPresent) {
      onUpdateFieldText(targetId, result.nextText, {
        color: result.color,
        lineColors: result.lineColors,
      });
    }
    if (postcardSide !== 'back') onFlipSide();
    onToast(
      result.alreadyPresent
        ? `“${phrase}” is already in Message!`
        : `Added “${phrase}” to ${targetId === 'message' ? 'Message' : 'To'}!`,
    );
  };

  const dropPhraseOnField = (
    id: PostcardField['id'],
    phrase: string,
    phraseColor?: string,
  ) => {
    const result = applyPhraseToField(id, phrase, phraseColor);
    if (!result.alreadyPresent) {
      onUpdateFieldText(id, result.nextText, {
        color: result.color,
        lineColors: result.lineColors,
      });
    }
    onPlayClick();
    const fieldLabel = id === 'message' ? 'Message' : id === 'to' ? 'To' : 'From';
    onToast(
      result.alreadyPresent
        ? `“${phrase}” is already in ${fieldLabel}!`
        : `Dropped “${phrase}” into ${fieldLabel}!`,
    );
  };

  const findTargetFieldAtPoint = (
    clientX: number,
    clientY: number,
    allowCardFallback: boolean,
  ): PostcardField['id'] | null => {
    const ids: PostcardField['id'][] = ['message', 'to', 'from'];
    const pad = 16;
    let bestId: PostcardField['id'] | null = null;
    let bestDist = Infinity;

    for (const id of ids) {
      const el = fieldRefs.current[id];
      if (!el) continue;
      const rect = el.getBoundingClientRect();
      if (rect.width === 0 || rect.height === 0) continue;
      if (
        clientX >= rect.left - pad &&
        clientX <= rect.right + pad &&
        clientY >= rect.top - pad &&
        clientY <= rect.bottom + pad
      ) {
        const cx = rect.left + rect.width / 2;
        const cy = rect.top + rect.height / 2;
        const dist = Math.hypot(clientX - cx, clientY - cy);
        if (dist < bestDist) {
          bestDist = dist;
          bestId = id;
        }
      }
    }

    if (bestId || !allowCardFallback) return bestId;

    // If dropped on the postcard back just outside a box outline, snap to nearest field
    const cardRect = cardRef.current?.getBoundingClientRect();
    if (
      cardRect &&
      clientX >= cardRect.left &&
      clientX <= cardRect.right &&
      clientY >= cardRect.top &&
      clientY <= cardRect.bottom
    ) {
      for (const id of ids) {
        const el = fieldRefs.current[id];
        if (!el) continue;
        const rect = el.getBoundingClientRect();
        if (rect.width === 0 || rect.height === 0) continue;
        const cx = rect.left + rect.width / 2;
        const cy = rect.top + rect.height / 2;
        const dist = Math.hypot(clientX - cx, clientY - cy);
        if (dist < bestDist) {
          bestDist = dist;
          bestId = id;
        }
      }
    }
    return bestId;
  };

  const handleWordChipPointerDown = (
    e: React.PointerEvent<HTMLButtonElement>,
    phrase: string,
    color: string,
  ) => {
    if (e.pointerType === 'mouse' && e.button !== 0) return;
    wordDragCleanupRef.current?.();

    const pointerId = e.pointerId;
    const startX = e.clientX;
    const startY = e.clientY;
    let dragging = false;

    const onMove = (ev: PointerEvent) => {
      if (ev.pointerId !== pointerId) return;
      if (!dragging) {
        if (Math.hypot(ev.clientX - startX, ev.clientY - startY) < 7) return;
        dragging = true;
        suppressNextClickRef.current = true;
      }

      setDraggingPhrase({ text: phrase, color, x: ev.clientX, y: ev.clientY });

      const cardRect = cardRef.current?.getBoundingClientRect();
      const overCard = Boolean(
        cardRect &&
          ev.clientX >= cardRect.left &&
          ev.clientX <= cardRect.right &&
          ev.clientY >= cardRect.top &&
          ev.clientY <= cardRect.bottom,
      );

      if (overCard && postcardSideRef.current === 'front') {
        onFlipSide();
        setDragOverId(null);
        return;
      }

      if (postcardSideRef.current === 'back') {
        setDragOverId(findTargetFieldAtPoint(ev.clientX, ev.clientY, false));
      } else {
        setDragOverId(null);
      }
    };

    const cleanup = () => {
      window.removeEventListener('pointermove', onMove);
      window.removeEventListener('pointerup', onUp);
      window.removeEventListener('pointercancel', onCancel);
      if (wordDragCleanupRef.current === cleanup) {
        wordDragCleanupRef.current = null;
      }
    };

    const onUp = (ev: PointerEvent) => {
      if (ev.pointerId !== pointerId) return;
      cleanup();
      if (dragging) {
        const targetId =
          postcardSideRef.current === 'back'
            ? findTargetFieldAtPoint(ev.clientX, ev.clientY, true)
            : null;
        setDraggingPhrase(null);
        setDragOverId(null);
        if (targetId) {
          dropPhraseOnField(targetId, phrase, color);
        }
        window.setTimeout(() => {
          suppressNextClickRef.current = false;
        }, 60);
      }
    };

    const onCancel = (ev: PointerEvent) => {
      if (ev.pointerId !== pointerId) return;
      cleanup();
      setDraggingPhrase(null);
      setDragOverId(null);
      suppressNextClickRef.current = false;
    };

    wordDragCleanupRef.current = cleanup;
    window.addEventListener('pointermove', onMove);
    window.addEventListener('pointerup', onUp);
    window.addEventListener('pointercancel', onCancel);
  };

  const handleDropOnField = (e: React.DragEvent, id: PostcardField['id']) => {
    e.preventDefault();
    e.stopPropagation();
    setDragOverId(null);

    let phrase = e.dataTransfer.getData('text/plain');
    let phraseColor: string | undefined;
    const rawPayload = e.dataTransfer.getData('application/x-postcard-phrase');
    if (rawPayload) {
      try {
        const parsed = JSON.parse(rawPayload) as { text?: unknown; color?: unknown };
        if (typeof parsed.text === 'string' && parsed.text) {
          phrase = parsed.text;
        }
        if (typeof parsed.color === 'string' && parsed.color) {
          phraseColor = parsed.color;
        }
      } catch {
        // Fallback to plain text transfer
      }
    }
    if (!phrase) return;

    dropPhraseOnField(id, phrase, phraseColor);
  };

  const handleManualMessageChange = (field: PostcardField, nextText: string) => {
    if (nextText === '') {
      onUpdateFieldText('message', '');
      return;
    }
    const nextLines = nextText.split('\n');
    const nextLineColors = nextLines.map(
      (_, idx) => field.lineColors?.[idx] || field.color || DEFAULT_INK,
    );
    const activeColor = nextLineColors[nextLineColors.length - 1] || field.color;
    onUpdateFieldText('message', nextText, {
      color: activeColor,
      lineColors: nextLineColors,
    });
  };

  const handlePointerDownFieldDrag = (e: React.PointerEvent, field: PostcardField) => {
    if (!canRepositionFields) return;
    if ((e.target as HTMLElement).tagName === 'TEXTAREA' || (e.target as HTMLElement).tagName === 'INPUT') {
      return;
    }
    e.preventDefault();
    dragCleanupRef.current?.();
    const rect = cardRef.current?.getBoundingClientRect();
    if (!rect || rect.width === 0 || rect.height === 0) return;
    const startX = e.clientX;
    const startY = e.clientY;
    const origX = field.x;
    const origY = field.y;
    const maxX = Math.max(0, 100 - field.w);

    const onMove = (ev: PointerEvent) => {
      const nextX = Math.max(0, Math.min(maxX, Math.round(origX + ((ev.clientX - startX) / rect.width) * 100)));
      const nextY = Math.max(0, Math.min(85, Math.round(origY + ((ev.clientY - startY) / rect.height) * 100)));
      onUpdateFieldPos(field.id, nextX, nextY);
    };

    const cleanup = () => {
      window.removeEventListener('pointermove', onMove);
      window.removeEventListener('pointerup', cleanup);
      window.removeEventListener('pointercancel', cleanup);
      if (dragCleanupRef.current === cleanup) {
        dragCleanupRef.current = null;
      }
    };

    dragCleanupRef.current = cleanup;
    window.addEventListener('pointermove', onMove);
    window.addEventListener('pointerup', cleanup);
    window.addEventListener('pointercancel', cleanup);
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
          <CountdownTimer
            seconds={timerSeconds}
            running={timerRunning}
            onToggle={onToggleTimer}
            onReset={onResetTimer}
            onAdjust={onAdjustTimer}
            resetTitle="Reset 7:00 Timer"
          />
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
              {wordBankBoxes.map((item, idx) => {
                const isBeingDragged = draggingPhrase?.text === item.text;
                return (
                  <button
                    key={idx}
                    type="button"
                    onPointerDown={(e) => handleWordChipPointerDown(e, item.text, item.color)}
                    onClick={() => {
                      if (suppressNextClickRef.current) {
                        suppressNextClickRef.current = false;
                        return;
                      }
                      handleChipClick(item.text, item.color, idx);
                    }}
                    className={`btn-festive touch-none select-none cursor-grab active:cursor-grabbing w-full text-left bg-white px-3.5 py-2 rounded-xl shadow-sm border flex items-center justify-between gap-2 transition ${
                      isBeingDragged
                        ? 'opacity-45 border-amber-400 scale-[0.98]'
                        : 'border-black/5 hover:border-amber-400'
                    }`}
                    style={{ color: item.color }}
                  >
                    <span className="truncate">{item.text}</span>
                    <GripVertical className="w-4 h-4 opacity-40 shrink-0" />
                  </button>
                );
              })}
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
                className="w-full h-full object-contain bg-white"
              />

              {/* Message Overlay */}
              {[msgF, toF, fromF].map((field) => {
                const isDragOver = dragOverId === field.id;
                const lines = field.text ? field.text.split('\n') : [];
                const lineColors = lines.length > 0 ? resolveLineColors(field, lines) : [];
                const hasMultiColors = new Set(lineColors).size > 1;
                const singleFieldColor = lineColors[0] || field.color || DEFAULT_INK;

                const isPhraseDragging = draggingPhrase !== null;
                return (
                  <div
                    key={field.id}
                    ref={(el) => {
                      fieldRefs.current[field.id] = el;
                    }}
                    onPointerDown={(e) => handlePointerDownFieldDrag(e, field)}
                    onDragOver={(e) => {
                      e.preventDefault();
                      e.dataTransfer.dropEffect = 'copy';
                      if (dragOverId !== field.id) setDragOverId(field.id);
                    }}
                    onDragLeave={(e) => {
                      if (!e.currentTarget.contains(e.relatedTarget as Node | null)) {
                        setDragOverId((prev) => (prev === field.id ? null : prev));
                      }
                    }}
                    onDrop={(e) => handleDropOnField(e, field.id)}
                    className={`postcard-draggable absolute px-2.5 py-1 rounded-xl transition-all ${
                      canRepositionFields
                        ? 'cursor-move touch-none border-2 border-dashed border-amber-500/90 bg-[#FFFDF7]/85 shadow-md'
                        : isDragOver
                          ? 'border-2 border-[#D62828] ring-4 ring-amber-300/80 bg-amber-50/90 scale-[1.02] shadow-md'
                          : isPhraseDragging
                            ? 'border-2 border-dashed border-amber-400/90 bg-[#FFFDF7]/65'
                            : postcardConfig.showGuides && postcardConfig.imageUrl
                              ? 'border-2 border-dashed border-[#D8CFC2]/70'
                              : 'border-2 border-transparent'
                    }`}
                    style={{
                      left: `${field.x}%`,
                      top: `${field.y}%`,
                      width: `${field.w}%`,
                    }}
                  >
                    {(canRepositionFields || isPhraseDragging) && (
                      <span
                        className={`inline-block px-1.5 py-0.5 rounded font-extrabold text-[10px] uppercase mb-0.5 select-none ${
                          isDragOver
                            ? 'bg-[#D62828] text-white'
                            : 'bg-amber-100/95 text-amber-900'
                        }`}
                      >
                        {canRepositionFields
                          ? `${field.label} (Drag Box)`
                          : isDragOver
                            ? `Drop in ${field.label}`
                            : field.label}
                      </span>
                    )}
                    {field.id === 'message' ? (
                      hasMultiColors ? (
                        <div className="relative w-full">
                          <div
                            aria-hidden="true"
                            className="w-full font-display font-bold leading-tight whitespace-pre-wrap break-words pointer-events-none select-none p-0 m-0"
                            style={{
                              fontSize: `${field.size}px`,
                              minHeight: `${field.minH}px`,
                            }}
                          >
                            {lines.map((line, idx) => (
                              <React.Fragment key={idx}>
                                {idx > 0 && '\n'}
                                <span style={{ color: lineColors[idx] }}>{line}</span>
                              </React.Fragment>
                            ))}
                            {lines[lines.length - 1] === '' ? '\u200B' : null}
                          </div>
                          <textarea
                            value={field.text}
                            onFocus={() => setFocusedFieldId('message')}
                            onChange={(e) => handleManualMessageChange(field, e.target.value)}
                            placeholder={field.placeholder}
                            rows={Math.max(4, lines.length)}
                            className="absolute inset-0 w-full h-full bg-transparent resize-none font-display font-bold leading-tight outline-none rounded-md overflow-hidden p-0 m-0 border-0 placeholder:text-[#1C2A22]/35 placeholder:opacity-100 selection:bg-amber-200/70 selection:text-[#1C2A22]"
                            style={{
                              fontSize: `${field.size}px`,
                              color: 'transparent',
                              caretColor: lineColors[lineColors.length - 1] || DEFAULT_INK,
                            }}
                          />
                        </div>
                      ) : (
                        <textarea
                          value={field.text}
                          onFocus={() => setFocusedFieldId('message')}
                          onChange={(e) => handleManualMessageChange(field, e.target.value)}
                          placeholder={field.placeholder}
                          rows={4}
                          className="w-full bg-transparent resize-none font-display font-bold leading-tight outline-none rounded-md p-0 m-0 border-0 placeholder:text-[#1C2A22]/35 placeholder:opacity-100"
                          style={{
                            fontSize: `${field.size}px`,
                            color: singleFieldColor,
                            minHeight: `${field.minH}px`,
                          }}
                        />
                      )
                    ) : (
                      <input
                        type="text"
                        value={field.text}
                        onFocus={() => setFocusedFieldId(field.id)}
                        onChange={(e) =>
                          onUpdateFieldText(
                            field.id,
                            e.target.value,
                            e.target.value
                              ? {
                                  color: findWordBankColor(e.target.value) || field.color,
                                }
                              : undefined,
                          )
                        }
                        placeholder={field.placeholder}
                        className="w-full bg-transparent font-display font-bold leading-tight outline-none rounded-md placeholder:text-[#1C2A22]/35 placeholder:opacity-100"
                        style={{
                          fontSize: `${field.size}px`,
                          color: field.color || DEFAULT_INK,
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

      {draggingPhrase &&
        typeof document !== 'undefined' &&
        createPortal(
          <div
            aria-hidden="true"
            className="fixed top-0 left-0 z-[9999] pointer-events-none select-none px-4 py-2.5 rounded-2xl bg-white shadow-2xl border-2 font-display font-bold text-xl flex items-center gap-2 whitespace-nowrap"
            style={{
              color: draggingPhrase.color,
              borderColor: draggingPhrase.color,
              transform: `translate3d(${draggingPhrase.x}px, ${draggingPhrase.y}px, 0) translate(-50%, -65%) scale(1.06)`,
            }}
          >
            <Sparkles className="w-4 h-4 shrink-0" />
            <span>{draggingPhrase.text}</span>
          </div>,
          document.body,
        )}
    </div>
  );
};
