import { AMPLITUDES, L_RIBBON, V_WAVE, W_PULSE, hump, type PulseSize } from './logic';

/**
 * Level 4, two pulses meet (docs/definitions/wave-ribbon-4.md). A tall pulse leaves the left driver and a second pulse,
 * small or tall and up or down, leaves the right driver at the same moment. In this toy model the ribbon's height is the
 * two pulses' heights added (superposition), and its ends are soft ties that let a pulse go (no reflection). The pulses
 * overlap in the middle and then carry on through each other. The question: what happens after they meet?
 */

/** Frames are a sixth of a second here, so the crests meet exactly on frame 10. */
export const DT4 = 1 / 6;
export const STEPS4 = 21;
export const T_RUN4 = STEPS4 * DT4;
/** The middle of the ribbon, where the crests meet, and where the bead's post stands at this level. */
export const X_MEET = L_RIBBON / 2;
export const T_MEET = X_MEET / V_WAVE + W_PULSE / 2;
export const MEET_STEP = Math.round(T_MEET / DT4);
/** The crests reach the far ends here (the left one at the right tie, the right one at the left). */
export const T_ACROSS = L_RIBBON / V_WAVE + W_PULSE / 2;
export const ACROSS_STEP = Math.round(T_ACROSS / DT4);

export type Way = 'up' | 'down';
export interface RightPulse {
  size: PulseSize;
  way: Way;
}
/** The left pulse is always tall and up. */
export const LEFT_AMP = AMPLITUDES.tall;
export const rightAmp = (p: RightPulse) => AMPLITUDES[p.size] * (p.way === 'up' ? 1 : -1);

/** Each pulse on its own. */
export const leftAt = (x: number, t: number) => LEFT_AMP * hump(t - x / V_WAVE);
export const rightAt = (x: number, t: number, p: RightPulse) =>
  rightAmp(p) * hump(t - (L_RIBBON - x) / V_WAVE);
/** The ribbon's height: the two added. */
export const heightAt = (x: number, t: number, p: RightPulse) => leftAt(x, t) + rightAt(x, t, p);

export function sampleMeet(t: number, p: RightPulse, samples = 70): { x: number; dy: number }[] {
  return Array.from({ length: samples + 1 }, (_, i) => {
    const x = (L_RIBBON * i) / samples;
    return { x, dy: heightAt(x, t, p) };
  });
}

/** Where each crest is (it travels at the same speed whatever its size or way). */
export const leftCrest = (t: number) => V_WAVE * (t - W_PULSE / 2);
export const rightCrest = (t: number) => L_RIBBON - V_WAVE * (t - W_PULSE / 2);

export const frameAt4 = (t: number) => Math.max(0, Math.min(STEPS4, Math.floor(t / DT4 + 1e-9)));

/** The three pictured claims about what happens after the pulses meet. */
export type MeetClaim = 'through' | 'bounce' | 'vanish';
export const MEET_CLAIMS: readonly MeetClaim[] = ['through', 'bounce', 'vanish'];
export const RIGHT_CLAIM: MeetClaim = 'through';

/**
 * A run tells passing from bouncing only when the pulses differ (smaller, or upside down): two tall up pulses look the
 * same either way. Any run past the meeting shows that nothing vanishes.
 */
export const tellsApart = (p: RightPulse) => p.size !== 'tall' || p.way !== 'up';

/** What she has watched: a run past the far ends with pulses that tell passing from bouncing, and a down pulse meeting. */
export interface Seen4 {
  apart: boolean;
  down: boolean;
}
export const emptySeen4 = (): Seen4 => ({ apart: false, down: false });
export function noteRun(seen: Seen4, p: RightPulse, t: number): Seen4 {
  if (t < T_ACROSS - 1e-9) return seen;
  return { apart: seen.apart || tellsApart(p), down: seen.down || (p.way === 'down' && t >= T_MEET) };
}

export type Check4 =
  | { kind: 'need-run' } // nothing watched yet that tells passing from bouncing: free
  | { kind: 'pick-card' } // no card picked: free
  | { kind: 'right' }
  | { kind: 'wrong'; card: MeetClaim };

export function check4(seen: Seen4, picked: MeetClaim | null): Check4 {
  if (!seen.apart) return { kind: 'need-run' };
  if (!picked) return { kind: 'pick-card' };
  return picked === RIGHT_CLAIM ? { kind: 'right' } : { kind: 'wrong', card: picked };
}

/** Help, once per identity: run a small pulse against the tall one; then glow the matching claim. */
export type Help4 = 'run-apart' | 'pick-through';
export const nextHelp4 = (seen: Seen4): Help4 => (seen.apart ? 'pick-through' : 'run-apart');

/**
 * The ghost finger's next move: make the right pulse small, send and watch it through, pick the claim, Check, Done.
 * Taps only; the scene turns them into real touches.
 */
export type Move4 =
  | { size: true }
  | { way: true }
  | { send: true }
  | { wait: true }
  | { claim: MeetClaim }
  | { check: true }
  | { done: true };

export function nextMove4(
  seen: Seen4,
  p: RightPulse,
  playing: boolean,
  picked: MeetClaim | null,
  checked: boolean,
): Move4 {
  if (checked) return { done: true };
  if (!seen.apart) {
    if (playing) return { wait: true };
    if (!tellsApart(p)) return { way: true };
    return { send: true };
  }
  if (picked !== RIGHT_CLAIM) return { claim: RIGHT_CLAIM };
  return { check: true };
}
