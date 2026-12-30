import type { PowerUpType } from './types';

class ArcadeAudio {
  private ctx: AudioContext | null = null;
  private muted = false;
  private primed = false;
  private autoUnlockInstalled = false;

  public setMuted(muted: boolean) {
    this.muted = muted;
  }

  public isMuted(): boolean {
    return this.muted;
  }

  public installAutoUnlock() {
    if (this.autoUnlockInstalled || typeof window === 'undefined') return;
    this.autoUnlockInstalled = true;
    const onGesture = () => {
      this.unlock();
    };
    const onVisibility = () => {
      if (document.visibilityState === 'visible') {
        this.unlock();
      }
    };
    window.addEventListener('touchstart', onGesture, { passive: true });
    window.addEventListener('touchend', onGesture, { passive: true });
    window.addEventListener('pointerdown', onGesture, { passive: true });
    document.addEventListener('visibilitychange', onVisibility);
  }

  public unlock() {
    if (typeof window === 'undefined') return;
    if (!this.ctx) {
      const AudioCtx =
        window.AudioContext ||
        (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
      if (AudioCtx) {
        try {
          this.ctx = new AudioCtx();
        } catch {
          return;
        }
      }
    }
    if (!this.ctx) return;
    if (this.ctx.state === 'suspended' || this.ctx.state === 'interrupted' as AudioContextState) {
      this.ctx.resume().catch(() => {});
    }
    // iOS Safari requires a one-time silent buffer play inside a user gesture to unlock oscillators.
    if (!this.primed) {
      try {
        const buffer = this.ctx.createBuffer(1, 1, 22050);
        const source = this.ctx.createBufferSource();
        source.buffer = buffer;
        source.connect(this.ctx.destination);
        source.start(0);
        this.primed = true;
      } catch {
        // Ignore if context is not yet writable.
      }
    }
  }

  private tone(
    type: OscillatorType,
    startFreq: number,
    endFreq: number,
    duration: number,
    volume: number,
    delay = 0,
  ) {
    if (this.muted) return;
    this.unlock();
    const ctx = this.ctx;
    if (!ctx) return;

    const now = ctx.currentTime + delay;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(startFreq, now);
    if (endFreq !== startFreq) {
      osc.frequency.exponentialRampToValueAtTime(Math.max(30, endFreq), now + duration);
    }

    gain.gain.setValueAtTime(0.0001, now);
    gain.gain.linearRampToValueAtTime(volume, now + 0.01);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + duration);

    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start(now);
    osc.stop(now + duration + 0.02);
  }

  public flap() {
    this.tone('square', 220, 440, 0.075, 0.065);
    this.tone('triangle', 320, 560, 0.06, 0.05);
  }

  public score() {
    this.tone('square', 659.25, 659.25, 0.06, 0.055, 0);
    this.tone('square', 987.77, 987.77, 0.11, 0.055, 0.055);
  }

  public coin(streak: number) {
    const semitoneBoost = Math.min(streak - 1, 7) * 0.055;
    const base = 880 * Math.pow(2, semitoneBoost);
    this.tone('square', base, base, 0.055, 0.05, 0);
    this.tone('square', base * 1.498, base * 1.498, 0.095, 0.055, 0.045);
  }

  public powerUp(type: PowerUpType) {
    if (type === 'shield') {
      this.tone('triangle', 392, 523.25, 0.08, 0.08, 0);
      this.tone('triangle', 523.25, 783.99, 0.14, 0.085, 0.07);
    } else if (type === 'snowball') {
      this.tone('triangle', 659.25, 880, 0.07, 0.08, 0);
      this.tone('sine', 1046.5, 1318.5, 0.14, 0.075, 0.06);
      this.tone('triangle', 1318.5, 1567.98, 0.12, 0.05, 0.11);
    } else if (type === 'magnet') {
      this.tone('sawtooth', 300, 620, 0.09, 0.045, 0);
      this.tone('square', 620, 920, 0.12, 0.05, 0.08);
    } else if (type === 'laser') {
      this.tone('sawtooth', 1240, 260, 0.16, 0.08, 0);
      this.tone('square', 880, 180, 0.14, 0.06, 0.02);
    } else if (type === 'turbo') {
      this.tone('sawtooth', 260, 740, 0.18, 0.075, 0);
      this.tone('triangle', 440, 1080, 0.2, 0.07, 0.05);
    } else {
      this.tone('triangle', 740, 370, 0.14, 0.08, 0);
      this.tone('triangle', 520, 260, 0.16, 0.07, 0.09);
    }
  }

  public shieldBreak() {
    this.tone('sawtooth', 520, 120, 0.18, 0.085, 0);
    this.tone('square', 880, 260, 0.12, 0.06, 0.04);
  }

  public hit() {
    this.tone('sawtooth', 190, 58, 0.16, 0.11, 0);
    this.tone('square', 110, 42, 0.14, 0.09, 0.01);
  }

  public die() {
    this.tone('triangle', 280, 75, 0.34, 0.085, 0.08);
  }

  public click() {
    this.tone('square', 520, 680, 0.045, 0.04, 0);
  }

  public newRecord() {
    const notes = [523.25, 659.25, 783.99, 1046.5];
    notes.forEach((freq, i) => {
      this.tone('square', freq, freq, 0.11, 0.055, i * 0.075);
    });
  }

  public achievement() {
    const notes = [587.33, 739.99, 880, 1174.66];
    notes.forEach((freq, i) => {
      this.tone('triangle', freq, freq, 0.11, 0.08, i * 0.065);
    });
  }

  public rankUp() {
    this.tone('square', 659.25, 783.99, 0.08, 0.055, 0);
    this.tone('square', 987.77, 1318.5, 0.14, 0.06, 0.07);
  }

  public steal(gained: boolean) {
    if (gained) {
      this.tone('sawtooth', 440, 880, 0.08, 0.055, 0);
      this.tone('square', 880, 1244.5, 0.1, 0.055, 0.06);
    } else {
      this.tone('sawtooth', 520, 210, 0.12, 0.06, 0);
      this.tone('triangle', 260, 130, 0.14, 0.06, 0.06);
    }
  }

  public laserFire() {
    this.tone('sawtooth', 1400, 240, 0.18, 0.085, 0);
    this.tone('square', 920, 160, 0.15, 0.055, 0.03);
  }

  public turboBoost() {
    this.tone('sawtooth', 220, 660, 0.16, 0.07, 0);
    this.tone('square', 520, 1180, 0.18, 0.05, 0.04);
  }

  public raceTurn() {
    this.tone('triangle', 493.88, 659.25, 0.1, 0.07, 0);
    this.tone('triangle', 659.25, 783.99, 0.12, 0.07, 0.09);
  }

  public raceFinish() {
    const notes = [523.25, 659.25, 783.99, 1046.5, 1318.5];
    notes.forEach((f, i) => this.tone('square', f, f, 0.12, 0.055, i * 0.07));
  }

  public bossHit() {
    this.tone('square', 320, 120, 0.12, 0.09, 0);
    this.tone('sawtooth', 220, 90, 0.14, 0.08, 0.03);
  }

  public bossDefeat() {
    const notes = [392, 523.25, 659.25, 783.99, 1046.5];
    notes.forEach((f, i) => this.tone('triangle', f, f * 1.02, 0.16, 0.09, i * 0.085));
  }
}

export const arcadeAudio = new ArcadeAudio();
