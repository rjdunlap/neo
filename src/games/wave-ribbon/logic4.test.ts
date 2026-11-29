import { describe, expect, it } from 'vitest';
import { L_RIBBON } from './logic';
import { LEVELS, describeLevel } from './logic';
import {
  ACROSS_STEP,
  DT4,
  LEFT_AMP,
  MEET_STEP,
  STEPS4,
  T_ACROSS,
  T_MEET,
  X_MEET,
  check4,
  emptySeen4,
  frameAt4,
  heightAt,
  leftAt,
  leftCrest,
  nextHelp4,
  nextMove4,
  noteRun,
  rightAmp,
  rightAt,
  rightCrest,
  sampleMeet,
  tellsApart,
  type RightPulse,
} from './logic4';

const PULSES: RightPulse[] = (['small', 'tall'] as const).flatMap((size) =>
  (['up', 'down'] as const).map((way) => ({ size, way })),
);
const near = (a: number, b: number) => Math.abs(a - b) < 1e-9;

describe('Wave Ribbon level 4, two pulses meet', () => {
  it('is grown-up level 4, with its own name', () => {
    expect(LEVELS.grownup).toEqual({ min: 3, max: 4 });
    expect(LEVELS.school).toEqual({ min: 1, max: 3 });
    expect(describeLevel(4)).toMatch(/two pulses meet/i);
  });

  it('meets in the middle on frame 10 and reaches the far ends on frame 17, inside a 21-frame run', () => {
    expect(near(leftCrest(T_MEET), X_MEET)).toBe(true);
    expect(near(rightCrest(T_MEET), X_MEET)).toBe(true);
    expect(MEET_STEP).toBe(10);
    expect(near(MEET_STEP * DT4, T_MEET)).toBe(true);
    expect(ACROSS_STEP).toBe(17);
    expect(near(leftCrest(T_ACROSS), L_RIBBON)).toBe(true);
    expect(near(rightCrest(T_ACROSS), 0)).toBe(true);
    expect(ACROSS_STEP).toBeLessThan(STEPS4);
    expect(frameAt4(T_MEET)).toBe(10);
  });

  it('adds the two heights: the middle is their sum at the meeting, flat for an equal up and down pair', () => {
    for (const p of PULSES) {
      expect(heightAt(X_MEET, T_MEET, p)).toBeCloseTo(LEFT_AMP + rightAmp(p), 9);
      for (let t = 0; t <= STEPS4 * DT4; t += DT4)
        for (let x = 0; x <= L_RIBBON; x += 20)
          expect(heightAt(x, t, p)).toBeCloseTo(leftAt(x, t) + rightAt(x, t, p), 12);
    }
    const flat = sampleMeet(T_MEET, { size: 'tall', way: 'down' });
    for (const pt of flat) expect(Math.abs(pt.dy)).toBeLessThan(1e-9);
    // A small down pulse only lowers the tall crest; it never flattens the ribbon.
    expect(Math.max(...sampleMeet(T_MEET, { size: 'small', way: 'down' }).map((q) => q.dy))).toBeGreaterThan(
      20,
    );
  });

  it('lets each pulse carry on unchanged after the meeting: the tall crest ends at the right tie, the other at the left', () => {
    for (const p of PULSES) {
      const after = (ACROSS_STEP - 2) * DT4;
      const right = L_RIBBON - (L_RIBBON - leftCrest(after));
      expect(heightAt(right, after, p)).toBeCloseTo(LEFT_AMP, 6);
      expect(heightAt(rightCrest(after), after, p)).toBeCloseTo(rightAmp(p), 6);
      // By the end of the run the ribbon is flat again: nothing bounces back.
      for (const pt of sampleMeet(STEPS4 * DT4, p)) expect(pt.dy).toBe(0);
    }
  });

  it('needs a pulse unlike the tall one to tell passing from bouncing; any run past the ends shows nothing vanishes', () => {
    expect(tellsApart({ size: 'tall', way: 'up' })).toBe(false);
    expect(tellsApart({ size: 'tall', way: 'down' })).toBe(true);
    expect(tellsApart({ size: 'small', way: 'up' })).toBe(true);
    let seen = emptySeen4();
    seen = noteRun(seen, { size: 'tall', way: 'up' }, T_ACROSS);
    expect(seen.apart).toBe(false);
    expect(check4(seen, 'through').kind).toBe('need-run');
    seen = noteRun(seen, { size: 'small', way: 'up' }, T_ACROSS - 0.1);
    expect(seen.apart).toBe(false);
    seen = noteRun(seen, { size: 'tall', way: 'down' }, T_ACROSS);
    expect(seen).toEqual({ apart: true, down: true });
    expect(check4(seen, null).kind).toBe('pick-card');
    expect(check4(seen, 'through').kind).toBe('right');
    expect(check4(seen, 'bounce')).toEqual({ kind: 'wrong', card: 'bounce' });
    expect(check4(seen, 'vanish')).toEqual({ kind: 'wrong', card: 'vanish' });
  });

  it('shows the claims apart: the tall up and tall down pair would look the same bouncing or passing, the small one not', () => {
    // A tall down pulse is the tall up pulse upside down: passing and bouncing differ by which side ends low.
    const t = (ACROSS_STEP - 2) * DT4;
    const p: RightPulse = { size: 'small', way: 'up' };
    const tallAtRight = heightAt(leftCrest(t), t, p);
    const smallAtLeft = heightAt(rightCrest(t), t, p);
    expect(tallAtRight).not.toBeCloseTo(smallAtLeft, 3);
  });

  it('helps and plays toward the claim: small pulse, send, watch, pick, Check, Done', () => {
    let seen = emptySeen4();
    let p: RightPulse = { size: 'tall', way: 'up' };
    expect(nextHelp4(seen)).toBe('run-apart');
    expect(nextMove4(seen, p, false, null, false)).toEqual({ way: true });
    p = { size: 'tall', way: 'down' };
    expect(nextMove4(seen, p, false, null, false)).toEqual({ send: true });
    expect(nextMove4(seen, p, true, null, false)).toEqual({ wait: true });
    seen = noteRun(seen, p, T_ACROSS);
    expect(nextHelp4(seen)).toBe('pick-through');
    expect(nextMove4(seen, p, false, null, false)).toEqual({ claim: 'through' });
    expect(nextMove4(seen, p, false, 'through', false)).toEqual({ check: true });
    expect(nextMove4(seen, p, false, 'through', true)).toEqual({ done: true });
  });
});
