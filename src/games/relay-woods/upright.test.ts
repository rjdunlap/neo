import { describe, expect, it } from 'vitest';
import { computeView, NO_INSETS } from '../../engine/view';
import { square, uprightProblems, UPRIGHT_VIEWS, type Target } from '../upright-check';
import {
  ASK_CASE_IDS,
  askFixture,
  askLayout,
  BOARD_IDS,
  fixture,
  joinFixture,
  joinLayout,
  layout,
  mailLayout,
  piecesLayout,
  PATHS_CASE_IDS,
  pathsFixture,
  LOCK_CASE_IDS,
  lockFixture,
  lockLayout,
} from './logic';

/**
 * Relay Woods held upright (chunk 31, docs/definitions/phone-portrait.md): every level, both graph shapes and both
 * reflections on the upright phone views. The targets are each friend's stump (120), Start over and Help (130 × 100); the
 * request sign and the hop ribbon take no touch but must stay on screen and clear of Home and the guide.
 */
const views = {
  ...UPRIGHT_VIEWS,
  tallest: computeView(360, 800, NO_INSETS, true),
  ipadShape: computeView(768, 1024, NO_INSETS, true),
};

describe.each(Object.entries(views))('Relay Woods upright on %s', (_, v) => {
  for (let l = 1; l <= 4; l++)
    for (let variant = 0; variant < 2; variant++)
      for (const reflect of [false, true])
        it(`level ${l}, shape ${variant}${reflect ? ', reflected' : ''}: targets are whole, apart and clear`, () => {
          const p = fixture(l, variant);
          p.reflect = reflect;
          const b = layout(v, p);
          const t: Target[] = [
            ...Object.entries(b.nodes).map(([id, pt]) => square(`friend ${id}`, pt, 120)),
            { what: 'start over', x: b.reset.x, y: b.reset.y, w: 130, h: 100 },
            { what: 'help', x: b.help.x, y: b.help.y, w: 130, h: 100 },
          ];
          const info: Target[] = [
            { what: 'request', x: b.request.x, y: b.request.y, w: 400, h: 66 },
            {
              what: 'ribbon',
              x: b.ribbon.x,
              y: b.ribbon.y + (l === 4 ? 25 : 10),
              w: 300,
              h: l === 4 ? 73 : 43,
            },
          ];
          expect(uprightProblems(v, t)).toEqual([]);
          expect(
            uprightProblems(v, [...t, ...info], 0).filter(
              (s) => !s.includes('request') && !s.includes('ribbon'),
            ),
          ).toEqual([]);
          const clash = uprightProblems(v, [...t, ...info], 0).filter((s) => /request|ribbon/.test(s));
          expect(clash).toEqual([]);
        });
});

/**
 * Level 5 *In pieces* has its own layout: friends (120), the pet's waiting cards (110), the frame's three spaces
 * (300 × 100, touching to make one picture, so checked apart from each other only against the rest), Start over and
 * Help. Upright views and the sideways ones (1024 × 768, and the phone held sideways with and without its notch).
 */
const sideways = {
  ipad: computeView(1024, 768),
  phoneSideways: computeView(844, 390),
  notched: computeView(844, 390, { top: 0, right: 47, bottom: 21, left: 47 }),
};
describe.each(Object.entries({ ...views, ...sideways }))('Relay Woods levels 5–6 on %s', (_, v) => {
  for (const level of [5, 6])
    for (let variant = 0; variant < 2; variant++)
      for (const reflect of [false, true])
        it(`level ${level}, shape ${variant}${reflect ? ', reflected' : ''}: friends, cards, frame and buttons fit apart`, () => {
          const p = fixture(level, variant);
          p.reflect = reflect;
          const b = piecesLayout(v, p);
          const frame = {
            x: b.slots[1].x,
            y: b.slots[1].y,
            w: 300,
            h: b.slots[2].y - b.slots[0].y + 100,
          };
          const t: Target[] = [
            ...Object.entries(b.nodes).map(([id, pt]) => square(`friend ${id}`, pt, 120)),
            ...b.cards.map((pt, i) => square(`card ${i}`, pt, 110)),
            { what: 'frame', ...frame },
            { what: 'start over', x: b.reset.x, y: b.reset.y, w: 130, h: 100 },
            { what: 'help', x: b.help.x, y: b.help.y, w: 130, h: 100 },
          ];
          expect(uprightProblems(v, t)).toEqual([]);
          // The spaces are each a whole 300 × 100 target and stack exactly, top to bottom.
          expect(b.slots.map((s) => s.y - b.slots[0].y)).toEqual([0, 100, 200]);
          // The request sign stays on screen and clear of every target.
          const sign: Target = { what: 'request', x: b.request.x, y: b.request.y, w: 400, h: 66 };
          expect(uprightProblems(v, [...t, sign], 0).filter((s) => s.includes('request'))).toEqual([]);
          // Level 6's pond (124 × 52, no input) stays on screen between the arms, clear of the cards, frame and buttons.
          const water: Target = { what: 'pond', x: b.pond.x, y: b.pond.y, w: 124, h: 52 };
          expect(
            uprightProblems(v, [...t.filter((x) => !x.what.startsWith('friend')), water], 0).filter((s) =>
              s.includes('pond'),
            ),
          ).toEqual([]);
        });
});

