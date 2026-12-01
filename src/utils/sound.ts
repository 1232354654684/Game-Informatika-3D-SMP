class ProceduralSoundEngine {
  private ctx: AudioContext | null = null;
  private enabled = true;

  public setEnabled(enabled: boolean) {
    this.enabled = enabled;
  }

  private getContext(): AudioContext | null {
    if (!this.enabled) return null;
    if (typeof window === 'undefined') return null;
    if (!this.ctx) {
      const AudioCtx =
        window.AudioContext ||
        (window as unknown as { webkitAudioContext?: typeof AudioContext })
          .webkitAudioContext;
      if (AudioCtx) {
        this.ctx = new AudioCtx();
      }
    }
    if (this.ctx && this.ctx.state === 'suspended') {
      this.ctx.resume().catch(() => {});
    }
    return this.ctx;
  }

  private playTone(
    freq: number,
    duration: number,
    type: OscillatorType = 'sine',
    delay = 0,
    gainPeak = 0.12
  ) {
    const ctx = this.getContext();
    if (!ctx) return;
    try {
      const start = ctx.currentTime + delay;
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = type;
      osc.frequency.setValueAtTime(freq, start);
      gain.gain.setValueAtTime(0.001, start);
      gain.gain.exponentialRampToValueAtTime(gainPeak, start + 0.02);
      gain.gain.exponentialRampToValueAtTime(0.001, start + duration);
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start(start);
      osc.stop(start + duration + 0.02);
    } catch {
      // Abaikan jika browser memblokir audio sebelum interaksi
    }
  }

  playCorrect() {
    this.playTone(523.25, 0.12, 'triangle', 0, 0.14);
    this.playTone(659.25, 0.16, 'triangle', 0.08, 0.14);
    this.playTone(783.99, 0.22, 'triangle', 0.16, 0.12);
  }

  playWrong() {
    this.playTone(220, 0.16, 'sawtooth', 0, 0.08);
    this.playTone(175, 0.22, 'sawtooth', 0.12, 0.08);
  }

  playJump() {
    this.playTone(320, 0.08, 'sine', 0, 0.08);
    this.playTone(480, 0.1, 'sine', 0.05, 0.07);
  }

  playLevelUp() {
    const notes = [523.25, 659.25, 783.99, 1046.5];
    notes.forEach((n, i) => {
      this.playTone(n, 0.2, 'triangle', i * 0.09, 0.15);
    });
  }

  playClick() {
    this.playTone(600, 0.05, 'sine', 0, 0.05);
  }
}

export const soundEngine = new ProceduralSoundEngine();
