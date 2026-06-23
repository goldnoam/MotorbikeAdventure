/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

// Web Audio API Synthesizer for Rafi's Motorbike Adventure
class GameAudio {
  private ctx: AudioContext | null = null;
  private isMuted: boolean = false;
  
  // Oscillators and nodes for persistent sounds
  private engineOsc: OscillatorNode | null = null;
  private engineGain: GainNode | null = null;
  
  private windNoiseNode: AudioWorkletNode | ScriptProcessorNode | null = null;
  private windFilter: BiquadFilterNode | null = null;
  private windGain: GainNode | null = null;
  
  // Background music scheduler
  private musicIntervalId: any = null;
  private masterGain: GainNode | null = null;
  
  private isInitialized: boolean = false;
  private activeNotes: { osc: OscillatorNode; gain: GainNode }[] = [];

  constructor() {
    this.isMuted = false;
  }

  // Set up Audio Context upon user interaction
  init() {
    if (this.isInitialized) return;
    try {
      const AudioContextClass = window.AudioContext || (window as any).webkitAudioContext;
      this.ctx = new AudioContextClass();
      
      this.masterGain = this.ctx.createGain();
      this.masterGain.gain.setValueAtTime(this.isMuted ? 0 : 0.8, this.ctx.currentTime);
      this.masterGain.connect(this.ctx.destination);
      
      this.startEngineSound();
      this.startWindSound();
      this.startMusic();
      
      this.isInitialized = true;
    } catch (e) {
      console.warn("Web Audio API not supported or blocked in this browser:", e);
    }
  }

  setMute(muted: boolean) {
    this.isMuted = muted;
    if (this.ctx && !muted && this.ctx.state === 'suspended') {
      this.ctx.resume().catch(e => console.warn("Error resuming AudioContext:", e));
    }
    if (this.masterGain && this.ctx) {
      try {
        this.masterGain.gain.setValueAtTime(muted ? 0 : 0.8, this.ctx.currentTime);
      } catch (e) {
        console.warn("Error setting gain volume:", e);
      }
    }
  }

  toggleMute(): boolean {
    this.setMute(!this.isMuted);
    return this.isMuted;
  }

  getMuteState(): boolean {
    return this.isMuted;
  }

  // Synthesize a continuous motorbike engine
  private startEngineSound() {
    if (!this.ctx || !this.masterGain) return;

    try {
      // Motorbike roar combines a sawtooth and a square wave for growl
      this.engineOsc = this.ctx.createOscillator();
      this.engineOsc.type = 'sawtooth';
      this.engineOsc.frequency.setValueAtTime(55, this.ctx.currentTime); // low pitch A1

      // Filter to make it sound rumbling and internal
      const engineFilter = this.ctx.createBiquadFilter();
      engineFilter.type = 'lowpass';
      engineFilter.frequency.setValueAtTime(220, this.ctx.currentTime);

      this.engineGain = this.ctx.createGain();
      this.engineGain.gain.setValueAtTime(0.08, this.ctx.currentTime); // low volume background hum

      // Connect
      this.engineOsc.connect(engineFilter);
      engineFilter.connect(this.engineGain);
      this.engineGain.connect(this.masterGain);

      this.engineOsc.start();
    } catch (e) {
      console.error("Error creating engine sound:", e);
    }
  }

  // Adjust engine sound frequency based on current game speed
  updateEnginePitch(scaledSpeed: number) { // scaledSpeed between 0 and 1
    if (!this.ctx || !this.engineOsc || !this.engineGain) return;
    
    // Prevent sudden spikes
    const now = this.ctx.currentTime;
    const targetFreq = 45 + scaledSpeed * 120; // 45Hz to 165Hz
    const targetVolume = 0.03 + scaledSpeed * 0.12; // Louder when driving fast
    
    this.engineOsc.frequency.setTargetAtTime(targetFreq, now, 0.1);
    this.engineGain.gain.setTargetAtTime(targetVolume, now, 0.15);
  }

