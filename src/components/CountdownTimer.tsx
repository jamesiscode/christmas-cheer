import React from 'react';
import { Clock, Minus, Plus, RotateCcw } from 'lucide-react';

interface CountdownTimerProps {
  seconds: number;
  running: boolean;
  onToggle: () => void;
  onReset: () => void;
  onAdjust: (deltaSeconds: number) => void;
  resetTitle?: string;
}

export const CountdownTimer: React.FC<CountdownTimerProps> = ({
  seconds,
  running,
  onToggle,
  onReset,
  onAdjust,
  resetTitle = 'Reset 7:00 Timer',
}) => {
  const mins = String(Math.floor(Math.max(0, seconds) / 60)).padStart(2, '0');
  const secs = String(Math.max(0, seconds) % 60).padStart(2, '0');

  return (
    <div className="flex items-center gap-1.5 px-2.5 py-1.5 rounded-xl bg-[#FEF2F2] border-2 border-red-200">
      <Clock className="w-4 h-4 text-[#D62828]" />
      <button
        type="button"
        onClick={() => onAdjust(-30)}
        disabled={seconds <= 0}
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
        onClick={() => onAdjust(30)}
        title="Increase by 30 seconds"
        aria-label="Increase timer by 30 seconds"
        className="w-6 h-6 rounded-lg bg-white text-[#165B33] hover:bg-emerald-100 flex items-center justify-center border border-emerald-200 cursor-pointer"
      >
        <Plus className="w-3.5 h-3.5" />
      </button>
      <button
        type="button"
        onClick={onToggle}
        className="px-2.5 py-1 rounded-lg bg-[#D62828] hover:bg-[#B91C1C] text-white font-bold text-xs cursor-pointer"
      >
        {running ? 'Pause' : 'Start'}
      </button>
      <button
        type="button"
        onClick={onReset}
        title={resetTitle}
        aria-label={resetTitle}
        className="p-1.5 rounded-lg bg-white text-[#4A5D52] hover:bg-slate-50 font-bold text-xs border border-slate-200 cursor-pointer"
      >
        <RotateCcw className="w-3.5 h-3.5" />
      </button>
    </div>
  );
};
