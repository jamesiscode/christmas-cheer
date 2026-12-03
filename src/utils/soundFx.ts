import { MagicMode, SongId } from '../types/presentation';

const NOTE_FREQS: Record<string, number> = {
  C4: 261.63, 'C#4': 277.18, D4: 293.66, 'D#4': 311.13, E4: 329.63, F4: 349.23,
  'F#4': 369.99, G4: 392.0, 'G#4': 415.3, A4: 440.0, 'A#4': 466.16, B4: 493.88,
  C5: 523.25, 'C#5': 554.37, D5: 587.33, 'D#5': 622.25, E5: 659.25, F5: 698.46,
  'F#5': 739.99, G5: 783.99, 'G#5': 830.61, A5: 880.0, 'A#5': 932.33, B5: 987.77,
  C6: 1046.5, D6: 1174.66, 'D#6': 1244.51, E6: 1318.51, F6: 1396.91, 'F#6': 1479.98,
  G6: 1567.98, A6: 1760.0, B6: 1975.53,
};

const DUR_SEC: Record<string, number> = {
  '32n': 0.06,
  '16n': 0.12,
  '8n': 0.22,
  '4n': 0.42,
  '2n': 0.78,
};

type NoteEntry = [string | string[] | null, string, number];

class SoundEngine {
  private ctx: AudioContext | null = null;
  private activeOscillators: Set<OscillatorNode> = new Set();
  private scheduledTimers: number[] = [];
  private varietyIdx = 0;

  public soundEnabled = true;
  public sfxEnabled = true;
  public musicEnabled = true;

