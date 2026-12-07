import { Container, Graphics, type Text } from 'pixi.js';
import { Critter, CRITTERS } from '../../art/critter';
import { ink, swatch, wood, type Swatch } from '../../art/palette';
import type { View } from '../../engine/view';
import { label } from '../../ui/text';
import { coinArt } from '../market-stall/common';
import { boardArt, cupArt, eventIcon, forecastIcon, lemonArt } from './art';
import {
  BATCH_CHIP_H,
  BATCH_CHIP_W,
  batchCost,
  CARD_W,
  COL_W,
  CUPS_PER_LEMON,
  DAY_W,
  ROW_H,
  type Cell,
  type Row,
  type StandLayout,
  type Weather,
} from './logic';

/**
 * The stand's drawing, imported only by `game.ts` so it stays in the lazy chunk (`art.ts` is loaded with the hub icon).
 * Helpers that take a `Graphics` draw into it without clearing it; the game owns the nodes, their order, taps and tweens.
 */

export const line = (color: number, width = 4) => ({
  width,
  color,
  join: 'round' as const,
  cap: 'round' as const,
});

/** A cream panel on a wood shadow 5 below it: the banner, the table of days and the towers' board. */
export function woodPanel(
  g: Graphics,
  x: number,
  y: number,
  w: number,
  h: number,
  r: number,
  face = 0xfffaf0,
) {
  return g
    .roundRect(x, y + 5, w, h, r)
    .fill(wood.line)
    .roundRect(x, y, w, h, r)
    .fill(face)
    .stroke(line(wood.line, 5));
}

/** Cloud or rain dims the whole scene a little; a sunny day (or none yet) leaves it clear. */
export function drawWash(g: Graphics, v: View, weather: Weather | undefined) {
  if (!weather || weather === 'sunny') return;
  g.rect(0, 0, v.w, v.h).fill({
    color: weather === 'rainy' ? 0x5c6f8f : 0x9aa6b8,
    alpha: weather === 'rainy' ? 0.3 : 0.16,
  });
}

/** The stand: two posts, the striped awning with its scalloped edge, the counter and the front board. */
export function drawStand(s: Graphics, m: StandLayout, awning: Swatch) {
  const cx = m.cx;
  s.rect(cx - 142, m.top + 30, 14, m.counterY - m.top - 30)
    .rect(cx + 128, m.top + 30, 14, m.counterY - m.top - 30)
    .fill(wood.fill);
  const stripe = 280 / 6;
  for (let i = 0; i < 6; i++)
    s.rect(cx - 140 + i * stripe, m.top, stripe, 30).fill(i % 2 ? 0xffffff : awning.fill);
  s.rect(cx - 140, m.top, 280, 30).stroke(line(awning.line, 5));
  for (let i = 0; i < 6; i++) {
    s.moveTo(cx - 140 + i * stripe, m.top + 30)
      .arc(cx - 140 + i * stripe + stripe / 2, m.top + 30, stripe / 2, Math.PI, 0, true)
      .fill(i % 2 ? 0xffffff : awning.fill);
  }
  s.roundRect(cx - 160, m.counterY, 320, 34, 12)
    .fill(wood.fill)
    .stroke(line(wood.line, 6));
  s.rect(cx - 145, m.counterY + 34, 290, 74)
    .fill(wood.light)
    .stroke(line(wood.line, 5));
}

