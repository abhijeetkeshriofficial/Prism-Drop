// Procedural Web Audio API sound synthesizer — crisp, warm, zero external files

class SoundEngine {
  private ctx: AudioContext | null = null;
  private muted = false;

  public setMuted(muted: boolean) {
    this.muted = muted;
  }

  public isMuted(): boolean {
    return this.muted;
  }

  private ensureContext(): AudioContext | null {
    if (this.muted || typeof window === 'undefined') return null;
    if (!this.ctx) {
      const AudioCtx =
        window.AudioContext ||
        (window as unknown as { webkitAudioContext: typeof AudioContext })
          .webkitAudioContext;
      if (!AudioCtx) return null;
      this.ctx = new AudioCtx();
    }
    if (this.ctx.state === 'suspended') {
      this.ctx.resume().catch(() => {});
    }
    return this.ctx;
  }

  public unlock() {
    this.ensureContext();
  }

  private tone(
    freq: number,
    duration: number,
    type: OscillatorType,
    volume: number,
    delay = 0,
    slideTo?: number
  ) {
    const ctx = this.ensureContext();
    if (!ctx) return;

    const now = ctx.currentTime + delay;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, now);
    if (slideTo !== undefined) {
      osc.frequency.exponentialRampToValueAtTime(Math.max(40, slideTo), now + duration);
    }

    gain.gain.setValueAtTime(0.0001, now);
    gain.gain.linearRampToValueAtTime(volume, now + 0.012);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + duration);

    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start(now);
    osc.stop(now + duration + 0.02);
  }

  public pickup() {
    this.tone(420, 0.055, 'triangle', 0.09, 0, 560);
  }

  public place(combo = 0) {
    const base = 180 + Math.min(combo, 8) * 18;
    this.tone(base, 0.09, 'sine', 0.14, 0, base * 0.65);
    this.tone(base * 2.2, 0.06, 'triangle', 0.06, 0.01);
  }

  public invalid() {
    this.tone(150, 0.08, 'sawtooth', 0.05, 0, 110);
  }

  public clearLines(lineCount: number, combo: number) {
    // Pentatonic chime cascade rising with combo
    const scale = [523.25, 587.33, 659.25, 783.99, 880.0, 1046.5, 1174.66, 1318.51];
    const startIdx = Math.min(scale.length - 4, Math.max(0, combo - 1));
    const notes = Math.min(6, 2 + lineCount);

    for (let i = 0; i < notes; i++) {
      const f = scale[Math.min(scale.length - 1, startIdx + i)];
      this.tone(f, 0.28, 'sine', 0.11, i * 0.045);
      this.tone(f * 2, 0.18, 'triangle', 0.035, i * 0.045 + 0.01);
    }

    if (lineCount >= 2) {
      this.tone(110, 0.26, 'sine', 0.18, 0, 58);
    }
  }

  public fever() {
    const chord = [523.25, 659.25, 783.99, 1046.5, 1318.51];
    chord.forEach((f, i) => {
      this.tone(f, 0.45, 'triangle', 0.09, i * 0.055);
    });
  }

  public hammer() {
    this.tone(240, 0.12, 'square', 0.07, 0, 72);
    this.tone(860, 0.09, 'triangle', 0.08, 0.02, 320);
  }

  public beam() {
    this.tone(720, 0.34, 'sawtooth', 0.06, 0, 160);
    this.tone(1120, 0.28, 'sine', 0.09, 0.02, 420);
    this.tone(95, 0.25, 'sine', 0.14, 0, 48);
  }

  public shuffle() {
    this.tone(360, 0.06, 'triangle', 0.08, 0, 480);
    this.tone(480, 0.06, 'triangle', 0.08, 0.06, 620);
    this.tone(620, 0.08, 'triangle', 0.08, 0.12, 760);
  }

  public coin() {
    this.tone(987.77, 0.09, 'sine', 0.09, 0);
    this.tone(1318.51, 0.18, 'sine', 0.1, 0.06);
  }

  public purchase() {
    const fanfare = [523.25, 659.25, 783.99, 1046.5];
    fanfare.forEach((f, i) => {
      this.tone(f, 0.32, 'triangle', 0.11, i * 0.07);
    });
    this.tone(1567.98, 0.42, 'sine', 0.08, 0.28);
  }

  public victory() {
    const notes = [523.25, 659.25, 783.99, 1046.5, 987.77, 1318.51];
    notes.forEach((f, i) => {
      this.tone(f, 0.36, 'triangle', 0.11, i * 0.085);
    });
  }

  public gameOver() {
    const notes = [392.0, 349.23, 311.13, 261.63];
    notes.forEach((f, i) => {
      this.tone(f, 0.32, 'sine', 0.1, i * 0.11);
    });
  }

  public button() {
    this.tone(540, 0.04, 'sine', 0.06, 0, 620);
  }
}

export const sound = new SoundEngine();
