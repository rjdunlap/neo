import { audio } from './engine';
import { bell, hum, marimba, noise, pluck, tone, voiced } from './instruments';
import { midiToHz, stepHz } from './notes';
import { soundCount } from './sound-count';

export type AnimalSound =
  'cluck' | 'moo' | 'quack' | 'oink' | 'meow' | 'woof' | 'growl' | 'hop' | 'baa' | 'neigh' | 'squeak';

/** A few cents of random detune so repeated sounds don't grate. */
const jitter = (cents = 20) => Math.pow(2, ((Math.random() * 2 - 1) * cents) / 1200);

function out() {
  const ctx = audio.ctx;
  return ctx ? { ctx, dest: audio.sfxOut, t: ctx.currentTime } : null;
}

/** Who is told of a boing: the round's shell, so a reader sees a wrong answer the sound alone would carry. */
let boingHeard: (() => void) | null = null;

/** Sets the one listener for the boing (or clears it with null). Returns the listener it replaced. */
export function onBoing(fn: (() => void) | null): (() => void) | null {
  const was = boingHeard;
  boingHeard = fn;
  return was;
}

/** Every sound effect in the game. Pitched ones take pentatonic steps (0 = middle C). */
export type BiteKind = 'crunch' | 'swish' | 'gnaw' | 'gulp' | 'peck' | 'lick';

