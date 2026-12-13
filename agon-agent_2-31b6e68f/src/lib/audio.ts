import type { AudioPreferences } from '../types/santa';

const PREF_STORAGE_KEY = 'family-secret-santa-audio-prefs';

// MIDI note number to frequency (Hz)
function midiToFreq(midi: number): number {
  return 440 * Math.pow(2, (midi - 69) / 12);
}

interface MelodyStep {
  melody: number | null; // MIDI note
  bass: number | null;
  chord?: number[];
  beats: number;
}

// Upbeat rockin' festive medley: Jingle Bells Swing + Deck the Halls + We Wish You a Merry Christmas
const FESTIVE_MEDLEY: MelodyStep[] = [
  // Jingle Bells Rockin' Chorus (C major, upbeat swing feel)
  { melody: 76, bass: 48, chord: [60, 64, 67], beats: 0.5 },
  { melody: 76, bass: 52, beats: 0.5 },
  { melody: 76, bass: 55, chord: [60, 64, 67], beats: 1 },
  { melody: 76, bass: 48, chord: [60, 64, 67], beats: 0.5 },
  { melody: 76, bass: 52, beats: 0.5 },
  { melody: 76, bass: 55, chord: [60, 64, 67], beats: 1 },
  { melody: 76, bass: 48, chord: [60, 64, 67], beats: 0.5 },
  { melody: 79, bass: 52, beats: 0.5 },
  { melody: 72, bass: 55, chord: [60, 64, 67], beats: 0.75 },
  { melody: 74, bass: 57, beats: 0.25 },
  { melody: 76, bass: 48, chord: [60, 64, 67], beats: 2 },

  { melody: 77, bass: 53, chord: [60, 65, 69], beats: 0.5 },
  { melody: 77, bass: 57, beats: 0.5 },
  { melody: 77, bass: 60, chord: [60, 65, 69], beats: 0.75 },
  { melody: 77, bass: 57, beats: 0.25 },
  { melody: 77, bass: 48, chord: [60, 64, 67], beats: 0.5 },
  { melody: 76, bass: 52, beats: 0.5 },
  { melody: 76, bass: 55, chord: [60, 64, 67], beats: 0.5 },
  { melody: 76, bass: 52, beats: 0.5 },
  { melody: 79, bass: 55, chord: [59, 62, 67], beats: 0.5 },
  { melody: 79, bass: 50, beats: 0.5 },
  { melody: 77, bass: 55, chord: [59, 62, 67], beats: 0.5 },
  { melody: 74, bass: 50, beats: 0.5 },
  { melody: 72, bass: 48, chord: [60, 64, 67], beats: 2 },

  // Deck the Halls (cheerful bounce)
  { melody: 79, bass: 48, chord: [60, 64, 67], beats: 0.75 },
  { melody: 77, bass: 52, beats: 0.25 },
  { melody: 76, bass: 55, chord: [60, 64, 67], beats: 0.5 },
  { melody: 74, bass: 52, beats: 0.5 },
  { melody: 72, bass: 48, chord: [60, 64, 67], beats: 0.5 },
  { melody: 74, bass: 50, beats: 0.5 },
  { melody: 76, bass: 52, chord: [60, 64, 67], beats: 0.5 },
  { melody: 72, bass: 48, beats: 0.5 },
  { melody: 74, bass: 55, chord: [59, 62, 67], beats: 0.25 },
  { melody: 76, bass: null, beats: 0.25 },
  { melody: 77, bass: 50, beats: 0.25 },
  { melody: 74, bass: null, beats: 0.25 },
  { melody: 76, bass: 48, chord: [60, 64, 67], beats: 0.75 },
  { melody: 74, bass: 55, beats: 0.25 },
  { melody: 72, bass: 48, chord: [60, 64, 67], beats: 1.5 },
  { melody: null, bass: 55, beats: 0.5 },

  // We Wish You a Merry Christmas (upbeat rockin' finale)
  { melody: 72, bass: 48, chord: [60, 64, 67], beats: 0.5 },
  { melody: 77, bass: 53, chord: [60, 65, 69], beats: 0.5 },
  { melody: 77, bass: 53, beats: 0.25 },
  { melody: 79, bass: null, beats: 0.25 },
  { melody: 77, bass: 57, beats: 0.25 },
  { melody: 76, bass: null, beats: 0.25 },
  { melody: 74, bass: 50, chord: [62, 65, 69], beats: 0.5 },
  { melody: 74, bass: 50, beats: 0.5 },
  { melody: 74, bass: 50, beats: 0.5 },
  { melody: 79, bass: 55, chord: [59, 62, 67], beats: 0.5 },
  { melody: 79, bass: 55, beats: 0.25 },
  { melody: 81, bass: null, beats: 0.25 },
  { melody: 79, bass: 59, beats: 0.25 },
  { melody: 77, bass: null, beats: 0.25 },
  { melody: 76, bass: 48, chord: [60, 64, 67], beats: 0.5 },
  { melody: 72, bass: 52, beats: 0.5 },
  { melody: 72, bass: 55, beats: 0.5 },
  { melody: 74, bass: 55, chord: [59, 62, 67], beats: 0.5 },
  { melody: 77, bass: 50, beats: 0.5 },
  { melody: 76, bass: 55, beats: 0.5 },
  { melody: 74, bass: 55, beats: 0.5 },
  { melody: 72, bass: 48, chord: [60, 64, 67], beats: 1.5 },
  { melody: null, bass: 55, beats: 0.5 },
];

