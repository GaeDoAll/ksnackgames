// Web Audio API Synthesizer for tactile office & dopamine gacha SFX

class SoundFX {
  constructor() {
    this.ctx = null;
    this.muted = false;
  }

  init() {
    if (!this.ctx) {
      const AudioCtx = window.AudioContext || window.webkitAudioContext;
      if (AudioCtx) {
        this.ctx = new AudioCtx();
      }
    }
    if (this.ctx && this.ctx.state === 'suspended') {
      this.ctx.resume();
    }
  }

  toggleMute() {
    this.muted = !this.muted;
    return this.muted;
  }

  playTone(freq, duration, type = 'sine', volume = 0.08, delay = 0) {
    if (this.muted) return;
    this.init();
    if (!this.ctx) return;

    const now = this.ctx.currentTime + delay;
    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, now);

    gain.gain.setValueAtTime(0.001, now);
    gain.gain.exponentialRampToValueAtTime(volume, now + 0.015);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + duration);

    osc.connect(gain);
    gain.connect(this.ctx.destination);
    osc.start(now);
    osc.stop(now + duration + 0.02);
  }

  click() {
    this.playTone(620, 0.06, 'triangle', 0.06);
  }

  coin() {
    this.playTone(987.77, 0.08, 'sine', 0.08, 0);
    this.playTone(1318.51, 0.16, 'sine', 0.08, 0.07);
  }

  success() {
    this.playTone(523.25, 0.1, 'triangle', 0.08, 0);
    this.playTone(659.25, 0.1, 'triangle', 0.08, 0.08);
    this.playTone(783.99, 0.18, 'triangle', 0.09, 0.16);
  }

  danger() {
    this.playTone(220, 0.14, 'sawtooth', 0.06, 0);
    this.playTone(175, 0.22, 'sawtooth', 0.06, 0.12);
  }

  gachaRoll() {
    const notes = [440, 493.88, 554.37, 659.25, 783.99, 880];
    notes.forEach((n, idx) => {
      this.playTone(n, 0.09, 'sine', 0.06, idx * 0.06);
    });
  }

  gachaSSR() {
    const chord = [523.25, 659.25, 783.99, 1046.5];
    chord.forEach((n, idx) => {
      this.playTone(n, 0.45, 'triangle', 0.09, idx * 0.05);
    });
    this.playTone(1567.98, 0.5, 'sine', 0.07, 0.24);
  }

  crackBurst() {
    this.playTone(140, 0.15, 'sawtooth', 0.09, 0);
    this.playTone(98, 0.3, 'square', 0.08, 0.08);
  }
}

export const sfx = new SoundFX();
