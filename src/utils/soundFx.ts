import { Soundfont } from 'smplr';
import { MagicMode, SongAudioMode, SongId, SongPlayRepeatCount } from '../types/presentation';

export const MIN_SONG_TEMPO = 0.7;
export const MAX_SONG_TEMPO = 1.3;
export const DEFAULT_SONG_VOLUME = 0.85;

export function clampSongTempo(tempo: number): number {
  if (!Number.isFinite(tempo)) return 1.0;
  return Math.round(Math.min(MAX_SONG_TEMPO, Math.max(MIN_SONG_TEMPO, tempo)) * 100) / 100;
}

export function clampSongVolume(volume: number): number {
  if (!Number.isFinite(volume)) return DEFAULT_SONG_VOLUME;
  return Math.round(Math.min(1, Math.max(0, volume)) * 100) / 100;
}

function shiftNoteOctave(note: string, deltaOctaves: number): string {
  const m = /^([A-G](?:#|b)?)(\d)$/.exec(note);
  if (!m) return note;
  const oct = Math.max(1, Math.min(7, Number(m[2]) + deltaOctaves));
  return `${m[1]}${oct}`;
}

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
  startBaseOffsetSec: number;
  baseTotalSec: number;
  tempo: number;
}

interface SoundfontBand {
  ctx: AudioContext;
  piano: Soundfont;
  celesta: Soundfont;
  strings: Soundfont;
  bass: Soundfont;
  masterGain: GainNode;
  reverbNode: ConvolverNode | null;
}

class SoundEngine {
  private ctx: AudioContext | null = null;
  private activeOscillators: Set<AudioScheduledSourceNode> = new Set();
  private noiseBuffer: AudioBuffer | null = null;
  private scheduledTimers: number[] = [];
  private varietyIdx = 0;
  private activeSongClock: ActiveSongClock | null = null;
  private playGeneration = 0;
  private sfBand: SoundfontBand | null = null;
  private sfLoadingPromise: Promise<SoundfontBand | null> | null = null;
  private songOutputGain: GainNode | null = null;
  private songOutputGainCtx: AudioContext | null = null;

  public soundEnabled = true;
  public sfxEnabled = true;
  public musicEnabled = true;
  public songAudioMode: SongAudioMode = 'soundfont';
  public songTempo = 0.95;
  public songVolume = DEFAULT_SONG_VOLUME;

  private ensureContext(): AudioContext | null {
    if (typeof window === 'undefined') return null;
    try {
      if (!this.ctx || this.ctx.state === 'closed') {
        const AudioCtx =
          window.AudioContext ||
          (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
        if (!AudioCtx) return null;
        this.ctx = new AudioCtx();
        this.songOutputGain = null;
        this.songOutputGainCtx = null;
        this.disposeSoundfontBand();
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

  private getSongDestination(ctx: AudioContext): AudioNode {
    if (!this.songOutputGain || this.songOutputGainCtx !== ctx) {
      const bus = ctx.createGain();
      bus.gain.setValueAtTime(this.songVolume, ctx.currentTime);
      bus.connect(ctx.destination);
      this.songOutputGain = bus;
      this.songOutputGainCtx = ctx;
    }
    return this.songOutputGain;
  }

  public setSongVolume(rawVolume: number) {
    const vol = clampSongVolume(rawVolume);
    this.songVolume = vol;
    if (this.songOutputGain && this.ctx && this.songOutputGainCtx === this.ctx) {
      try {
        this.songOutputGain.gain.setTargetAtTime(vol, this.ctx.currentTime, 0.02);
      } catch {
        this.songOutputGain.gain.setValueAtTime(vol, this.ctx.currentTime);
      }
    }
  }

  private disposeSoundfontBand() {
    if (this.sfBand) {
      try {
        this.sfBand.piano.dispose();
        this.sfBand.celesta.dispose();
        this.sfBand.strings.dispose();
        this.sfBand.bass.dispose();
        this.sfBand.masterGain.disconnect();
        this.sfBand.reverbNode?.disconnect();
      } catch {
        // Ignore cleanup errors
      }
      this.sfBand = null;
    }
    this.sfLoadingPromise = null;
  }

  private createWarmHallReverb(ctx: AudioContext): ConvolverNode | null {
    try {
      const sampleRate = ctx.sampleRate;
      const length = Math.floor(sampleRate * 1.35);
      const impulse = ctx.createBuffer(2, length, sampleRate);
      for (let ch = 0; ch < 2; ch++) {
        const data = impulse.getChannelData(ch);
        let prev = 0;
        for (let i = 0; i < length; i++) {
          const decay = Math.pow(1 - i / length, 2.8);
          const white = Math.random() * 2 - 1;
          // Gentle low-passed warm room tail
          prev = prev * 0.55 + white * 0.45;
          data[i] = prev * decay * 0.35;
        }
      }
      const convolver = ctx.createConvolver();
      convolver.buffer = impulse;
      return convolver;
    } catch {
      return null;
    }
  }

  private async ensureSoundfontBand(): Promise<SoundfontBand | null> {
    const ctx = this.ensureContext();
    if (!ctx) return null;

    if (this.sfBand && this.sfBand.ctx === ctx) {
      return this.sfBand;
    }
    if (this.sfLoadingPromise) {
      return this.sfLoadingPromise;
    }

    this.sfLoadingPromise = (async () => {
      try {
        const songDest = this.getSongDestination(ctx);
        const masterGain = ctx.createGain();
        masterGain.gain.setValueAtTime(0.95, ctx.currentTime);
        masterGain.connect(songDest);

        const reverbNode = this.createWarmHallReverb(ctx);
        if (reverbNode) {
          const wetGain = ctx.createGain();
          wetGain.gain.setValueAtTime(0.22, ctx.currentTime);
          reverbNode.connect(wetGain);
          wetGain.connect(songDest);
          masterGain.connect(reverbNode);
        }

        const offlineMap =
          typeof window !== 'undefined' ? window.__YCPS_OFFLINE_SOUNDFONTS__ : undefined;

        const offlineStorage = offlineMap
          ? {
              fetch: async (url: string) => {
                const payload =
                  offlineMap[url] ??
                  offlineMap[url.split('/').pop() || ''] ??
                  '';
                return {
                  status: payload ? 200 : 404,
                  arrayBuffer: async () => new TextEncoder().encode(payload).buffer,
                  json: async () => JSON.parse(payload),
                  text: async () => payload,
                };
              },
            }
          : undefined;

        const piano = new Soundfont(ctx, {
          instrumentUrl: '/soundfonts/acoustic_grand_piano-mp3.js',
          destination: masterGain,
          volume: 108,
          ...(offlineStorage ? { storage: offlineStorage } : {}),
        });
        const celesta = new Soundfont(ctx, {
          instrumentUrl: '/soundfonts/celesta-mp3.js',
          destination: masterGain,
          volume: 92,
          ...(offlineStorage ? { storage: offlineStorage } : {}),
        });
        const strings = new Soundfont(ctx, {
          instrumentUrl: '/soundfonts/string_ensemble_1-mp3.js',
          destination: masterGain,
          volume: 68,
          ...(offlineStorage ? { storage: offlineStorage } : {}),
        });
        const bass = new Soundfont(ctx, {
          instrumentUrl: '/soundfonts/acoustic_bass-mp3.js',
          destination: masterGain,
          volume: 104,
          ...(offlineStorage ? { storage: offlineStorage } : {}),
        });

        await Promise.all([piano.ready, celesta.ready, strings.ready, bass.ready]);

        const band: SoundfontBand = {
          ctx,
          piano,
          celesta,
          strings,
          bass,
          masterGain,
          reverbNode,
        };
        this.sfBand = band;
        return band;
      } catch (err) {
        console.warn('Soundfont band failed to load; falling back to Improved Browser Audio.', err);
        this.sfLoadingPromise = null;
        return null;
      }
    })();

    return this.sfLoadingPromise;
  }

  public isSoundfontReady(): boolean {
    return Boolean(this.sfBand && this.ctx && this.sfBand.ctx === this.ctx);
  }

  public preloadSoundfontBand(): Promise<boolean> {
    return this.ensureSoundfontBand().then((band) => Boolean(band));
  }

  public stopAllSongs() {
    this.playGeneration += 1;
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
    if (this.sfBand) {
      try {
        this.sfBand.piano.stop();
        this.sfBand.celesta.stop();
        this.sfBand.strings.stop();
        this.sfBand.bass.stop();
      } catch {
        // Ignore stop errors
      }
    }
  }

  public getCurrentBaseOffsetSec(): number {
    if (!this.activeSongClock) return 0;
    const realElapsedSec = Math.max(
      0,
      (performance.now() - this.activeSongClock.startedPerfMs) / 1000,
    );
    const baseElapsed =
      this.activeSongClock.startBaseOffsetSec + realElapsedSec * this.activeSongClock.tempo;
    return Math.min(this.activeSongClock.baseTotalSec, Math.max(0, baseElapsed));
  }

  public pauseSong(): number {
    if (!this.activeSongClock) {
      this.stopAllSongs();
      return 0;
    }
    const clamped = this.getCurrentBaseOffsetSec();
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
    gain.connect(this.getSongDestination(ctx));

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
    gain.connect(this.getSongDestination(ctx));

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
    gain.connect(this.getSongDestination(ctx));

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
    gain.connect(this.getSongDestination(ctx));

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
    gain.connect(this.getSongDestination(ctx));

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
      pingGain.connect(this.getSongDestination(ctx));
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
    gain.connect(this.getSongDestination(ctx));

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
    toSongBus = false,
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
    gain.connect(toSongBus ? this.getSongDestination(ctx) : ctx.destination);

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
    offsetBaseSec: number,
    baseTotalSec: number,
    tempo: number,
    onProgress: (lineIdx: number | null, passNum: number | null) => void,
  ) {
    let initialCue: { line: number | null; pass: number | null } = { line: 1, pass: 1 };
    for (const cue of cues) {
      if (cue.timeSec <= offsetBaseSec + 0.015) {
        initialCue = { line: cue.line, pass: cue.pass };
      } else {
        break;
      }
    }
    onProgress(initialCue.line, initialCue.pass);

    for (const cue of cues) {
      if (cue.timeSec > offsetBaseSec + 0.015) {
        const realDelayMs = ((cue.timeSec - offsetBaseSec) / tempo) * 1000;
        const delayMs = Math.max(10, Math.round(realDelayMs) + 45);
        const id = window.setTimeout(() => {
          onProgress(cue.line, cue.pass);
        }, delayMs);
        this.scheduledTimers.push(id);
      }
    }

    const realEndMs = ((baseTotalSec - offsetBaseSec) / tempo) * 1000;
    const endDelayMs = Math.max(20, Math.round(realEndMs) + 45);
    const endId = window.setTimeout(() => {
      this.activeSongClock = null;
      onProgress(null, null);
    }, endDelayMs);
    this.scheduledTimers.push(endId);
  }

  private schedulePercussionAndCountIn(
    ctx: AudioContext,
    arr: ImprovedSongArrangement,
    songId: SongId,
    totalPasses: number,
    offsetBaseSec: number,
    tempo: number,
    scheduleBaseTime: number,
    useCountInBell: boolean,
  ) {
    const { beatSec, beatsPerBar, countInBeats, pickupBeats, passBeats } = arr;
    const melodyOffsetBaseSec = countInBeats * beatSec;
    const totalSongBeats = totalPasses * passBeats;
    const toCtxTime = (baseSec: number) =>
      Math.max(ctx.currentTime + 0.005, scheduleBaseTime + (baseSec - offsetBaseSec) / tempo);

    // 1. Initial count-in clicks ONLY before Pass 1 (no count-in on repeats)
    for (let b = 0; b < countInBeats; b++) {
      const tBaseSec = b * beatSec;
      if (tBaseSec >= offsetBaseSec - 0.02) {
        const ctxTime = toCtxTime(tBaseSec);
        if (useCountInBell) {
          this.playCountInTick(ctxTime, b === 0);
        }
        this.playSleighBell(ctxTime, b === 0);
      }
    }

    // 2. Steady rhythm section across all passes seamlessly
    for (let b = 0; b < totalSongBeats; b++) {
      const tBaseSec = melodyOffsetBaseSec + b * beatSec;
      if (tBaseSec < offsetBaseSec - 0.02) continue;
      const ctxTime = toCtxTime(tBaseSec);

      if (beatsPerBar === 4) {
        const barBeat = b % 4;
        if (barBeat === 0 || barBeat === 2) {
          this.playSoftKick(ctxTime, barBeat === 0 ? 0.12 : 0.075);
        }
        this.playSleighBell(ctxTime, barBeat === 0 || barBeat === 2);
        const halfBeatBaseSec = tBaseSec + beatSec * 0.5;
        if (halfBeatBaseSec >= offsetBaseSec - 0.02) {
          this.playSleighBell(toCtxTime(halfBeatBaseSec), false);
        }
      } else {
        // 3/4 waltz pulse aligned to bar downbeats after pickup
        if (b >= pickupBeats) {
          const barBeat = (b - pickupBeats) % 3;
          if (barBeat === 0) {
            this.playSoftKick(ctxTime, 0.11);
          }
          this.playSleighBell(ctxTime, barBeat === 0);
        } else {
          this.playSleighBell(ctxTime, false);
        }
      }
    }

    if (songId === 'jingle') {
      const finalHitBaseSec = melodyOffsetBaseSec + totalSongBeats * beatSec;
      if (finalHitBaseSec >= offsetBaseSec - 0.02) {
        const ctxTime = toCtxTime(finalHitBaseSec);
        this.playSoftKick(ctxTime, 0.12);
        this.playSleighBell(ctxTime, true);
      }
    }
  }

  private playSoundfontBandWithLoaded(
    band: SoundfontBand,
    songId: SongId,
    repeatCount: SongPlayRepeatCount,
    startBaseOffsetSec: number,
    tempo: number,
    onProgress: (lineIdx: number | null, passNum: number | null) => void,
  ): boolean {
    const ctx = band.ctx;
    const arr = this.getImprovedSongArrangement(songId);
    const { beatSec, countInBeats, passBeats, melody, chords, lineStartBeats } = arr;

    const totalPasses = repeatCount + 1;
    const scheduleBaseTime = ctx.currentTime + 0.06;
    const melodyOffsetBaseSec = countInBeats * beatSec;
    const totalSongBeats = totalPasses * passBeats;
    const endTailBeats = songId === 'jingle' ? 1.4 : 1.05;
    const baseTotalSec = melodyOffsetBaseSec + (totalSongBeats + endTailBeats) * beatSec;
    const offsetBaseSec = Math.max(0, Math.min(baseTotalSec - 0.05, startBaseOffsetSec));
    const effectiveBeatSec = beatSec / tempo;

    const toCtxTime = (baseSec: number) =>
      Math.max(ctx.currentTime + 0.005, scheduleBaseTime + (baseSec - offsetBaseSec) / tempo);

    // Count-in celesta chime + sleigh bells + soft kick
    for (let b = 0; b < countInBeats; b++) {
      const tBaseSec = b * beatSec;
      if (tBaseSec >= offsetBaseSec - 0.02) {
        const ctxTime = toCtxTime(tBaseSec);
        band.celesta.start({
          note: b === 0 ? 'G5' : 'E5',
          time: ctxTime,
          duration: Math.min(0.28, effectiveBeatSec * 0.65),
          velocity: b === 0 ? 78 : 54,
        });
      }
    }

    this.schedulePercussionAndCountIn(
      ctx,
      arr,
      songId,
      totalPasses,
      offsetBaseSec,
      tempo,
      scheduleBaseTime,
      false,
    );

    const celestaOctaveShift = songId === 'jingle' ? 0 : 1;

    // Final ending tonic chord for Jingle Bells so last "HEY!" resolves like a real piano band
    if (songId === 'jingle') {
      const finalHitBaseSec = melodyOffsetBaseSec + totalSongBeats * beatSec;
      if (finalHitBaseSec >= offsetBaseSec - 0.02) {
        const ctxTime = toCtxTime(finalHitBaseSec);
        const tailDur = effectiveBeatSec * 1.35;
        ['C4', 'E4', 'G4', 'C5'].forEach((n) => {
          band.piano.start({ note: n, time: ctxTime, duration: tailDur, velocity: 82 });
        });
        ['C4', 'E4', 'G4'].forEach((n) => {
          band.strings.start({ note: n, time: ctxTime, duration: tailDur, velocity: 52 });
        });
        band.celesta.start({ note: 'C6', time: ctxTime, duration: tailDur, velocity: 72 });
        band.bass.start({ note: 'C3', time: ctxTime, duration: tailDur, velocity: 92 });
      }
    }

    const cues: Array<{ timeSec: number; line: number | null; pass: number | null }> = [
      { timeSec: 0, line: 0, pass: 1 },
    ];

    for (let passIdx = 0; passIdx < totalPasses; passIdx++) {
      const passStartBaseSec = melodyOffsetBaseSec + passIdx * passBeats * beatSec;

      chords.forEach(({ bass, chord, startBeat, durBeats }) => {
        const chordStartBaseSec = passStartBaseSec + startBeat * beatSec;
        const durRealSec = durBeats * effectiveBeatSec;

        // Warm acoustic bass on downbeat
        if (chordStartBaseSec >= offsetBaseSec - 0.02) {
          const ctxTime = toCtxTime(chordStartBaseSec);
          band.bass.start({
            note: bass,
            time: ctxTime,
            duration: Math.min(durRealSec, effectiveBeatSec * 2.1),
            velocity: 88,
          });
          // Lush sustained string pad
          chord.forEach((n) => {
            band.strings.start({
              note: n,
              time: ctxTime,
              duration: Math.max(0.25, durRealSec + 0.08),
              velocity: 44,
            });
          });
        }

        // Piano rhythmic accompaniment per beat
        const steps = Math.max(1, Math.round(durBeats));
        for (let s = 0; s < steps; s++) {
          const stepBaseSec = chordStartBaseSec + s * beatSec;
          if (stepBaseSec < offsetBaseSec - 0.02) continue;
          const stepDurReal = Math.min(effectiveBeatSec * 0.92, durRealSec - s * effectiveBeatSec);
          if (stepDurReal <= 0.05) continue;
          const ctxTime = toCtxTime(stepBaseSec);
          const pianoVel = s === 0 ? 74 : 52;
          chord.forEach((n) => {
            band.piano.start({
              note: n,
              time: ctxTime,
              duration: stepDurReal,
              velocity: pianoVel,
            });
          });
        }
      });

      melody.forEach(({ note, startBeat, durBeats }, noteIdx) => {
        const noteBaseSec = passStartBaseSec + startBeat * beatSec;
        if (noteBaseSec < offsetBaseSec - 0.02) return;
        const isVeryLastNote = passIdx === totalPasses - 1 && noteIdx === melody.length - 1;
        const effectiveDurBeats = isVeryLastNote && songId === 'jingle' ? 1.4 : durBeats;
        const noteDurReal = Math.max(0.09, effectiveDurBeats * effectiveBeatSec);
        const ctxTime = toCtxTime(noteBaseSec);

        // Clear Acoustic Grand Piano lead + magical Celesta chime layer
        band.piano.start({
          note,
          time: ctxTime,
          duration: noteDurReal * 1.06,
          velocity: 102,
        });
        band.celesta.start({
          note: celestaOctaveShift === 0 ? note : shiftNoteOctave(note, celestaOctaveShift),
          time: ctxTime,
          duration: Math.max(0.14, noteDurReal * 1.08),
          velocity: 68,
        });
      });

      lineStartBeats.forEach((beat, idx) => {
        cues.push({
          timeSec: passStartBaseSec + beat * beatSec,
          line: idx + 1,
          pass: passIdx + 1,
        });
      });
    }

    this.activeSongClock = {
      startedPerfMs: performance.now(),
      startBaseOffsetSec: offsetBaseSec,
      baseTotalSec,
      tempo,
    };

    this.scheduleUiCues(cues, offsetBaseSec, baseTotalSec, tempo, onProgress);
    return true;
  }

  private playSoundfontSong(
    songId: SongId,
    repeatCount: SongPlayRepeatCount,
    startBaseOffsetSec: number,
    tempo: number,
    onProgress: (lineIdx: number | null, passNum: number | null) => void,
    onLoadingChange?: (loading: boolean) => void,
  ): boolean {
    const ctx = this.ensureContext();
    if (!ctx) return false;

    if (this.sfBand && this.sfBand.ctx === ctx) {
      onLoadingChange?.(false);
      return this.playSoundfontBandWithLoaded(
        this.sfBand,
        songId,
        repeatCount,
        startBaseOffsetSec,
        tempo,
        onProgress,
      );
    }

    const gen = this.playGeneration;
    onLoadingChange?.(true);
    this.ensureSoundfontBand().then((band) => {
      if (this.playGeneration !== gen) return;
      onLoadingChange?.(false);
      if (!this.soundEnabled || !this.musicEnabled) {
        onProgress(null, null);
        return;
      }
      if (band && band.ctx === this.ctx) {
        this.playSoundfontBandWithLoaded(
          band,
          songId,
          repeatCount,
          startBaseOffsetSec,
          tempo,
          onProgress,
        );
      } else {
        this.playImprovedSong(songId, repeatCount, startBaseOffsetSec, tempo, onProgress);
      }
    });

    return true;
  }

  private playImprovedSong(
    songId: SongId,
    repeatCount: SongPlayRepeatCount,
    startBaseOffsetSec: number,
    tempo: number,
    onProgress: (lineIdx: number | null, passNum: number | null) => void,
  ): boolean {
    const ctx = this.ensureContext();
    if (!ctx) return false;

    const arr = this.getImprovedSongArrangement(songId);
    const {
      beatSec,
      countInBeats,
      passBeats,
      melody,
      chords,
      lineStartBeats,
    } = arr;

    const totalPasses = repeatCount + 1;
    const scheduleBaseTime = ctx.currentTime + 0.05;
    const melodyOffsetBaseSec = countInBeats * beatSec;
    const totalSongBeats = totalPasses * passBeats;
    const endTailBeats = songId === 'jingle' ? 1.2 : 0.9;
    const baseTotalSec = melodyOffsetBaseSec + (totalSongBeats + endTailBeats) * beatSec;
    const offsetBaseSec = Math.max(0, Math.min(baseTotalSec - 0.05, startBaseOffsetSec));
    const effectiveBeatSec = beatSec / tempo;

    const toCtxTime = (baseSec: number) =>
      Math.max(ctx.currentTime + 0.005, scheduleBaseTime + (baseSec - offsetBaseSec) / tempo);

    this.schedulePercussionAndCountIn(
      ctx,
      arr,
      songId,
      totalPasses,
      offsetBaseSec,
      tempo,
      scheduleBaseTime,
      true,
    );

    // Final ending tonic hit for Jingle Bells so last "HEY!" resolves warmly
    if (songId === 'jingle') {
      const finalHitBaseSec = melodyOffsetBaseSec + totalSongBeats * beatSec;
      if (finalHitBaseSec >= offsetBaseSec - 0.02) {
        const ctxTime = toCtxTime(finalHitBaseSec);
        ['C4', 'E4', 'G4'].forEach((n) => {
          const f = NOTE_FREQS[n];
          if (f) this.playWarmChordNote(f, ctxTime, effectiveBeatSec * 1.1, 0.042);
        });
        if (NOTE_FREQS.C3) this.playBassNote(NOTE_FREQS.C3, ctxTime, effectiveBeatSec * 1.1, 0.11);
      }
    }

    // 3. Chords, bass, melody, and lyric cues for each pass
    const cues: Array<{ timeSec: number; line: number | null; pass: number | null }> = [
      { timeSec: 0, line: 0, pass: 1 },
    ];

    for (let passIdx = 0; passIdx < totalPasses; passIdx++) {
      const passStartBaseSec = melodyOffsetBaseSec + passIdx * passBeats * beatSec;

      chords.forEach(({ bass, chord, startBeat, durBeats }) => {
        const chordStartBaseSec = passStartBaseSec + startBeat * beatSec;
        const durReal = durBeats * effectiveBeatSec;
        const bassFreq = NOTE_FREQS[bass];
        if (bassFreq && chordStartBaseSec >= offsetBaseSec - 0.02) {
          this.playBassNote(
            bassFreq,
            toCtxTime(chordStartBaseSec),
            Math.min(durReal, effectiveBeatSec * 2),
            0.11,
          );
        }
        const steps = Math.max(1, Math.round(durBeats));
        for (let s = 0; s < steps; s++) {
          const stepBaseSec = chordStartBaseSec + s * beatSec;
          if (stepBaseSec < offsetBaseSec - 0.02) continue;
          const stepDurReal = Math.min(effectiveBeatSec * 0.9, durReal - s * effectiveBeatSec);
          if (stepDurReal <= 0.05) continue;
          const vol = s === 0 ? 0.044 : 0.03;
          const ctxTime = toCtxTime(stepBaseSec);
          chord.forEach((n) => {
            const f = NOTE_FREQS[n];
            if (f) this.playWarmChordNote(f, ctxTime, stepDurReal, vol);
          });
        }
      });

      melody.forEach(({ note, startBeat, durBeats }, noteIdx) => {
        const f = NOTE_FREQS[note];
        if (!f) return;
        const noteBaseSec = passStartBaseSec + startBeat * beatSec;
        if (noteBaseSec < offsetBaseSec - 0.02) return;
        const isVeryLastNote = passIdx === totalPasses - 1 && noteIdx === melody.length - 1;
        const effectiveDur = isVeryLastNote && songId === 'jingle' ? 1.4 : durBeats;
        this.playWarmLeadNote(
          f,
          toCtxTime(noteBaseSec),
          effectiveDur * effectiveBeatSec,
          0.15,
        );
      });

      lineStartBeats.forEach((beat, idx) => {
        cues.push({
          timeSec: passStartBaseSec + beat * beatSec,
          line: idx + 1,
          pass: passIdx + 1,
        });
      });
    }

    this.activeSongClock = {
      startedPerfMs: performance.now(),
      startBaseOffsetSec: offsetBaseSec,
      baseTotalSec,
      tempo,
    };

    this.scheduleUiCues(cues, offsetBaseSec, baseTotalSec, tempo, onProgress);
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
    startBaseOffsetSec: number,
    tempo: number,
    onProgress: (lineIdx: number | null, passNum: number | null) => void,
  ): boolean {
    const ctx = this.ensureContext();
    if (!ctx) return false;

    const { notes, timings, totalMs } = this.getSongConfig(songId);
    const totalPasses = repeatCount + 1;
    const passBaseSec = totalMs / 1000;
    const baseTotalSec = totalPasses * passBaseSec;
    const offsetBaseSec = Math.max(0, Math.min(baseTotalSec - 0.05, startBaseOffsetSec));
    const scheduleBaseTime = ctx.currentTime + 0.05;

    const cues: Array<{ timeSec: number; line: number | null; pass: number | null }> = [];

    for (let passIdx = 0; passIdx < totalPasses; passIdx++) {
      const passStartBaseSec = passIdx * passBaseSec;
      let noteOffset = 0.02;
      notes.forEach(([noteSpec, durKey, step]) => {
        const dur = (DUR_SEC[durKey] ?? 0.24) / tempo;
        const noteBaseSec = passStartBaseSec + noteOffset;
        if (noteSpec && noteBaseSec >= offsetBaseSec - 0.02) {
          const specs = Array.isArray(noteSpec) ? noteSpec : [noteSpec];
          const ctxTime = Math.max(
            ctx.currentTime + 0.005,
            scheduleBaseTime + (noteBaseSec - offsetBaseSec) / tempo,
          );
          specs.forEach((n) => {
            const f = NOTE_FREQS[n];
            if (f) this.playTone(f, ctxTime, dur, 0.16, 'triangle', undefined, true);
          });
        }
        noteOffset += step || 0.28;
      });

      timings.forEach((ms, idx) => {
        cues.push({
          timeSec: passStartBaseSec + ms / 1000,
          line: idx + 1,
          pass: passIdx + 1,
        });
      });
    }

    this.activeSongClock = {
      startedPerfMs: performance.now(),
      startBaseOffsetSec: offsetBaseSec,
      baseTotalSec,
      tempo,
    };

    this.scheduleUiCues(cues, offsetBaseSec, baseTotalSec, tempo, onProgress);
    return true;
  }

  public playSong(
    songId: SongId,
    onProgress: (lineIdx: number | null, passNum: number | null) => void,
    options?: {
      mode?: SongAudioMode;
      repeatCount?: SongPlayRepeatCount;
      startOffsetSec?: number;
      tempo?: number;
      onLoadingChange?: (loading: boolean) => void;
    },
  ): boolean {
    this.stopAllSongs();
    if (!this.soundEnabled || !this.musicEnabled) {
      return false;
    }

    const mode = options?.mode ?? this.songAudioMode;
    const repeatCount = options?.repeatCount ?? 1;
    const startOffsetSec = options?.startOffsetSec ?? 0;
    const tempo = clampSongTempo(options?.tempo ?? this.songTempo);

    if (mode === 'soundfont') {
      return this.playSoundfontSong(
        songId,
        repeatCount,
        startOffsetSec,
        tempo,
        onProgress,
        options?.onLoadingChange,
      );
    }

    if (mode === 'improved' || mode === 'karaoke') {
      return this.playImprovedSong(songId, repeatCount, startOffsetSec, tempo, onProgress);
    }

    return this.playClassicBrowserSong(songId, repeatCount, startOffsetSec, tempo, onProgress);
  }
}

export const SoundFX = new SoundEngine();
