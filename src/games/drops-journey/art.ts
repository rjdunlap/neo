import { Container, Graphics } from 'pixi.js';
import { cream, ink, shadow, swatch, wood } from '../../art/palette';
import { paperCircle, paperLine, paperPoints, paperRect } from '../../art/paper';
import type { Layout } from './layout';
import type { Driver, Place, State } from './logic';

const SEA = swatch.blue,
  SNOW = swatch.white,
  HILL = swatch.green;

/** The land: sky, mountain with its snowy top, the hill with ground water in a soil cutaway, the river and the sea. */
export function landArt(l: Layout): Graphics {
  const g = new Graphics();
  const { land, places: p } = l;
  const right = land.x + land.w / 2;
  // Mountain under the snow ring.
  const peak = p.snow;
  const baseY = peak.y + land.h * (l.portrait ? 0.3 : 0.36);
  g.poly([peak.x - 230, baseY, peak.x - 10, peak.y - 90, peak.x + 220, baseY])
    .fill(0xb7a99a)
    .stroke({ width: 4, color: 0x8a7b6c });
  g.poly([
    peak.x - 72,
    peak.y - 10,
    peak.x - 10,
    peak.y - 90,
    peak.x + 66,
    peak.y - 14,
    peak.x + 30,
    peak.y + 4,
    peak.x - 6,
    peak.y - 16,
    peak.x - 34,
    peak.y + 2,
  ])
    .fill(SNOW.fill)
    .stroke({ width: 3, color: SNOW.line });
  // The cold band hangs at the mountain top.
  g.roundRect(peak.x - 110, peak.y - 120, 220, 24, 12).fill({ color: 0x9fd0ff, alpha: 0.35 });
  // The hill and its soil cutaway with ground-water dots between stones.
  const gr = p.ground;
  const tr = p.tree;
  if (tr) {
    // Extend the hill slope gently under the tree's crest so it sits on the hill in tall portrait views too.
    g.ellipse(
      (gr.x + tr.x) / 2 + 10,
      Math.max(tr.y + 52, (gr.y + tr.y) / 2 + 24),
      Math.max(170, Math.abs(tr.x - gr.x) + 70),
      Math.max(85, Math.abs(gr.y - tr.y) * 0.5 + 30),
    )
      .fill(HILL.fill)
      .stroke({ width: 4, color: HILL.line });
  }
  g.ellipse(gr.x + 30, gr.y - 20, 190, 95)
    .fill(HILL.fill)
    .stroke({ width: 4, color: HILL.line });
  g.roundRect(gr.x - 110, gr.y - 10, 220, 92, 22)
    .fill(swatch.brown.light)
    .stroke({ width: 3, color: swatch.brown.line });
  if (tr) {
    // Roots descending from the trunk base through a brown soil cutaway neck into the ground-water dots.
    const bx = tr.x,
      by = tr.y + 32;
    g.poly([
      bx - 18,
      by,
      bx + 18,
      by,
      gr.x + 98,
      gr.y + 28,
      gr.x + 98,
      gr.y + 72,
      gr.x - 26,
      gr.y + 72,
      gr.x - 26,
      gr.y + 18,
    ])
      .fill(swatch.brown.light)
      .stroke({ width: 3, color: swatch.brown.line });
    // Repaint the main soil cutaway fill cleanly over the seam so the two read as one continuous cutaway.
    g.roundRect(gr.x - 108, gr.y - 8, 216, 88, 20).fill(swatch.brown.light);
    const roots: [number, number, number, number][] = [
      [bx - 6, (by + gr.y) / 2, gr.x + 10, gr.y + 22],
      [bx - 10, (by + gr.y) / 2 + 8, gr.x - 16, gr.y + 56],
      [bx + 8, (by + gr.y) / 2 + 6, gr.x + 68, gr.y + 38],
      [bx + 2, (by + gr.y) / 2 + 14, gr.x + 22, gr.y + 60],
    ];
    for (const [cx, cy, ex, ey] of roots)
      g.moveTo(bx, by)
        .quadraticCurveTo(cx, cy, ex, ey)
        .stroke({ width: 3.5, color: swatch.brown.line, cap: 'round' });
  }
  for (const [dx, dy] of [
    [-80, 20],
    [-20, 50],
    [50, 18],
    [80, 58],
  ])
    g.ellipse(gr.x + dx, gr.y + dy, 16, 10).fill(0xa49384);
  for (const [dx, dy] of [
    [-50, 34],
    [10, 22],
    [20, 62],
    [-70, 62],
    [70, 38],
  ])
    g.circle(gr.x + dx, gr.y + dy, 5).fill(SEA.fill);
  // The sea, bottom-right.
  const sea = p.sea;
  // Drawn as paper on purpose: a plain rectangle this wide would count as a backdrop and stay flat.
  paperRect(
    g,
    sea.x - (right - sea.x) - 120,
    sea.y - 46,
    (right - sea.x) * 2 + 240,
    l.seaFloor - sea.y + 46,
    70,
    SEA.light,
    { line: SEA.line, seed: 'drops-sea' },
  );
  for (let i = -2; i <= 2; i++)
    g.moveTo(sea.x + i * 70 - 22, sea.y + 52)
      .quadraticCurveTo(sea.x + i * 70, sea.y + 38, sea.x + i * 70 + 22, sea.y + 52)
      .stroke({ width: 4, color: SEA.fill });
  // The river: from just below the snow, past the river ring (curving beside the tree if present), into the sea.
  const r = p.river;
  const rx0 = peak.x + 40,
    ry0 = peak.y + 70;
  const c1x = tr ? Math.max(rx0 + 60, tr.x + 74) : rx0 + 60;
  const c1y = tr ? Math.min(ry0 + 60, tr.y - 20) : ry0 + 80;
  const c2x = tr ? Math.max(r.x - 120, tr.x + 68) : r.x - 120;
  const c2y = r.y - 30;
  // A paper band (an open stroke would stay a flat vector line), with a lighter hairline of current down its middle.
  const mid = [
    ...bezier([rx0, ry0], [c1x, c1y], [c2x, c2y], [r.x, r.y]),
    ...bezier([r.x, r.y], [r.x + 120, r.y + 30], [sea.x - 160, sea.y - 40], [sea.x - 60, sea.y]).slice(1),
  ];
  paperPoints(g, band(mid, 11, 16), SEA.fill, { amp: 2, seed: 'drops-river' });
  paperLine(g, mid.slice(2, -2), SEA.light, 5, { noShadow: true });
  // The big cloud.
  const c = p.cloud;
  // One paper piece: the outline of the puffs together, with a flat base.
  const puffs: [number, number, number][] = [
    [-70, 10, 44],
    [-20, -16, 56],
    [44, -4, 50],
    [86, 16, 36],
    [0, 22, 44],
  ];
  paperPoints(g, cloudOutline(c.x, c.y, puffs, 50), 0xffffff, { line: 0xb4c4d4, seed: 'drops-cloud' });
  const lv = p.leaves;
  if (tr && lv) {
    // Level 7: a taller tree, its round crown around the leaves ring (water on the outside) and its trunk down through
    // the tree ring (water inside), so the two are separate places on one tree.
    const k = lv.w / 100;
    g.poly([tr.x - 17, tr.y + 44, tr.x - 11, lv.y + 20, tr.x + 11, lv.y + 20, tr.x + 17, tr.y + 44])
      .fill(swatch.brown.fill)
      .stroke({ width: 3, color: swatch.brown.line });
    for (const pass of [0, 1])
      for (const [dx, dy, r] of [
        [-28, 4, 30],
        [28, 4, 30],
        [0, -16, 36],
        [0, 18, 28],
      ]) {
        const c = g.circle(lv.x + dx * k, lv.y + dy * k, (r - pass * 2) * k).fill(HILL.fill);
        if (!pass) c.stroke({ width: 3, color: HILL.line });
      }
    g.circle(lv.x - 14 * k, lv.y - 22 * k, 12 * k).fill({ color: swatch.green.light, alpha: 0.7 });
  } else if (tr) {
    // Level 6: a healthy tree on the hill's crest with a brown trunk and round green crown.
    g.poly([tr.x - 15, tr.y + 36, tr.x - 10, tr.y - 10, tr.x + 10, tr.y - 10, tr.x + 15, tr.y + 36])
      .fill(swatch.brown.fill)
      .stroke({ width: 3, color: swatch.brown.line });
    for (const [dx, dy, r] of [
      [-22, -18, 25],
      [22, -18, 25],
      [0, -38, 29],
      [0, -14, 24],
    ])
      g.circle(tr.x + dx, tr.y + dy, r)
        .fill(HILL.fill)
        .stroke({ width: 3, color: HILL.line });
    for (const [dx, dy, r] of [
      [-22, -18, 23],
      [22, -18, 23],
      [0, -38, 27],
      [0, -14, 22],
    ])
      g.circle(tr.x + dx, tr.y + dy, r).fill(HILL.fill);
    g.circle(tr.x - 10, tr.y - 40, 11).fill({ color: swatch.green.light, alpha: 0.7 });
  }
  return g;
}

