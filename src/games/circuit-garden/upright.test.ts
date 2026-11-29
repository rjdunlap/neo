import { describe, expect, it } from 'vitest';
import { square, uprightProblems, UPRIGHT_VIEWS, type Target } from '../upright-check';
import { computeView, NO_INSETS, type View } from '../../engine/view';
import { captionPlace } from '../../ui/caption-layout';
import { contrastLayout, HALF, layoutFor, mysteryLayout, workshopLayout } from './layout';
import { PLANS } from './logic';

/**
 * Circuit Garden held upright (chunk 31, docs/definitions/phone-portrait.md): every level on the upright phone views, with
 * the board mirrored and not. The targets are the bridges (and the switch), the loose connectors in the tray, and the
 * Undo, Put back, Help, Check and Done buttons; the battery and lamp stay inside the view and the board above the tray.
 */
describe.each(Object.entries(UPRIGHT_VIEWS))('Circuit Garden upright on %s', (_, v) => {
  it.each(PLANS.map((p) => [p.level, p] as const))(
    'level %s: targets are whole, apart and clear',
    (_l, plan) => {
      for (const mirror of [false, true]) {
        const L = layoutFor(v, mirror, plan.slots.length, plan.check);
        expect(L.landscape).toBe(false);
        const t: Target[] = [];
        // Bridges lie along the board (rotated a quarter turn): 110 wide, 140 tall. The switch sits on the supply bridge.
        const bridge = L.map(0.5, -1);
        for (const slot of plan.slots)
          t.push({ what: `${slot} bridge`, ...L.map(0.5, slot === 'supply' ? -1 : 1), w: 110, h: 140 });
        if (plan.switch) t.push({ what: 'switch', ...bridge, w: 120, h: 150 });
        if (plan.slots.length) {
          L.tray.forEach((p, i) => t.push({ what: `connector ${i}`, ...p, w: 124, h: 100 }));
          t.push(square('undo', L.undo, 100), square('put back', L.back, 100));
        }
        t.push(square('help', L.help, 100), square('done', L.done, 100));
        if (plan.check) t.push(square('check', L.check, 100));
        expect(uprightProblems(v, t), `level ${plan.level} mirror ${mirror}`).toEqual([]);

        // The battery and lamp: whole inside the view, clear of Home and help, and above the tray.
        for (const u of [0, 1]) {
          const p = L.map(u, 0);
          expect(p.x - 110).toBeGreaterThan(115);
          expect(p.x + 110).toBeLessThan(v.w);
          expect(p.y - 100).toBeGreaterThan(0);
        }
        const lamp = Math.max(L.map(0, 0).y, L.map(1, 0).y);
        const trayTop = plan.slots.length ? L.tray[0].y - 55 : L.help.y - 50;
        expect(lamp + 100, 'the lamp ends above the tray').toBeLessThanOrEqual(trayTop + 25);
        // The bridge drop zone stays inside the board.
        expect(L.du * 2).toBeLessThan(1);
        expect(HALF).toBe(55);
      }
    },
  );
});

/**
 * The lantern workshop (level 5) held upright and sideways, school and grown-up alike at 100 units: the four sockets,
 * the four tests, the four kit pieces in the tray, and Undo, Put back, Help, Check and Done; the battery and lamp inside
 * the view, and the board between the tests and the tray.
 */
describe.each([...Object.entries(UPRIGHT_VIEWS), ['sideways', { w: 1024, h: 768 } as View] as const])(
  'Circuit Garden workshop on %s',
  (_, v) => {
    it('targets are whole, apart and clear', () => {
      const L = workshopLayout(v);
      expect(L.landscape).toBe(v.w >= v.h);
      const t: Target[] = [
        ...L.slots.map((p, i) => ({ what: `socket ${i}`, ...p, w: L.slotW, h: L.slotH })),
        ...L.rows.map((p, i) => ({ what: `test ${i}`, ...p, w: L.rowW, h: L.rowH })),
        ...L.tray.map((p, i) => ({ what: `piece ${i}`, ...p, w: 124, h: 100 })),
        square('undo', L.undo, 100),
        square('put back', L.back, 100),
        square('help', L.help, 100),
        square('check', L.check, 100),
        square('done', L.done, 100),
      ];
      expect(uprightProblems(v, t)).toEqual([]);
      for (const p of [L.battery, L.lamp]) {
        expect(p.x - 60).toBeGreaterThan(0);
        expect(p.x + 90).toBeLessThanOrEqual(v.w);
      }
      // The board's wires stay between the tests and the tray, and the split and join sit outside the sockets.
      expect(L.returnY + 30).toBeLessThan(L.tray[0].y - 50);
      expect(L.splitX).toBeLessThan(L.slots[0].x - L.slotW / 2);
      expect(L.joinX).toBeGreaterThan(L.slots[1].x + L.slotW / 2);
      if (!L.landscape) expect(L.topY - L.slotH / 2).toBeGreaterThan(L.rows[0].y + L.rowH / 2);
    });
  },
);