/** The table's column heads, each a picture over its word, and DAY over the first column. */
export function tableHeader(columns: readonly Cell[], cup: Swatch): Container[] {
  const names: Record<Cell, string> = {
    came: 'CAME',
    made: 'MADE',
    sold: 'SOLD',
    left: 'LEFT',
    shells: 'SHELLS',
  };
  const nodes: Container[] = [];
  columns.forEach((col, i) => {
    const x = DAY_W + i * COL_W + COL_W / 2;
    const icon = col === 'shells' ? coinArt(1) : col === 'came' ? friendIcon() : cupArt(col !== 'left', cup);
    if (col !== 'came') icon.scale.set(col === 'shells' ? 0.55 : 0.62);
    icon.position.set(x, col === 'came' ? 48 : 28);
    if (col === 'sold') {
      const tick = new Graphics()
        .moveTo(-9, 2)
        .lineTo(-2, 10)
        .lineTo(11, -8)
        .stroke(line(swatch.green.line, 5));
      tick.position.set(x + 12, 40);
      nodes.push(icon, tick);
    } else nodes.push(icon);
    // 20 units (was 14, about 7 px on a phone), shrunk only to fit its column.
    const t = label(names[col], 20, ink, '600');
    t.scale.set(Math.min(1, (COL_W - 10) / t.width));
    t.position.set(x, 64);
    nodes.push(t);
  });
  const day = label('DAY', 20, ink);
  day.position.set(DAY_W / 2, 64);
  nodes.push(day);
  return nodes;
}

/** The table's CAME column head: a friend's face in a circle, standing for the friends who came. */
function friendIcon(): Container {
  const c = new Container();
  c.addChild(new Graphics().circle(0, -22, 24).fill(swatch.green.light).stroke(line(swatch.green.line, 3)));
  const f = new Critter(CRITTERS.cat);
  f.scale.set(0.17);
  f.y = -2;
  c.addChild(f);
  return c;
}

/** One day's row: its stripe, the weather, the event and price under it, and a number in each column. */
export function rowArt(row: Row, w: number, columns: readonly Cell[], showPrice: boolean): Container {
  const c = new Container();
  c.addChild(
    new Graphics()
      .roundRect(5, 4, w - 10, ROW_H - 8, 16)
      .fill(row.day % 2 ? 0xfff7e6 : 0xffffff)
      .stroke(line(wood.line, 3)),
  );
  const wi = forecastIcon(row.weather, 44);
  wi.position.set(DAY_W / 2, 32);
  c.addChild(wi);
  if (row.event) {
    const ev = eventIcon(row.event, 30);
    ev.position.set(DAY_W / 2 - (showPrice ? 22 : 0), 78);
    c.addChild(ev);
  }
  if (showPrice) {
    const coin = coinArt(row.price);
    coin.scale.set(0.45);
    coin.position.set(DAY_W / 2 + (row.event ? 22 : 0), 78);
    c.addChild(coin);
  }
  const values: Record<Cell, number> = {
    came: row.wanted,
    made: row.made,
    sold: row.sold,
    left: row.left,
    shells: row.shells,
  };
  columns.forEach((col, i) => {
    const t = label(String(values[col]), 40, ink);
    t.position.set(DAY_W + i * COL_W + COL_W / 2, ROW_H / 2);
    c.addChild(t);
  });
  return c;
}

/** A batch card's face: its cups in rows of four, the number, and on the purse levels what it costs (shells or lemons). */
export function batchFace(
  n: number,
  cup: Swatch,
  purse: boolean,
  lots: boolean,
): { nodes: Container[]; cost: Text | null } {
  const nodes: Container[] = [];
  const rows = Math.ceil(n / 4);
  for (let i = 0; i < n; i++) {
    const c = cupArt(true, cup);
    c.scale.set(0.5);
    c.position.set(((i % 4) - 1.5) * 25, (purse ? -22 : -14) + (Math.floor(i / 4) - (rows - 1) / 2) * 25);
    nodes.push(c);
  }
  const num = label(String(n), 36, ink);
  num.position.set(0, purse ? 36 : 44);
  nodes.push(num);
  let cost: Text | null = null;
  if (purse) {
    const symbol = lots ? lemonArt() : coinArt(1);
    symbol.scale.set(lots ? 0.86 : 0.4);
    symbol.position.set(-18, 66);
    const value = label(String(lots ? n / CUPS_PER_LEMON : batchCost(n)), 26, ink);
    value.position.set(10, 66);
    nodes.push(symbol, value);
    if (!lots) cost = value;
  }
  return { nodes, cost };
}

