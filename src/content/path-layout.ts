import type { Rect } from './lands';

/**
 * Where the trail leaves a place ("Next door", the scenery pass of 2026-12-02): a corner of the place next door peeks in
 * at the screen's edge (`TrailEnd`), with its name on a pill, and the place's trail runs off the screen through it. Its
 * box at scale 1 is `w` × `h`; the trail meets the edge `foot` below the box's top. Kept free of Pixi so the land layout
 * tests can check the games keep clear of it.
 */
export const PEEK = { w: 210, h: 280, foot: 236 } as const;

/** How large the peeks stand: full size where the ground is deep (a phone held upright), smaller on a wide screen. */
export const peekScale = (view: { h: number }, ground: number): number =>
  Math.min(1, Math.max(0.55, (view.h - ground) / 900));

/** A peek's box about its own origin, the point where the trail meets the screen's edge: `dir` -1 on the left, 1 on the right. */
export function peekBox(dir: -1 | 1): Rect {
  return { x: dir < 0 ? 0 : -PEEK.w, y: -PEEK.foot, w: PEEK.w, h: PEEK.h };
}

/**
 * Where a place's trail meets each edge: on the left just under the horizon, where the trail starts across the top of
 * the ground, and on the right in the bottom corner, where it leaves after winding down past the games.
 */
export function pathFoot(
  dir: -1 | 1,
  view: { w: number; h: number },
  ground: number,
): { x: number; y: number } {
  const s = peekScale(view, ground);
  const top = dir < 0 ? ground - PEEK.h * s * 0.45 : view.h - PEEK.h * s;
  return { x: dir < 0 ? 0 : view.w, y: top + PEEK.foot * s };
}

/** The two boxes a place's peeks cover on screen, left then right: the games keep out of them (`landLayout`'s `keepOut`). */
export function pathBoxes(view: { w: number; h: number }, ground: number): Rect[] {
  const s = peekScale(view, ground);
  return ([-1, 1] as const).map((dir) => {
    const at = pathFoot(dir, view, ground);
    const b = peekBox(dir);
    return { x: at.x + b.x * s, y: at.y + b.y * s, w: b.w * s, h: b.h * s };
  });
}

/** How large Cozy Village's shop stands: smaller where the sky above the ground is short (a wide screen), clear of the corner buttons. */
export const pathScale = (ground: number): number =>
  Math.min(0.85, Math.max(0.42, (ground + 24 - 140) / 400));

/** Cozy Village's game shop ("Next door", 2026-11-30): its size at scale 1, foot at the bottom centre. */
export const SHOP = { w: 230, h: 260 } as const;

/** How large the shop stands: as the paths, but never under 115 units across, so a finger finds it on a wide screen. */
export const shopScale = (ground: number): number => Math.max(0.5, pathScale(ground));

/**
 * Where Cozy Village stands its shop: on the horizon just inside the left peek, so the games' rows keep clear of it the
 * same way they keep clear of the peek (`landLayout` moves a row's start past it).
 */
export function shopBox(view: { w: number; h: number }, ground: number): Rect {
  const s = shopScale(ground);
  const [left] = pathBoxes(view, ground);
  const w = SHOP.w * s;
  return { x: left.x + left.w + 8 * s, y: ground + 24 - SHOP.h * s, w, h: SHOP.h * s + 30 * s };
}