  // Synthesize ambient blowing wind
  private startWindSound() {
    if (!this.ctx || !this.masterGain) return;

    try {
      // Create white noise via ScriptProcessor for compatibility
      const bufferSize = 2 * this.ctx.sampleRate;
      const noiseBuffer = this.ctx.createBuffer(1, bufferSize, this.ctx.sampleRate);
      const output = noiseBuffer.getChannelData(0);
      for (let i = 0; i < bufferSize; i++) {
        output[i] = Math.random() * 2 - 1;
      }

      const whiteNoise = this.ctx.createBufferSource();
      whiteNoise.buffer = noiseBuffer;
      whiteNoise.loop = true;

      // Bandpass filter to create wind "howl"
      this.windFilter = this.ctx.createBiquadFilter();
      this.windFilter.type = 'bandpass';
      this.windFilter.Q.setValueAtTime(3.0, this.ctx.currentTime);
      this.windFilter.frequency.setValueAtTime(400, this.ctx.currentTime);

      this.windGain = this.ctx.createGain();
      this.windGain.gain.setValueAtTime(0.01, this.ctx.currentTime); // low to start

      whiteNoise.connect(this.windFilter);
      this.windFilter.connect(this.windGain);
      this.windGain.connect(this.masterGain);

      whiteNoise.start();
    } catch (e) {
      console.error("Error starting wind sound:", e);
    }
  }

  // Update wind volume and sweep based on level wind speed
  updateWindIntensity(windSpeed: number) { // 0 to 100
    if (!this.ctx || !this.windGain || !this.windFilter) return;
    const now = this.ctx.currentTime;
    
    // Windy level (e.g. Coast) gets loud howling wind
    const volume = windSpeed > 0 ? 0.02 + (windSpeed / 100) * 0.12 : 0.01;
    // Sweep frequency sweeps with wind fluctuations
    const baseFreq = 300 + (windSpeed / 100) * 800 + Math.sin(now * 2) * 50;
    
    this.windGain.gain.setTargetAtTime(volume, now, 0.2);
    this.windFilter.frequency.setTargetAtTime(baseFreq, now, 0.3);
  }

  // Golden Acacia leaf collected chime (synth coin)
  playLeafCollect() {
    if (!this.ctx || !this.masterGain || this.isMuted) return;

    try {
      const now = this.ctx.currentTime;
      const osc1 = this.ctx.createOscillator();
      const osc2 = this.ctx.createOscillator();
      const gainNode = this.ctx.createGain();

      osc1.type = 'sine';
      osc2.type = 'sine';

      // Joyful chime: high pentatonic transition
      osc1.frequency.setValueAtTime(523.25, now); // C5
      osc1.frequency.setValueAtTime(659.25, now + 0.08); // E5
      
      osc2.frequency.setValueAtTime(783.99, now + 0.04); // G5
      osc2.frequency.setValueAtTime(1046.50, now + 0.12); // C6

      gainNode.gain.setValueAtTime(0.12, now);
      gainNode.gain.exponentialRampToValueAtTime(0.001, now + 0.35);

      osc1.connect(gainNode);
      osc2.connect(gainNode);
      gainNode.connect(this.masterGain);

      osc1.start(now);
      osc2.start(now);

      osc1.stop(now + 0.35);
      osc2.stop(now + 0.4);
    } catch (e) {
      // Fail silent
    }
  }

  // Crash sound simulation
  playCrash() {
    if (!this.ctx || !this.masterGain || this.isMuted) return;

    try {
      const now = this.ctx.currentTime;
      
      // Low bassy boom
      const boom = this.ctx.createOscillator();
      const boomGain = this.ctx.createGain();
      boom.type = 'triangle';
      boom.frequency.setValueAtTime(160, now);
      boom.frequency.exponentialRampToValueAtTime(30, now + 0.6);
      
      boomGain.gain.setValueAtTime(0.4, now);
      boomGain.gain.exponentialRampToValueAtTime(0.001, now + 0.6);
      
      boom.connect(boomGain);
      boomGain.connect(this.masterGain);
      boom.start(now);
      boom.stop(now + 0.6);

      // White noise blast for friction/crash debris
      const bufSize = this.ctx.sampleRate * 0.5; // 0.5 seconds
      const buffer = this.ctx.createBuffer(1, bufSize, this.ctx.sampleRate);
      const data = buffer.getChannelData(0);
      for (let i = 0; i < bufSize; i++) {
        data[i] = Math.random() * 2 - 1;
      }
      
      const noise = this.ctx.createBufferSource();
      noise.buffer = buffer;
      
      const noiseFilter = this.ctx.createBiquadFilter();
      noiseFilter.type = 'lowpass';
      noiseFilter.frequency.setValueAtTime(300, now);
      
      const noiseGain = this.ctx.createGain();
      noiseGain.gain.setValueAtTime(0.25, now);
      noiseGain.gain.exponentialRampToValueAtTime(0.001, now + 0.5);
      
      noise.connect(noiseFilter);
      noiseFilter.connect(noiseGain);
      noiseGain.connect(this.masterGain);
      
      noise.start(now);
      noise.stop(now + 0.55);
    } catch (e) {
      // Fail silent
    }
  }

