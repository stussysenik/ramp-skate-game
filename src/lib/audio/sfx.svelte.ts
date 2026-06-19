/**
 * sfx.svelte.ts — the arcade's sound, synthesised (no audio files).
 *
 * Candy-Crush psychology: a make has to FEEL good enough that you want the next
 * one — that reward loop is what makes the "keeps coming" rhythm addictive. So
 * every cue here is built from WebAudio oscillators + envelopes, which means the
 * arcade stays dependency-free, loads instantly, and always plays (even offline)
 * with crisp, on-brand control over the tone.
 *
 * Browsers block audio until a user gesture, so the AudioContext is created
 * lazily on the first cue after an interaction. ONE persisted `muted` flag (read
 * by the shell's always-visible sound button) gates everything — nothing else in
 * the app needs to know audio exists; it just calls `sfx.play('swish')`.
 */

export type Cue =
  | 'tap' //      UI press
  | 'start' //    run begins
  | 'flick' //    a shot leaves your hand
  | 'bucket' //   a made shot
  | 'swish' //    nothing but net (the big reward)
  | 'clank' //    rattled iron, no score
  | 'miss' //     air ball / brick
  | 'levelup' //  the platform "learned you" and tightened
  | 'over'; //    run ends

const MUTE_KEY = 'rsk.muted.v1';

function loadMuted(): boolean {
  if (typeof localStorage === 'undefined') return false;
  return localStorage.getItem(MUTE_KEY) === '1';
}

class Sfx {
  /** Reactive so the shell's sound button reflects + toggles it. */
  muted = $state(loadMuted());

  private ctx: AudioContext | null = null;
  private master: GainNode | null = null;

  /** Create/resume the context lazily (after a user gesture, per autoplay rules). */
  private ready(): AudioContext | null {
    if (typeof window === 'undefined') return null;
    if (!this.ctx) {
      const AC = window.AudioContext || (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
      if (!AC) return null;
      this.ctx = new AC();
      this.master = this.ctx.createGain();
      this.master.gain.value = 0.42; // headroom — never harsh
      this.master.connect(this.ctx.destination);
    }
    if (this.ctx.state === 'suspended') void this.ctx.resume();
    return this.ctx;
  }

  /** Flip sound on/off and remember it; a confirming tick plays when turning on. */
  toggle() {
    this.muted = !this.muted;
    try { localStorage.setItem(MUTE_KEY, this.muted ? '1' : '0'); } catch { /* non-fatal */ }
    if (!this.muted) this.play('tap');
  }

  // ── voices ────────────────────────────────────────────────────────────
  /** One enveloped oscillator note. */
  private tone(
    freq: number,
    when: number,
    dur: number,
    opts: { type?: OscillatorType; gain?: number; glideTo?: number; attack?: number } = {}
  ) {
    const ctx = this.ctx!;
    const { type = 'sine', gain = 0.3, glideTo, attack = 0.006 } = opts;
    const osc = ctx.createOscillator();
    const g = ctx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, when);
    if (glideTo !== undefined) osc.frequency.exponentialRampToValueAtTime(Math.max(1, glideTo), when + dur);
    g.gain.setValueAtTime(0.0001, when);
    g.gain.exponentialRampToValueAtTime(gain, when + attack);
    g.gain.exponentialRampToValueAtTime(0.0001, when + dur);
    osc.connect(g);
    g.connect(this.master!);
    osc.start(when);
    osc.stop(when + dur + 0.02);
  }

  /** A short band-passed noise burst — the "swish" of net / the brush of a flick. */
  private noise(when: number, dur: number, freq: number, q: number, gain: number) {
    const ctx = this.ctx!;
    const n = Math.floor(ctx.sampleRate * dur);
    const buf = ctx.createBuffer(1, n, ctx.sampleRate);
    const d = buf.getChannelData(0);
    for (let i = 0; i < n; i++) d[i] = (Math.random() * 2 - 1) * (1 - i / n); // decaying
    const src = ctx.createBufferSource();
    src.buffer = buf;
    const bp = ctx.createBiquadFilter();
    bp.type = 'bandpass';
    bp.frequency.value = freq;
    bp.Q.value = q;
    const g = ctx.createGain();
    g.gain.value = gain;
    src.connect(bp); bp.connect(g); g.connect(this.master!);
    src.start(when);
  }

  /** A quick rising/falling arpeggio. */
  private arp(freqs: number[], when: number, step: number, dur: number, type: OscillatorType, gain: number) {
    freqs.forEach((f, i) => this.tone(f, when + i * step, dur, { type, gain }));
  }

  play(cue: Cue) {
    if (this.muted) return;
    const ctx = this.ready();
    if (!ctx || !this.master) return;
    const t = ctx.currentTime + 0.001;

    switch (cue) {
      case 'tap':
        this.tone(660, t, 0.07, { type: 'triangle', gain: 0.18 });
        break;
      case 'start':
        this.arp([523, 784], t, 0.08, 0.16, 'triangle', 0.22); // C–G, confident
        break;
      case 'flick':
        this.tone(240, t, 0.13, { type: 'sawtooth', gain: 0.12, glideTo: 520 });
        this.noise(t, 0.1, 1400, 1.2, 0.05);
        break;
      case 'bucket':
        this.tone(520, t, 0.1, { type: 'sine', gain: 0.28 });
        this.tone(780, t + 0.05, 0.12, { type: 'sine', gain: 0.24 });
        this.noise(t + 0.02, 0.16, 5200, 1.4, 0.06); // net brush
        break;
      case 'swish':
        this.arp([659, 880, 1175], t, 0.055, 0.16, 'triangle', 0.26); // E–A–D, bright
        this.noise(t + 0.02, 0.22, 6000, 1.0, 0.1); // a clean, generous swish
        break;
      case 'clank':
        this.tone(1300, t, 0.06, { type: 'square', gain: 0.12 });
        this.tone(1340, t + 0.005, 0.05, { type: 'square', gain: 0.1 }); // detuned = metallic
        break;
      case 'miss':
        this.tone(300, t, 0.18, { type: 'sine', gain: 0.12, glideTo: 170 });
        break;
      case 'levelup':
        this.arp([523, 659, 784, 1046], t, 0.06, 0.2, 'triangle', 0.24); // C–E–G–C, "smarter"
        break;
      case 'over':
        this.arp([659, 523, 392], t, 0.12, 0.26, 'sine', 0.2); // gentle resolve down
        break;
    }
  }
}

export const sfx = new Sfx();

if (import.meta.env.DEV) (globalThis as Record<string, unknown>).sfx = sfx;