const TEMPO_BPM = 136;

export function loadAudioPreferences(): AudioPreferences {
  try {
    const raw = sessionStorage.getItem(PREF_STORAGE_KEY);
    if (raw) {
      const parsed = JSON.parse(raw) as Partial<AudioPreferences>;
      return {
        musicEnabled: parsed.musicEnabled ?? true,
        sfxEnabled: parsed.sfxEnabled ?? true,
        volume: typeof parsed.volume === 'number' ? Math.max(0, Math.min(1, parsed.volume)) : 0.45,
      };
    }
  } catch {
    // ignore storage errors
  }
  return { musicEnabled: true, sfxEnabled: true, volume: 0.45 };
}

function saveAudioPreferences(prefs: AudioPreferences): void {
  try {
    sessionStorage.setItem(PREF_STORAGE_KEY, JSON.stringify(prefs));
  } catch {
    // ignore storage errors
  }
}

class ChristmasAudioEngine {
  private ctx: AudioContext | null = null;
  private musicGain: GainNode | null = null;
  private sfxGain: GainNode | null = null;
  private prefs: AudioPreferences = loadAudioPreferences();
  private isPlaying = false;
  private stepIndex = 0;
  private schedulerTimer: number | null = null;
  private nextStepTime = 0;
  private unlocked = false;

  public getPreferences(): AudioPreferences {
    return { ...this.prefs };
  }