/**
 * Level 7 *Did it get there?*: the diamond, the pet's four copies in a 2 × 2 grid (110 each) and a hill (330 × 320, no
 * input) where the frame stood. The hill stays on screen and clear of every target, the receiver's stump included.
 */
describe.each(Object.entries({ ...views, ...sideways }))('Relay Woods level 7 on %s', (_, v) => {
  for (const reflect of [false, true])
    it(`diamond${reflect ? ', reflected' : ''}: friends, four copies, hill and buttons fit apart`, () => {
      const p = fixture(7);
      p.reflect = reflect;
      const b = piecesLayout(v, p);
      expect(b.cards).toHaveLength(4);
      expect(b.slots).toEqual([]);
      const t: Target[] = [
        ...Object.entries(b.nodes).map(([id, pt]) => square(`friend ${id}`, pt, 120)),
        ...b.cards.map((pt, i) => square(`card ${i}`, pt, 110)),
        { what: 'start over', x: b.reset.x, y: b.reset.y, w: 130, h: 100 },
        { what: 'help', x: b.help.x, y: b.help.y, w: 130, h: 100 },
      ];
      expect(uprightProblems(v, t)).toEqual([]);
      const hill: Target = { what: 'hill', x: b.hill.x, y: b.hill.y, w: 330, h: 320 };
      const sign: Target = { what: 'request', x: b.request.x, y: b.request.y, w: 400, h: 66 };
      expect(uprightProblems(v, [...t, hill, sign], 0).filter((s) => /hill|request/.test(s))).toEqual([]);
    });
});

/**
 * Levels 8–9 *Postcard or envelope* and *Whose lock?*: friends (120), two choice cards or padlocks (110), Start over and
 * Help; each carrier's thought bubble (90 × 70, no input) stays on screen and clear of the stumps, the other bubbles, the
 * request sign and the buttons, on both graph shapes (9: the diamond only) and both reflections.
 */
describe.each(Object.entries({ ...views, ...sideways }))('Relay Woods levels 8–9 on %s', (_, v) => {
  for (const level of [8, 9])
    for (let variant = 0; variant < (level === 8 ? 2 : 1); variant++)
      for (const reflect of [false, true])
        it(`level ${level}, shape ${variant}${reflect ? ', reflected' : ''}: friends, choices, bubbles and buttons fit apart`, () => {
          const p = fixture(level, variant);
          p.reflect = reflect;
          const b = mailLayout(v, p);
          expect(b.cards).toHaveLength(2);
          const t: Target[] = [
            ...Object.entries(b.nodes).map(([id, pt]) => square(`friend ${id}`, pt, 120)),
            ...b.cards.map((pt, i) => square(`choice ${i}`, pt, 110)),
            { what: 'start over', x: b.reset.x, y: b.reset.y, w: 130, h: 100 },
            { what: 'help', x: b.help.x, y: b.help.y, w: 130, h: 100 },
          ];
          expect(uprightProblems(v, t)).toEqual([]);
          const bubbles: Target[] = Object.entries(b.bubbles).map(([id, pt]) => ({
            what: `bubble ${id}`,
            x: pt.x,
            y: pt.y,
            w: 90,
            h: 70,
          }));
          expect(bubbles).toHaveLength(p.nodes.length - 2);
          const sign: Target = { what: 'request', x: b.request.x, y: b.request.y, w: 400, h: 66 };
          expect(
            uprightProblems(v, [...t, ...bubbles, sign], 0).filter((s) => /bubble|request/.test(s)),
          ).toEqual([]);
        });
});

/**
 * Level 10 *Keep everyone joined*: stumps (120) on an ellipse, Start over and Help (130 x 100); the cloud, planks and
 * sparks take no input. Every view, all three boards and both mirrors.
 */
describe.each(Object.entries({ ...views, ...sideways }))('Relay Woods level 10 on %s', (_, v) => {
  for (const id of BOARD_IDS)
    for (const mirror of [false, true])
      it(`${id}${mirror ? ', mirrored' : ''}: stumps and buttons are whole, apart and clear`, () => {
        const r = joinFixture(id, mirror);
        const b = joinLayout(v, r);
        expect(b.stumps).toHaveLength(r.board.n);
        const t: Target[] = [
          ...b.stumps.map((pt, i) => square(`stump ${i}`, pt, 120)),
          { what: 'start over', x: b.reset.x, y: b.reset.y, w: 130, h: 100 },
          { what: 'help', x: b.help.x, y: b.help.y, w: 130, h: 100 },
        ];
        expect(uprightProblems(v, t)).toEqual([]);
        // Mirroring reflects x only.
        const plain = joinLayout(v, joinFixture(id, false));
        const flip = joinLayout(v, joinFixture(id, true));
        plain.stumps.forEach((p, i) => {
          expect(flip.stumps[i].y).toBeCloseTo(p.y);
          expect(flip.stumps[i].x + p.x).toBeCloseTo((2 * (plain.help.x + plain.reset.x)) / 2);
        });
      });
});

