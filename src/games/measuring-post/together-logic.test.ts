import { describe, expect, it } from 'vitest';
import { Rng } from '../../engine/random';
import { describeLevel, LEVELS, type Attribute } from './logic';
import { METRIC } from './mixed-logic';
import {
  CARD_FONT,
  CARD_ROOM,
  PAD_FONT,
  PAD_ROOM,
  joinPad,
  joinSlips,
  labelWidth,
  left,
  leftPad,
  leftSlips,
  normalized,
  parts,
  spoken2,
  together,
  togetherTask,
  togetherTasks,
  written2,
  written2Lines,
  type TogetherTask,
} from './together-logic';

const ATTRIBUTES: Attribute[] = ['length', 'mass', 'capacity'];
const PAD_HEIGHT = 110;

function tasksFor(attribute: Attribute, count: number): TogetherTask[] {
  const out: TogetherTask[] = [];
  for (let seed = 0; out.length < count; seed++) {
    const t = togetherTask(attribute, new Rng(seed));
    if (t) out.push(t);
    if (seed > count * 200) throw new Error(`too few tasks for ${attribute}`);
  }
  return out;
}

describe('Measuring Post level 6, together and left', () => {
  it('is the top of the grown-up band, with a name', () => {
    expect(LEVELS.grownup).toEqual({ min: 5, max: 6 });
    expect(describeLevel(6)).toBe('Together and left');
  });

  it('brings one task of each kind a round, the same for the same seed', () => {
    for (let seed = 0; seed < 300; seed++) {
      const round = togetherTasks(new Rng(seed));
      expect(round.map((t) => t.attribute).sort()).toEqual(['capacity', 'length', 'mass']);
      expect(togetherTasks(new Rng(seed))).toEqual(round);
    }
  });

  for (const attribute of ATTRIBUTES) {
    describe(attribute, () => {
      const m = METRIC[attribute];
      const tasks = tasksFor(attribute, 1200);

      it('is the same task for the same seed', () => {
        for (let seed = 0; seed < 200; seed++)
          expect(togetherTask(attribute, new Rng(seed))).toEqual(togetherTask(attribute, new Rng(seed)));
      });

      it('always carries when joined and always exchanges when taking away', () => {
        for (const t of tasks) {
          const [, l1] = parts(attribute, t.first);
          const [, l2] = parts(attribute, t.second);
          expect(l1 + l2).toBeGreaterThan(m.per);
          const [, tl] = parts(attribute, together(t));
          const [, pl] = parts(attribute, t.piece);
          expect(pl).toBeGreaterThan(tl);
        }
      });

      it('has correct answers on one pad each', () => {
        for (const t of tasks) {
          expect(together(t)).toBe(t.first + t.second);
          expect(left(t)).toBe(t.first + t.second - t.piece);
          expect(t.joinOptions).toHaveLength(3);
          expect(t.leftOptions).toHaveLength(3);
          expect(joinPad(t)).toBeGreaterThanOrEqual(0);
          expect(leftPad(t)).toBeGreaterThanOrEqual(0);
          expect(t.joinOptions.filter((o) => o === together(t))).toHaveLength(1);
          expect(t.leftOptions.filter((o) => o === left(t))).toHaveLength(1);
        }
      });

      it('has distinct, positive, normalized pads that never write a zero part', () => {
        for (const t of tasks) {
          for (const pads of [t.joinOptions, t.leftOptions]) {
            expect(new Set(pads).size).toBe(3);
            for (const p of pads) {
              expect(p).toBeGreaterThan(0);
              expect(normalized(attribute, p)).toBe(true);
              const [, little] = parts(attribute, p);
              expect(little).toBeGreaterThan(0);
              expect(little).toBeLessThan(m.per);
              expect(written2(attribute, p)).not.toMatch(/(^| )0 /);
            }
          }
        }
      });

      it('keeps the amounts fair', () => {
        for (const t of tasks) {
          const [fb] = parts(attribute, t.first);
          const [pb] = parts(attribute, t.piece);
          expect(fb).toBeGreaterThanOrEqual(1);
          expect(fb).toBeLessThanOrEqual(2);
          expect(pb).toBeGreaterThanOrEqual(0);
          expect(pb).toBeLessThanOrEqual(1);
          expect(together(t)).toBeLessThan(5 * m.per);
          expect(left(t)).toBeGreaterThanOrEqual(m.per);
          expect(t.piece).toBeLessThan(together(t));
          expect(t.second % m.per === 0 ? false : true).toBe(true);
          expect(t.secondInBoth ? t.second > m.per : t.second < m.per).toBe(true);
          for (const a of [t.first, t.second, t.piece, ...t.joinOptions, ...t.leftOptions]) {
            expect(a % m.step).toBe(0);
          }
        }
      });

      it('offers a real slip among the wrong pads at over nine in ten steps', () => {
        let withSlip = 0;
        for (const t of tasks) {
          for (const [pads, slips, right] of [
            [t.joinOptions, joinSlips(t), together(t)],
            [t.leftOptions, leftSlips(t), left(t)],
          ] as const) {
            const wrong = pads.filter((p) => p !== right);
            if (slips.some((s) => wrong.includes(s))) withSlip++;
          }
        }
        expect(withSlip / (tasks.length * 2)).toBeGreaterThan(0.9);
      });

      it('fits every card and pad label', () => {
        const fits = (text: string, font: number, room: number) => labelWidth(text, font) <= room;
        const lineHeight = 1.2;
        for (const t of tasks) {
          for (const a of [t.first, t.second, t.piece]) {
            const lines = written2Lines(attribute, a);
            expect(
              fits(written2(attribute, a), CARD_FONT, CARD_ROOM) ||
                lines.every((l) => fits(l, CARD_FONT, CARD_ROOM)),
            ).toBe(true);
          }
          for (const a of [...t.joinOptions, ...t.leftOptions]) {
            const lines = written2Lines(attribute, a);
            const oneLine = fits(written2(attribute, a), PAD_FONT, PAD_ROOM);
            expect(oneLine || lines.every((l) => fits(l, PAD_FONT, PAD_ROOM))).toBe(true);
            expect(lines.length).toBeLessThanOrEqual(2);
            expect(lines.length * PAD_FONT * lineHeight).toBeLessThanOrEqual(PAD_HEIGHT);
          }
        }
      });
    });
  }

  it('writes and speaks amounts in two units, singular for one', () => {
    expect(written2('length', 140)).toBe('1 m 40 cm');
    expect(written2('length', 85)).toBe('85 cm');
    expect(written2('length', 200)).toBe('2 m');
    expect(written2Lines('length', 140)).toEqual(['1 m', '40 cm']);
    expect(spoken2('length', 140)).toBe('1 metre 40 centimetres');
    expect(spoken2('length', 285)).toBe('2 metres 85 centimetres');
    expect(spoken2('length', 101)).toBe('1 metre 1 centimetre');
  });

  it('speaks singular for one in every generated amount', () => {
    for (const a of ATTRIBUTES)
      for (const t of tasksFor(a, 200))
        for (const n of [t.first, t.second, t.piece, ...t.joinOptions, ...t.leftOptions]) {
          expect(spoken2(a, n)).not.toMatch(/(^| )1 (metres|litres|kilograms|centimetres|millilitres|grams)/);
        }
  });
});
