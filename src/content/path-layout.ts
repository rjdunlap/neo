import type { Rect } from './lands';

/**
 * The size of a path sign (`PathSign`, "Next door") and where a place stands its two, kept free of Pixi so the land
 * layout tests can check the games keep clear of them. A sign stands with its foot at (0, 0): the arm reaches `len`
 * from the post towards its side, and the round picture sits on top of the post.
 */
export const PATH_SIGN = {
  arm: { len: 236, h: 104, y: -178 },
  postTop: -236,
  badge: { r: 64, y: -300 },
} as const;

/** The box a sign covers at scale 1, its foot at (0, 0): from just behind the post to the arm's point, badge to foot. */
export function pathExtent(dir: -1 | 1): Rect {
  const x0 = -dir * 22;
  const x1 = dir * PATH_SIGN.arm.len;
  const top = PATH_SIGN.badge.y - PATH_SIGN.badge.r - 10;
  return { x: Math.min(x0, x1) - 10, y: top, w: Math.abs(x1 - x0) + 20, h: -top + 30 };
}

/** How large a place's paths stand: smaller where the sky above the ground is short (a wide screen), clear of the corner buttons. */
export const pathScale = (ground: number): number =>
  Math.min(0.85, Math.max(0.42, (ground + 24 - 140) / 400));

/** Where a place's path stands its foot: at the edge, its arm's point a little in from the side, just below the horizon. */
export function pathFoot(dir: -1 | 1, view: { w: number }, ground: number): { x: number; y: number } {
  const s = pathScale(ground);
  const e = pathExtent(dir);
  const reach = dir < 0 ? -e.x : e.x + e.w;
  return { x: dir < 0 ? reach * s + 6 : view.w - reach * s - 6, y: ground + 24 };
}

/** The two boxes a place's paths cover on screen, left then right: the games keep out of them (`landLayout`'s `keepOut`). */
export function pathBoxes(view: { w: number }, ground: number): Rect[] {
  const s = pathScale(ground);
  return ([-1, 1] as const).map((dir) => {
    const at = pathFoot(dir, view, ground);
    const e = pathExtent(dir);
    return { x: at.x + e.x * s, y: at.y + e.y * s, w: e.w * s, h: e.h * s };
  });
}
