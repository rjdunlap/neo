import { describe, expect, it } from 'vitest';
import { computeView, NO_INSETS, type View } from '../engine/view';
import { Rng } from '../engine/random';
import {
  basketAt,
  basketWidth,
  deal as gardenDeal,
  DROP_ABOVE,
  FRUIT_HIT,
  gardenLayout,
  gridBasketAt,
  nextToSort,
  PLANS as gardenPlans,
} from './color-garden/logic';
import {
  BOX_FRONT,
  boxTopFor,
  dealHoles,
  holeLayout,
  pieceHit,
  pieceHomes,
  pieceKinds,
  planFor as sorterPlan,
  PLANS as sorterPlans,
} from './shape-sorter/logic';
import {
  BASKET_H,
  BASKET_W,
  BUTTON_H,
  BUTTON_W,
  SINK_IDS,
  sinkBasketAt,
  sinkLayout,
  sinkPlan,
  THING_HIT,
  trayHomes,
} from './sink-float/logic';
import { DUCK_HIT, RIM_W, TOY_HIT, tubTopFor } from './splish-splash/logic';
import { BUSH_R, DRUM_R, gardenSpots, SINGER_R, TILE_R, WOODPECKER_R } from './sound-garden/logic';
import { PAD_OVER, PAD_W, pitchLayout, REPLAY_W } from './sound-garden/pitch-logic';
import {
  dropHouseAt,
  HOUSE_DOWN,
  HOUSE_HALF_W,
  HOUSE_UP,
  peekSlots,
  planFor as peekPlan,
  PLANS as peekPlans,
  ENTRY_LEVELS as peekEntries,
} from './peekaboo-barn/logic';
import {
  BASKET_HIT as FILL_BASKET,
  basketLayout,
  BOWL_HIT,
  capacityLayout,
  cupsLayout,
  FILL_PLANS,
  landingSpots,
  PAIR_SCALE,
  pairLayout,
  PIECE_HIT,
  TUB_HIT,
} from './fill-dump/logic';
import { PLANS as moonPlans, shownBoxes, windowLayout } from './moon-window/logic';
import { SIDE_R, TABLE, tableLayout } from './bumper-garden/logic';
import { BOARD as PEG_BOARD, boardPlace, DROP_RANGE, HIT as PEG_HIT, SEED_HOMES } from './peg-garden/logic';
import { BELL_R, makeHerd, penRects, PLANS as herdPlans, roundupField, startSpots } from './roundup/logic';
import { square, uprightProblems, UPRIGHT_VIEWS, type Target } from './upright-check';

/**
 * The lap and toddler core made upright (chunk 31, docs/definitions/phone-portrait.md, "Game batches"): each game's own
 * touch targets, from the layout function its scene places them with, at every level on the upright phone views and a
 * short one.
 */
const views = { ...UPRIGHT_VIEWS, short: computeView(375, 601, NO_INSETS, true) };

/** The lap and toddler games keep the 100-unit minimum, about 51 px on a 390-wide phone. */
function check(v: View, targets: Target[]) {
  expect(uprightProblems(v, targets, 100), `${Math.round(v.w)} x ${Math.round(v.h)}`).toEqual([]);
  if (v === UPRIGHT_VIEWS.phone && targets.length)
    expect(Math.min(...targets.map((t) => Math.min(t.w, t.h))) * v.scale).toBeGreaterThanOrEqual(50);
}