type Pt = [number, number];

function bezier(p0: Pt, p1: Pt, p2: Pt, p3: Pt, n = 24): Pt[] {
  return Array.from({ length: n + 1 }, (_, k) => {
    const t = k / n,
      u = 1 - t;
    return [0, 1].map(
      (i) => u * u * u * p0[i] + 3 * u * u * t * p1[i] + 3 * u * t * t * p2[i] + t * t * t * p3[i],
    ) as Pt;
  });
}

/** A closed band around a path, its half-width easing from `w0` at the start to `w1` at the end, ends rounded. */
function band(mid: Pt[], w0: number, w1: number): Pt[] {
  const left: Pt[] = [],
    right: Pt[] = [];
  mid.forEach((p, i) => {
    const a = mid[Math.max(0, i - 1)],
      b = mid[Math.min(mid.length - 1, i + 1)];
    const len = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1;
    const nx = -(b[1] - a[1]) / len,
      ny = (b[0] - a[0]) / len;
    const w = w0 + ((w1 - w0) * i) / (mid.length - 1);
    left.push([p[0] + nx * w, p[1] + ny * w]);
    right.push([p[0] - nx * w, p[1] - ny * w]);
  });
  const cap = (p: Pt, from: Pt, w: number): Pt[] => {
    const a0 = Math.atan2(from[1] - p[1], from[0] - p[0]);
    return [1, 2, 3, 4, 5].map((k) => {
      const a = a0 - (k * Math.PI) / 6;
      return [p[0] + Math.cos(a) * w, p[1] + Math.sin(a) * w];
    });
  };
  const end = mid[mid.length - 1],
    start = mid[0];
  return [
    ...left,
    ...cap(end, left[left.length - 1], w1),
    ...right.reverse(),
    ...cap(start, right[right.length - 1], w0),
  ];
}

