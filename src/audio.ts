/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

class SoundEffectsManager {
  private ctx: AudioContext | null = null;
  private isMuted: boolean = false;

  private initContext() {
    if (!this.ctx) {
      this.ctx = new (window.AudioContext || (window as any).webkitAudioContext)();
    }
    if (this.ctx.state === 'suspended') {
      this.ctx.resume();
    }
  }

  setMute(muted: boolean) {
    this.isMuted = muted;
    if (!muted) {
      this.initContext();
    }
  }

  getMuted(): boolean {
    return this.isMuted;
  }

  private playTone(
    freqs: number[],
    durations: number[],
    type: OscillatorType = 'sine',
    volume: number = 0.1,
    glide: boolean = false
  ) {
    if (this.isMuted) return;
    try {
      this.initContext();
      if (!this.ctx) return;

      const osc = this.ctx.createOscillator();
      const gain = this.ctx.createGain();

      osc.type = type;
      osc.connect(gain);
      gain.connect(this.ctx.destination);

      let time = this.ctx.currentTime;
      gain.gain.setValueAtTime(0, time);
      gain.gain.linearRampToValueAtTime(volume, time + 0.02);

      let currentFreq = freqs[0];
      osc.frequency.setValueAtTime(currentFreq, time);

      for (let i = 0; i < freqs.length; i++) {
        const nextTime = time + durations[i];
        if (glide && i > 0) {
          osc.frequency.exponentialRampToValueAtTime(freqs[i], nextTime);
        } else if (i > 0) {
          osc.frequency.setValueAtTime(freqs[i], time);
        }
        time = nextTime;
      }

      gain.gain.setValueAtTime(volume, time - 0.05);
      gain.gain.exponentialRampToValueAtTime(0.001, time);

      osc.start();
      osc.stop(time);
    } catch (e) {
      console.warn('Audio play failure:', e);
    }
  }

  // Transform sound: elegant synth sweep upwards with white noise burst
  playTransform() {
    this.playTone([220, 440, 880], [0.08, 0.08, 0.15], 'triangle', 0.15, true);
  }

  // Seeker hit/whack: punchy mid-to-low impact
  playWhack() {
    this.playTone([180, 80], [0.05, 0.12], 'sawtooth', 0.15, true);
  }

  // Hit regular prop: heavy dead wood block clonk
  playClonk() {
    this.playTone([120, 60], [0.06, 0.1], 'sine', 0.18, false);
  }

  // Hit hidden prop: electric zzap + squeaky damage sound
  playDamage() {
    this.playTone([600, 300, 900], [0.06, 0.06, 0.15], 'sawtooth', 0.12, true);
  }

  // Decoy spawn: wind puff
  playSmoke() {
    this.playTone([200, 100, 30], [0.05, 0.08, 0.1], 'triangle', 0.15, true);
  }

  // Sonar radar: crystal ping
  playRadar() {
    this.playTone([987.77, 1318.51, 1975.53], [0.08, 0.08, 0.35], 'sine', 0.08, true);
  }

  // Standard select / blip
  playClick() {
    this.playTone([600, 800], [0.04, 0.05], 'sine', 0.08, false);
  }

  // Cute taunts
  playTaunt(type: number = 0) {
    if (type === 0) {
      // High-pitched slide whistle
      this.playTone([440, 880, 660, 1200], [0.1, 0.15, 0.1, 0.2], 'sine', 0.1, true);
    } else if (type === 1) {
      // Gameboy retro jump-up
      this.playTone([329.63, 392.00, 523.25, 659.25], [0.08, 0.08, 0.08, 0.15], 'triangle', 0.12, false);
    } else {
      // Sarcastic low-high
      this.playTone([220, 180, 440], [0.1, 0.1, 0.2], 'triangle', 0.1, true);
    }
  }

  // Death / Defeat sound
  playGameOver() {
    this.playTone([392, 349.23, 311.13, 196], [0.18, 0.18, 0.18, 0.45], 'triangle', 0.15, true);
  }

  // Victory fanfare!
  playVictory() {
    this.playTone(
      [523.25, 659.25, 783.99, 1046.50, 1318.51],
      [0.08, 0.08, 0.08, 0.15, 0.35],
      'sine',
      0.15,
      false
    );
  }
}

export const sfx = new SoundEffectsManager();
