/**
 * PREGAME CINEMATIC INTERACTION AUDIO ENGINE
 *
 * - Web Audio API procedural synthesis with zero asset loading latency
 * - Lazily initialized on first user gesture (pointerdown / click / keydown)
 * - Restrained, cinematic, subtle acoustics (warm analog tones, realistic crystal & card physics)
 * - Master Dynamics Compressor & Gain stage to prevent clipping and respect system volume
 * - Throttled trigger dispatching to eliminate audio overlapping / stuck nodes during rapid interaction
 */

class SoundManager {
  private ctx: AudioContext | null = null;
  private masterGain: GainNode | null = null;
  private compressor: DynamicsCompressorNode | null = null;
  private noiseBuffer: AudioBuffer | null = null;
  private isInitialized = false;
  private lastPlayTime: Record<string, number> = {};

  constructor() {
    if (typeof window !== 'undefined') {
      const unlockAudio = () => {
        this.init();
        window.removeEventListener('pointerdown', unlockAudio);
        window.removeEventListener('keydown', unlockAudio);
        window.removeEventListener('touchstart', unlockAudio);
      };
      window.addEventListener('pointerdown', unlockAudio, { passive: true, once: true });
      window.addEventListener('keydown', unlockAudio, { passive: true, once: true });
      window.addEventListener('touchstart', unlockAudio, { passive: true, once: true });
    }
  }