/** The outline of overlapping puffs seen from the cloud's middle, cut flat `base` units below it. */
function cloudOutline(cx: number, cy: number, puffs: [number, number, number][], base: number): Pt[] {
  const n = 72;
  return Array.from({ length: n }, (_, k) => {
    const a = (k / n) * Math.PI * 2,
      dx = Math.cos(a),
      dy = Math.sin(a);
    // The farthest point along this ray inside any puff.
    let far = 0;
    for (const [px, py, r] of puffs) {
      const b = dx * px + dy * py,
        q = b * b - (px * px + py * py - r * r);
      if (q >= 0) far = Math.max(far, b + Math.sqrt(q));
    }
    if (dy > 0) far = Math.min(far, base / dy);
    return [cx + dx * far, cy + dy * far] as Pt;
  });
}

export function sunArt(): Container {
  const c = new Container();
  const rays = new Graphics();
  for (let i = 0; i < 10; i++) {
    const a = (i / 10) * Math.PI * 2;
    rays
      .moveTo(Math.cos(a) * 52, Math.sin(a) * 52)
      .lineTo(Math.cos(a) * 74, Math.sin(a) * 74)
      .stroke({ width: 7, color: swatch.yellow.line, cap: 'round' });
  }
  rays.label = 'rays';
  c.addChild(
    rays,
    new Graphics().circle(0, 0, 44).fill(swatch.yellow.fill).stroke({ width: 4, color: swatch.yellow.line }),
  );
  return c;
}