describe.each(Object.entries(views))('Lap and toddler core upright on %s', (_, v) => {
  it.each(gardenPlans.map((p, i) => [i + 1, p] as const))(
    'Color Garden level %i: the fruit and the baskets stand apart, and every drop lands in its own basket',
    (_level, plan) => {
      const L = gardenLayout(v.w, v.h, plan, true);
      const w = basketWidth(plan);
      check(v, [
        ...L.fruit.map((f) => square('fruit', f, 2 * FRUIT_HIT)),
        // A basket's body (its width, 96 tall above its base) and a little of the air over its mouth, where a drop still lands.
        ...L.baskets.map((b) => ({ what: 'basket', x: b.x, y: b.y - 63, w, h: 126 })),
      ]);
      // The bot (and the ghost finger) drops just over each mouth; it lands in that basket and no other.
      for (let seed = 1; seed <= 10; seed++) {
        const { colors, items } = gardenDeal(new Rng(seed), plan);
        const baskets = colors.map((key, i) => ({ key, ...L.baskets[i], w }));
        const at = L.rows ? gridBasketAt : basketAt;
        let waiting = items.map((key) => ({ key }));
        for (let next = nextToSort(waiting, baskets); next; next = nextToSort(waiting, baskets)) {
          expect(at(baskets, next.basket.x, next.basket.y - DROP_ABOVE)?.key).toBe(next.item.key);
          waiting = waiting.filter((i) => i !== next.item);
        }
        expect(waiting).toHaveLength(0);
      }
    },
  );

  it.each(sorterPlans.map((_, i) => [i + 1] as const))(
    'Shape Sorter level %i: the box stands clear of Home, and the waiting pieces sit apart on the floor below it',
    (level) => {
      for (let seed = 1; seed <= 12; seed++) {
        const plan = sorterPlan(level);
        const rng = new Rng(seed);
        const holes = dealHoles(rng, plan);
        const pieces = pieceKinds(rng, plan, holes);
        const box = holeLayout(plan, holes);
        const top = boxTopFor(v.h, box.lidH, true);
        const homes = pieceHomes(
          v.w,
          v.h,
          pieces.map((p) => pieceHit(p.scale)),
          true,
        );
        // The box takes a drop anywhere on it (each hole snaps the piece in from 100 units away).
        const lid = {
          what: 'box',
          x: v.w / 2,
          y: top + (box.lidH + BOX_FRONT) / 2,
          w: box.w + 24,
          h: box.lidH + BOX_FRONT,
        };
        expect(box.w + 24).toBeLessThanOrEqual(v.w);
        check(v, [lid, ...homes.map((h, i) => square('piece', h, 2 * pieceHit(pieces[i].scale)))]);
      }
    },
  );

  it.each(
    SINK_IDS.map((l) => [l, sinkPlan(l).mode] as const).filter(([, mode]) =>
      ['hold', 'drop', 'say', 'guess', 'sort', 'pair'].includes(mode),
    ),
  )(
    'Sink or Float level %i (%s): the things on the tray, the baskets and the guess buttons stand apart under the tank',
    (level) => {
      const plan = sinkPlan(level);
      const L = sinkLayout(v.w, v.h, plan.mode, true);
      // The tank stands under Home's column, and on the counter.
      expect(L.tank.top).toBeGreaterThanOrEqual(210);
      expect(L.tank.top + 200).toBeLessThan(L.counter);
      const targets: Target[] = [];
      if (plan.mode === 'guess' || plan.mode === 'pair') {
        targets.push(
          ...(['float', 'sink'] as const).map((k) => ({
            what: `${k} button`,
            ...L.buttons[k],
            w: BUTTON_W,
            h: BUTTON_H,
          })),
        );
        // The thing to guess about is shown, not touched; it stays clear of the buttons and on the counter.
        for (const p of plan.mode === 'pair' ? L.pair : [L.guess]) {
          expect(p.y - 60).toBeGreaterThan(L.counter);
          expect(p.y + 60).toBeLessThan(L.buttons.float.y - BUTTON_H / 2);
        }
      } else if (plan.mode !== 'hold') {
        for (let n = 1; n <= plan.count; n++)
          check(
            v,
            trayHomes(v.w, v.h, n, true).homes.map((h) => square('thing', h, THING_HIT)),
          );
        targets.push(
          ...trayHomes(v.w, v.h, plan.count, true).homes.map((h) => square('thing', h, THING_HIT)),
        );
        if (plan.mode === 'sort') {
          targets.push(
            ...(['float', 'sink'] as const).map((k) => ({
              what: `${k} basket`,
              ...L.baskets[k],
              w: BASKET_W,
              h: BASKET_H,
            })),
          );
          for (const k of ['float', 'sink'] as const)
            expect(sinkBasketAt(L, L.baskets[k].x, L.baskets[k].y)).toBe(k);
          expect(L.baskets.float.y - BASKET_H / 2).toBeGreaterThan(L.counter);
        }
      }
      check(v, targets);
    },
  );

  it('Sound Garden: the answer tiles under the bush, the five singers, the woodpecker and the drum, and the pitch ladder', () => {
    const at = gardenSpots(v.w, v.h, true);
    const bush = square('bush', at.bush, 2 * BUSH_R);
    for (const n of [2, 3])
      for (const high of [false, true])
        check(v, [bush, ...at.tiles(n, high).map((t) => square('tile', t, 2 * TILE_R))]);
    check(
      v,
      at.singers(5).map((s) => square('singer', s, 2 * SINGER_R)),
    );
    // The woodpecker's tree runs off the bottom edge: the part on screen is the target.
    const tree = at.woodpecker.y - WOODPECKER_R;
    check(v, [
      { what: 'woodpecker', x: at.woodpecker.x, y: (tree + v.h) / 2, w: 2 * WOODPECKER_R, h: v.h - tree },
      square('drum', { x: at.drum.x, y: at.drum.y - 10 }, 2 * DRUM_R),
    ]);
    for (const copy of [false, true]) {
      const p = pitchLayout(v.w, v.h, copy, true);
      const h = p.bottom - p.top + 2 * PAD_OVER;
      const y = (p.top + p.bottom) / 2;
      check(v, [
        { what: 'pad', x: p.x, y, w: PAD_W, h },
        ...(copy ? [{ what: 'replay', x: p.modelX, y, w: REPLAY_W, h }] : []),
      ]);
      // The ladder stops above the three helpers along the bottom (about 100 tall, 130 up).
      expect(p.bottom + PAD_OVER).toBeLessThan(v.h - 130 - 60);
    }
  });

  it.each([...peekPlans.map((_, i) => i + 1), ...peekEntries])(
    'Peekaboo Barn level %i: the houses stand apart, two to a row, and a drop on one hides the animal in it',
    (level) => {
      const plan = peekPlan(level);
      const { scale, slots } = peekSlots(v.w, v.h, plan, true);
      expect(slots).toHaveLength(plan.spots);
      check(
        v,
        slots.map((s) => ({
          what: 'house',
          x: s.x,
          y: s.y - ((HOUSE_UP - HOUSE_DOWN) * scale) / 2,
          w: 2 * HOUSE_HALF_W * scale,
          h: (HOUSE_UP + HOUSE_DOWN) * scale,
        })),
      );
      slots.forEach((s, i) => expect(dropHouseAt(s.x, s.y - 100 * scale, slots, scale)).toBe(i));
    },
  );

  it('Fill and Dump: the basket, its check button, the tipped pieces, the pair of baskets, the containers and the bowls', () => {
    const box = (
      what: string,
      x: number,
      y: number,
      r: { x: number; y: number; w: number; h: number },
    ): Target => ({
      what,
      x: x + r.x + r.w / 2,
      y: y + r.y + r.h / 2,
      w: r.w,
      h: r.h,
    });
    const basketBox = (what: string, x: number, feet: number, s = 1) =>
      box(what, x, feet, {
        x: -FILL_BASKET.halfW * s,
        y: -FILL_BASKET.top * s,
        w: 2 * FILL_BASKET.halfW * s,
        h: (FILL_BASKET.top + FILL_BASKET.bottom) * s,
      });
    // Levels 1–4: one basket (the counting ones with a check button), and up to seven pieces tipped out on the grass.
    for (const plan of FILL_PLANS) {
      const counting = plan.count !== null;
      const L = basketLayout(v.w, v.h, counting, true);
      for (let seed = 1; seed <= 10; seed++) {
        const spots = landingSpots(new Rng(seed), plan.pieces, L.rect);
        expect(spots).not.toBeNull();
        check(v, [
          basketBox('basket', L.bx, L.rimY + 150),
          ...(counting ? [square('check', L.tick, 140)] : []),
          ...spots!.map((s) => square('piece', s, 2 * PIECE_HIT)),
        ]);
      }
      // The count sign (about 160 wide) stays on screen.
      if (counting) expect(L.sign.x - 85).toBeGreaterThanOrEqual(0);
    }
    // Level 6: the full and the empty basket.
    const pair = pairLayout(v.w, v.h);
    check(
      v,
      pair.xs.map((x) => basketBox('pair basket', x, pair.feetY, PAIR_SCALE)),
    );
    // Levels 7 and 8: the two containers (280 × 170 each), the pour tray (300 × 100) and the check (radius 70).
    const c = capacityLayout(v.w, v.h);
    check(v, [
      box('left container', c.left.x, c.left.y, { x: -140, y: -150, w: 280, h: 170 }),
      box('right container', c.right.x, c.right.y, { x: -140, y: -150, w: 280, h: 170 }),
      box('tray', c.tray.x, c.tray.y, { x: -150, y: -50, w: 300, h: 100 }),
      square('check', c.tick, 140),
    ]);
    // Level 9: the tub above, the two bowls side by side below it.
    const cups = cupsLayout(v.w, v.h, true);
    check(v, [
      box('tub', cups.tub.x, cups.tub.y, TUB_HIT),
      ...cups.bowls.map((b) => box('bowl', b.x, b.y, BOWL_HIT)),
    ]);
  });

  it.each(moonPlans.map((p) => [p.level, p.name] as const))(
    'Moon Window level %i (%s): the window, the Later button, the cards and the ribbon fit, down off the top',
    (level) => {
      const L = windowLayout(v, level);
      expect(L).not.toBeNull();
      check(
        v,
        shownBoxes(L!, level).map((b, i) => ({
          what: `box ${i}`,
          x: b.x + b.w / 2,
          y: b.y + b.h / 2,
          w: b.w,
          h: b.h,
        })),
      );
    },
  );

  it.each([false, true])(
    'Bumper Garden (lap opening: %s): the table takes the width below Home, the flipper buttons stand under it',
    (grow) => {
      const L = tableLayout(v.w, v.h, grow, true);
      // The table is touched anywhere (each half flips its own side), so it only has to sit clear of Home and the guide.
      const table = {
        what: 'table',
        x: L.x + (TABLE.w * L.s) / 2,
        y: L.y + (TABLE.h * L.s) / 2,
        w: TABLE.w * L.s,
        h: TABLE.h * L.s,
      };
      expect(TABLE.w * L.s).toBeGreaterThan(0.75 * v.w);
      check(v, [
        table,
        ...(grow
          ? []
          : [square('left flipper', L.left, 2 * SIDE_R), square('right flipper', L.right, 2 * SIDE_R)]),
      ]);
    },
  );

  it('Peg Garden: the board takes the width below Home, and Plant a bud’s two seeds and drop button are thumb-sized', () => {
    const { s, x, y } = boardPlace(v.w, v.h, true);
    expect(PEG_BOARD.w * s).toBeGreaterThan(0.75 * v.w);
    const at = (p: { x: number; y: number }) => ({ x: x + p.x * s, y: y + p.y * s });
    const board = {
      what: 'board',
      x: x + (PEG_BOARD.w * s) / 2,
      y: y + (PEG_BOARD.h * s) / 2,
      w: PEG_BOARD.w * s,
      h: PEG_BOARD.h * s,
    };
    // The whole board (touched anywhere to aim) clears Home's column and the guide's corner.
    expect(uprightProblems(v, [board])).toEqual([]);
    for (const dropX of [DROP_RANGE.min, DROP_RANGE.max])
      check(v, [
        ...SEED_HOMES.map((h) => square('seed', at(h), 2 * PEG_HIT * s)),
        square('drop button', at({ x: dropX, y: SEED_HOMES[0].y }), 2 * PEG_HIT * s),
      ]);
  });

  it.each(herdPlans.map((_, i) => [i + 1] as const))(
    'Roundup level %i: the pens and the bell stand apart, and the animals start on the grass left of the gate',
    (level) => {
      const plan = herdPlans[level - 1];
      for (let seed = 1; seed <= 5; seed++) {
        const herd = makeHerd(plan, new Rng(seed));
        const f = roundupField(v.w, v.h, !!plan.sequential, true);
        const pens = penRects(f, v.w, herd.pens.length, true);
        check(v, [
          ...pens.map((r) => ({ what: 'pen', x: r.x + r.w / 2, y: r.y + r.h / 2, w: r.w, h: r.h })),
          square('bell', { x: v.w - 90, y: f.y0 - 95 }, 2 * BELL_R),
        ]);
        // Each animal starts in the field, with room for a finger behind it, and left of the pens' gates.
        for (const s of startSpots(herd.animals.length, f, pens[0].x - 80, new Rng(seed))) {
          expect(s.x).toBeGreaterThanOrEqual(f.x0);
          expect(s.x).toBeLessThanOrEqual(pens[0].x - 80);
          expect(s.y).toBeGreaterThan(210);
          expect(s.y).toBeLessThan(v.h - 90);
        }
      }
    },
  );

  it('Splish Splash: the tub fits the width, the pet sits below Home, and the rim duck and toy are thumb-sized', () => {
    const cx = v.w / 2;
    const rim = tubTopFor(v.h);
    expect(RIM_W).toBeLessThanOrEqual(v.w);
    // The pet sits in the tub, about 420 tall above the rim at its tallest (a friend's ears); clear of Home's column.
    expect(rim - 420).toBeGreaterThan(0);
    check(v, [
      square('rubber duck', { x: cx + DUCK_HIT.x, y: rim + DUCK_HIT.y }, 2 * DUCK_HIT.r),
      square('bath toy', { x: cx + TOY_HIT.x, y: rim + TOY_HIT.y }, 2 * TOY_HIT.r),
    ]);
  });
});