  // Speed Boost powerup collected sound effect (futuristic rising sweep)
  playPowerUpBoost() {
    if (!this.ctx || !this.masterGain || this.isMuted) return;
    try {
      const now = this.ctx.currentTime;
      const osc = this.ctx.createOscillator();
      const gainNode = this.ctx.createGain();

      osc.type = 'sawtooth';
      osc.frequency.setValueAtTime(300, now);
      osc.frequency.exponentialRampToValueAtTime(1200, now + 0.4);

      // Add a resonant bandpass filter for swoosh effect
      const filter = this.ctx.createBiquadFilter();
      filter.type = 'bandpass';
      filter.Q.setValueAtTime(5, now);
      filter.frequency.setValueAtTime(400, now);
      filter.frequency.exponentialRampToValueAtTime(3000, now + 0.4);

      gainNode.gain.setValueAtTime(0.12, now);
      gainNode.gain.exponentialRampToValueAtTime(0.001, now + 0.45);

      osc.connect(filter);
      filter.connect(gainNode);
      gainNode.connect(this.masterGain);

      osc.start(now);
      osc.stop(now + 0.45);
    } catch (e) {}
  }

  // Energy Shield powerup collected sound effect (pulsing sci-fi resonance)
  playPowerUpShield() {
    if (!this.ctx || !this.masterGain || this.isMuted) return;
    try {
      const now = this.ctx.currentTime;
      const osc1 = this.ctx.createOscillator();
      const osc2 = this.ctx.createOscillator();
      const gainNode = this.ctx.createGain();

      osc1.type = 'sine';
      osc2.type = 'triangle';

      osc1.frequency.setValueAtTime(440, now);
      osc1.frequency.linearRampToValueAtTime(880, now + 0.3);

      // detune osc2 slightly for rich chorus/phaser vibe
      osc2.frequency.setValueAtTime(443, now);
      osc2.frequency.linearRampToValueAtTime(886, now + 0.3);

      gainNode.gain.setValueAtTime(0.15, now);
      gainNode.gain.exponentialRampToValueAtTime(0.001, now + 0.5);

      osc1.connect(gainNode);
      osc2.connect(gainNode);
      gainNode.connect(this.masterGain);

      osc1.start(now);
      osc2.start(now);

      osc1.stop(now + 0.5);
      osc2.stop(now + 0.5);
    } catch (e) {}
  }

  // Level Clear chime
  playLevelClear() {
    if (!this.ctx || !this.masterGain || this.isMuted) return;

    try {
      const now = this.ctx.currentTime;
      const notes = [261.63, 329.63, 392.00, 523.25, 659.25, 783.99, 1046.50]; // Arpeggio C Major
      
      notes.forEach((freq, idx) => {
        const osc = this.ctx!.createOscillator();
        const gainNode = this.ctx!.createGain();
        
        osc.type = 'triangle';
        osc.frequency.setValueAtTime(freq, now + idx * 0.08);
        
        gainNode.gain.setValueAtTime(0.08, now + idx * 0.08);
        gainNode.gain.exponentialRampToValueAtTime(0.001, now + idx * 0.08 + 0.5);
        
        osc.connect(gainNode);
        gainNode.connect(this.masterGain!);
        
        osc.start(now + idx * 0.08);
        osc.stop(now + idx * 0.08 + 0.55);
      });
    } catch (e) {
      // Fail silent
    }
  }