export function ringArt(): Graphics {
  // A see-through paper disc with a soft torn white edge, not a hard vector ring.
  return paperCircle(new Graphics(), 0, 0, 62, 0xffffff, {
    alpha: 0.3,
    noShadow: true,
    line: 0xffffff,
    amp: 1.6,
    seed: 'drops-ring',
  });
}

/** The drop in one of its looks. Vapour is only a ring of dots in the drop's outline, with no fill. */
export function dropArt(look: State | 'vapour', size = 70): Container {
  const c = new Container();
  const s = size / 70;
  const outline = (g: Graphics) =>
    g
      .moveTo(0, -34 * s)
      .bezierCurveTo(14 * s, -14 * s, 28 * s, 2 * s, 28 * s, 14 * s)
      .arc(0, 14 * s, 28 * s, 0, Math.PI)
      .bezierCurveTo(-28 * s, 2 * s, -14 * s, -14 * s, 0, -34 * s);
  if (look === 'vapour') {
    const g = new Graphics();
    for (let i = 0; i < 16; i++) {
      const t = i / 16;
      const a = t * Math.PI * 2;
      const x = Math.sin(a) * 26 * s,
        y = (8 - Math.cos(a) * 26) * s - (Math.cos(a) > 0.6 ? 8 * s * (Math.cos(a) - 0.6) * 4 : 0);
      g.circle(x, y, 4 * s).fill(SEA.line);
    }
    c.addChild(g);
  } else if (look === 'cloud') {
    const puff = new Graphics();
    for (let i = 0; i < 14; i++) {
      const a = (i / 14) * Math.PI * 2;
      puff.circle(Math.cos(a) * 34 * s, Math.sin(a) * 30 * s + 6 * s, 4 * s).fill(0x9fb4c8);
    }
    const d = outline(new Graphics()).fill(SEA.fill).stroke({ width: 3, color: ink });
    d.scale.set(0.6);
    d.y = 6 * s;
    c.addChild(puff, d);
  } else if (look === 'ice') {
    const g = new Graphics();
    const pts: number[] = [];
    for (let i = 0; i < 12; i++) {
      const a = (i / 12) * Math.PI * 2 - Math.PI / 2;
      const rr = (i % 2 ? 22 : 36) * s;
      pts.push(Math.cos(a) * rr, Math.sin(a) * rr + 4 * s);
    }
    g.poly(pts).fill(SNOW.fill).stroke({ width: 4, color: ink });
    c.addChild(g);
  } else {
    c.addChild(outline(new Graphics()).fill(SEA.fill).stroke({ width: 4, color: ink }));
    c.addChild(new Graphics().ellipse(-10 * s, -2 * s, 5 * s, 9 * s).fill({ color: 0xffffff, alpha: 0.6 }));
  }
  if (look !== 'vapour') {
    const eyeY = (look === 'cloud' ? 14 : 12) * s,
      gap = (look === 'cloud' ? 6 : 9) * s;
    c.addChild(
      new Graphics()
        .circle(-gap, eyeY, 4 * s)
        .circle(gap, eyeY, 4 * s)
        .fill(ink),
    );
  }
  return c;
}

