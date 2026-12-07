import type { Rng } from '../../engine/random';

/**
 * Down We Go level 5, *Who glows* (docs/definitions/down-we-go-who-glows.md). Three lights are kept apart: the sun dial reads
 * only daylight (`light`), the lantern is hers to hood, and a friend's own glow shows only where the dial is shut and the
 * lantern is hooded. A friend at a knot with daylight has `glows: null`: nothing she can see could tell, so the game never says.
 * Which pretend friend glows is seeded each dive; it is not a claim about real fish, squid or jellies.
 */
export type Kind = 'fish' | 'squid' | 'jelly';
export const KINDS: readonly Kind[] = ['fish', 'squid', 'jelly'];

export interface Friend {
  knot: number;
  kind: Kind;
  glows: boolean | null;
}

export interface GlowDive {
  light: number[];
  friends: Friend[];
}

export type GlowBand = 'prek' | 'school';

/** Where the hooded-lantern test can work: no daylight at all. */
export const testable = (d: GlowDive, k: number): boolean => d.light[k] === 0;

/** What the knot's sun dial reads: daylight from above, whatever friends shine beside it. */
export const dialReading = (d: GlowDive, k: number): number => d.light[k];

/** The friends who make their own light, by index. */
export const targets = (d: GlowDive): number[] => d.friends.flatMap((f, i) => (f.glows === true ? [i] : []));

const f = (knot: number, kind: Kind, glows: boolean | null): Friend => ({ knot, kind, glows });

/** The authored first dives, verbatim from the definition's table. */
export const AUTHORED_GLOW: Record<GlowBand, GlowDive> = {
  prek: { light: [8, 4, 0, 0], friends: [f(2, 'fish', true), f(2, 'jelly', false), f(3, 'squid', true)] },
  school: {
    light: [8, 4, 1, 0, 0],
    friends: [
      f(0, 'fish', null),
      f(2, 'jelly', null),
      f(3, 'squid', true),
      f(3, 'fish', false),
      f(4, 'jelly', true),
    ],
  },
};

const copy = (d: GlowDive): GlowDive => ({ light: [...d.light], friends: d.friends.map((x) => ({ ...x })) });

/** The rules every dive keeps (the definition's "Every dive is fair"), with the band's friend counts. */
export function fairGlow(d: GlowDive, band: GlowBand): boolean {
  const n = d.light.length;
  if (d.light[0] !== 8 || d.light.some((v, k) => k > 0 && v > d.light[k - 1])) return false;
  if (!d.light.some((_, k) => testable(d, k))) return false;
  const perKnot = new Array<number>(n).fill(0);
  for (const x of d.friends) {
    if (x.knot < 0 || x.knot >= n) return false;
    perKnot[x.knot]++;
    if ((x.glows === null) !== !testable(d, x.knot)) return false;
  }
  if (perKnot.some((c) => c > 2)) return false;
  const dark = d.friends.filter((x) => testable(d, x.knot));
  const glowing = dark.filter((x) => x.glows).length;
  if (glowing < 1 || glowing === dark.length || glowing * 2 <= dark.length) return false;
  const lit = d.friends.length - dark.length;
  if (band === 'prek') return n === 4 && dark.length === 3 && lit === 0;
  return n === 5 && dark.length === 3 && lit === 2 && d.light.filter((v) => v > 0).length >= 2;
}

/** Across a round, each kind seen at a testable knot is seen both glowing and not glowing, so kind is never a cue. */
export function kindNoCue(round: GlowDive[]): boolean {
  const seen = new Map<Kind, Set<boolean>>();
  for (const d of round)
    for (const x of d.friends) {
      if (x.glows === null) continue;
      if (!seen.has(x.kind)) seen.set(x.kind, new Set());
      seen.get(x.kind)!.add(x.glows);
    }
  return [...seen.values()].every((s) => s.size === 2);
}

/** `count` friends on the given knots, at most two a knot. */
function place(knots: number[], count: number, rng: Rng): number[] {
  for (;;) {
    const out = Array.from({ length: count }, () => rng.pick(knots));
    if (knots.every((k) => out.filter((x) => x === k).length <= 2)) return out.sort((a, b) => a - b);
  }
}

function seededDive(band: GlowBand, rng: Rng): GlowDive {
  for (;;) {
    let light: number[];
    if (band === 'prek') light = [8, 4, 0, 0];
    else {
      light = [8];
      while (light.length < 5)
        light.push(rng.pick([8, 4, 2, 1, 0].filter((s) => s <= light[light.length - 1])));
    }
    const dark = light.flatMap((v, k) => (v === 0 ? [k] : []));
    const lit = light.flatMap((v, k) => (v > 0 ? [k] : []));
    if (band === 'school' && (dark.length < 2 || lit.length < 2)) continue;
    const glowing = rng.shuffle([true, true, false]);
    const friends: Friend[] = [
      ...(band === 'school' ? place(lit, 2, rng).map((k) => f(k, rng.pick(KINDS), null)) : []),
      ...place(dark, 3, rng).map((k, i) => f(k, rng.pick(KINDS), glowing[i])),
    ];
    const d = { light, friends };
    if (fairGlow(d, band)) return d;
  }
}

/** A round's three dives: the authored one first, then two seeded, redrawn until kind is no cue across the round. */
export function glowRound(band: GlowBand, rng: Rng): GlowDive[] {
  for (;;) {
    const round = [copy(AUTHORED_GLOW[band]), seededDive(band, rng), seededDive(band, rng)];
    if (kindNoCue(round)) return round;
  }
}

/**
 * What a tap on friend `i` means, given which knots she has seen with the lantern hooded and which friends are found.
 * `found` and `daylit` are free; `predict-own` (a glowing friend she has not looked at in the dark) finds it, free;
 * `predict-lit` (a non-glowing one she has not looked at) is free; `own` finds it; only `wrong`, a friend her own hooded
 * look already showed not glowing, is one miss.
 */
export type GlowTap = 'found' | 'daylit' | 'predict-own' | 'predict-lit' | 'own' | 'wrong';

export function glowTap(
  d: GlowDive,
  i: number,
  seen: readonly boolean[],
  found: readonly boolean[],
): GlowTap {
  const x = d.friends[i];
  if (found[i]) return 'found';
  if (x.glows === null) return 'daylit';
  if (!seen[x.knot]) return x.glows ? 'predict-own' : 'predict-lit';
  return x.glows ? 'own' : 'wrong';
}

export const countsAsMiss = (t: GlowTap): boolean => t === 'wrong';
export const findsFriend = (t: GlowTap): boolean => t === 'own' || t === 'predict-own';

/** The hint: the unfound target whose knot is nearest the lantern (ties go deeper-first by index order), or null. */
export function glowHint(d: GlowDive, found: readonly boolean[], at: number): number | null {
  let best: number | null = null;
  for (const i of targets(d)) {
    if (found[i]) continue;
    if (best === null || Math.abs(d.friends[i].knot - at) < Math.abs(d.friends[best].knot - at)) best = i;
  }
  return best;
}

/** Whether every target has swum up. */
export const allFound = (d: GlowDive, found: readonly boolean[]): boolean =>
  targets(d).every((i) => found[i]);
