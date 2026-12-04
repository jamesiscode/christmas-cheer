import { MagicMode, SongAudioMode, SongId, SongPlayRepeatCount } from '../types/presentation';

const NOTE_FREQS: Record<string, number> = {
  C3: 130.81, 'C#3': 138.59, D3: 146.83, 'D#3': 155.56, E3: 164.81, F3: 174.61,
  'F#3': 185.0, G3: 196.0, 'G#3': 207.65, A3: 220.0, 'A#3': 233.08, B3: 246.94,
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

interface ImprovedMelodyEvent {
  note: string;
  startBeat: number;
  durBeats: number;
}

interface ImprovedChordEvent {
  bass: string;
  chord: string[];
  startBeat: number;
  durBeats: number;
  pulse?: boolean;
}

interface ImprovedSongArrangement {
  beatSec: number;
  beatsPerBar: number;
  countInBeats: number;
  pickupBeats: number;
  passBeats: number;
  melody: ImprovedMelodyEvent[];
  chords: ImprovedChordEvent[];
  lineStartBeats: number[];
}

interface ActiveSongClock {
  startedPerfMs: number;
  startOffsetSec: number;
  totalSec: number;
}

class SoundEngine {
  private ctx: AudioContext | null = null;
  private activeOscillators: Set<AudioScheduledSourceNode> = new Set();
  private noiseBuffer: AudioBuffer | null = null;
  private scheduledTimers: number[] = [];
  private varietyIdx = 0;
  private activeSongClock: ActiveSongClock | null = null;

  public soundEnabled = true;
  public sfxEnabled = true;
  public musicEnabled = true;
  public songAudioMode: SongAudioMode = 'improved';

  private ensureContext(): AudioContext | null {
    if (typeof window === 'undefined') return null;
    try {
      if (!this.ctx || this.ctx.state === 'closed') {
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
    } catch {
      this.ctx = null;
      return null;
    }
  }

  public stopAllSongs() {
    this.activeSongClock = null;
    this.scheduledTimers.forEach((id) => window.clearTimeout(id));
    this.scheduledTimers = [];
    this.activeOscillators.forEach((node) => {
      try {
        node.stop();
        node.disconnect();
      } catch {
        // Ignore already stopped sources
      }
    });
    this.activeOscillators.clear();
  }

  public pauseSong(): number {
    if (!this.activeSongClock) {
      this.stopAllSongs();
      return 0;
    }
    const elapsedSec =
      this.activeSongClock.startOffsetSec +
      Math.max(0, (performance.now() - this.activeSongClock.startedPerfMs) / 1000);
    const clamped = Math.min(this.activeSongClock.totalSec, Math.max(0, elapsedSec));
    this.stopAllSongs();
    return clamped;
  }

  private getNoiseBuffer(ctx: AudioContext): AudioBuffer {
    if (this.noiseBuffer && this.noiseBuffer.sampleRate === ctx.sampleRate) {
      return this.noiseBuffer;
    }
    const len = Math.floor(ctx.sampleRate * 0.25);
    const buffer = ctx.createBuffer(1, len, ctx.sampleRate);
    const data = buffer.getChannelData(0);
    for (let i = 0; i < len; i++) {
      data[i] = Math.random() * 2 - 1;
    }
    this.noiseBuffer = buffer;
    return buffer;
  }

  private playWarmLeadNote(freq: number, startTime: number, duration: number, volume = 0.14) {
    const ctx = this.ctx;
    if (!ctx) return;

    // Warm primary flute/bell voice + gentle octave sparkle
    const osc1 = ctx.createOscillator();
    const osc2 = ctx.createOscillator();
    const filter = ctx.createBiquadFilter();
    const gain = ctx.createGain();

    osc1.type = 'triangle';
    osc1.frequency.setValueAtTime(freq, startTime);

    osc2.type = 'sine';
    osc2.frequency.setValueAtTime(freq * 2, startTime);

    filter.type = 'lowpass';
    filter.frequency.setValueAtTime(2800, startTime);

    const osc2Gain = ctx.createGain();
    osc2Gain.gain.setValueAtTime(0.24, startTime);
    osc2Gain.gain.exponentialRampToValueAtTime(0.04, startTime + Math.max(0.08, duration * 0.7));

    const dur = Math.max(0.07, duration);
    gain.gain.setValueAtTime(0.0001, startTime);
    gain.gain.linearRampToValueAtTime(volume, startTime + 0.018);
    gain.gain.setValueAtTime(volume * 0.85, startTime + Math.max(0.025, dur * 0.65));
    gain.gain.exponentialRampToValueAtTime(0.0001, startTime + dur);

    osc1.connect(filter);
    osc2.connect(osc2Gain);
    osc2Gain.connect(filter);
    filter.connect(gain);
    gain.connect(ctx.destination);

    this.activeOscillators.add(osc1);
    this.activeOscillators.add(osc2);

    osc1.onended = () => {
      this.activeOscillators.delete(osc1);
      osc1.disconnect();
      filter.disconnect();
      gain.disconnect();
    };
    osc2.onended = () => {
      this.activeOscillators.delete(osc2);
      osc2.disconnect();
      osc2Gain.disconnect();
    };

    osc1.start(startTime);
    osc2.start(startTime);
    osc1.stop(startTime + dur + 0.03);
    osc2.stop(startTime + dur + 0.03);
  }

  private playWarmChordNote(freq: number, startTime: number, duration: number, volume = 0.045) {
    const ctx = this.ctx;
    if (!ctx) return;

    const osc = ctx.createOscillator();
    const filter = ctx.createBiquadFilter();
    const gain = ctx.createGain();

    osc.type = 'triangle';
    osc.frequency.setValueAtTime(freq, startTime);

    filter.type = 'lowpass';
    filter.frequency.setValueAtTime(1250, startTime);

    const dur = Math.max(0.08, duration);
    gain.gain.setValueAtTime(0.0001, startTime);
    gain.gain.linearRampToValueAtTime(volume, startTime + 0.02);
    gain.gain.exponentialRampToValueAtTime(0.0001, startTime + dur);

    osc.connect(filter);
    filter.connect(gain);
    gain.connect(ctx.destination);

    this.activeOscillators.add(osc);
    osc.onended = () => {
      this.activeOscillators.delete(osc);
      osc.disconnect();
      filter.disconnect();
      gain.disconnect();
    };

    osc.start(startTime);
    osc.stop(startTime + dur + 0.03);
  }

  private playBassNote(freq: number, startTime: number, duration: number, volume = 0.11) {
    const ctx = this.ctx;
    if (!ctx) return;

    const osc = ctx.createOscillator();
    const gain = ctx.createGain();

    osc.type = 'sine';
    osc.frequency.setValueAtTime(freq, startTime);

    const dur = Math.max(0.1, duration);
    gain.gain.setValueAtTime(0.0001, startTime);
    gain.gain.linearRampToValueAtTime(volume, startTime + 0.015);
    gain.gain.exponentialRampToValueAtTime(0.0001, startTime + dur);

    osc.connect(gain);
    gain.connect(ctx.destination);

    this.activeOscillators.add(osc);
    osc.onended = () => {
      this.activeOscillators.delete(osc);
      osc.disconnect();
      gain.disconnect();
    };

    osc.start(startTime);
    osc.stop(startTime + dur + 0.03);
  }

  private playSoftKick(startTime: number, volume = 0.13) {
    const ctx = this.ctx;
    if (!ctx) return;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();

    osc.type = 'sine';
    osc.frequency.setValueAtTime(118, startTime);
    osc.frequency.exponentialRampToValueAtTime(48, startTime + 0.11);

    gain.gain.setValueAtTime(0.0001, startTime);
    gain.gain.linearRampToValueAtTime(volume, startTime + 0.006);
    gain.gain.exponentialRampToValueAtTime(0.0001, startTime + 0.14);

    osc.connect(gain);
    gain.connect(ctx.destination);

    this.activeOscillators.add(osc);
    osc.onended = () => {
      this.activeOscillators.delete(osc);
      osc.disconnect();
      gain.disconnect();
    };

    osc.start(startTime);
    osc.stop(startTime + 0.16);
  }

  private playSleighBell(startTime: number, accent = false) {
    const ctx = this.ctx;
    if (!ctx) return;

    const noise = ctx.createBufferSource();
    noise.buffer = this.getNoiseBuffer(ctx);
    const filter = ctx.createBiquadFilter();
    filter.type = 'bandpass';
    filter.frequency.setValueAtTime(accent ? 7600 : 6800, startTime);
    filter.Q.setValueAtTime(2.6, startTime);

    const gain = ctx.createGain();
    const dur = accent ? 0.12 : 0.075;
    const vol = accent ? 0.048 : 0.026;
    gain.gain.setValueAtTime(0.0001, startTime);
    gain.gain.linearRampToValueAtTime(vol, startTime + 0.006);
    gain.gain.exponentialRampToValueAtTime(0.0001, startTime + dur);

    noise.connect(filter);
    filter.connect(gain);
    gain.connect(ctx.destination);

    this.activeOscillators.add(noise);
    noise.onended = () => {
      this.activeOscillators.delete(noise);
      noise.disconnect();
      filter.disconnect();
      gain.disconnect();
    };

    noise.start(startTime);
    noise.stop(startTime + dur + 0.02);

    if (accent) {
      // Subtle metallic jingle ping
      const ping = ctx.createOscillator();
      const pingGain = ctx.createGain();
      ping.type = 'sine';
      ping.frequency.setValueAtTime(3136, startTime);
      pingGain.gain.setValueAtTime(0.0001, startTime);
      pingGain.gain.linearRampToValueAtTime(0.015, startTime + 0.005);
      pingGain.gain.exponentialRampToValueAtTime(0.0001, startTime + 0.09);
      ping.connect(pingGain);
      pingGain.connect(ctx.destination);
      this.activeOscillators.add(ping);
      ping.onended = () => {
        this.activeOscillators.delete(ping);
        ping.disconnect();
        pingGain.disconnect();
      };
      ping.start(startTime);
      ping.stop(startTime + 0.11);
    }
  }

  private playCountInTick(startTime: number, accented: boolean) {
    const ctx = this.ctx;
    if (!ctx) return;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(accented ? 1046.5 : 783.99, startTime);
    osc.frequency.exponentialRampToValueAtTime(accented ? 660 : 520, startTime + 0.045);

    gain.gain.setValueAtTime(0.0001, startTime);
    gain.gain.linearRampToValueAtTime(accented ? 0.15 : 0.1, startTime + 0.005);
    gain.gain.exponentialRampToValueAtTime(0.0001, startTime + 0.075);

    osc.connect(gain);
    gain.connect(ctx.destination);

    this.activeOscillators.add(osc);
    osc.onended = () => {
      this.activeOscillators.delete(osc);
      osc.disconnect();
      gain.disconnect();
    };

    osc.start(startTime);
    osc.stop(startTime + 0.09);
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

  private getImprovedSongArrangement(songId: SongId): ImprovedSongArrangement {
    if (songId === 'jingle') {
      // 4/4 time, 115 BPM (beat = 0.52s)
      return {
        beatSec: 0.52,
        beatsPerBar: 4,
        countInBeats: 4,
        pickupBeats: 0,
        passBeats: 16,
        lineStartBeats: [0, 2, 4, 8, 12],
        melody: [
          // Line 1: Jingle bells,
          { note: 'E5', startBeat: 0, durBeats: 0.44 },
          { note: 'E5', startBeat: 0.5, durBeats: 0.44 },
          { note: 'E5', startBeat: 1.0, durBeats: 0.9 },
          // Line 2: Jingle bells,
          { note: 'E5', startBeat: 2.0, durBeats: 0.44 },
          { note: 'E5', startBeat: 2.5, durBeats: 0.44 },
          { note: 'E5', startBeat: 3.0, durBeats: 0.9 },
          // Line 3: Jingle all the way!
          { note: 'E5', startBeat: 4.0, durBeats: 0.44 },
          { note: 'G5', startBeat: 4.5, durBeats: 0.44 },
          { note: 'C5', startBeat: 5.0, durBeats: 0.68 },
          { note: 'D5', startBeat: 5.75, durBeats: 0.24 },
          { note: 'E5', startBeat: 6.0, durBeats: 1.8 },
          // Line 4: Oh, what fun it is to ride,
          { note: 'F5', startBeat: 8.0, durBeats: 0.44 },
          { note: 'F5', startBeat: 8.5, durBeats: 0.44 },
          { note: 'F5', startBeat: 9.0, durBeats: 0.68 },
          { note: 'F5', startBeat: 9.75, durBeats: 0.24 },
          { note: 'F5', startBeat: 10.0, durBeats: 0.44 },
          { note: 'E5', startBeat: 10.5, durBeats: 0.44 },
          { note: 'E5', startBeat: 11.0, durBeats: 0.44 },
          { note: 'E5', startBeat: 11.5, durBeats: 0.24 },
          { note: 'E5', startBeat: 11.75, durBeats: 0.24 },
          // Line 5: In a one-horse open sleigh - HEY!
          { note: 'E5', startBeat: 12.0, durBeats: 0.44 },
          { note: 'D5', startBeat: 12.5, durBeats: 0.44 },
          { note: 'D5', startBeat: 13.0, durBeats: 0.44 },
          { note: 'E5', startBeat: 13.5, durBeats: 0.44 },
          { note: 'D5', startBeat: 14.0, durBeats: 0.9 },
          { note: 'G5', startBeat: 15.0, durBeats: 0.95 },
        ],
        chords: [
          { bass: 'C3', chord: ['C4', 'E4', 'G4'], startBeat: 0, durBeats: 4 },
          { bass: 'C3', chord: ['C4', 'E4', 'G4'], startBeat: 4, durBeats: 2 },
          { bass: 'G3', chord: ['B3', 'D4', 'G4'], startBeat: 6, durBeats: 1 },
          { bass: 'C3', chord: ['C4', 'E4', 'G4'], startBeat: 7, durBeats: 1 },
          { bass: 'F3', chord: ['C4', 'F4', 'A4'], startBeat: 8, durBeats: 2 },
          { bass: 'C3', chord: ['C4', 'E4', 'G4'], startBeat: 10, durBeats: 2 },
          { bass: 'D3', chord: ['D4', 'F#4', 'A4'], startBeat: 12, durBeats: 2 },
          { bass: 'G3', chord: ['B3', 'D4', 'G4'], startBeat: 14, durBeats: 2 },
        ],
      };
    }

    if (songId === 'rudolph') {
      // 4/4 time, ~136 BPM (beat = 0.44s), classic 8-bar chorus (2 bars per lyric line)
      return {
        beatSec: 0.44,
        beatsPerBar: 4,
        countInBeats: 4,
        pickupBeats: 0,
        passBeats: 32,
        lineStartBeats: [0, 8, 16, 24],
        melody: [
          // Line 1 (Bars 1-2): Ru-dolph the Red-Nosed Rein-deer,
          { note: 'G4', startBeat: 0, durBeats: 0.42 },
          { note: 'A4', startBeat: 0.5, durBeats: 0.9 },
          { note: 'G4', startBeat: 1.5, durBeats: 0.42 },
          { note: 'E4', startBeat: 2.0, durBeats: 0.9 },
          { note: 'C5', startBeat: 3.0, durBeats: 0.9 },
          { note: 'A4', startBeat: 4.0, durBeats: 0.9 },
          { note: 'G4', startBeat: 5.0, durBeats: 2.6 },
          // Line 2 (Bars 3-4): Had a ver-y shi-ny nose!
          { note: 'G4', startBeat: 8.0, durBeats: 0.42 },
          { note: 'A4', startBeat: 8.5, durBeats: 0.42 },
          { note: 'G4', startBeat: 9.0, durBeats: 0.42 },
          { note: 'A4', startBeat: 9.5, durBeats: 0.42 },
          { note: 'G4', startBeat: 10.0, durBeats: 0.9 },
          { note: 'C5', startBeat: 11.0, durBeats: 0.9 },
          { note: 'B4', startBeat: 12.0, durBeats: 3.2 },
          // Line 3 (Bars 5-6): And if you ev-er saw it,
          { note: 'F4', startBeat: 16.0, durBeats: 0.42 },
          { note: 'G4', startBeat: 16.5, durBeats: 0.9 },
          { note: 'F4', startBeat: 17.5, durBeats: 0.42 },
          { note: 'D4', startBeat: 18.0, durBeats: 0.9 },
          { note: 'B4', startBeat: 19.0, durBeats: 0.9 },
          { note: 'A4', startBeat: 20.0, durBeats: 0.9 },
          { note: 'G4', startBeat: 21.0, durBeats: 2.6 },
          // Line 4 (Bars 7-8): You would e-ven say it GLOWS!
          { note: 'G4', startBeat: 24.0, durBeats: 0.42 },
          { note: 'A4', startBeat: 24.5, durBeats: 0.42 },
          { note: 'G4', startBeat: 25.0, durBeats: 0.42 },
          { note: 'A4', startBeat: 25.5, durBeats: 0.42 },
          { note: 'G4', startBeat: 26.0, durBeats: 0.9 },
          { note: 'A4', startBeat: 27.0, durBeats: 0.9 },
          { note: 'E4', startBeat: 28.0, durBeats: 3.2 },
        ],
        chords: [
          { bass: 'C3', chord: ['G3', 'C4', 'E4'], startBeat: 0, durBeats: 4 },
          { bass: 'G3', chord: ['G3', 'C4', 'E4'], startBeat: 4, durBeats: 4 },
          { bass: 'C3', chord: ['G3', 'C4', 'E4'], startBeat: 8, durBeats: 4 },
          { bass: 'G3', chord: ['G3', 'B3', 'D4'], startBeat: 12, durBeats: 4 },
          { bass: 'G3', chord: ['G3', 'B3', 'F4'], startBeat: 16, durBeats: 4 },
          { bass: 'D3', chord: ['G3', 'B3', 'F4'], startBeat: 20, durBeats: 4 },
          { bass: 'G3', chord: ['G3', 'B3', 'D4'], startBeat: 24, durBeats: 4 },
          { bass: 'C3', chord: ['G3', 'C4', 'E4'], startBeat: 28, durBeats: 4 },
        ],
      };
    }

    // We Wish You a Merry Christmas (3/4 waltz, ~136 BPM -> beat = 0.44s, 24 beats per cycle)
    return {
      beatSec: 0.44,
      beatsPerBar: 3,
      countInBeats: 3,
      pickupBeats: 1,
      passBeats: 24,
      lineStartBeats: [0, 6, 11.5, 17],
      melody: [
        // Line 1: We wish you a Merry Christmas,
        { note: 'D4', startBeat: 0, durBeats: 0.92 },
        { note: 'G4', startBeat: 1, durBeats: 0.92 },
        { note: 'G4', startBeat: 2, durBeats: 0.45 },
        { note: 'A4', startBeat: 2.5, durBeats: 0.45 },
        { note: 'G4', startBeat: 3, durBeats: 0.45 },
        { note: 'F#4', startBeat: 3.5, durBeats: 0.45 },
        { note: 'E4', startBeat: 4, durBeats: 0.92 },
        { note: 'E4', startBeat: 5, durBeats: 0.92 },
        // Line 2: We wish you a Merry Christmas,
        { note: 'E4', startBeat: 6, durBeats: 0.92 },
        { note: 'A4', startBeat: 7, durBeats: 0.92 },
        { note: 'A4', startBeat: 8, durBeats: 0.45 },
        { note: 'B4', startBeat: 8.5, durBeats: 0.45 },
        { note: 'A4', startBeat: 9, durBeats: 0.45 },
        { note: 'G4', startBeat: 9.5, durBeats: 0.45 },
        { note: 'F#4', startBeat: 10, durBeats: 0.92 },
        { note: 'D4', startBeat: 11, durBeats: 0.92 },
        // Line 3: We wish you a Merry Christmas,
        { note: 'D4', startBeat: 12, durBeats: 0.92 },
        { note: 'B4', startBeat: 13, durBeats: 0.92 },
        { note: 'B4', startBeat: 14, durBeats: 0.45 },
        { note: 'C5', startBeat: 14.5, durBeats: 0.45 },
        { note: 'B4', startBeat: 15, durBeats: 0.45 },
        { note: 'A4', startBeat: 15.5, durBeats: 0.45 },
        { note: 'G4', startBeat: 16, durBeats: 0.92 },
        { note: 'E4', startBeat: 17, durBeats: 0.92 },
        // Line 4: And a Happy New Year!
        { note: 'D4', startBeat: 18, durBeats: 0.45 },
        { note: 'D4', startBeat: 18.5, durBeats: 0.45 },
        { note: 'E4', startBeat: 19, durBeats: 0.92 },
        { note: 'A4', startBeat: 20, durBeats: 0.92 },
        { note: 'F#4', startBeat: 21, durBeats: 0.92 },
        { note: 'G4', startBeat: 22, durBeats: 1.8 },
      ],
      chords: [
        { bass: 'G3', chord: ['G3', 'B3', 'D4'], startBeat: 1, durBeats: 3 },
        { bass: 'C3', chord: ['C4', 'E4', 'G4'], startBeat: 4, durBeats: 3 },
        { bass: 'A3', chord: ['A3', 'C4', 'E4'], startBeat: 7, durBeats: 3 },
        { bass: 'D3', chord: ['D4', 'F#4', 'A4'], startBeat: 10, durBeats: 3 },
        { bass: 'B3', chord: ['B3', 'D#4', 'F#4'], startBeat: 13, durBeats: 3 },
        { bass: 'E3', chord: ['E4', 'G4', 'B4'], startBeat: 16, durBeats: 3 },
        { bass: 'C3', chord: ['C4', 'E4', 'G4'], startBeat: 19, durBeats: 1 },
        { bass: 'A3', chord: ['A3', 'C4', 'E4'], startBeat: 20, durBeats: 1 },
        { bass: 'D3', chord: ['D4', 'F#4', 'A4'], startBeat: 21, durBeats: 1 },
        { bass: 'G3', chord: ['G3', 'B3', 'D4'], startBeat: 22, durBeats: 2 },
      ],
    };
  }

  private scheduleUiCues(
    cues: Array<{ timeSec: number; line: number | null; pass: number | null }>,
    offsetSec: number,
    totalSec: number,
    onProgress: (lineIdx: number | null, passNum: number | null) => void,
  ) {
    let initialCue: { line: number | null; pass: number | null } = { line: 1, pass: 1 };
    for (const cue of cues) {
      if (cue.timeSec <= offsetSec + 0.015) {
        initialCue = { line: cue.line, pass: cue.pass };
      } else {
        break;
      }
    }
    onProgress(initialCue.line, initialCue.pass);

    for (const cue of cues) {
      if (cue.timeSec > offsetSec + 0.015) {
        const delayMs = Math.max(10, Math.round((cue.timeSec - offsetSec) * 1000) + 45);
        const id = window.setTimeout(() => {
          onProgress(cue.line, cue.pass);
        }, delayMs);
        this.scheduledTimers.push(id);
      }
    }

    const endDelayMs = Math.max(20, Math.round((totalSec - offsetSec) * 1000) + 45);
    const endId = window.setTimeout(() => {
      this.activeSongClock = null;
      onProgress(null, null);
    }, endDelayMs);
    this.scheduledTimers.push(endId);
  }

  private playImprovedSong(
    songId: SongId,
    repeatCount: SongPlayRepeatCount,
    startOffsetSec: number,
    onProgress: (lineIdx: number | null, passNum: number | null) => void,
  ): boolean {
    const ctx = this.ensureContext();
    if (!ctx) return false;

    const arr = this.getImprovedSongArrangement(songId);
    const {
      beatSec,
      beatsPerBar,
      countInBeats,
      pickupBeats,
      passBeats,
      melody,
      chords,
      lineStartBeats,
    } = arr;

    const totalPasses = repeatCount + 1;
    const scheduleBaseTime = ctx.currentTime + 0.05;
    const melodyOffsetSec = countInBeats * beatSec;
    const totalSongBeats = totalPasses * passBeats;
    const endTailBeats = songId === 'jingle' ? 1.2 : 0.9;
    const totalSec = melodyOffsetSec + (totalSongBeats + endTailBeats) * beatSec;
    const offsetSec = Math.max(0, Math.min(totalSec - 0.05, startOffsetSec));

    const toCtxTime = (songSec: number) => scheduleBaseTime + (songSec - offsetSec);

    // 1. Initial count-in clicks ONLY before Pass 1 (no count-in on repeats)
    for (let b = 0; b < countInBeats; b++) {
      const tSec = b * beatSec;
      if (tSec >= offsetSec - 0.02) {
        const ctxTime = Math.max(ctx.currentTime + 0.005, toCtxTime(tSec));
        this.playCountInTick(ctxTime, b === 0);
        this.playSleighBell(ctxTime, b === 0);
      }
    }

    // 2. Steady rhythm section across all passes seamlessly
    for (let b = 0; b < totalSongBeats; b++) {
      const tSec = melodyOffsetSec + b * beatSec;
      if (tSec < offsetSec - 0.02) continue;
      const ctxTime = Math.max(ctx.currentTime + 0.005, toCtxTime(tSec));

      if (beatsPerBar === 4) {
        const barBeat = b % 4;
        if (barBeat === 0 || barBeat === 2) {
          this.playSoftKick(ctxTime, barBeat === 0 ? 0.14 : 0.09);
        }
        this.playSleighBell(ctxTime, barBeat === 0 || barBeat === 2);
        const halfBeatSec = tSec + beatSec * 0.5;
        if (halfBeatSec >= offsetSec - 0.02) {
          this.playSleighBell(Math.max(ctx.currentTime + 0.005, toCtxTime(halfBeatSec)), false);
        }
      } else {
        // 3/4 waltz pulse aligned to bar downbeats after pickup
        if (b >= pickupBeats) {
          const barBeat = (b - pickupBeats) % 3;
          if (barBeat === 0) {
            this.playSoftKick(ctxTime, 0.13);
          }
          this.playSleighBell(ctxTime, barBeat === 0);
        } else {
          this.playSleighBell(ctxTime, false);
        }
      }
    }

    // Final ending tonic hit for Jingle Bells so last "HEY!" resolves warmly
    if (songId === 'jingle') {
      const finalHitSec = melodyOffsetSec + totalSongBeats * beatSec;
      if (finalHitSec >= offsetSec - 0.02) {
        const ctxTime = Math.max(ctx.currentTime + 0.005, toCtxTime(finalHitSec));
        this.playSoftKick(ctxTime, 0.13);
        this.playSleighBell(ctxTime, true);
        ['C4', 'E4', 'G4'].forEach((n) => {
          const f = NOTE_FREQS[n];
          if (f) this.playWarmChordNote(f, ctxTime, beatSec * 1.1, 0.042);
        });
        if (NOTE_FREQS.C3) this.playBassNote(NOTE_FREQS.C3, ctxTime, beatSec * 1.1, 0.11);
      }
    }

    // 3. Chords, bass, melody, and lyric cues for each pass
    const cues: Array<{ timeSec: number; line: number | null; pass: number | null }> = [
      { timeSec: 0, line: 0, pass: 1 },
    ];

    for (let passIdx = 0; passIdx < totalPasses; passIdx++) {
      const passStartSec = melodyOffsetSec + passIdx * passBeats * beatSec;

      chords.forEach(({ bass, chord, startBeat, durBeats }) => {
        const chordStartSec = passStartSec + startBeat * beatSec;
        const dur = durBeats * beatSec;
        const bassFreq = NOTE_FREQS[bass];
        if (bassFreq && chordStartSec >= offsetSec - 0.02) {
          this.playBassNote(
            bassFreq,
            Math.max(ctx.currentTime + 0.005, toCtxTime(chordStartSec)),
            Math.min(dur, beatSec * 2),
            0.11,
          );
        }
        const steps = Math.max(1, Math.round(durBeats));
        for (let s = 0; s < steps; s++) {
          const stepSec = chordStartSec + s * beatSec;
          if (stepSec < offsetSec - 0.02) continue;
          const stepDur = Math.min(beatSec * 0.9, dur - s * beatSec);
          if (stepDur <= 0.05) continue;
          const vol = s === 0 ? 0.044 : 0.03;
          const ctxTime = Math.max(ctx.currentTime + 0.005, toCtxTime(stepSec));
          chord.forEach((n) => {
            const f = NOTE_FREQS[n];
            if (f) this.playWarmChordNote(f, ctxTime, stepDur, vol);
          });
        }
      });

      melody.forEach(({ note, startBeat, durBeats }, noteIdx) => {
        const f = NOTE_FREQS[note];
        if (!f) return;
        const noteSec = passStartSec + startBeat * beatSec;
        if (noteSec < offsetSec - 0.02) return;
        const isVeryLastNote = passIdx === totalPasses - 1 && noteIdx === melody.length - 1;
        const effectiveDur = isVeryLastNote && songId === 'jingle' ? 1.4 : durBeats;
        this.playWarmLeadNote(
          f,
          Math.max(ctx.currentTime + 0.005, toCtxTime(noteSec)),
          effectiveDur * beatSec,
          0.15,
        );
      });

      lineStartBeats.forEach((beat, idx) => {
        cues.push({
          timeSec: passStartSec + beat * beatSec,
          line: idx + 1,
          pass: passIdx + 1,
        });
      });
    }

    this.activeSongClock = {
      startedPerfMs: performance.now(),
      startOffsetSec: offsetSec,
      totalSec,
    };

    this.scheduleUiCues(cues, offsetSec, totalSec, onProgress);
    return true;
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
      timings: [0, 2280, 4580, 6880],
      totalMs: 9950,
    };
  }

  private playClassicBrowserSong(
    songId: SongId,
    repeatCount: SongPlayRepeatCount,
    startOffsetSec: number,
    onProgress: (lineIdx: number | null, passNum: number | null) => void,
  ): boolean {
    const ctx = this.ensureContext();
    if (!ctx) return false;

    const { notes, timings, totalMs } = this.getSongConfig(songId);
    const totalPasses = repeatCount + 1;
    const passSec = totalMs / 1000;
    const totalSec = totalPasses * passSec;
    const offsetSec = Math.max(0, Math.min(totalSec - 0.05, startOffsetSec));
    const scheduleBaseTime = ctx.currentTime + 0.05;

    const cues: Array<{ timeSec: number; line: number | null; pass: number | null }> = [];

    for (let passIdx = 0; passIdx < totalPasses; passIdx++) {
      const passStartSec = passIdx * passSec;
      let noteOffset = 0.02;
      notes.forEach(([noteSpec, durKey, step]) => {
        const dur = DUR_SEC[durKey] ?? 0.24;
        const noteSec = passStartSec + noteOffset;
        if (noteSpec && noteSec >= offsetSec - 0.02) {
          const specs = Array.isArray(noteSpec) ? noteSpec : [noteSpec];
          const ctxTime = Math.max(ctx.currentTime + 0.005, scheduleBaseTime + (noteSec - offsetSec));
          specs.forEach((n) => {
            const f = NOTE_FREQS[n];
            if (f) this.playTone(f, ctxTime, dur, 0.16, 'triangle');
          });
        }
        noteOffset += step || 0.28;
      });

      timings.forEach((ms, idx) => {
        cues.push({
          timeSec: passStartSec + ms / 1000,
          line: idx + 1,
          pass: passIdx + 1,
        });
      });
    }

    this.activeSongClock = {
      startedPerfMs: performance.now(),
      startOffsetSec: offsetSec,
      totalSec,
    };

    this.scheduleUiCues(cues, offsetSec, totalSec, onProgress);
    return true;
  }

  public playSong(
    songId: SongId,
    onProgress: (lineIdx: number | null, passNum: number | null) => void,
    options?: {
      mode?: SongAudioMode;
      repeatCount?: SongPlayRepeatCount;
      startOffsetSec?: number;
    },
  ): boolean {
    this.stopAllSongs();
    if (!this.soundEnabled || !this.musicEnabled) {
      return false;
    }

    const mode = options?.mode ?? this.songAudioMode;
    const repeatCount = options?.repeatCount ?? 1;
    const startOffsetSec = options?.startOffsetSec ?? 0;

    if (mode === 'improved' || mode === 'karaoke') {
      return this.playImprovedSong(songId, repeatCount, startOffsetSec, onProgress);
    }

    return this.playClassicBrowserSong(songId, repeatCount, startOffsetSec, onProgress);
  }
}

export const SoundFX = new SoundEngine();
