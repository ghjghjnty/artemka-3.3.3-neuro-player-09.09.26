import { TrafficColor } from '../types';

class SoundEngine {
  private ctx: AudioContext | null = null;
  private isPaused = false;
  private activeOscillators: OscillatorNode[] = [];
  private masterGain: GainNode | null = null;
  private volume = 0.8;
  private customAudio: HTMLAudioElement | null = null;

  private initCtx() {
    if (!this.ctx) {
      const AudioCtx = window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
      this.ctx = new AudioCtx();
    }
    if (this.ctx.state === 'suspended' && !this.isPaused) {
      this.ctx.resume().catch(() => {});
    }
    if (!this.masterGain && this.ctx) {
      this.masterGain = this.ctx.createGain();
      this.masterGain.gain.setValueAtTime(this.volume, this.ctx.currentTime);
      this.masterGain.connect(this.ctx.destination);
    }
  }

  public setVolume(vol: number) {
    this.volume = Math.max(0, Math.min(1, vol));
    if (this.masterGain && this.ctx) {
      this.masterGain.gain.setValueAtTime(this.volume, this.ctx.currentTime);
    }
    if (this.customAudio) {
      this.customAudio.volume = this.volume;
    }
  }

  public getVolume(): number {
    return this.volume;
  }

  public pause() {
    this.isPaused = true;
    if (this.ctx && this.ctx.state === 'running') {
      this.ctx.suspend().catch(() => {});
    }
    if (this.customAudio) {
      this.customAudio.pause();
    }
  }

  public resume() {
    this.isPaused = false;
    if (this.ctx && this.ctx.state === 'suspended') {
      this.ctx.resume().catch(() => {});
    }
    if (this.customAudio) {
      this.customAudio.play().catch(() => {});
    }
  }

  // Звук клика при нажатии на кнопку
  public playClickSound() {
    try {
      this.initCtx();
      if (!this.ctx || !this.masterGain) return;
      const osc = this.ctx.createOscillator();
      const gain = this.ctx.createGain();

      osc.type = 'sine';
      osc.frequency.setValueAtTime(800, this.ctx.currentTime);
      osc.frequency.exponentialRampToValueAtTime(300, this.ctx.currentTime + 0.05);

      gain.gain.setValueAtTime(0.3 * this.volume, this.ctx.currentTime);
      gain.gain.exponentialRampToValueAtTime(0.001, this.ctx.currentTime + 0.05);

      osc.connect(gain);
      gain.connect(this.masterGain);

      osc.start();
      osc.stop(this.ctx.currentTime + 0.05);
    } catch {
      // Fallback
    }
  }

  // Звуковое оповещение об окончании отдыха
  public playNotificationAlert() {
    try {
      this.initCtx();
      if (!this.ctx || !this.masterGain) return;
      const now = this.ctx.currentTime + 0.05;
      const chimeNotes = [523.25, 659.25, 783.99, 1046.50];
      chimeNotes.forEach((freq, idx) => {
        this.playNote(freq, now + idx * 0.18, 0.6, 'sine', 0.8);
      });
    } catch {
      // Fallback
    }
  }

  private playNote(
    freq: number,
    startTime: number,
    duration: number,
    type: OscillatorType = 'triangle',
    decay = 0.2
  ) {
    if (!this.ctx || !this.masterGain) return;

    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();

    osc.type = type;
    osc.frequency.setValueAtTime(freq, startTime);

    gain.gain.setValueAtTime(0.001, startTime);
    gain.gain.linearRampToValueAtTime(0.4 * this.volume, startTime + 0.02);
    gain.gain.exponentialRampToValueAtTime(0.001, startTime + Math.max(0.05, duration * decay));

    osc.connect(gain);
    gain.connect(this.masterGain);

    osc.start(startTime);
    osc.stop(startTime + duration);
    this.activeOscillators.push(osc);
  }

  // Заглушка на случай, если в App.tsx остался вызов (ничего не проигрывает)
  public playColorSynth(_color: TrafficColor, onEnd?: () => void) {
    this.stop();
    if (onEnd) {
      onEnd();
    }
  }

  // Воспроизведение реальных аудиофайлов
  public playCustomAudio(url: string, onEnded?: () => void) {
    this.stop();
    this.customAudio = new Audio(url);
    this.customAudio.volume = this.volume;
    this.customAudio.play().catch(() => {
      // Handle playback error
    });
    this.customAudio.onended = () => {
      if (onEnded) onEnded();
    };
  }

  public stop() {
    this.isPaused = false;
    this.activeOscillators.forEach((osc) => {
      try {
        osc.stop();
        osc.disconnect();
      } catch {
        // Already stopped
      }
    });
    this.activeOscillators = [];

    if (this.customAudio) {
      this.customAudio.pause();
      this.customAudio.currentTime = 0;
      this.customAudio = null;
    }
  }
}

export const soundEngine = new SoundEngine();