  private ensureContext(): AudioContext | null {
    if (typeof window === 'undefined') return null;
    if (!this.ctx) {
      const AudioCtx =
        window.AudioContext ||
        (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
      if (!AudioCtx) return null;
      this.ctx = new AudioCtx();
    }
    if (this.ctx.state === 'suspended') {
      this.ctx.resume().catch(() => {});
    }
    return this.ctx;
  }

  public stopAllSongs() {
    this.scheduledTimers.forEach((id) => window.clearTimeout(id));
    this.scheduledTimers = [];
    this.activeOscillators.forEach((osc) => {
      try {
        osc.stop();
        osc.disconnect();
      } catch {
        // Ignore already stopped oscillators
      }
    });
    this.activeOscillators.clear();
  }

  private playTone(
    freq: number,
    startTime: number,
    duration: number,
    volume = 0.16,
    wave: OscillatorType = 'triangle',
    endFreq?: number,
  ) {
    const ctx = this.ctx;
    if (!ctx) return;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();

    osc.type = wave;
    osc.frequency.setValueAtTime(freq, startTime);
    if (endFreq && endFreq > 0) {
      osc.frequency.exponentialRampToValueAtTime(endFreq, startTime + Math.max(0.04, duration));
    }

    gain.gain.setValueAtTime(0.0001, startTime);
    gain.gain.linearRampToValueAtTime(volume, startTime + 0.015);
    gain.gain.exponentialRampToValueAtTime(0.0001, startTime + Math.max(0.05, duration));

    osc.connect(gain);
    gain.connect(ctx.destination);

    this.activeOscillators.add(osc);
    osc.onended = () => {
      this.activeOscillators.delete(osc);
      osc.disconnect();
      gain.disconnect();
    };

    osc.start(startTime);
    osc.stop(startTime + Math.max(0.07, duration) + 0.03);
  }

  private playSequence(
    sequence: NoteEntry[],
    trackSong = false,
    volume = 0.15,
    wave: OscillatorType = 'triangle',
  ) {
    if (!this.soundEnabled) return;
    const ctx = this.ensureContext();
    if (!ctx) return;

    let offset = 0.02;
    sequence.forEach(([noteSpec, durKey, step]) => {
      const dur = DUR_SEC[durKey] ?? 0.24;
      if (noteSpec) {
        const notes = Array.isArray(noteSpec) ? noteSpec : [noteSpec];
        notes.forEach((n) => {
          const f = NOTE_FREQS[n];
          if (f) {
            if (trackSong) {
              const timerId = window.setTimeout(() => {
                if (this.soundEnabled && this.musicEnabled && this.ctx) {
                  this.playTone(f, this.ctx.currentTime + 0.01, dur, volume, wave);
                }
              }, Math.max(0, offset * 1000));
              this.scheduledTimers.push(timerId);
            } else {
              this.playTone(f, ctx.currentTime + offset, dur, volume, wave);
            }
          }
        });
      }
      offset += step || 0.28;
    });
  }

  public playClick() {
    if (!this.soundEnabled || !this.sfxEnabled) return;
    const ctx = this.ensureContext();
    if (!ctx) return;
    this.playTone(680, ctx.currentTime + 0.01, 0.06, 0.11, 'sine', 420);
  }

  public playSuccess() {
    if (!this.soundEnabled || !this.sfxEnabled) return;
    this.playSequence(
      [
        ['C5', '16n', 0.09],
        ['E5', '16n', 0.09],
        ['G5', '8n', 0.11],
        ['C6', '4n', 0.24],
      ],
      false,
      0.15,
      'triangle',
    );
  }

  public playSlideTransition(slideIdx = 0) {
    if (!this.soundEnabled || !this.sfxEnabled) return;
    const ctx = this.ensureContext();
    if (!ctx) return;
    const pattern = (slideIdx * 3 + this.varietyIdx++) % 12;

    switch (pattern) {
      case 0:
        // Sleigh-bell shimmer
        this.playSequence(
          [['E6', '32n', 0.055], ['G6', '32n', 0.055], ['B6', '8n', 0.14]],
          false,
          0.09,
          'sine',
        );
        break;
      case 1:
        // Playful marimba hop
        this.playSequence(
          [['G4', '16n', 0.075], ['C5', '16n', 0.075], ['E5', '8n', 0.15]],
          false,
          0.13,
          'sine',
        );
        break;
      case 2:
        // Harp cascade
        this.playSequence(
          [['C5', '32n', 0.04], ['D5', '32n', 0.04], ['E5', '32n', 0.04], ['G5', '16n', 0.07], ['C6', '8n', 0.16]],
          false,
          0.11,
          'triangle',
        );
        break;
      case 3:
        // Cheerful winter bell ding-dong
        this.playSequence(
          [['D5', '8n', 0.1], ['G5', '8n', 0.11], ['B5', '4n', 0.18]],
          false,
          0.11,
          'sine',
        );
        break;
      case 4:
        // Gentle whoosh-pop + chime
        this.playTone(320, ctx.currentTime + 0.01, 0.12, 0.08, 'sine', 640);
        this.playTone(987.77, ctx.currentTime + 0.1, 0.18, 0.09, 'sine');
        break;
      case 5:
        // Storybook glockenspiel bounce
        this.playSequence(
          [['A5', '16n', 0.08], ['E5', '16n', 0.08], ['C6', '8n', 0.16]],
          false,
          0.11,
          'sine',
        );
        break;
      case 6:
        // Twinkly music box triad
        this.playSequence(
          [['F5', '16n', 0.07], ['A5', '16n', 0.07], ['C6', '16n', 0.07], ['F6', '8n', 0.16]],
          false,
          0.09,
          'sine',
        );
        break;
      case 7:
        // Cheerful whistle slide up + sparkle
        this.playTone(440, ctx.currentTime + 0.01, 0.13, 0.09, 'sine', 880);
        this.playTone(1318.51, ctx.currentTime + 0.12, 0.14, 0.08, 'triangle');
        break;
      case 8:
        // Snowy wind-chime flutter
        this.playSequence(
          [['B5', '32n', 0.05], ['E6', '32n', 0.05], ['F#6', '32n', 0.05], ['B6', '16n', 0.14]],
          false,
          0.08,
          'sine',
        );
        break;
      case 9:
        // Warm pizzicato skip
        this.playSequence(
          [['C5', '32n', 0.07], ['G5', '32n', 0.07], ['E5', '32n', 0.07], ['C6', '16n', 0.14]],
          false,
          0.12,
          'triangle',
        );
        break;
      case 10:
        // Cozy chalet bell chord
        this.playSequence(
          [['D5', '16n', 0.08], ['F#5', '16n', 0.08], [['A5', 'D6'], '8n', 0.18]],
          false,
          0.11,
          'sine',
        );
        break;
      default:
        // Quick elf tiptoe step
        this.playSequence(
          [['E5', '32n', 0.06], ['F#5', '32n', 0.06], ['G#5', '32n', 0.06], ['B5', '8n', 0.16]],
          false,
          0.1,
          'triangle',
        );
        break;
    }
  }

  public playVariety() {
    this.playSlideTransition(this.varietyIdx);
  }

  public playSpinTick(stepIdx: number) {
    if (!this.soundEnabled || !this.sfxEnabled) return;
    const ctx = this.ensureContext();
    if (!ctx) return;
    const base = 440 + (stepIdx % 5) * 55;
    this.playTone(base, ctx.currentTime + 0.005, 0.055, 0.12, 'triangle', base * 0.72);
    this.playTone(base * 2, ctx.currentTime + 0.01, 0.04, 0.06, 'sine');
  }

  public playSpinLand() {
    if (!this.soundEnabled || !this.sfxEnabled) return;
    this.playSequence(
      [
        ['G5', '16n', 0.07],
        ['B5', '16n', 0.07],
        ['D6', '16n', 0.08],
        [['C5', 'E5', 'G5', 'C6'], '4n', 0.28],
      ],
      false,
      0.14,
      'triangle',
    );
  }

  public playClueReveal(step: number) {
    if (!this.soundEnabled || !this.sfxEnabled) return;
    const clues: NoteEntry[][] = [
      [['C5', '16n', 0.08], ['D#5', '16n', 0.08], ['G5', '8n', 0.18]],
      [['D5', '16n', 0.08], ['F5', '16n', 0.08], ['A5', '8n', 0.18]],
      [['E5', '16n', 0.08], ['G#5', '16n', 0.08], ['B5', '4n', 0.24]],
    ];
    this.playSequence(clues[(step - 1) % clues.length], false, 0.13, 'sine');
  }

  public playReindeerCount(num: number) {
    if (!this.soundEnabled || !this.sfxEnabled) return;
    const scale = ['C5', 'D5', 'E5', 'G5', 'C6'];
    const note = scale[Math.max(0, Math.min(4, num - 1))];
    this.playSequence(
      [[note, '8n', 0.11], ['G6', '16n', 0.12]],
      false,
      0.14,
      'sine',
    );
  }

  public playSantaHoHoHo() {
    if (!this.soundEnabled || !this.sfxEnabled) return;
    this.playSequence(
      [
        ['G4', '8n', 0.2],
        ['E4', '8n', 0.2],
        ['C4', '4n', 0.26],
        ['E6', '16n', 0.08],
        ['G6', '16n', 0.08],
        ['C6', '4n', 0.2],
      ],
      false,
      0.15,
      'triangle',
    );
  }

  public playTryAgain() {
    if (!this.soundEnabled || !this.sfxEnabled) return;
    const ctx = this.ensureContext();
    if (!ctx) return;
    this.playTone(340, ctx.currentTime + 0.01, 0.13, 0.12, 'sine', 260);
    this.playTone(250, ctx.currentTime + 0.15, 0.16, 0.12, 'sine', 210);
  }

  public playPipSparkle() {
    if (!this.soundEnabled || !this.sfxEnabled) return;
    this.playSequence(
      [
        ['G5', '16n', 0.075],
        ['B5', '16n', 0.075],
        ['D6', '16n', 0.08],
        ['G6', '4n', 0.25],
      ],
      false,
      0.13,
      'sine',
    );
  }

  public playFinalPipMagic() {
    if (!this.soundEnabled || !this.sfxEnabled) return;
    this.playSequence(
      [
        ['C5', '32n', 0.06],
        ['E5', '32n', 0.06],
        ['G5', '32n', 0.06],
        ['B5', '32n', 0.06],
        ['D6', '16n', 0.09],
        ['G6', '16n', 0.09],
        [['C5', 'G5', 'C6', 'E6'], '2n', 0.45],
      ],
      false,
      0.14,
      'sine',
    );
  }

  public playMagicBurst(mode: MagicMode = 'full') {
    if (!this.soundEnabled || !this.sfxEnabled) return;
    switch (mode) {
      case 'baubles':
        // Crystal ornament chimes
        this.playSequence(
          [
            ['E6', '16n', 0.08],
            ['C6', '16n', 0.08],
            ['G6', '8n', 0.11],
            [['C6', 'E6', 'G6'], '4n', 0.28],
          ],
          false,
          0.11,
          'sine',
        );
        break;
      case 'gingerbread':
        // Bouncy bakery jig
        this.playSequence(
          [
            ['C5', '16n', 0.08],
            ['E5', '16n', 0.08],
            ['G5', '16n', 0.08],
            ['E5', '16n', 0.08],
            ['A5', '16n', 0.09],
            ['C6', '4n', 0.24],
          ],
          false,
          0.14,
          'triangle',
        );
        break;
      case 'sleigh':
        // Galloping sleigh-bell gallop + upward flourish
        this.playSequence(
          [
            ['G5', '32n', 0.06],
            ['G5', '32n', 0.06],
            ['C6', '16n', 0.1],
            ['D6', '16n', 0.09],
            ['E6', '16n', 0.09],
            ['G6', '4n', 0.25],
          ],
          false,
          0.13,
          'sine',
        );
        break;
      case 'snowmen':
        // Frosty bright waltz bells
        this.playSequence(
          [
            ['F5', '8n', 0.11],
            ['A5', '16n', 0.08],
            ['C6', '16n', 0.08],
            [['F5', 'A5', 'F6'], '4n', 0.3],
          ],
          false,
          0.13,
          'sine',
        );
        break;
      case 'candycanes':
        // Crisp xylophone peppermint pop
        this.playSequence(
          [
            ['D5', '32n', 0.065],
            ['F#5', '32n', 0.065],
            ['A5', '16n', 0.08],
            ['D6', '16n', 0.09],
            ['A5', '16n', 0.08],
            ['D6', '4n', 0.25],
          ],
          false,
          0.14,
          'triangle',
        );
        break;
      case 'trees':
        // Warm shimmering evergreen harp chord
        this.playSequence(
          [
            ['C5', '32n', 0.055],
            ['G5', '32n', 0.055],
            ['B5', '32n', 0.055],
            ['D6', '16n', 0.08],
            [['G5', 'B5', 'G6'], '4n', 0.32],
          ],
          false,
          0.12,
          'sine',
        );
        break;
      case 'elves':
        // Playful elf sparkle cascade
        this.playSequence(
          [
            ['E5', '32n', 0.06],
            ['G#5', '32n', 0.06],
            ['B5', '32n', 0.06],
            ['E6', '16n', 0.09],
            ['D#6', '32n', 0.06],
            ['E6', '4n', 0.26],
          ],
          false,
          0.13,
          'sine',
        );
        break;
      case 'full':
      default:
        this.playFanfare();
        break;
    }
  }

  public playFanfare() {
    if (!this.soundEnabled || !this.sfxEnabled) return;
    this.playSequence([
      ['C5', '8n', 0.13],
      ['E5', '8n', 0.13],
      ['G5', '8n', 0.13],
      ['C6', '4n', 0.24],
      ['G5', '8n', 0.13],
      [['C5', 'E5', 'G5', 'C6'], '2n', 0.5],
    ]);
  }

  public getSongConfig(songId: SongId): { notes: NoteEntry[]; timings: number[]; totalMs: number } {
    if (songId === 'jingle') {
      return {
        notes: [
          ['E5', '8n', 0.28], ['E5', '8n', 0.28], ['E5', '4n', 0.56],
          ['E5', '8n', 0.28], ['E5', '8n', 0.28], ['E5', '4n', 0.56],
          ['E5', '8n', 0.28], ['G5', '8n', 0.28], ['C5', '8n', 0.32], ['D5', '8n', 0.24], ['E5', '2n', 0.9],
          ['F5', '8n', 0.28], ['F5', '8n', 0.28], ['F5', '8n', 0.28], ['F5', '8n', 0.28],
          ['F5', '8n', 0.28], ['E5', '8n', 0.28], ['E5', '8n', 0.28], ['E5', '8n', 0.28],
          ['E5', '8n', 0.28], ['D5', '8n', 0.28], ['D5', '8n', 0.28], ['E5', '8n', 0.28], ['D5', '4n', 0.52], ['G5', '4n', 0.6],
        ],
        timings: [0, 1120, 2240, 4260, 6500],
        totalMs: 9200,
      };
    }
    if (songId === 'rudolph') {
      return {
        notes: [
          ['G4', '8n', 0.26], ['A4', '8n', 0.34], ['G4', '8n', 0.22], ['E4', '4n', 0.46],
          ['C5', '4n', 0.46], ['A4', '4n', 0.46], ['G4', '2n', 0.85],
          ['G4', '8n', 0.24], ['A4', '8n', 0.24], ['G4', '8n', 0.24], ['A4', '8n', 0.24],
          ['G4', '4n', 0.46], ['C5', '4n', 0.46], ['B4', '2n', 0.9],
          ['F4', '8n', 0.26], ['G4', '8n', 0.34], ['F4', '8n', 0.22], ['D4', '4n', 0.46],
          ['B4', '4n', 0.46], ['A4', '4n', 0.46], ['G4', '2n', 0.85],
          ['G4', '8n', 0.24], ['A4', '8n', 0.24], ['G4', '8n', 0.24], ['A4', '8n', 0.24],
          ['G4', '4n', 0.46], ['A4', '4n', 0.46], ['E4', '2n', 0.9],
        ],
        timings: [0, 3050, 5830, 8880],
        totalMs: 11400,
      };
    }
    return {
      notes: [
        ['D4', '4n', 0.36],
        ['G4', '4n', 0.36], ['G4', '8n', 0.2], ['A4', '8n', 0.2], ['G4', '8n', 0.2], ['F#4', '8n', 0.2],
        ['E4', '4n', 0.38], ['E4', '4n', 0.38], ['E4', '4n', 0.38],
        ['A4', '4n', 0.36], ['A4', '8n', 0.2], ['B4', '8n', 0.2], ['A4', '8n', 0.2], ['G4', '8n', 0.2],
        ['F#4', '4n', 0.38], ['D4', '4n', 0.38], ['D4', '4n', 0.38],
        ['B4', '4n', 0.36], ['B4', '8n', 0.2], ['C5', '8n', 0.2], ['B4', '8n', 0.2], ['A4', '8n', 0.2],
        ['G4', '4n', 0.38], ['E4', '4n', 0.38], ['D4', '8n', 0.22], ['D4', '8n', 0.22],
        ['E4', '4n', 0.36], ['A4', '4n', 0.36], ['F#4', '4n', 0.36], ['G4', '2n', 0.75],
      ],
      timings: [0, 2100, 4200, 6200],
      totalMs: 8800,
    };
  }

  public playSong(songId: SongId, onLineChange: (lineIdx: number | null) => void): boolean {
    this.stopAllSongs();
    if (!this.soundEnabled || !this.musicEnabled) {
      return false;
    }
    const ctx = this.ensureContext();
    if (!ctx) return false;

    const { notes, timings, totalMs } = this.getSongConfig(songId);
    this.playSequence(notes, true, 0.16);

    timings.forEach((ms, idx) => {
      const id = window.setTimeout(() => {
        onLineChange(idx + 1);
      }, ms);
      this.scheduledTimers.push(id);
    });

    const endId = window.setTimeout(() => {
      onLineChange(null);
    }, totalMs);
    this.scheduledTimers.push(endId);

    return true;
  }
}

export const SoundFX = new SoundEngine();
