import { Container, Graphics } from 'pixi.js';
import { ink, wood } from '../../art/palette';
import { slotFrame, stageIcon } from './art';
import type { HopperStage, StripCard } from './hopper';

/**
 * Level 4's meadow grasshopper, drawn as plain shapes for the paper pass (docs/ART-STYLE.md). Only what the opened
 * sources support: eggs hidden in the soil, a small wingless nymph shaped like the adult, two pale shed skins, and an
 * adult with long folded wings. Long jumping hind legs and feelers set it apart from the monarch. No named species.
 */

const SKY = 0xcfeaf7;
const SOIL = 0xa47a52;
const SOIL_DARK = 0x7a5636;
const BLADE = 0x6fb35a;
const BLADE_DARK = 0x4e8f3e;
const BODY = 0x8cc152;
const BODY_LINE = 0x4f7a2a;
const NYMPH = 0xa9d46b;
const WINGS = 0xb9a35a;
const WINGS_LINE = 0x7c6a33;
const EGGS = 0xe8d29a;
const SKIN = 0xe9e2cf;

/** A meadow grass clump, its base at (0, 0) and about 460 tall, with a soil pocket on the left for the eggs. */
export function grassArt(): Graphics {
  const g = new Graphics();
  g.ellipse(-150, 10, 120, 34).fill(SOIL).stroke({ width: 4, color: SOIL_DARK });
  const blades: [number, number, number][] = [
    [-70, -300, -120],
    [-40, -380, -60],
    [-10, -440, 10],
    [20, -400, 70],
    [50, -330, 130],
    [80, -260, 180],
  ];
  for (const [x, top, tip] of blades) {
    g.moveTo(x - 14, 0)
      .quadraticCurveTo(x - 6, top * 0.6, tip, top)
      .quadraticCurveTo(x + 10, top * 0.6, x + 14, 0)
      .closePath()
      .fill(BLADE)
      .stroke({ width: 4, color: BLADE_DARK });
  }
  return g;
}

/** Where each stage sits on the clump, in its own units. */
export const HOPPER_PERCH: Record<HopperStage, { x: number; y: number }> = {
  egg: { x: -150, y: -110 },
  nymph: { x: -20, y: -40 },
  adult: { x: 60, y: -300 },
};

/** The eggs, hidden in the soil: a magnifying ring around a soil cut-away with a cluster of eggs, about 180 across. */
export function hopperEggArt(): Container {
  const c = new Container();
  const g = new Graphics();
  g.moveTo(0, 70).lineTo(0, 110).stroke({ width: 10, color: wood.line, cap: 'round' });
  g.circle(0, 0, 76).fill(SOIL).stroke({ width: 10, color: wood.line });
  for (const [x, y] of [
    [-40, -30],
    [30, -40],
    [44, 30],
    [-30, 40],
  ])
    g.circle(x, y, 6).fill(SOIL_DARK);
  for (const [x, y, r] of [
    [-24, -4, -0.4],
    [-8, -10, -0.15],
    [8, -10, 0.15],
    [24, -4, 0.4],
    [-16, 16, -0.25],
    [0, 12, 0],
    [16, 16, 0.25],
  ]) {
    const e = new Graphics().ellipse(0, 0, 8, 18).fill(EGGS).stroke({ width: 3, color: SOIL_DARK });
    e.position.set(x, y);
    e.rotation = r;
    c.addChild(e);
  }
  c.addChildAt(g, 0);
  return c;
}

/**
 * A grasshopper's body, facing right and centred on (0, 0), about 260 long with its feelers: abdomen, thorax, head and
 * eye, feelers, two front legs and the long folded jumping leg. `wings` adds long narrow wings folded along the back;
 * `raised` lifts them above the back instead (level 4's snapshot, so the wings sit in their own box).
 */