/** A small picture of a place, for cards and the postcard strip (size is its width). */
export function placeIcon(place: Place | 'stay', size: number): Graphics {
  const g = new Graphics();
  const s = size / 100;
  switch (place) {
    case 'sea':
      g.roundRect(-46 * s, -10 * s, 92 * s, 44 * s, 12 * s)
        .fill(SEA.light)
        .stroke({ width: 3, color: SEA.line });
      for (let i = -1; i <= 1; i++)
        g.moveTo((i * 28 - 12) * s, 8 * s)
          .quadraticCurveTo(i * 28 * s, -4 * s, (i * 28 + 12) * s, 8 * s)
          .stroke({ width: 4, color: SEA.fill });
      break;
    case 'cloud':
      for (const [dx, dy, r] of [
        [-24, 6, 20],
        [0, -8, 26],
        [24, 4, 20],
      ])
        g.circle(dx * s, dy * s, r * s)
          .fill(0xffffff)
          .stroke({ width: 3, color: 0x9fb4c8 });
      g.roundRect(-40 * s, 4 * s, 80 * s, 22 * s, 11 * s).fill(0xffffff);
      break;
    case 'river':
      g.roundRect(-46 * s, -30 * s, 92 * s, 64 * s, 14 * s).fill(HILL.light);
      g.moveTo(-40 * s, -24 * s)
        .bezierCurveTo(0, -20 * s, -20 * s, 20 * s, 40 * s, 26 * s)
        .stroke({ width: 14 * s, color: SEA.fill, cap: 'round' });
      break;
    case 'snow':
      g.poly([-46 * s, 32 * s, 0, -36 * s, 46 * s, 32 * s])
        .fill(0xb7a99a)
        .stroke({ width: 3, color: 0x8a7b6c });
      g.poly([-18 * s, -8 * s, 0, -36 * s, 18 * s, -8 * s, 6 * s, -2 * s, -6 * s, -10 * s])
        .fill(SNOW.fill)
        .stroke({ width: 2, color: SNOW.line });
      break;
    case 'ground':
      g.ellipse(0, -8 * s, 46 * s, 24 * s)
        .fill(HILL.fill)
        .stroke({ width: 3, color: HILL.line });
      g.roundRect(-40 * s, 0, 80 * s, 32 * s, 8 * s)
        .fill(swatch.brown.light)
        .stroke({ width: 3, color: swatch.brown.line });
      for (const [dx, dy] of [
        [-20, 12],
        [4, 22],
        [24, 10],
      ])
        g.circle(dx * s, dy * s, 5 * s).fill(SEA.fill);
      break;
    case 'tree':
      for (const [cx, cy, ex, ey] of [
        [-6, 24, -18, 34],
        [0, 26, -2, 36],
        [6, 24, 18, 34],
      ])
        g.moveTo(0, 18 * s)
          .quadraticCurveTo(cx * s, cy * s, ex * s, ey * s)
          .stroke({ width: 3 * s, color: swatch.brown.line, cap: 'round' });
      g.poly([-8 * s, 20 * s, -5 * s, -8 * s, 5 * s, -8 * s, 8 * s, 20 * s])
        .fill(swatch.brown.fill)
        .stroke({ width: 2.5 * s, color: swatch.brown.line });
      for (const [dx, dy, r] of [
        [-14, -12, 16],
        [14, -12, 16],
        [0, -24, 20],
        [0, -8, 16],
      ])
        g.circle(dx * s, dy * s, r * s)
          .fill(HILL.fill)
          .stroke({ width: 2.5 * s, color: HILL.line });
      for (const [dx, dy, r] of [
        [-14, -12, 14],
        [14, -12, 14],
        [0, -24, 18],
        [0, -8, 14],
      ])
        g.circle(dx * s, dy * s, r * s).fill(HILL.fill);
      break;
    case 'leaves':
      // One leaf with a round bead of rain sitting on top of it, on the outside.
      g.moveTo(-40 * s, 22 * s)
        .quadraticCurveTo(-30 * s, -30 * s, 38 * s, -20 * s)
        .quadraticCurveTo(26 * s, 34 * s, -40 * s, 22 * s)
        .fill(HILL.fill)
        .stroke({ width: 3, color: HILL.line });
      g.moveTo(-36 * s, 20 * s)
        .quadraticCurveTo(0, 4 * s, 30 * s, -14 * s)
        .stroke({ width: 2.5, color: HILL.line, cap: 'round' });
      g.circle(2 * s, -14 * s, 11 * s)
        .fill(SEA.fill)
        .stroke({ width: 2.5, color: SEA.line });
      g.circle(-2 * s, -18 * s, 3.5 * s).fill({ color: 0xffffff, alpha: 0.7 });
      break;
    case 'stay':
      g.ellipse(0, 12 * s, 40 * s, 20 * s)
        .fill(wood.fill)
        .stroke({ width: 3, color: wood.line });
      g.ellipse(0, 6 * s, 28 * s, 10 * s).fill(wood.line);
      for (let i = -2; i <= 2; i++)
        g.moveTo((i * 14 - 8) * s, 16 * s)
          .lineTo((i * 14 + 8) * s, 22 * s)
          .stroke({ width: 2, color: wood.line });
      break;
  }
  return g;
}

