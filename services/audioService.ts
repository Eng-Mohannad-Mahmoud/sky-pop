class AudioService {
  private ctx: AudioContext | null = null;
  private masterGain: GainNode | null = null;
  private bgmOscillators: OscillatorNode[] = [];
  private isMuted: boolean = false;

  constructor() {
    // Context initialized on user interaction to comply with browser policies
  }

  init() {
    if (!this.ctx) {
      const AudioContextClass = window.AudioContext || (window as any).webkitAudioContext;
      this.ctx = new AudioContextClass();
      this.masterGain = this.ctx.createGain();
      this.masterGain.gain.value = 0.3; // Master volume
      this.masterGain.connect(this.ctx.destination);
    }
    if (this.ctx.state === 'suspended') {
      this.ctx.resume();
    }
  }

  toggleMute() {
    this.isMuted = !this.isMuted;
    if (this.masterGain) {
      this.masterGain.gain.setTargetAtTime(
        this.isMuted ? 0 : 0.3,
        this.ctx?.currentTime || 0,
        0.1
      );
    }
    return this.isMuted;
  }

  playPop(freqBase: number = 400) {
    if (!this.ctx || this.isMuted || !this.masterGain) return;

    const t = this.ctx.currentTime;
    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();

    // "Pop" sound: rapid frequency sweep + short envelope
    osc.frequency.setValueAtTime(freqBase, t);
    osc.frequency.exponentialRampToValueAtTime(freqBase * 0.1, t + 0.1);

    gain.gain.setValueAtTime(0.5, t);
    gain.gain.exponentialRampToValueAtTime(0.01, t + 0.1);

    osc.connect(gain);
    gain.connect(this.masterGain);

    osc.start(t);
    osc.stop(t + 0.1);
  }

  playMiss() {
    if (!this.ctx || this.isMuted || !this.masterGain) return;
    const t = this.ctx.currentTime;
    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();

    osc.type = 'triangle';
    osc.frequency.setValueAtTime(150, t);
    osc.frequency.linearRampToValueAtTime(100, t + 0.2);

    gain.gain.setValueAtTime(0.2, t);
    gain.gain.linearRampToValueAtTime(0, t + 0.2);

    osc.connect(gain);
    gain.connect(this.masterGain);
    osc.start(t);
    osc.stop(t + 0.2);
  }

  startBGM() {
    if (!this.ctx || !this.masterGain) return;
    this.stopBGM(); // Clear existing

    // Simple major chord pad
    const freqs = [261.63, 329.63, 392.00]; // C Major (C4, E4, G4)
    
    freqs.forEach((f, i) => {
      const osc = this.ctx!.createOscillator();
      const gain = this.ctx!.createGain();
      
      osc.type = 'sine';
      osc.frequency.value = f;
      
      // Subtle LFO for movement
      const lfo = this.ctx!.createOscillator();
      lfo.frequency.value = 0.1 + (i * 0.05);
      const lfoGain = this.ctx!.createGain();
      lfoGain.gain.value = 5; // Pitch wobble amount
      lfo.connect(lfoGain);
      lfoGain.connect(osc.frequency);
      lfo.start();

      gain.gain.value = 0.05; // Very quiet

      osc.connect(gain);
      gain.connect(this.masterGain!);
      osc.start();
      
      this.bgmOscillators.push(osc);
      this.bgmOscillators.push(lfo); // Keep track to stop later
    });
  }

  stopBGM() {
    this.bgmOscillators.forEach(o => o.stop());
    this.bgmOscillators = [];
  }
}

export const audioService = new AudioService();