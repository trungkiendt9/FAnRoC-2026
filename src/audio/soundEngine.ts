class SoundEngine {
  private ctx: AudioContext | null = null;
  private muted = false;
  private rotorOsc: OscillatorNode | null = null;
  private rotorGain: GainNode | null = null;
  private rotorFilter: BiquadFilterNode | null = null;

  private ensureContext(): AudioContext | null {
    if (this.muted) return null;
    if (!this.ctx && typeof window !== 'undefined') {
      const AudioCtx = window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
      if (AudioCtx) {
        this.ctx = new AudioCtx();
      }
    }
    if (this.ctx && this.ctx.state === 'suspended') {
      this.ctx.resume().catch(() => {});
    }
    return this.ctx;
  }

  public setMuted(mute: boolean): void {
    this.muted = mute;
    if (this.rotorGain && this.ctx) {
      this.rotorGain.gain.setTargetAtTime(mute ? 0 : 0.015, this.ctx.currentTime, 0.05);
    }
  }

  public isMuted(): boolean {
    return this.muted;
  }

  public startRotorHum(): void {
    const ctx = this.ensureContext();
    if (!ctx || this.rotorOsc) return;

    const osc = ctx.createOscillator();
    const filter = ctx.createBiquadFilter();
    const gain = ctx.createGain();

    osc.type = 'sawtooth';
    osc.frequency.value = 115;

    filter.type = 'lowpass';
    filter.frequency.value = 320;
    filter.Q.value = 2.5;

    gain.gain.value = 0;

    osc.connect(filter);
    filter.connect(gain);
    gain.connect(ctx.destination);
    osc.start();

    this.rotorOsc = osc;
    this.rotorFilter = filter;
    this.rotorGain = gain;
  }

  public updateRotorHum(speedRatio: number, active: boolean): void {
    if (!this.ctx || !this.rotorOsc || !this.rotorGain || !this.rotorFilter) return;
    const now = this.ctx.currentTime;
    if (this.muted || !active) {
      this.rotorGain.gain.setTargetAtTime(0, now, 0.08);
      return;
    }
    const clamped = Math.max(0, Math.min(1.5, speedRatio));
    this.rotorOsc.frequency.setTargetAtTime(108 + clamped * 68, now, 0.06);
    this.rotorFilter.frequency.setTargetAtTime(280 + clamped * 380, now, 0.06);
    this.rotorGain.gain.setTargetAtTime(0.018 + clamped * 0.022, now, 0.06);
  }

  public stopRotorHum(): void {
    if (this.rotorGain && this.ctx) {
      this.rotorGain.gain.setTargetAtTime(0, this.ctx.currentTime, 0.05);
    }
  }

  public playCountdownBeep(finalGo = false): void {
    const ctx = this.ensureContext();
    if (!ctx) return;
    const now = ctx.currentTime;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();

    osc.type = finalGo ? 'triangle' : 'sine';
    osc.frequency.setValueAtTime(finalGo ? 880 : 520, now);
    if (finalGo) {
      osc.frequency.exponentialRampToValueAtTime(1174, now + 0.14);
    }

    gain.gain.setValueAtTime(0.14, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + (finalGo ? 0.34 : 0.18));

    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start(now);
    osc.stop(now + (finalGo ? 0.36 : 0.2));
  }

  public playWhistle(doubleBlast = false): void {
    const ctx = this.ensureContext();
    if (!ctx) return;
    const playBlast = (startOffset: number, dur: number) => {
      const t0 = ctx.currentTime + startOffset;
      const osc1 = ctx.createOscillator();
      const osc2 = ctx.createOscillator();
      const gain = ctx.createGain();

      osc1.type = 'sine';
      osc2.type = 'sine';
      osc1.frequency.setValueAtTime(2780, t0);
      osc2.frequency.setValueAtTime(2910, t0);

      gain.gain.setValueAtTime(0.001, t0);
      gain.gain.linearRampToValueAtTime(0.11, t0 + 0.02);
      gain.gain.setValueAtTime(0.11, t0 + dur - 0.04);
      gain.gain.exponentialRampToValueAtTime(0.001, t0 + dur);

      osc1.connect(gain);
      osc2.connect(gain);
      gain.connect(ctx.destination);
      osc1.start(t0);
      osc2.start(t0);
      osc1.stop(t0 + dur + 0.02);
      osc2.stop(t0 + dur + 0.02);
    };

    if (doubleBlast) {
      playBlast(0, 0.16);
      playBlast(0.22, 0.36);
    } else {
      playBlast(0, 0.28);
    }
  }

  public playGoal(isPlayerTeam: boolean): void {
    const ctx = this.ensureContext();
    if (!ctx) return;
    const notes = isPlayerTeam ? [523.25, 659.25, 783.99, 1046.5] : [440, 554.37, 659.25];
    notes.forEach((freq, idx) => {
      const t0 = ctx.currentTime + idx * 0.07;
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = 'triangle';
      osc.frequency.setValueAtTime(freq, t0);
      gain.gain.setValueAtTime(0.13, t0);
      gain.gain.exponentialRampToValueAtTime(0.001, t0 + 0.32);
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start(t0);
      osc.stop(t0 + 0.34);
    });
  }

  public playOffsideCleared(): void {
    const ctx = this.ensureContext();
    if (!ctx) return;
    const notes = [587.33, 880];
    notes.forEach((freq, idx) => {
      const t0 = ctx.currentTime + idx * 0.08;
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(freq, t0);
      gain.gain.setValueAtTime(0.09, t0);
      gain.gain.exponentialRampToValueAtTime(0.001, t0 + 0.2);
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start(t0);
      osc.stop(t0 + 0.22);
    });
  }

  public playInvalidOrWarning(): void {
    const ctx = this.ensureContext();
    if (!ctx) return;
    const t0 = ctx.currentTime;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = 'sawtooth';
    osc.frequency.setValueAtTime(240, t0);
    osc.frequency.linearRampToValueAtTime(160, t0 + 0.22);
    gain.gain.setValueAtTime(0.09, t0);
    gain.gain.exponentialRampToValueAtTime(0.001, t0 + 0.24);
    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start(t0);
    osc.stop(t0 + 0.25);
  }

  public playCollision(intensity: number): void {
    const ctx = this.ensureContext();
    if (!ctx) return;
    const strength = Math.max(0.15, Math.min(1, intensity));
    const t0 = ctx.currentTime;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(175 + strength * 70, t0);
    osc.frequency.exponentialRampToValueAtTime(52, t0 + 0.11);
    gain.gain.setValueAtTime(0.11 * strength, t0);
    gain.gain.exponentialRampToValueAtTime(0.001, t0 + 0.12);
    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start(t0);
    osc.stop(t0 + 0.13);
  }

  public playTickWarning(): void {
    const ctx = this.ensureContext();
    if (!ctx) return;
    const t0 = ctx.currentTime;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = 'square';
    osc.frequency.setValueAtTime(740, t0);
    gain.gain.setValueAtTime(0.045, t0);
    gain.gain.exponentialRampToValueAtTime(0.001, t0 + 0.08);
    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start(t0);
    osc.stop(t0 + 0.09);
  }
}

export const soundEngine = new SoundEngine();