  public init() {
    if (this.ctx && this.ctx.state === 'running') return;

    try {
      const AudioCtxClass =
        window.AudioContext ||
        (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;

      if (!this.ctx && AudioCtxClass) {
        this.ctx = new AudioCtxClass();
      }

      if (this.ctx && this.ctx.state === 'suspended') {
        this.ctx.resume();
      }

      if (!this.masterGain && this.ctx) {
        this.masterGain = this.ctx.createGain();
        this.masterGain.gain.setValueAtTime(0.28, this.ctx.currentTime); // subtle baseline

        this.compressor = this.ctx.createDynamicsCompressor();
        this.compressor.threshold.setValueAtTime(-20, this.ctx.currentTime);
        this.compressor.knee.setValueAtTime(30, this.ctx.currentTime);
        this.compressor.ratio.setValueAtTime(10, this.ctx.currentTime);
        this.compressor.attack.setValueAtTime(0.003, this.ctx.currentTime);
        this.compressor.release.setValueAtTime(0.12, this.ctx.currentTime);

        this.masterGain.connect(this.compressor);
        this.compressor.connect(this.ctx.destination);
      }

      this.isInitialized = true;
    } catch {
      // Gracefully silent if Web Audio is unsupported
    }
  }

  private canPlay(soundKey: string, cooldownMs = 80): boolean {
    const now = Date.now();
    const last = this.lastPlayTime[soundKey] || 0;
    if (now - last < cooldownMs) {
      return false;
    }
    this.lastPlayTime[soundKey] = now;
    return true;
  }

  private getContext(): AudioContext | null {
    if (!this.isInitialized || !this.ctx) {
      this.init();
    }
    if (this.ctx && this.ctx.state === 'suspended') {
      this.ctx.resume();
    }
    return this.ctx;
  }

  private getNoiseBuffer(): AudioBuffer | null {
    const ctx = this.getContext();
    if (!ctx) return null;
    if (this.noiseBuffer) return this.noiseBuffer;
    try {
      const bufferSize = ctx.sampleRate * 1;
      const buffer = ctx.createBuffer(1, bufferSize, ctx.sampleRate);
      const data = buffer.getChannelData(0);
      for (let i = 0; i < bufferSize; i++) {
        data[i] = Math.random() * 2 - 1;
      }
      this.noiseBuffer = buffer;
      return buffer;
    } catch {
      return null;
    }
  }

  // ================================================================
  // 1. REALISTIC PLAYING CARDS SFX
  // ================================================================

  /**
   * Realistic playing card flick / snap on interaction/tap
   */
  public playCardSnap() {
    if (!this.canPlay('card_snap', 90)) return;
    const ctx = this.getContext();
    if (!ctx || !this.masterGain) return;

    const t = ctx.currentTime;

    // Layer 1: Crisp fibrous card edge flick (filtered noise impulse)
    const noiseBuffer = this.getNoiseBuffer();
    if (noiseBuffer) {
      const noise = ctx.createBufferSource();
      noise.buffer = noiseBuffer;

      const noiseFilter = ctx.createBiquadFilter();
      noiseFilter.type = 'bandpass';
      noiseFilter.frequency.setValueAtTime(3600 + (Math.random() - 0.5) * 400, t);
      noiseFilter.Q.setValueAtTime(2.8, t);

      const noiseGain = ctx.createGain();
      noiseGain.gain.setValueAtTime(0.0001, t);
      noiseGain.gain.linearRampToValueAtTime(0.14, t + 0.003);
      noiseGain.gain.exponentialRampToValueAtTime(0.0001, t + 0.045);

      noise.connect(noiseFilter);
      noiseFilter.connect(noiseGain);
      noiseGain.connect(this.masterGain);

      noise.start(t);
      noise.stop(t + 0.05);
    }

    // Layer 2: Cardstock body slap / resonance (subtle low-mid pop)
    const bodyOsc = ctx.createOscillator();
    const bodyGain = ctx.createGain();
    const bodyFilter = ctx.createBiquadFilter();

    bodyOsc.type = 'triangle';
    bodyOsc.frequency.setValueAtTime(460 + (Math.random() - 0.5) * 40, t);
    bodyOsc.frequency.exponentialRampToValueAtTime(140, t + 0.04);

    bodyFilter.type = 'lowpass';
    bodyFilter.frequency.setValueAtTime(600, t);

    bodyGain.gain.setValueAtTime(0.0001, t);
    bodyGain.gain.linearRampToValueAtTime(0.11, t + 0.002);
    bodyGain.gain.exponentialRampToValueAtTime(0.0001, t + 0.04);

    bodyOsc.connect(bodyFilter);
    bodyFilter.connect(bodyGain);
    bodyGain.connect(this.masterGain);

    bodyOsc.start(t);
    bodyOsc.stop(t + 0.045);
  }

  /**
   * Realistic card slide / air-sheen glide when hovering or smoothly accelerating cards
   */
  public playCardSlide() {
    if (!this.canPlay('card_slide', 110)) return;
    const ctx = this.getContext();
    if (!ctx || !this.masterGain) return;

    const t = ctx.currentTime;

    // Filtered paper-on-paper friction glide
    const noiseBuffer = this.getNoiseBuffer();
    if (noiseBuffer) {
      const noise = ctx.createBufferSource();
      noise.buffer = noiseBuffer;

      const filter = ctx.createBiquadFilter();
      filter.type = 'bandpass';
      const startFreq = 2200 + (Math.random() - 0.5) * 200;
      filter.frequency.setValueAtTime(startFreq, t);
      filter.frequency.exponentialRampToValueAtTime(900, t + 0.11);
      filter.Q.setValueAtTime(1.8, t);

      const gain = ctx.createGain();
      gain.gain.setValueAtTime(0.0001, t);
      gain.gain.linearRampToValueAtTime(0.065, t + 0.015);
      gain.gain.exponentialRampToValueAtTime(0.0001, t + 0.11);

      noise.connect(filter);
      filter.connect(gain);
      gain.connect(this.masterGain);

      noise.start(t);
      noise.stop(t + 0.12);
    }
  }

  /**
   * Alias for card rotation whoosh / shuffle action
   */
  public playCardWhoosh() {
    this.playCardSnap();
    this.playCardSlide();
  }

  // ================================================================
  // 2. REALISTIC CRYSTAL / GLASS DICE SFX
  // ================================================================

  /**
   * Realistic optical crystal / glass die roll and multi-facet tumble
   */
  public playDiceRoll() {
    if (!this.canPlay('dice_roll', 90)) return;
    const ctx = this.getContext();
    if (!ctx || !this.masterGain) return;

    const t = ctx.currentTime;
    const freqMod = (Math.random() - 0.5) * 80;

    // --- HIT 1: Primary Solid Crystal Impact (t = 0) ---
    // 1a. Glass bell/crystal high-Q modal ring (2850Hz + 4300Hz inharmonic)
    const crystalOsc1 = ctx.createOscillator();
    const crystalGain1 = ctx.createGain();
    crystalOsc1.type = 'sine';
    crystalOsc1.frequency.setValueAtTime(2850 + freqMod, t);
    crystalOsc1.frequency.exponentialRampToValueAtTime(2200, t + 0.09);

    crystalGain1.gain.setValueAtTime(0.0001, t);
    crystalGain1.gain.linearRampToValueAtTime(0.12, t + 0.002);
    crystalGain1.gain.exponentialRampToValueAtTime(0.0001, t + 0.09);

    crystalOsc1.connect(crystalGain1);
    crystalGain1.connect(this.masterGain);
    crystalOsc1.start(t);
    crystalOsc1.stop(t + 0.095);

    const crystalOsc2 = ctx.createOscillator();
    const crystalGain2 = ctx.createGain();
    crystalOsc2.type = 'sine';
    crystalOsc2.frequency.setValueAtTime(4320 + freqMod * 1.4, t);
    crystalOsc2.frequency.exponentialRampToValueAtTime(3600, t + 0.06);

    crystalGain2.gain.setValueAtTime(0.0001, t);
    crystalGain2.gain.linearRampToValueAtTime(0.08, t + 0.002);
    crystalGain2.gain.exponentialRampToValueAtTime(0.0001, t + 0.06);

    crystalOsc2.connect(crystalGain2);
    crystalGain2.connect(this.masterGain);
    crystalOsc2.start(t);
    crystalOsc2.stop(t + 0.065);

    // 1b. Dense solid glass body mass thud
    const bodyOsc = ctx.createOscillator();
    const bodyGain = ctx.createGain();
    bodyOsc.type = 'triangle';
    bodyOsc.frequency.setValueAtTime(380 + freqMod * 0.5, t);
    bodyOsc.frequency.exponentialRampToValueAtTime(120, t + 0.05);

    bodyGain.gain.setValueAtTime(0.0001, t);
    bodyGain.gain.linearRampToValueAtTime(0.14, t + 0.002);
    bodyGain.gain.exponentialRampToValueAtTime(0.0001, t + 0.05);

    bodyOsc.connect(bodyGain);
    bodyGain.connect(this.masterGain);
    bodyOsc.start(t);
    bodyOsc.stop(t + 0.055);

    // --- HIT 2: Secondary Facet Bounce/Tumble (t = 28ms to 38ms) ---
    const t2 = t + 0.028 + Math.random() * 0.01;
    const bounceOsc = ctx.createOscillator();
    const bounceGain = ctx.createGain();
    bounceOsc.type = 'sine';
    bounceOsc.frequency.setValueAtTime(3300 + freqMod, t2);
    bounceOsc.frequency.exponentialRampToValueAtTime(2600, t2 + 0.05);

    bounceGain.gain.setValueAtTime(0.0001, t2);
    bounceGain.gain.linearRampToValueAtTime(0.06, t2 + 0.002);
    bounceGain.gain.exponentialRampToValueAtTime(0.0001, t2 + 0.05);

    bounceOsc.connect(bounceGain);
    bounceGain.connect(this.masterGain);
    bounceOsc.start(t2);
    bounceOsc.stop(t2 + 0.055);
  }

  /**
   * Delicate crystal clink/tick on hovering or brushing optical dice
   */
  public playDiceTick() {
    if (!this.canPlay('dice_tick', 100)) return;
    const ctx = this.getContext();
    if (!ctx || !this.masterGain) return;

    const t = ctx.currentTime;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();

    osc.type = 'sine';
    osc.frequency.setValueAtTime(3200 + (Math.random() - 0.5) * 120, t);
    osc.frequency.exponentialRampToValueAtTime(1800, t + 0.04);

    gain.gain.setValueAtTime(0.0001, t);
    gain.gain.linearRampToValueAtTime(0.04, t + 0.002);
    gain.gain.exponentialRampToValueAtTime(0.0001, t + 0.04);

    osc.connect(gain);
    gain.connect(this.masterGain);

    osc.start(t);
    osc.stop(t + 0.045);
  }

  // ================================================================
  // 3. CTA BUTTON SFX (LOCKED & PRESERVED VERBATIM)
  // ================================================================

  /**
   * Ultra-subtle air shimmer on CTA hover
   */
  public playCtaHover() {
    if (!this.canPlay('cta_hover', 100)) return;
    const ctx = this.getContext();
    if (!ctx || !this.masterGain) return;

    const t = ctx.currentTime;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    const filter = ctx.createBiquadFilter();

    osc.type = 'sine';
    osc.frequency.setValueAtTime(800 + (Math.random() - 0.5) * 40, t);
    osc.frequency.exponentialRampToValueAtTime(1200, t + 0.06);

    filter.type = 'bandpass';
    filter.frequency.setValueAtTime(1000, t);
    filter.Q.setValueAtTime(2.0, t);

    gain.gain.setValueAtTime(0.0001, t);
    gain.gain.linearRampToValueAtTime(0.045, t + 0.01);
    gain.gain.exponentialRampToValueAtTime(0.0001, t + 0.06);

    osc.connect(filter);
    filter.connect(gain);
    gain.connect(this.masterGain);

    osc.start(t);
    osc.stop(t + 0.07);
  }

  /**
   * Deep tactile punch on CTA button / portal trigger
   */
  public playCtaClick() {
    if (!this.canPlay('cta_click', 140)) return;
    const ctx = this.getContext();
    if (!ctx || !this.masterGain) return;

    const t = ctx.currentTime;
    // Layer 1: Sub bass punch
    const subOsc = ctx.createOscillator();
    const subGain = ctx.createGain();

    subOsc.type = 'sine';
    subOsc.frequency.setValueAtTime(120, t);
    subOsc.frequency.exponentialRampToValueAtTime(45, t + 0.16);

    subGain.gain.setValueAtTime(0.0001, t);
    subGain.gain.linearRampToValueAtTime(0.16, t + 0.008);
    subGain.gain.exponentialRampToValueAtTime(0.0001, t + 0.16);

    subOsc.connect(subGain);
    subGain.connect(this.masterGain);

    subOsc.start(t);
    subOsc.stop(t + 0.18);

    // Layer 2: Tactile metallic click transient
    const clickOsc = ctx.createOscillator();
    const clickGain = ctx.createGain();

    clickOsc.type = 'triangle';
    clickOsc.frequency.setValueAtTime(680, t);
    clickOsc.frequency.exponentialRampToValueAtTime(180, t + 0.04);

    clickGain.gain.setValueAtTime(0.0001, t);
    clickGain.gain.linearRampToValueAtTime(0.08, t + 0.002);
    clickGain.gain.exponentialRampToValueAtTime(0.0001, t + 0.04);

    clickOsc.connect(clickGain);
    clickGain.connect(this.masterGain);

    clickOsc.start(t);
    clickOsc.stop(t + 0.05);
  }

  /**
   * Understated tactile click for navigation / UI buttons
   */
  public playButtonClick() {
    if (!this.canPlay('btn_click', 80)) return;
    const ctx = this.getContext();
    if (!ctx || !this.masterGain) return;

    const t = ctx.currentTime;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();

    osc.type = 'sine';
    osc.frequency.setValueAtTime(980 + (Math.random() - 0.5) * 40, t);
    osc.frequency.exponentialRampToValueAtTime(320, t + 0.04);

    gain.gain.setValueAtTime(0.0001, t);
    gain.gain.linearRampToValueAtTime(0.07, t + 0.002);
    gain.gain.exponentialRampToValueAtTime(0.0001, t + 0.04);

    osc.connect(gain);
    gain.connect(this.masterGain);

    osc.start(t);
    osc.stop(t + 0.045);
  }
}

export const soundManager = new SoundManager();