describe.each([
  ...Object.entries(UPRIGHT_VIEWS),
  ['minimum upright area', computeView(768, 1024, NO_INSETS, true)] as const,
  ['short upright phone', computeView(390, 625, NO_INSETS, true)] as const,
  ['sideways', computeView(1024, 768)] as const,
  ['sideways with caption rail', captionPlace(computeView(1440, 768), true).game] as const,
])('Circuit Garden contrast on %s', (name, view) => {
  it('keeps both boards and all nine other targets whole, apart and clear', () => {
    const layout = contrastLayout(view);
    expect(layout.boards).toHaveLength(2);
    expect(layout.toggles).toHaveLength(2);
    expect(layout.rows).toHaveLength(4);
    const targets: Target[] = [
      ...layout.boards.map((p, i) => ({ what: `board ${i}`, ...p, w: layout.boardW, h: layout.boardH })),
      ...layout.toggles.map((p, i) => ({ what: `switch ${i}`, ...p, w: 144, h: 100 })),
      ...layout.rows.map((p, i) => ({ what: `test ${i}`, ...p, w: layout.rowW, h: 100 })),
      square('help', layout.help, 100),
      square('check', layout.check, 100),
      square('done', layout.done, 100),
    ];
    expect(uprightProblems(view, targets)).toEqual([]);
    // In an upright phone bubble, the game keeps the full view and must clear the caption itself.
    if (name === 'short upright phone') {
      const caption = captionPlace(view, true);
      expect(caption.mode).toBe('bubble');
      const captionTop = caption.band!.y;
      for (const target of targets) expect(target.y + target.h / 2, target.what).toBeLessThan(captionTop);
    }
    for (const [index, target] of targets.entries())
      for (const other of targets.slice(index + 1)) {
        const dx = Math.max(0, Math.abs(target.x - other.x) - (target.w + other.w) / 2);
        const dy = Math.max(0, Math.abs(target.y - other.y) - (target.h + other.h) / 2);
        expect(Math.hypot(dx, dy), `${target.what} and ${other.what}`).toBeGreaterThanOrEqual(16);
      }
  });
});

describe.each([
  ...Object.entries(UPRIGHT_VIEWS),
  ['minimum upright area', computeView(768, 1024, NO_INSETS, true)] as const,
  ['short upright phone', computeView(390, 625, NO_INSETS, true)] as const,
  ['sideways', computeView(1024, 768)] as const,
  ['sideways with caption rail', captionPlace(computeView(1440, 768), true).game] as const,
])('Circuit Garden covered box on %s', (name, view) => {
  it('keeps both diagrams, the switches, Test, the box, the log and the buttons whole, apart and clear', () => {
    const layout = mysteryLayout(view);
    // The box and the evidence rows are not targets, but they must fit and stay clear of the targets too.
    const targets: Target[] = [
      ...layout.boards.map((p, i) => ({ what: `diagram ${i}`, ...p, w: layout.boardW, h: layout.boardH })),
      ...layout.toggles.map((p, i) => ({ what: `switch ${i}`, ...p, w: 144, h: 100 })),
      square('test', layout.test, 100),
      { what: 'box', ...layout.box, w: 140, h: 100 },
      ...layout.rows.map((p, i) => ({ what: `log ${i}`, ...p, w: layout.rowW, h: 100 })),
      square('help', layout.help, 100),
      square('check', layout.check, 100),
      square('done', layout.done, 100),
    ];
    expect(uprightProblems(view, targets)).toEqual([]);
    if (name === 'short upright phone') {
      const captionTop = captionPlace(view, true).band!.y;
      for (const target of targets) expect(target.y + target.h / 2, target.what).toBeLessThan(captionTop);
    }
    for (const [index, target] of targets.entries())
      for (const other of targets.slice(index + 1)) {
        const dx = Math.max(0, Math.abs(target.x - other.x) - (target.w + other.w) / 2);
        const dy = Math.max(0, Math.abs(target.y - other.y) - (target.h + other.h) / 2);
        expect(Math.hypot(dx, dy), `${target.what} and ${other.what}`).toBeGreaterThanOrEqual(16);
      }
  });
});
