// Procedural retro chiptune & office SFX engine using Web Audio API (zero external files)
class RetroAudio {
  private ctx: AudioContext | null = null;
  public muted = false;
  private crashoutTimer: number | null = null;
  private crashoutStep = 0;

  private ensureCtx(): AudioContext | null {
    if (this.muted) return null;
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

  public unlock(): void {
    this.ensureCtx();
  }

  public toggleMute(): boolean {
    this.muted = !this.muted;
    if (this.muted) {
      this.stopCrashoutMusic();
    }
    return this.muted;
  }

  private tone(
    freq: number,
    duration: number,
    type: OscillatorType = 'square',
    volume = 0.08,
    delay = 0,
    slideTo?: number
  ): void {
    const ctx = this.ensureCtx();
    if (!ctx) return;
    const now = ctx.currentTime + delay;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, now);
    if (slideTo) {
      osc.frequency.exponentialRampToValueAtTime(Math.max(20, slideTo), now + duration);
    }
    gain.gain.setValueAtTime(volume, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + duration);
    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start(now);
    osc.stop(now + duration + 0.02);
  }

  private noise(duration: number, volume = 0.08, delay = 0, filterFreq = 1200): void {
    const ctx = this.ensureCtx();
    if (!ctx) return;
    const now = ctx.currentTime + delay;
    const bufferSize = Math.floor(ctx.sampleRate * duration);
    const buffer = ctx.createBuffer(1, bufferSize, ctx.sampleRate);
    const data = buffer.getChannelData(0);
    for (let i = 0; i < bufferSize; i++) {
      data[i] = Math.random() * 2 - 1;
    }
    const src = ctx.createBufferSource();
    src.buffer = buffer;
    const filter = ctx.createBiquadFilter();
    filter.type = 'bandpass';
    filter.frequency.setValueAtTime(filterFreq, now);
    const gain = ctx.createGain();
    gain.gain.setValueAtTime(volume, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + duration);
    src.connect(filter);
    filter.connect(gain);
    gain.connect(ctx.destination);
    src.start(now);
  }

  // Iconic Pokémon [!] sightline ambush jingle
  public playAlert(): void {
    this.tone(880, 0.07, 'square', 0.1, 0);
    this.tone(1320, 0.14, 'square', 0.11, 0.07);
    this.tone(1760, 0.18, 'square', 0.09, 0.15);
  }

  // Typewriter dialogue blip
  public playBlip(pitch = 460): void {
    this.tone(pitch + (Math.random() * 40 - 20), 0.032, 'square', 0.035);
  }

  // Footstep tick
  public playStep(): void {
    this.noise(0.03, 0.02, 0, 500 + Math.random() * 200);
  }

  // Kevin's obnoxious desk-mate snort!
  public playSnort(): void {
    this.noise(0.18, 0.08, 0, 900);
    this.tone(185, 0.16, 'sawtooth', 0.045, 0.02, 110);
    this.noise(0.09, 0.06, 0.18, 1500);
  }

  // Slack / Teams notification ping
  public playSlackPing(): void {
    this.tone(740, 0.06, 'triangle', 0.08, 0);
    this.tone(1110, 0.1, 'triangle', 0.08, 0.065);
  }

  // Coffee / Energy drink slurp + chime
  public playCoffee(): void {
    this.tone(440, 0.07, 'triangle', 0.07, 0, 660);
    this.tone(660, 0.07, 'triangle', 0.07, 0.08, 880);
    this.tone(880, 0.15, 'triangle', 0.08, 0.16);
  }

  // Slapstick punch / kick thud + comic boing
  public playPunch(): void {
    this.noise(0.14, 0.16, 0, 350);
    this.tone(180, 0.16, 'sawtooth', 0.14, 0, 42);
    this.tone(520, 0.12, 'square', 0.07, 0.12, 240);
  }

  // Ticket fixed / cash earned
  public playSuccess(): void {
    this.tone(523.25, 0.08, 'square', 0.07, 0);
    this.tone(659.25, 0.08, 'square', 0.07, 0.08);
    this.tone(783.99, 0.08, 'square', 0.07, 0.16);
    this.tone(1046.5, 0.2, 'square', 0.08, 0.24);
  }

  // Bad / HR Warning sting
  public playWarning(): void {
    this.tone(240, 0.12, 'sawtooth', 0.09, 0);
    this.tone(180, 0.22, 'sawtooth', 0.1, 0.13);
  }

  // Intrusive thought hover rumble
  public playIntrusiveHover(): void {
    this.tone(110, 0.09, 'sawtooth', 0.055, 0, 88);
  }

  // Frantic chiptune alarm bassline during Legendary Crashout
  public startCrashoutMusic(): void {
    if (this.crashoutTimer !== null || this.muted) return;
    const bass = [110, 110, 146.8, 130.8, 110, 164.8, 146.8, 130.8];
    const lead = [440, 0, 523.25, 493.88, 440, 659.25, 587.33, 523.25];
    this.crashoutStep = 0;
    this.crashoutTimer = window.setInterval(() => {
      if (this.muted) return;
      const i = this.crashoutStep % bass.length;
      this.tone(bass[i], 0.11, 'sawtooth', 0.065);
      if (lead[i] > 0) {
        this.tone(lead[i], 0.09, 'square', 0.045, 0.02);
      }
      if (i % 2 === 0) {
        this.noise(0.05, 0.04, 0, 2400);
      }
      this.crashoutStep++;
    }, 155);
  }

  public stopCrashoutMusic(): void {
    if (this.crashoutTimer !== null) {
      clearInterval(this.crashoutTimer);
      this.crashoutTimer = null;
    }
  }
}

export const audio = new RetroAudio();