/** A process badge: sun for warm, snowflake for cold, arrow for down, root for plant, nest for stay. */
export function badgeArt(kind: Driver | 'stay', size = 34): Graphics {
  const g = new Graphics();
  const r = size / 2;
  g.circle(0, 0, r).fill(cream).stroke({ width: 3, color: ink });
  if (kind === 'warm') {
    g.circle(0, 0, r * 0.38).fill(swatch.yellow.fill);
    for (let i = 0; i < 8; i++) {
      const a = (i / 8) * Math.PI * 2;
      g.moveTo(Math.cos(a) * r * 0.5, Math.sin(a) * r * 0.5)
        .lineTo(Math.cos(a) * r * 0.78, Math.sin(a) * r * 0.78)
        .stroke({ width: 2.5, color: swatch.yellow.line });
    }
  } else if (kind === 'cold') {
    for (let i = 0; i < 3; i++) {
      const a = (i / 3) * Math.PI;
      g.moveTo(Math.cos(a) * r * 0.7, Math.sin(a) * r * 0.7)
        .lineTo(-Math.cos(a) * r * 0.7, -Math.sin(a) * r * 0.7)
        .stroke({ width: 3, color: SEA.line });
    }
  } else if (kind === 'down') {
    g.moveTo(0, -r * 0.6)
      .lineTo(0, r * 0.5)
      .stroke({ width: 4, color: SEA.line });
    g.poly([-r * 0.42, r * 0.1, 0, r * 0.62, r * 0.42, r * 0.1]).fill(SEA.line);
  } else if (kind === 'plant') {
    g.moveTo(-r * 0.35, -r * 0.42)
      .lineTo(r * 0.35, -r * 0.42)
      .stroke({ width: 2.5, color: HILL.line, cap: 'round' });
    g.moveTo(0, -r * 0.42)
      .quadraticCurveTo(-r * 0.08, r * 0.1, 0, r * 0.62)
      .stroke({ width: 3, color: swatch.brown.line, cap: 'round' });
    g.moveTo(0, -r * 0.08)
      .quadraticCurveTo(-r * 0.32, r * 0.08, -r * 0.48, r * 0.34)
      .moveTo(0, r * 0.08)
      .quadraticCurveTo(r * 0.32, r * 0.22, r * 0.46, r * 0.46)
      .stroke({ width: 2.5, color: swatch.brown.line, cap: 'round' });
  } else {
    g.ellipse(0, r * 0.15, r * 0.6, r * 0.32)
      .fill(wood.fill)
      .stroke({ width: 2, color: wood.line });
  }
  return g;
}

/** A choice card: a picture of where the drop would go (a nest for staying). The back is redrawn to grey it. */
export function cardArt(place: Place | 'stay', w: number, h: number): { node: Container; back: Graphics } {
  const node = new Container();
  const back = new Graphics();
  paintCard(back, w, h, false);
  const pic = placeIcon(place, w * 0.72);
  pic.y = -6;
  node.addChild(back, pic);
  return { node, back };
}

