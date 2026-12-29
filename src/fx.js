// Brief synthesized effects. The first user gesture opens the audio device.
class ArcadeFX {
  constructor() {
    this.context = null;
    this.master = null;
    this.noise = null;
    this.muted = false;
  }

  unlock() {
    try {
      if (!this.context) {
        const Audio = window.AudioContext || window.webkitAudioContext;
        if (!Audio) return;
        const context = new Audio();
        this.context = context;
        this.master = context.createGain();
        this.master.gain.value = this.muted ? 0 : 0.27;
        const limiter = this.limiter = context.createDynamicsCompressor();
        limiter.threshold.value = -15;
        limiter.knee.value = 8;
        limiter.ratio.value = 12;
        limiter.attack.value = 0.003;
        limiter.release.value = 0.07;
        this.master.connect(limiter);
        // Short shot transients can cross the compressor during a boss chorus.
        // Leave normal samples untouched and round only the last few dB.
        if(context.createWaveShaper){
          const ceiling=context.createWaveShaper();
          ceiling.curve=Float32Array.from({length:2049},(_,i)=>{
            const x=i/1024-1,level=Math.abs(x);
            return level<.72?x:Math.sign(x)*(.72+.24*Math.tanh((level-.72)/.24));
          });
          limiter.connect(ceiling).connect(context.destination);
        }else limiter.connect(context.destination);

        const frames = Math.round(context.sampleRate * 0.6);
        this.noise = context.createBuffer(1, frames, context.sampleRate);
        const samples = this.noise.getChannelData(0);
        for (let i = 0; i < frames; i++) {
          samples[i] = Math.random() * 2 - 1;
        }
      }

      if (this.context.state === 'suspended') {
        this.context.resume().catch(() => {});
      }
    } catch {
      // The game also runs if the browser cannot open audio.
    }
  }

  mute(value) {
    this.muted = Boolean(value);
    if (this.master) {
      this.master.gain.setTargetAtTime(this.muted ? 0 : 0.27, this.context.currentTime, 0.012);
    }
  }

  play(name) {
    if (name === 'taunt') return radio.shout();
    const context = this.context;
    if (this.muted || context?.state !== 'running' || !this.noise) return;
    const now = context.currentTime;

    // Each layer ramps in and out so sources start and stop without pops.
    const voice = (source, output, at, length, volume) => {
      const gain = context.createGain();
      gain.gain.setValueAtTime(0.0001, at);
      gain.gain.exponentialRampToValueAtTime(volume, at + Math.min(0.007, length * 0.15));
      gain.gain.exponentialRampToValueAtTime(0.0001, at + length);
      output.connect(gain).connect(this.master);
      source.start(at);
      source.stop(at + length + 0.004);
      source.onended = () => {
        source.disconnect();
        if (output !== source) output.disconnect();
        gain.disconnect();
      };
    };

    const tone = (shape, start, end, length, volume, delay = 0) => {
      const oscillator = context.createOscillator();
      const at = now + delay;
      oscillator.type = shape;
      oscillator.frequency.setValueAtTime(start, at);
      oscillator.frequency.exponentialRampToValueAtTime(end, at + length);
      voice(oscillator, oscillator, at, length, volume);
    };

    const grit = (start, end, length, volume, delay = 0) => {
      const source = context.createBufferSource();
      source.buffer = this.noise;
      const filter = context.createBiquadFilter();
      const at = now + delay;
      filter.type = 'bandpass';
      filter.Q.value = 0.65;
      filter.frequency.setValueAtTime(start, at);
      filter.frequency.exponentialRampToValueAtTime(end, at + length);
      source.connect(filter);
      voice(source, filter, at, length, volume);
    };

    switch (name) {
      case 'shot':
        tone('triangle', 174, 48, 0.111, 0.73);
        tone('sawtooth', 535, 134, 0.058, 0.2);
        grit(4100, 650, 0.075, 0.53);
        break;
      case 'kill':
        grit(2500, 210, 0.175, 0.71);
        tone('square', 148, 64, 0.102, 0.17);
        tone('triangle', 895, 510, 0.088, 0.18, 0.07);
        break;
      case 'hit':
        tone('square', 965, 575, 0.045, 0.15);
        grit(2900, 1100, 0.065, 0.26);
        break;
      case 'reload':
        grit(1250, 450, 0.115, 0.39);
        tone('triangle', 328, 109, 0.073, 0.27, 0.13);
        grit(1500, 2200, 0.12, 0.41, 0.30);
        tone('triangle', 470, 136, 0.08, 0.43, 0.43);
        break;
      case 'hurt':
        grit(790, 140, 0.188, 0.60);
        tone('sawtooth', 111, 49, 0.24, 0.43);
        tone('square', 238, 189, 0.12, 0.14, 0.077);
        break;
      case 'pulse':
        tone('sine', 90, 580, 0.16, 0.44);
        tone('triangle', 1350, 86, 0.24, 0.49, 0.12);
        grit(4200, 310, 0.30, 0.51, 0.12);
        break;
      case 'wave':
        tone('square', 760, 660, 0.088, 0.15);
        tone('square', 760, 660, 0.088, 0.15, 0.128);
        grit(1800, 680, 0.10, 0.25, 0.26);
        tone('triangle', 460, 230, 0.15, 0.35, 0.26);
        break;
      case 'over':
        grit(2700, 340, 0.30, 0.45);
        tone('sawtooth', 320, 54, 0.52, 0.26);
        tone('sine', 78, 40, 0.46, 0.50, 0.10);
        break;
      case 'click':
        tone('triangle', 720, 570, 0.061, 0.25);
        break;
      case 'empty':
        tone('triangle', 225, 110, 0.05, 0.26);
        grit(2100, 850, 0.039, 0.34);
        break;
    }
  }
}