  private ensureContext(): AudioContext | null {
    if (typeof window === 'undefined') return null;
    const AudioCtx =
      window.AudioContext ||
      (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
    if (!AudioCtx) return null;

    if (!this.ctx) {
      this.ctx = new AudioCtx();
      this.musicGain = this.ctx.createGain();
      this.sfxGain = this.ctx.createGain();

      this.musicGain.gain.value = this.prefs.musicEnabled ? this.prefs.volume * 0.42 : 0;
      this.sfxGain.gain.value = this.prefs.sfxEnabled ? Math.max(0.25, this.prefs.volume * 0.85) : 0;

      this.musicGain.connect(this.ctx.destination);
      this.sfxGain.connect(this.ctx.destination);
    }

    if (this.ctx.state === 'suspended') {
      void this.ctx.resume();
    }
    return this.ctx;
  }

  public unlockAndStartMusic(): void {
    this.unlocked = true;
    const ctx = this.ensureContext();
    if (!ctx) return;
    if (this.prefs.musicEnabled && !this.isPlaying) {
      this.startMusicLoop();
    }
  }

  public setMusicEnabled(enabled: boolean): AudioPreferences {
    this.prefs = { ...this.prefs, musicEnabled: enabled };
    saveAudioPreferences(this.prefs);
    this.syncGains();
    if (enabled && this.unlocked && !this.isPlaying) {
      this.startMusicLoop();
    } else if (!enabled) {
      this.stopMusicLoop();
    }
    return this.getPreferences();
  }

  public setSfxEnabled(enabled: boolean): AudioPreferences {
    this.prefs = { ...this.prefs, sfxEnabled: enabled };
    saveAudioPreferences(this.prefs);
    this.syncGains();
    return this.getPreferences();
  }

  public setVolume(volume: number): AudioPreferences {
    const clamped = Math.max(0, Math.min(1, volume));
    this.prefs = { ...this.prefs, volume: clamped };
    saveAudioPreferences(this.prefs);
    this.syncGains();
    return this.getPreferences();
  }

  private syncGains(): void {
    if (!this.ctx || !this.musicGain || !this.sfxGain) return;
    const now = this.ctx.currentTime;
    this.musicGain.gain.setTargetAtTime(
      this.prefs.musicEnabled ? this.prefs.volume * 0.42 : 0,
      now,
      0.04,
    );
    this.sfxGain.gain.setTargetAtTime(
      this.prefs.sfxEnabled ? Math.max(0.18, this.prefs.volume * 0.85) : 0,
      now,
      0.03,
    );
  }

  private startMusicLoop(): void {
    if (this.isPlaying) return;
    const ctx = this.ensureContext();
    if (!ctx) return;

    this.isPlaying = true;
    this.nextStepTime = ctx.currentTime + 0.08;

    const schedule = () => {
      if (!this.isPlaying || !this.ctx) return;
      const lookahead = 0.25;
      while (this.nextStepTime < this.ctx.currentTime + lookahead) {
        const step = FESTIVE_MEDLEY[this.stepIndex % FESTIVE_MEDLEY.length];
        const durationSec = (60 / TEMPO_BPM) * step.beats;
        this.scheduleStep(step, this.nextStepTime, durationSec);
        this.nextStepTime += durationSec;
        this.stepIndex = (this.stepIndex + 1) % FESTIVE_MEDLEY.length;
      }
      this.schedulerTimer = window.setTimeout(schedule, 60);
    };

    schedule();
  }

  private stopMusicLoop(): void {
    this.isPlaying = false;
    if (this.schedulerTimer !== null) {
      window.clearTimeout(this.schedulerTimer);
      this.schedulerTimer = null;
    }
  }

  private scheduleStep(step: MelodyStep, startTime: number, duration: number): void {
    if (!this.ctx || !this.musicGain) return;

    // 1. Warm Festive Bell / Electric Piano Lead
    if (step.melody !== null) {
      const osc = this.ctx.createOscillator();
      const overtone = this.ctx.createOscillator();
      const env = this.ctx.createGain();
      const freq = midiToFreq(step.melody);

      osc.type = 'triangle';
      osc.frequency.setValueAtTime(freq, startTime);
      overtone.type = 'sine';
      overtone.frequency.setValueAtTime(freq * 2, startTime);

      const overtoneGain = this.ctx.createGain();
      overtoneGain.gain.setValueAtTime(0.14, startTime);
      overtone.connect(overtoneGain);
      overtoneGain.connect(env);
      osc.connect(env);

      env.gain.setValueAtTime(0.001, startTime);
      env.gain.linearRampToValueAtTime(0.28, startTime + 0.015);
      env.gain.exponentialRampToValueAtTime(0.001, startTime + Math.min(duration * 0.95, 0.75));
      env.connect(this.musicGain);

      osc.start(startTime);
      overtone.start(startTime);
      osc.stop(startTime + duration + 0.05);
      overtone.stop(startTime + duration + 0.05);
    }

    // 2. Rockin' Walking Bass
    if (step.bass !== null) {
      const bassOsc = this.ctx.createOscillator();
      const bassEnv = this.ctx.createGain();
      bassOsc.type = 'sine';
      bassOsc.frequency.setValueAtTime(midiToFreq(step.bass), startTime);

      bassEnv.gain.setValueAtTime(0.001, startTime);
      bassEnv.gain.linearRampToValueAtTime(0.24, startTime + 0.02);
      bassEnv.gain.exponentialRampToValueAtTime(0.001, startTime + Math.min(duration * 0.85, 0.45));

      bassOsc.connect(bassEnv);
      bassEnv.connect(this.musicGain);
      bassOsc.start(startTime);
      bassOsc.stop(startTime + duration + 0.04);
    }

    // 3. Warm Rhythm Chords + Sleigh Bell Shimmer
    if (step.chord) {
      for (const note of step.chord) {
        const cOsc = this.ctx.createOscillator();
        const cEnv = this.ctx.createGain();
        cOsc.type = 'sine';
        cOsc.frequency.setValueAtTime(midiToFreq(note), startTime);
        cEnv.gain.setValueAtTime(0.001, startTime);
        cEnv.gain.linearRampToValueAtTime(0.06, startTime + 0.02);
        cEnv.gain.exponentialRampToValueAtTime(0.001, startTime + Math.min(duration * 0.9, 0.35));
        cOsc.connect(cEnv);
        cEnv.connect(this.musicGain);
        cOsc.start(startTime);
        cOsc.stop(startTime + duration + 0.04);
      }
      this.scheduleSleighBell(startTime, 0.035);
    }
  }

  private scheduleSleighBell(startTime: number, level: number): void {
    if (!this.ctx || !this.musicGain) return;
    const freqs = [3950, 5274, 6645];
    for (const f of freqs) {
      const osc = this.ctx.createOscillator();
      const env = this.ctx.createGain();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(f, startTime);
      env.gain.setValueAtTime(0.0001, startTime);
      env.gain.linearRampToValueAtTime(level, startTime + 0.005);
      env.gain.exponentialRampToValueAtTime(0.0001, startTime + 0.09);
      osc.connect(env);
      env.connect(this.musicGain);
      osc.start(startTime);
      osc.stop(startTime + 0.1);
    }
  }

  /* ======================= INTERACTIVE SOUND EFFECTS ======================= */

  private playTone(
    freq: number,
    duration: number,
    delay = 0,
    type: OscillatorType = 'triangle',
    gainLevel = 0.25,
  ): void {
    if (!this.prefs.sfxEnabled) return;
    const ctx = this.ensureContext();
    if (!ctx || !this.sfxGain) return;

    const start = ctx.currentTime + delay;
    const osc = ctx.createOscillator();
    const env = ctx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, start);

    env.gain.setValueAtTime(0.0001, start);
    env.gain.linearRampToValueAtTime(gainLevel, start + 0.012);
    env.gain.exponentialRampToValueAtTime(0.0001, start + duration);

    osc.connect(env);
    env.connect(this.sfxGain);
    osc.start(start);
    osc.stop(start + duration + 0.02);
  }

