import { Howl, Howler } from 'howler';

type SfxName = 'blip' | 'click' | 'correct' | 'trap' | 'victory' | 'gameover' | 'unlock';

const MUTE_STORAGE_KEY = 'scam_dojo_muted';

interface NoteStep {
  freq: number;
  duration: number;
  type?: 'square' | 'triangle' | 'sawtooth';
  gain?: number;
}

/**
 * Generates an uncompressed 8-bit style mono PCM WAV base64 data URI from oscillator steps,
 * so Howler.js can play authentic chiptune sfx without external asset files.
 */
function buildWavDataUri(steps: NoteStep[]): string {
  const sampleRate = 22050;
  const totalSamples = steps.reduce(
    (sum, s) => sum + Math.floor(s.duration * sampleRate),
    0,
  );
  const buffer = new ArrayBuffer(44 + totalSamples * 2);
  const view = new DataView(buffer);

  const writeString = (offset: number, str: string) => {
    for (let i = 0; i < str.length; i++) {
      view.setUint8(offset + i, str.charCodeAt(i));
    }
  };

  writeString(0, 'RIFF');
  view.setUint32(4, 36 + totalSamples * 2, true);
  writeString(8, 'WAVE');
  writeString(12, 'fmt ');
  view.setUint32(16, 16, true); // PCM chunk size
  view.setUint16(20, 1, true); // PCM format
  view.setUint16(22, 1, true); // Mono
  view.setUint32(24, sampleRate, true);
  view.setUint32(28, sampleRate * 2, true);
  view.setUint16(32, 2, true);
  view.setUint16(34, 16, true);
  writeString(36, 'data');
  view.setUint32(40, totalSamples * 2, true);

  let sampleOffset = 0;
  for (const step of steps) {
    const stepSamples = Math.floor(step.duration * sampleRate);
    const waveType = step.type ?? 'square';
    const peak = step.gain ?? 0.25;

    for (let i = 0; i < stepSamples; i++) {
      const t = i / sampleRate;
      const env = Math.max(0, 1 - i / stepSamples); // crisp chiptune decay
      const phase = (t * step.freq) % 1;
      let sample = 0;

      if (step.freq <= 0) {
        sample = 0;
      } else if (waveType === 'square') {
        sample = phase < 0.5 ? 1 : -1;
      } else if (waveType === 'sawtooth') {
        sample = 2 * phase - 1;
      } else {
        sample = phase < 0.5 ? 4 * phase - 1 : 3 - 4 * phase;
      }

      const pcm = Math.max(-1, Math.min(1, sample * peak * env));
      view.setInt16(44 + sampleOffset * 2, Math.floor(pcm * 32767), true);
      sampleOffset++;
    }
  }

  const bytes = new Uint8Array(buffer);
  let binary = '';
  for (let i = 0; i < bytes.byteLength; i++) {
    binary += String.fromCharCode(bytes[i]);
  }
  return `data:audio/wav;base64,${btoa(binary)}`;
}

class SoundEngine {
  private sounds: Partial<Record<SfxName, Howl>> = {};
  private muted: boolean = false;
  private initialized = false;
  private lastBlipAt = 0;

  constructor() {
    try {
      const saved = localStorage.getItem(MUTE_STORAGE_KEY);
      this.muted = saved === 'true';
      Howler.mute(this.muted);
    } catch {
      this.muted = false;
    }
  }

  private ensureInit() {
    if (this.initialized) return;
    this.initialized = true;

    try {
      const recipes: Record<SfxName, { steps: NoteStep[]; volume: number }> = {
        blip: {
          steps: [{ freq: 680, duration: 0.032, type: 'square', gain: 0.14 }],
          volume: 0.35,
        },
        click: {
          steps: [
            { freq: 520, duration: 0.035, type: 'square', gain: 0.2 },
            { freq: 780, duration: 0.045, type: 'square', gain: 0.18 },
          ],
          volume: 0.45,
        },
        correct: {
          steps: [
            { freq: 523.25, duration: 0.07, type: 'square', gain: 0.22 },
            { freq: 659.25, duration: 0.07, type: 'square', gain: 0.22 },
            { freq: 783.99, duration: 0.12, type: 'square', gain: 0.24 },
          ],
          volume: 0.5,
        },
        trap: {
          steps: [
            { freq: 220, duration: 0.09, type: 'sawtooth', gain: 0.28 },
            { freq: 155, duration: 0.14, type: 'sawtooth', gain: 0.28 },
            { freq: 110, duration: 0.18, type: 'square', gain: 0.25 },
          ],
          volume: 0.55,
        },
        victory: {
          steps: [
            { freq: 523.25, duration: 0.09, type: 'square', gain: 0.22 },
            { freq: 659.25, duration: 0.09, type: 'square', gain: 0.22 },
            { freq: 783.99, duration: 0.09, type: 'square', gain: 0.22 },
            { freq: 1046.5, duration: 0.24, type: 'square', gain: 0.25 },
          ],
          volume: 0.55,
        },
        gameover: {
          steps: [
            { freq: 392, duration: 0.13, type: 'triangle', gain: 0.28 },
            { freq: 349.23, duration: 0.13, type: 'triangle', gain: 0.28 },
            { freq: 311.13, duration: 0.13, type: 'triangle', gain: 0.28 },
            { freq: 261.63, duration: 0.28, type: 'sawtooth', gain: 0.22 },
          ],
          volume: 0.55,
        },
        unlock: {
          steps: [
            { freq: 440, duration: 0.06, type: 'square', gain: 0.2 },
            { freq: 587.33, duration: 0.06, type: 'square', gain: 0.2 },
            { freq: 880, duration: 0.14, type: 'square', gain: 0.24 },
          ],
          volume: 0.45,
        },
      };

      (Object.keys(recipes) as SfxName[]).forEach((name) => {
        const uri = buildWavDataUri(recipes[name].steps);
        this.sounds[name] = new Howl({
          src: [uri],
          volume: recipes[name].volume,
          preload: true,
        });
      });
    } catch {
      // Ignore audio errors in restricted headless environments
    }
  }

  play(name: SfxName) {
    if (this.muted) return;
    if (name === 'blip') {
      const now = performance.now();
      if (now - this.lastBlipAt < 45) return;
      this.lastBlipAt = now;
    }
    this.ensureInit();
    try {
      this.sounds[name]?.play();
    } catch {
      // Safe no-op
    }
  }

  isMuted(): boolean {
    return this.muted;
  }

  setMuted(mute: boolean) {
    this.muted = mute;
    Howler.mute(mute);
    try {
      localStorage.setItem(MUTE_STORAGE_KEY, String(mute));
    } catch {
      // Ignore storage error
    }
  }

  toggleMute(): boolean {
    this.setMuted(!this.muted);
    if (!this.muted) {
      this.play('click');
    }
    return this.muted;
  }
}

export const soundEngine = new SoundEngine();