export function paintCard(back: Graphics, w: number, h: number, grey: boolean) {
  back.clear();
  back.roundRect(-w / 2 + 4, -h / 2 + 8, w, h, 22).fill({ color: shadow, alpha: 0.18 });
  back
    .roundRect(-w / 2, -h / 2, w, h, 22)
    .fill(grey ? 0xd9d9e0 : cream)
    .stroke({ width: 5, color: grey ? 0xa0a0ac : wood.line });
}

/** The postcard strip's little card for one stop. */
export function stripCard(place: Place, badge: Driver | 'stay' | null): Container {
  const c = new Container();
  c.addChild(
    new Graphics().roundRect(-36, -34, 72, 68, 12).fill(0xffffff).stroke({ width: 3, color: wood.line }),
  );
  const pic = placeIcon(place, 60);
  pic.y = -4;
  c.addChild(pic);
  if (badge) {
    const b = badgeArt(badge, 26);
    b.position.set(26, 24);
    c.addChild(b);
  }
  return c;
}

export function bookArt(size: number): Container {
  const c = new Container();
  c.addChild(
    new Graphics()
      .roundRect(-size / 2, -size / 2, size, size, 26)
      .fill(cream)
      .stroke({ width: 5, color: wood.line }),
  );
  const g = new Graphics();
  g.poly([-34, -22, -2, -16, -2, 30, -34, 24])
    .fill(swatch.purple.light)
    .stroke({ width: 3, color: swatch.purple.line });
  g.poly([34, -22, 2, -16, 2, 30, 34, 24])
    .fill(swatch.purple.light)
    .stroke({ width: 3, color: swatch.purple.line });
  g.poly([-6, -8, 10, 4, -6, 16]).fill(swatch.purple.line);
  c.addChild(g);
  return c;
}

export function leafArt(size: number): Container {
  const c = new Container();
  c.addChild(
    new Graphics()
      .circle(0, 0, size / 2)
      .fill(cream)
      .stroke({ width: 5, color: swatch.green.line }),
  );
  const g = new Graphics();
  g.moveTo(-26, 26)
    .bezierCurveTo(-30, -20, 10, -34, 30, -30)
    .bezierCurveTo(32, 6, 6, 32, -26, 26)
    .fill(swatch.green.fill)
    .stroke({ width: 3, color: swatch.green.line });
  g.moveTo(-26, 26).lineTo(18, -18).stroke({ width: 3, color: swatch.green.line });
  c.addChild(g);
  return c;
}

/** The postcard: a friend asks for the drop at a place (plus an optional driver badge, e.g. sun at level 6). */
export function postcardArt(
  place: Place,
  friend: Container,
  size: number,
  badge?: Driver,
  /** Level 7: a second badge, a raindrop on a leaf, beside the root. */
  leafBadge = false,
): Container {
  const c = new Container();
  c.addChild(
    new Graphics()
      .roundRect(-size / 2, -size / 2, size, size, 14)
      .fill(0xffffff)
      .stroke({ width: 4, color: swatch.red.line }),
  );
  const pic = placeIcon(place, size * 0.6);
  pic.position.set(0, size * 0.16);
  friend.scale.set((size * 0.36) / 100);
  friend.position.set(-size * 0.22, -size * 0.18);
  c.addChild(pic, friend);
  if (badge) {
    const b = badgeArt(badge, size * 0.34);
    b.position.set(size * 0.28, -size * 0.24);
    c.addChild(b);
  }
  if (leafBadge) {
    const r = size * 0.17;
    const b = new Graphics().circle(0, 0, r).fill(cream).stroke({ width: 3, color: ink });
    const leaf = placeIcon('leaves', r * 1.7);
    b.addChild(leaf);
    b.position.set(size * 0.3, size * 0.3);
    c.addChild(b);
  }
  return c;
}

/** The big down chevron that shows gravity while the drop falls or runs. */
export function chevronArt(): Graphics {
  return new Graphics()
    .poly([-26, -10, 0, 14, 26, -10, 26, 4, 0, 28, -26, 4])
    .fill({ color: SEA.line, alpha: 0.8 });
}