  public playEntrance(): void {
    this.unlockAndStartMusic();
    // Magical harp glissando + sleigh bell sparkle
    const notes = [60, 64, 67, 72, 76, 79, 84];
    notes.forEach((n, idx) => {
      this.playTone(midiToFreq(n), 0.45, idx * 0.055, 'sine', 0.22);
    });
  }

  public playTransition(): void {
    const notes = [72, 76, 79, 84];
    notes.forEach((n, idx) => {
      this.playTone(midiToFreq(n), 0.28, idx * 0.045, 'sine', 0.15);
    });
  }

  public playSelect(): void {
    this.unlockAndStartMusic();
    this.playTone(midiToFreq(79), 0.16, 0, 'triangle', 0.18);
    this.playTone(midiToFreq(84), 0.22, 0.05, 'sine', 0.15);
  }

  public playSpinStart(): void {
    this.unlockAndStartMusic();
    const fanfare = [67, 72, 76, 79];
    fanfare.forEach((n, idx) => {
      this.playTone(midiToFreq(n), 0.24, idx * 0.05, 'triangle', 0.24);
    });
  }

  public playWheelTick(progress = 0): void {
    // Crisp festive bell-wood tick whose pitch gently rises near the finish
    const freq = 920 + progress * 420;
    this.playTone(freq, 0.045, 0, 'triangle', 0.18);
    this.playTone(freq * 2.1, 0.03, 0, 'sine', 0.07);
  }

  public playWheelStop(): void {
    this.playTone(midiToFreq(72), 0.65, 0, 'triangle', 0.3);
    this.playTone(midiToFreq(76), 0.65, 0.03, 'sine', 0.24);
    this.playTone(midiToFreq(79), 0.75, 0.06, 'sine', 0.24);
    this.playTone(midiToFreq(84), 0.9, 0.1, 'sine', 0.28);
  }

  public playReveal(): void {
    // Grand holiday reveal fanfare + firework chime shimmer
    const chord = [60, 64, 67, 72, 76, 79, 84, 88];
    chord.forEach((n, idx) => {
      this.playTone(midiToFreq(n), 0.95, idx * 0.065, idx % 2 === 0 ? 'triangle' : 'sine', 0.24);
    });
    // Sparkle bursts
    [3520, 4186, 4698, 5274].forEach((f, idx) => {
      this.playTone(f, 0.25, 0.45 + idx * 0.08, 'sine', 0.09);
    });
  }

  public playComplete(): void {
    const notes = [76, 79, 84];
    notes.forEach((n, idx) => {
      this.playTone(midiToFreq(n), 0.38, idx * 0.07, 'sine', 0.2);
    });
  }
}

export const audioEngine = new ChristmasAudioEngine();