  // Play a procedural background music track (Retro Safari Synth Wave)
  private startMusic() {
    if (!this.ctx) return;
    
    let step = 0;
    // Chords progression in A minor: Am (A, C, E), G (G, B, D), F (F, A, C), Em (E, G, B)
    const chords = [
      [220, 261.63, 329.63], // Am
      [196, 246.94, 293.66], // G
      [174.61, 220, 261.63], // F
      [164.81, 196, 246.94]  // Em
    ];
    
    // Lead melody note pool (pentatonic A minor: A, C, D, E, G)
    const melodyNotes = [440, 523.25, 587.33, 659.25, 783.99, 880];

    // Every 450ms, schedule a step
    this.musicIntervalId = setInterval(() => {
      try {
        if (this.isMuted || !this.ctx || this.ctx.state === 'suspended') return;
        
        const now = this.ctx.currentTime;
        const beat = step % 8;
        const chordIndex = Math.floor(step / 8) % chords.length;
        
        // On beat 0, play chord base pads
        if (beat === 0) {
          chords[chordIndex].forEach(freq => {
            this.playSynthPad(freq, 1.8, 0.015);
          });
        }

        // Play driving retro retro bassline on beats 0, 2, 4, 6
        if (beat % 2 === 0) {
          const rootNote = chords[chordIndex][0] / 2; // drop an octave
          this.playSynthBass(rootNote, 0.22, 0.04);
        }
        
        // Play a playful high melody occasionally on 1, 3, 4, 6, 7
        if (step % 2 !== 0 && Math.random() > 0.3) {
          // pick note related to chord
          const noteIndex = Math.floor(Math.random() * melodyNotes.length);
          const pitch = melodyNotes[noteIndex];
          this.playSynthMelody(pitch, 0.25, 0.025);
        }

        step++;
      } catch (e) {
        // Fail silent if audio context is in a weird state
      }
    }, 450);
  }

  private playSynthPad(freq: number, duration: number, volume: number) {
    if (!this.ctx || !this.masterGain) return;
    try {
      const now = this.ctx.currentTime;
      const osc = this.ctx.createOscillator();
      const gain = this.ctx.createGain();
      
      osc.type = 'triangle';
      osc.frequency.setValueAtTime(freq, now);
      
      gain.gain.setValueAtTime(0, now);
      gain.gain.linearRampToValueAtTime(volume, now + 0.3); // Slow attack
      gain.gain.exponentialRampToValueAtTime(0.0001, now + duration);
      
      osc.connect(gain);
      gain.connect(this.masterGain);
      osc.start(now);
      osc.stop(now + duration + 0.1);
    } catch (e) {}
  }

  private playSynthBass(freq: number, duration: number, volume: number) {
    if (!this.ctx || !this.masterGain) return;
    try {
      const now = this.ctx.currentTime;
      const osc = this.ctx.createOscillator();
      const gain = this.ctx.createGain();
      
      osc.type = 'sine'; // clean subby bass
      osc.frequency.setValueAtTime(freq, now);
      
      gain.gain.setValueAtTime(volume, now);
      gain.gain.exponentialRampToValueAtTime(0.001, now + duration);
      
      osc.connect(gain);
      gain.connect(this.masterGain);
      osc.start(now);
      osc.stop(now + duration + 0.05);
    } catch (e) {}
  }

  private playSynthMelody(freq: number, duration: number, volume: number) {
    if (!this.ctx || !this.masterGain) return;
    try {
      const now = this.ctx.currentTime;
      const osc = this.ctx.createOscillator();
      const gain = this.ctx.createGain();
      
      osc.type = 'sine';
      osc.frequency.setValueAtTime(freq, now);
      
      gain.gain.setValueAtTime(volume, now);
      gain.gain.exponentialRampToValueAtTime(0.001, now + duration);
      
      osc.connect(gain);
      gain.connect(this.masterGain);
      osc.start(now);
      osc.stop(now + duration + 0.05);
    } catch (e) {}
  }

  // Resume or suspend audio based on tab focus or game page lifecycle
  stop() {
    if (this.musicIntervalId) {
      clearInterval(this.musicIntervalId);
      this.musicIntervalId = null;
    }
    
    if (this.engineOsc) {
      try { this.engineOsc.stop(); } catch (e) {}
      this.engineOsc = null;
    }
    
    this.isInitialized = false;
  }
}

export const gameAudio = new GameAudio();
