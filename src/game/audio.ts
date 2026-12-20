export class SoundEngine {
  private ctx: AudioContext | null = null;
  private muted = false;
  private volume = 0.75;

  setMuted(muted: boolean): void {
    this.muted = muted;
  }

  setVolume(vol: number): void {
    this.volume = Math.max(0, Math.min(1, vol));
  }

  private ensureContext(): AudioContext | null {
    if (this.muted || this.volume <= 0.01) return null;
    if (!this.ctx) {
      const AudioCtx = window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
      if (!AudioCtx) return null;
      this.ctx = new AudioCtx();
    }
    if (this.ctx.state === 'suspended') {
      this.ctx.resume().catch(() => {});
    }
    return this.ctx;
  }

  private tone(
    freqStart: number,
    freqEnd: number,
    duration: number,
    type: OscillatorType,
    gainPeak: number,
    delay = 0,
  ): void {
    const ctx = this.ensureContext();
    if (!ctx) return;
    const now = ctx.currentTime + delay;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freqStart, now);
    if (freqEnd !== freqStart) {
      osc.frequency.exponentialRampToValueAtTime(Math.max(40, freqEnd), now + duration);
    }
    gain.gain.setValueAtTime(0.0001, now);
    gain.gain.linearRampToValueAtTime(gainPeak * this.volume, now + 0.015);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + duration);
    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start(now);
    osc.stop(now + duration + 0.02);
  }

  playLaneSwitch(): void {
    const pitch = 210 + (Math.random() - 0.5) * 32;
    this.tone(pitch, pitch * 1.45, 0.09, 'triangle', 0.14);
  }

  playJump(): void {
    this.tone(240, 520, 0.16, 'sine', 0.18);
  }

  playLand(): void {
    this.tone(145, 72, 0.09, 'triangle', 0.16);
  }

  playSlide(): void {
    this.tone(300, 125, 0.17, 'triangle', 0.12);
  }

  playCoin(combo: number): void {
    const semitones = Math.min(10, Math.max(0, combo));
    const base = 660 * Math.pow(2, semitones / 12);
    this.tone(base, base * 1.25, 0.11, 'sine', 0.13);
    this.tone(base * 1.5, base * 1.5, 0.09, 'triangle', 0.06, 0.03);
  }

  playPowerup(): void {
    this.tone(440, 660, 0.12, 'triangle', 0.15, 0);
    this.tone(660, 880, 0.14, 'triangle', 0.15, 0.08);
    this.tone(880, 1175, 0.18, 'sine', 0.14, 0.16);
  }

  playSkateboardOn(): void {
    this.tone(190, 390, 0.15, 'sawtooth', 0.08, 0);
    this.tone(392, 587, 0.18, 'triangle', 0.14, 0.06);
  }

  playShieldBreak(): void {
    this.tone(520, 160, 0.22, 'sawtooth', 0.13, 0);
    this.tone(340, 110, 0.25, 'triangle', 0.14, 0.05);
  }

  playHit(): void {
    this.tone(160, 58, 0.28, 'sawtooth', 0.18, 0);
    this.tone(95, 48, 0.3, 'triangle', 0.2, 0.03);
  }

  playVictory(): void {
    const notes = [523.25, 659.25, 783.99, 1046.5];
    notes.forEach((n, i) => {
      this.tone(n, n, 0.24, 'triangle', 0.15, i * 0.09);
    });
  }

  playChestOpen(): void {
    this.tone(392, 523.25, 0.14, 'triangle', 0.14, 0);
    this.tone(523.25, 659.25, 0.16, 'triangle', 0.14, 0.1);
    this.tone(783.99, 1046.5, 0.32, 'sine', 0.15, 0.2);
  }

  playStep(): void {
    this.tone(110 + Math.random() * 20, 68, 0.055, 'triangle', 0.05);
  }

  dispose(): void {
    if (this.ctx) {
      this.ctx.close().catch(() => {});
      this.ctx = null;
    }
  }
}