/** A batch card's paper: green-edged while chosen, greyed when the purse cannot pay for it. */
export function paintCard(box: Graphics, selected: boolean, ok: boolean, h: number) {
  box.clear();
  box.roundRect(-CARD_W / 2, -h / 2 + 5, CARD_W, h, 18).fill(swatch.white.line);
  box
    .roundRect(-CARD_W / 2, -h / 2, CARD_W, h, 18)
    .fill(ok ? 0xffffff : 0xe4e4ea)
    .stroke(selected ? { width: 8, color: swatch.green.fill } : { width: 4, color: swatch.white.line });
}

/** The green ring behind the chosen price. */
export function paintCoin(ring: Graphics, selected: boolean) {
  ring.clear();
  if (selected)
    ring
      .circle(0, 0, 64)
      .fill({ color: swatch.green.light, alpha: 0.9 })
      .stroke({ width: 8, color: swatch.green.fill });
}

/** Lot levels: the chip that shows the lemons the batch needs, with Change under it (the game adds the number). */
export function batchChipArt(): Container[] {
  const lemon = lemonArt();
  lemon.scale.set(1.6);
  lemon.position.set(-28, -8);
  const edit = label('Change', 20, ink);
  edit.y = 30;
  return [boardArt(BATCH_CHIP_W, BATCH_CHIP_H), lemon, edit];
}

/** A tally chip's board with its icon on the left (the game adds the number on the right). */
export function tallyChipArt(icon: Container): Container[] {
  icon.position.set(-34, 0);
  return [boardArt(124, 56), icon];
}

/** The purse level's pouch with a shell on it. */
export function purseArt(): Container[] {
  const pouch = new Graphics();
  pouch.ellipse(0, 6, 24, 22).fill(swatch.brown.fill).stroke(line(swatch.brown.line, 4));
  pouch
    .poly([-10, -12, 10, -12, 6, -22, -6, -22])
    .fill(swatch.brown.light)
    .stroke(line(swatch.brown.line, 3));
  const shell = coinArt(1);
  shell.scale.set(0.42);
  shell.position.set(0, 8);
  return [pouch, shell];
}

/** The picnic friends' red rug with its white checks. */
export function picnicRug(): Graphics {
  const rug = new Graphics();
  rug.poly([-70, -6, 70, -6, 92, 30, -92, 30]).fill(swatch.red.fill).stroke(line(swatch.red.line, 4));
  for (let i = 0; i < 5; i++)
    for (let j = 0; j < 2; j++)
      if ((i + j) % 2 === 0)
        rug
          .poly([
            -60 + i * 24 - j * 4,
            -2 + j * 16,
            -38 + i * 24 - j * 4,
            -2 + j * 16,
            -38 + i * 24 - j * 8,
            14 + j * 16,
            -60 + i * 24 - j * 8,
            14 + j * 16,
          ])
          .fill({ color: 0xffffff, alpha: 0.8 });
  return rug;
}

/** The strip of water under the two boats, from the left boat to the right. */
export function drawJettyWater(g: Graphics, boats: readonly { x: number; y: number }[]) {
  const wy = boats[0].y;
  g.roundRect(boats[0].x - 130, wy + 8, boats[1].x - boats[0].x + 260, 56, 26)
    .fill({ color: swatch.blue.light, alpha: 0.85 })
    .stroke(line(swatch.blue.fill, 4));
}

/** The green step a tower of friends stands on. */
export function drawTowerPad(g: Graphics, x: number, baseY: number, gap: number) {
  g.roundRect(x - gap * 0.4, baseY - 4, gap * 0.8, 14, 7)
    .fill(swatch.green.fill)
    .stroke(line(swatch.green.line, 3));
}

/** The dotted red line across even towers at the typical crowd's height. */
export function typicalLine(fromX: number, toX: number, y: number): Graphics {
  const dots = new Graphics();
  for (let x = fromX; x < toX; x += 22) dots.moveTo(x, y).lineTo(x + 11, y);
  dots.stroke(line(swatch.red.line, 5));
  return dots;
}