export const sfx = {
  /** A bubble's plip: a quick rising chirp with a splash. */
  pop(step = 7) {
    const o = out();
    if (!o) return;
    const hz = stepHz(step) * jitter();
    tone(o.ctx, o.dest, 'sine', hz, o.t, 0.45, 0.004, 0.13, hz * 2.2);
    noise(o.ctx, o.dest, o.t, 0.06, 0.18, { type: 'bandpass', hz: 2600, q: 1.5 });
  },

  bell(step: number, gain = 0.3) {
    const o = out();
    if (o) bell(o.ctx, o.dest, o.t, stepHz(step), gain);
  },

  marimba(step: number, gain = 0.45) {
    const o = out();
    if (o) marimba(o.ctx, o.dest, o.t, stepHz(step), gain);
  },

  /** A soft held tone on the scale: Jelly Drums' third sound set. */
  hum(step: number, gain = 0.3) {
    const o = out();
    if (o) hum(o.ctx, o.dest, o.t, stepHz(step), gain);
  },

  /**
   * A marimba note by MIDI number, off the pentatonic. Only Sing-Along Barn's tunes with their own notes (its `OWN_NOTES`,
   * decided 2026-10-23) call this; a test keeps every other caller out.
   */
  marimbaMidi(midi: number, gain = 0.45) {
    const o = out();
    if (o) marimba(o.ctx, o.dest, o.t, midiToHz(midi), gain);
  },

  /** A plucked string on the scale, like the island music's pluck lead. */
  pluck(step: number, gain = 0.25) {
    const o = out();
    if (o) pluck(o.ctx, o.dest, o.t, stepHz(step), gain);
  },

  /** A hand clap: two quick, slightly different bursts of filtered noise. `loud` scales it (Pet Says' soft clap is 0.3). */
  clap(loud = 1) {
    const o = out();
    if (!o) return;
    noise(o.ctx, o.dest, o.t, 0.05, 0.5 * loud, { type: 'bandpass', hz: 1400 * jitter(80), q: 0.8 });
    noise(o.ctx, o.dest, o.t + 0.016, 0.09, 0.42 * loud, { type: 'bandpass', hz: 2000 * jitter(80), q: 0.7 });
  },

  /** A springy bounce, for a gentle "not that one". */
  boing() {
    // Told before the sound is made, so it is seen with the device silent or the audio not yet unlocked.
    boingHeard?.();
    const o = out();
    if (!o) return;
    const osc = tone(o.ctx, o.dest, 'triangle', 170 * jitter(), o.t, 0.3, 0.01, 0.35, 330);
    const lfo = o.ctx.createOscillator();
    const depth = o.ctx.createGain();
    lfo.frequency.value = 14;
    depth.gain.value = 25;
    lfo.connect(depth).connect(osc.frequency);
    lfo.start(o.t);
    lfo.stop(o.t + 0.4);
  },

  /** Little rising-and-falling chirps. */
  giggle() {
    const o = out();
    if (!o) return;
    const base = 620 * jitter(60);
    for (let i = 0; i < 5; i++) {
      const t = o.t + i * 0.085;
      const hz = base * (1 + 0.08 * Math.sin(i * 1.7));
      tone(o.ctx, o.dest, 'sine', hz, t, 0.16, 0.01, 0.06, hz * 1.35);
    }
  },

  sparkle() {
    const o = out();
    if (!o) return;
    [10, 11, 12, 13].forEach((s, i) => bell(o.ctx, o.dest, o.t + i * 0.05, stepHz(s), 0.08, 0.5));
  },

  whoosh() {
    const o = out();
    if (o) noise(o.ctx, o.dest, o.t, 0.35, 0.22, { type: 'bandpass', hz: 400, q: 2, sweepTo: 2400 });
  },

  /** A dry brush across dust: a short, soft hiss. */
  brush() {
    const o = out();
    if (o)
      noise(o.ctx, o.dest, o.t, 0.12, 0.09 * jitter(200), {
        type: 'bandpass',
        hz: 3200 * jitter(),
        q: 0.8,
        sweepTo: 1800,
      });
  },

  /** Scissors closing on paper: a short bright crunch and a tiny click. */
  snip() {
    const o = out();
    if (!o) return;
    noise(o.ctx, o.dest, o.t, 0.05, 0.16, { type: 'highpass', hz: 3800 * jitter(150) });
    noise(o.ctx, o.dest, o.t + 0.025, 0.04, 0.1, { type: 'bandpass', hz: 6000 * jitter(150), q: 2 });
  },

  squish() {
    const o = out();
    if (!o) return;
    tone(o.ctx, o.dest, 'sine', 300 * jitter(), o.t, 0.35, 0.005, 0.16, 120);
    noise(o.ctx, o.dest, o.t, 0.1, 0.1, { type: 'lowpass', hz: 900 });
  },

  /** Rising arpeggio for a finished round. */
  tada() {
    const o = out();
    if (!o) return;
    [5, 7, 9, 10].forEach((s, i) => bell(o.ctx, o.dest, o.t + i * 0.1, stepHz(s), 0.22, 0.9));
    [10, 12, 14].forEach((s) => bell(o.ctx, o.dest, o.t + 0.42, stepHz(s), 0.16, 1.6));
  },

  /** A seesaw on the marimba: teetering high and low, then level (the same note twice) or tipping down. */
  seesaw(level: boolean) {
    const o = out();
    if (!o) return;
    const steps = level ? [9, 5, 8, 6, 7, 7] : [7, 6, 5, 3, 2];
    steps.forEach((s, i) => marimba(o.ctx, o.dest, o.t + i * 0.13, stepHz(s), 0.4));
  },

  /** A soft UI tap. */
  tick() {
    const o = out();
    if (o) tone(o.ctx, o.dest, 'sine', 900, o.t, 0.12, 0.002, 0.05);
  },

  /** Cartoon animal voices, all synthesized. */
  animal(kind: AnimalSound) {
    const o = out();
    if (!o) return;
    const { ctx, dest, t } = o;
    const j = jitter(40);
    switch (kind) {
      case 'cluck':
        [0, 0.14, 0.3].forEach((d) => voiced(ctx, dest, t + d, 0.09, [340 * j, 190 * j], [700, 1500], 0.3));
        break;
      case 'moo':
        voiced(ctx, dest, t, 0.95, [150 * j, 125 * j, 105 * j], [380, 760], 0.5, { vibrato: 3 });
        break;
      case 'quack':
        [0, 0.2].forEach((d) => voiced(ctx, dest, t + d, 0.16, [520 * j, 430 * j], [1100, 2000], 0.45));
        break;
      case 'oink':
        [0, 0.22].forEach((d) => {
          voiced(ctx, dest, t + d, 0.17, [300 * j, 230 * j], [650, 1300], 0.4);
          noise(ctx, dest, t + d, 0.12, 0.08, { type: 'bandpass', hz: 900, q: 2 });
        });
        break;
      case 'meow':
        voiced(ctx, dest, t, 0.6, [520 * j, 780 * j, 480 * j], [600, 1500], 0.4, { formantTo: [1100, 1900] });
        break;
      case 'woof':
        [0, 0.24].forEach((d) => {
          noise(ctx, dest, t + d, 0.06, 0.2, { type: 'lowpass', hz: 1400 });
          voiced(ctx, dest, t + d, 0.15, [240 * j, 150 * j], [520, 1100], 0.55);
        });
        break;
      case 'growl':
        voiced(ctx, dest, t, 0.55, [120 * j, 105 * j, 95 * j], [480, 900], 0.35, { vibrato: 14 });
        break;
      case 'hop':
        tone(ctx, dest, 'sine', 300, t, 0.3, 0.005, 0.18, 700);
        tone(ctx, dest, 'sine', 360, t + 0.18, 0.25, 0.005, 0.16, 820);
        break;
      case 'baa':
        // A bleat: a wavering nasal note that sags at the end.
        voiced(ctx, dest, t, 0.7, [340 * j, 320 * j, 280 * j], [750, 1700], 0.42, { vibrato: 16 });
        break;
      case 'neigh':
        // A whinny: a high trembling rise, then a tumble down.
        voiced(ctx, dest, t, 1.0, [520 * j, 880 * j, 760 * j, 560 * j, 380 * j], [800, 1700], 0.38, {
          vibrato: 22,
        });
        noise(ctx, dest, t + 0.9, 0.25, 0.08, { type: 'lowpass', hz: 900 });
        break;
      case 'squeak':
        // Two tiny squeaks, high in the scale.
        [0, 0.17].forEach((d, i) => {
          const hz = stepHz(17 + i) * j;
          tone(ctx, dest, 'sine', hz, t + d, 0.14, 0.004, 0.1, hz * 1.2);
        });
        break;
    }
  },

  /** Water running into a vessel: a short band-passed hiss whose pitch rises as it fills (`level` 0 to 1), unpitched. */
  trickle(level = 0) {
    const o = out();
    if (!o) return;
    const l = Number.isFinite(level) ? Math.min(1, Math.max(0, level)) : 0;
    noise(o.ctx, o.dest, o.t, 0.1, 0.1, { type: 'bandpass', hz: (500 + 1700 * l) * jitter(60), q: 3 });
  },

  splash() {
    const o = out();
    if (!o) return;
    noise(o.ctx, o.dest, o.t, 0.45, 0.28, { type: 'lowpass', hz: 3000, sweepTo: 500 });
    [0, 0.06, 0.13].forEach((d, i) =>
      tone(o.ctx, o.dest, 'sine', 500 + i * 180, o.t + d, 0.15, 0.003, 0.08, 1100 + i * 200),
    );
  },

  /** A bolt spinning out: a ratchet's clicks climbing four pentatonic steps from `step` (falling with `dir` −1, a bolt going in). */
  ratchet(step = 3, dir: 1 | -1 = 1) {
    const o = out();
    if (!o) return;
    for (let k = 0; k < 4; k++) {
      const t = o.t + k * 0.055;
      noise(o.ctx, o.dest, t, 0.025, 0.22, { type: 'bandpass', hz: 3200, q: 2 });
      tone(o.ctx, o.dest, 'triangle', stepHz(step + dir * k), t, 0.12, 0.002, 0.05);
    }
  },

  /** A clean little squeak, rising with `step`. */
  squeak(step = 8) {
    const o = out();
    if (!o) return;
    const hz = stepHz(step) * jitter(30);
    tone(o.ctx, o.dest, 'sine', hz, o.t, 0.12, 0.01, 0.09, hz * 1.25);
  },

  /** Something solid dropping into a box. */
  clunk() {
    const o = out();
    if (!o) return;
    tone(o.ctx, o.dest, 'sine', 140, o.t, 0.5, 0.003, 0.22, 70);
    noise(o.ctx, o.dest, o.t, 0.08, 0.15, { type: 'lowpass', hz: 700 });
  },

  /** A soft falling "aww", for a sad face. Two scale notes, so it stays in key. */
  sigh() {
    const o = out();
    if (!o) return;
    voiced(o.ctx, o.dest, o.t, 0.5, [stepHz(4), stepHz(2)], [700, 1100], 0.28, { vibrato: 4 });
    voiced(o.ctx, o.dest, o.t + 0.45, 0.6, [stepHz(2), stepHz(0)], [650, 1000], 0.22, { vibrato: 4 });
  },

  /** A wobbly low tummy rumble; `lift` raises it (Outcrop Detective's second rock rumbles a step higher). */
  rumble(lift = 1) {
    const o = out();
    if (!o) return;
    voiced(
      o.ctx,
      o.dest,
      o.t,
      0.9,
      [70, 90, 60, 80].map((hz) => hz * lift),
      [300, 600],
      0.4,
      { vibrato: 9 },
    );
  },

  /** One crunchy chomp. */
  munch() {
    const o = out();
    if (!o) return;
    noise(o.ctx, o.dest, o.t, 0.09, 0.3, { type: 'bandpass', hz: 1800 * jitter(80), q: 1.2 });
    noise(o.ctx, o.dest, o.t + 0.12, 0.07, 0.22, { type: 'bandpass', hz: 1400 * jitter(80), q: 1.2 });
    tone(o.ctx, o.dest, 'sine', 160, o.t, 0.25, 0.004, 0.12, 90);
  },

  /** One bite of a snack, each food in its own way. */
  bite(kind: BiteKind) {
    const o = out();
    if (!o) return;
    const { ctx, dest, t } = o;
    switch (kind) {
      case 'crunch':
        noise(ctx, dest, t, 0.07, 0.3, { type: 'bandpass', hz: 2200 * jitter(120), q: 1.4 });
        noise(ctx, dest, t + 0.03, 0.05, 0.2, { type: 'highpass', hz: 3200 });
        break;
      case 'swish':
        noise(ctx, dest, t, 0.16, 0.22, { type: 'bandpass', hz: 900 * jitter(100), q: 0.7 });
        break;
      case 'gnaw':
        tone(ctx, dest, 'triangle', 190 * jitter(80), t, 0.2, 0.004, 0.09, 120);
        noise(ctx, dest, t, 0.05, 0.16, { type: 'bandpass', hz: 700, q: 2 });
        break;
      case 'gulp':
        tone(ctx, dest, 'sine', 420 * jitter(60), t, 0.26, 0.01, 0.13, 150);
        break;
      case 'peck':
        noise(ctx, dest, t, 0.03, 0.26, { type: 'bandpass', hz: 3000 * jitter(120), q: 3 });
        tone(ctx, dest, 'square', 900 * jitter(80), t, 0.05, 0.002, 0.03, 600);
        break;
      case 'lick':
        tone(ctx, dest, 'sine', 500 * jitter(60), t, 0.2, 0.02, 0.14, 800);
        noise(ctx, dest, t + 0.02, 0.1, 0.1, { type: 'bandpass', hz: 1500, q: 1 });
        break;
    }
  },

  /** A big, happy, low burp. */
  burp() {
    const o = out();
    if (!o) return;
    voiced(o.ctx, o.dest, o.t, 0.55, [110 * jitter(30), 85, 95], [420, 800], 0.5, { vibrato: 22 });
  },

  /** A sleepy descending hum. */
  yawn() {
    const o = out();
    if (!o) return;
    const f = o.ctx.createBiquadFilter();
    f.type = 'lowpass';
    f.frequency.value = 1100;
    f.connect(o.dest);
    tone(o.ctx, f, 'sawtooth', 420, o.t, 0.07, 0.25, 1.0, 190);
    setTimeout(() => f.disconnect(), 1800);
  },

  /** A handful of beads shaken in a box: three short bandpassed bursts. */
  shake() {
    const o = out();
    if (!o) return;
    [0, 0.09, 0.18].forEach((d) =>
      noise(o.ctx, o.dest, o.t + d, 0.07, 0.3, { type: 'bandpass', hz: 4200, q: 1.5 }),
    );
  },

  /** A soft hand drum. */
  drum(gain = 0.6) {
    const o = out();
    if (!o) return;
    tone(o.ctx, o.dest, 'sine', 130 * jitter(), o.t, gain, 0.004, 0.28, 55);
    noise(o.ctx, o.dest, o.t, 0.05, gain / 5, { type: 'lowpass', hz: 700 });
  },

  /** A woodpecker's knock on hollow wood. */
  knock() {
    const o = out();
    if (!o) return;
    tone(o.ctx, o.dest, 'triangle', 820 * jitter(), o.t, 0.32, 0.002, 0.07, 560);
    noise(o.ctx, o.dest, o.t, 0.03, 0.14, { type: 'bandpass', hz: 1900, q: 2 });
  },

  /** A little bird's chirp, pitched on the scale. */
  chirp(step = 12) {
    const o = out();
    if (!o) return;
    const hz = stepHz(step);
    tone(o.ctx, o.dest, 'sine', hz * 0.8, o.t, 0.22, 0.005, 0.07, hz * 1.25);
    tone(o.ctx, o.dest, 'sine', hz, o.t + 0.09, 0.2, 0.005, 0.08, hz * 1.4);
  },

  /** The sea on the sand: filtered noise swelling up the beach (`rise`) or hissing back down it. */
  wave(rise: boolean) {
    const o = out();
    if (!o) return;
    if (rise) noise(o.ctx, o.dest, o.t, 1.1, 0.2, { type: 'lowpass', hz: 300, q: 0.7, sweepTo: 1800 });
    else noise(o.ctx, o.dest, o.t, 1.3, 0.12, { type: 'bandpass', hz: 3200, q: 0.6, sweepTo: 900 });
  },

  /** A gull's call over the water: two falling cries on pentatonic steps. */
  gull() {
    const o = out();
    if (!o) return;
    const hz = stepHz(14);
    tone(o.ctx, o.dest, 'sawtooth', hz, o.t, 0.12, 0.01, 0.18, stepHz(9));
    tone(o.ctx, o.dest, 'sawtooth', hz * 0.98, o.t + 0.26, 0.1, 0.01, 0.24, stepHz(7));
  },

  /** A frog's low croak. */
  croak() {
    const o = out();
    if (!o) return;
    const hz = 110 * jitter(30);
    tone(o.ctx, o.dest, 'triangle', hz, o.t, 0.4, 0.01, 0.16, hz * 0.8);
    tone(o.ctx, o.dest, 'triangle', hz * 1.05, o.t + 0.18, 0.35, 0.01, 0.2, hz * 0.75);
  },

  /** A smaller frog's croak on a scale step: two short buzzy bursts gliding down, so a second frog sounds like a frog, not a bell. */
  ribbit(step = -4) {
    const o = out();
    if (!o) return;
    const hz = stepHz(step);
    tone(o.ctx, o.dest, 'sawtooth', hz, o.t, 0.18, 0.005, 0.11, hz * 0.8);
    tone(o.ctx, o.dest, 'sawtooth', hz * 1.05, o.t + 0.13, 0.16, 0.005, 0.11, hz * 0.78);
  },
};

// Every effect counts itself as it starts (`soundCount`), so the round can tell a tap that made a sound from one that did not.
for (const key of Object.keys(sfx) as (keyof typeof sfx)[]) {
  const play = sfx[key] as (...args: unknown[]) => void;
  (sfx as Record<string, unknown>)[key] = (...args: unknown[]) => {
    soundCount.n++;
    play(...args);
  };
}