/**
 * Level 11 *Who saw it?*: stumps (120) on level 10's ellipse and Help (130 x 100, Start over is gone); the request sign
 * (400 x 66) and each friend's answer bubble (90 x 70, no input; none for the pet or the receiver) stay on screen and
 * clear of every target. Every view, both cases and both mirrors.
 */
describe.each(Object.entries({ ...views, ...sideways }))('Relay Woods level 11 on %s', (_, v) => {
  for (const id of ASK_CASE_IDS)
    for (const mirror of [false, true])
      it(`${id}${mirror ? ', mirrored' : ''}: stumps, help, bubbles and sign fit apart`, () => {
        const r = askFixture(id, mirror);
        const b = askLayout(v, r);
        expect(b.stumps).toHaveLength(r.board.n);
        expect(b.bubbles).toHaveLength(r.board.n);
        const t: Target[] = [
          ...b.stumps.map((pt, i) => square(`stump ${i}`, pt, 120)),
          { what: 'help', x: b.help.x, y: b.help.y, w: 130, h: 100 },
        ];
        expect(uprightProblems(v, t)).toEqual([]);
        const bubbles: Target[] = b.bubbles
          .map((pt, i) => ({ what: `bubble ${i}`, x: pt.x, y: pt.y, w: 90, h: 70, i }))
          .filter((x) => x.i !== 0 && x.i !== r.case.receiver)
          .map(({ i: _i, ...x }) => x);
        expect(bubbles).toHaveLength(r.board.n - 2);
        const sign: Target = { what: 'request', x: b.request.x, y: b.request.y, w: 400, h: 66 };
        expect(
          uprightProblems(v, [...t, ...bubbles, sign], 0).filter((s) => /bubble|request/.test(s)),
        ).toEqual([]);
      });
});

/**
 * Level 12 *Fewest new paths*: level 10's stumps (120) on the same ellipse, Rain in Start over's slot and Help (130 x
 * 100); dotted lines, planks and the cloud take no input. Every view, both cases and both mirrors.
 */
describe.each(Object.entries({ ...views, ...sideways }))('Relay Woods level 12 on %s', (_, v) => {
  for (const id of PATHS_CASE_IDS)
    for (const mirror of [false, true])
      it(`${id}${mirror ? ', mirrored' : ''}: stumps, Rain and Help are whole, apart and clear`, () => {
        const r = pathsFixture(id, mirror);
        const b = joinLayout(v, r);
        expect(b.stumps).toHaveLength(r.board.n);
        const t: Target[] = [
          ...b.stumps.map((pt, i) => square(`stump ${i}`, pt, 120)),
          { what: 'rain', x: b.reset.x, y: b.reset.y, w: 130, h: 100 },
          { what: 'help', x: b.help.x, y: b.help.y, w: 130, h: 100 },
        ];
        expect(uprightProblems(v, t)).toEqual([]);
      });
});

/**
 * Level 13 *Two locks*: stumps (120) on level 10's ellipse, Start over and Help (130 x 100); the request sign (400 x 66)
 * and each carrier's bubble (90 x 70, no input; none for the pet or a receiver) stay on screen and clear of every target.
 * The box and the padlock badges sit on their stump and take no input. Every view, both cases and both mirrors.
 */
describe.each(Object.entries({ ...views, ...sideways }))('Relay Woods level 13 on %s', (_, v) => {
  for (const id of LOCK_CASE_IDS)
    for (const mirror of [false, true])
      it(`${id}${mirror ? ', mirrored' : ''}: stumps, buttons, bubbles and sign fit apart`, () => {
        const r = lockFixture(id, mirror);
        const b = lockLayout(v, r);
        expect(b.stumps).toHaveLength(r.board.n);
        const t: Target[] = [
          ...b.stumps.map((pt, i) => square(`stump ${i}`, pt, 120)),
          { what: 'reset', x: b.reset.x, y: b.reset.y, w: 130, h: 100 },
          { what: 'help', x: b.help.x, y: b.help.y, w: 130, h: 100 },
        ];
        expect(uprightProblems(v, t)).toEqual([]);
        const skip = [0, ...r.case.receivers];
        const bubbles: Target[] = b.bubbles
          .map((pt, i) => ({ what: `bubble ${i}`, x: pt.x, y: pt.y, w: 90, h: 70, i }))
          .filter((x) => !skip.includes(x.i))
          .map(({ i: _i, ...x }) => x);
        expect(bubbles).toHaveLength(r.board.n - skip.length);
        const sign: Target = { what: 'request', x: b.request.x, y: b.request.y, w: 400, h: 66 };
        expect(
          uprightProblems(v, [...t, ...bubbles, sign], 0).filter((s) => /bubble|request/.test(s)),
        ).toEqual([]);
      });
});