export function hopperBody(
  opts: { wings?: 'folded' | 'raised'; color?: number; line?: number } = {},
): Graphics {
  const fill = opts.color ?? BODY;
  const line = opts.line ?? BODY_LINE;
  const g = new Graphics();
  // Feelers and legs first, under the body.
  g.moveTo(86, -30).quadraticCurveTo(120, -90, 160, -104);
  g.moveTo(80, -32).quadraticCurveTo(100, -96, 128, -118);
  g.stroke({ width: 4, color: ink, cap: 'round' });
  g.moveTo(42, 16).lineTo(50, 48).lineTo(62, 50);
  g.moveTo(64, 14).lineTo(76, 46).lineTo(88, 48);
  g.stroke({ width: 6, color: line, cap: 'round', join: 'round' });
  g.ellipse(-46, 0, 74, 24).fill(fill).stroke({ width: 4, color: line });
  for (const x of [-90, -66, -42, -18]) g.moveTo(x, -20).lineTo(x - 4, 20);
  g.stroke({ width: 2, color: line });
  g.ellipse(30, -4, 36, 28).fill(fill).stroke({ width: 4, color: line });
  g.ellipse(78, -10, 26, 28).fill(fill).stroke({ width: 4, color: line });
  g.circle(86, -18, 7).fill(ink);
  if (opts.wings === 'folded')
    g.poly([50, -30, -118, -30, -128, -14, 44, -12]).fill(WINGS).stroke({ width: 4, color: WINGS_LINE });
  // Raised wings rise from the thorax up and back, above the body, so the snapshot's wings box holds them.
  if (opts.wings === 'raised') {
    g.poly([26, -24, 46, -96, -20, -172, -96, -170, -44, -96, 2, -22])
      .fill(WINGS)
      .stroke({ width: 4, color: WINGS_LINE });
    g.moveTo(20, -30).lineTo(-56, -160).stroke({ width: 3, color: WINGS_LINE, cap: 'round' });
  }
  // The long jumping leg: a thick thigh up and back, the shin down to the ground.
  g.poly([20, 8, -66, -40, -80, -30, 10, 24]).fill(fill).stroke({ width: 4, color: line });
  g.moveTo(-74, -36).lineTo(-52, 42).lineTo(-34, 44);
  g.stroke({ width: 6, color: line, cap: 'round', join: 'round' });
  return g;
}

/** The nymph: the same body shape, paler and with no wings. */
export const nymphArt = () => hopperBody({ color: NYMPH });
/** The adult: full wings folded along its back. */
export const hopperAdultArt = () => hopperBody({ wings: 'folded' });

/** A pale shed outer skin left on the grass: the body's outline only. */
export function hopperSkinArt(): Graphics {
  const g = new Graphics();
  g.ellipse(-46, 0, 74, 24).ellipse(30, -4, 36, 28).ellipse(78, -10, 26, 28);
  g.fill({ color: SKIN, alpha: 0.85 }).stroke({ width: 3, color: 0xc8bfa8 });
  return g;
}

/** A stage's picture for a slot, a ribbon marker or a card, fitted to about `size` across. */
export function hopperStageIcon(s: HopperStage, size: number, growth = 1): Container {
  const c = new Container();
  let art: Container;
  let base: number;
  if (s === 'egg') {
    art = hopperEggArt();
    base = 170;
  } else if (s === 'nymph') {
    art = nymphArt();
    art.scale.set(0.7 + 0.3 * growth);
    art.x = -10;
    base = 300;
  } else {
    art = hopperAdultArt();
    art.x = 10;
    base = 300;
  }
  const k = size / base;
  art.x *= k;
  art.scale.set(art.scale.x * k);
  c.addChild(art);
  return c;
}

/** Level 4's two snapshots in the 360 × 300 frame: a small nymph, then a big adult with its wings raised. */
export function hopperSnapshotArt(s: HopperStage): Container {
  const c = new Container();
  const g = new Graphics();
  g.roundRect(-180, -150, 360, 300, 22).fill(SKY);
  g.rect(-176, 118, 352, 28).fill(BLADE);
  c.addChild(g);
  const a = s === 'adult' ? hopperBody({ wings: 'raised' }) : s === 'nymph' ? nymphArt() : hopperEggArt();
  if (s === 'adult') {
    a.scale.set(1.15);
    a.position.set(-10, 60);
  } else if (s === 'nymph') {
    a.scale.set(0.7);
    a.position.set(-10, 80);
  } else a.position.set(0, 0);
  c.addChild(a);
  c.addChild(new Graphics().roundRect(-180, -150, 360, 300, 22).stroke({ width: 8, color: wood.line }));
  return c;
}

/** A small, non-interactive badge naming a row by its animal: a butterfly or a grasshopper. */
export function rowBadge(species: StripCard['species']): Container {
  const c = new Container();
  c.addChild(new Graphics().circle(0, 0, 30).fill(0xffffff).stroke({ width: 4, color: wood.line }));
  const pic = species === 'monarch' ? stageIcon('butterfly', 46) : hopperStageIcon('adult', 50);
  c.addChild(pic);
  c.eventMode = 'none';
  return c;
}

/** A row card: a white frame with the stage's picture. */
export function stripCardArt(card: StripCard, w: number, h: number): Container {
  const c = new Container();
  c.addChild(slotFrame(w, h));
  const pic =
    card.species === 'monarch'
      ? stageIcon(card.stage, card.stage === 'egg' ? 56 : 100)
      : hopperStageIcon(card.stage, card.stage === 'egg' ? 90 : 124);
  pic.y = card.species === 'monarch' && card.stage === 'chrysalis' ? -10 : 6;
  c.addChild(pic);
  return c;
}
