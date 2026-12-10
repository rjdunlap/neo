import { safeArea, type View } from '../../engine/view';

export const KEY = { w: 480, h: 116 };
export const HIVE = 142;
export const RESTART = 108;
export const CHOOSE = 120;
/** Level 4's *came from* tag, beside the perch. */
export const TAG = 110;
/** Level 6: the perched bee is a tap target that says its three kinds. */
export const BEE_TAP = 120;

export function patchLayout(view: View, shown: number) {
  // Level 5 (Guess first) plays on level 3's board, level 6 (Three kinds at once) on level 4's.
  const level = shown === 5 ? 3 : shown === 6 ? 4 : shown;
  const { x, y, w, h } = safeArea(view);
  const upright = Boolean(view.upright);
  const center = x + w / 2;
  const short = upright && view.h < 1300;
  const flowers = (xs: number[], ys: number[]) =>
    ys.flatMap((row) => xs.map((dx) => ({ x: center + dx, y: y + row })));
  const top = level === 3 ? (upright ? 225 : 280) : upright ? 370 : 365;
  // A short upright level 4 lifts the perch, tag and fly on button above where the caption bubble can open.
  const lifted = level === 4 && short;
  const perch = { x: center, y: y + (lifted ? 600 : level === 3 ? (upright ? 523 : 590) : h * 0.77) };
  const tag = { x: center + (upright ? -150 : 170), y: perch.y };
  const plot =
    level === 4
      ? // The source next door is id 0 (drawn as the tag; level 6 has three, ids 0–2, never drawn), then the patch.
        [
          ...(shown === 6 ? [tag, tag, tag] : [tag]),
          ...(upright && !short
            ? [...flowers([-150, 150], [top]), ...flowers([0], [top + 220])]
            : flowers([-260, 0, 260], [top + 45])),
        ]
      : level === 1
        ? flowers([-170, 170], [top + 45])
        : level === 2
          ? upright
            ? flowers([-150, 150], [top, top + 220])
            : flowers([-345, -115, 115, 345], [top + 45])
          : flowers(upright ? [-193, 12, 217] : [-333, -133, 67], [top, top + 200]);
  return {
    flowers: plot,
    flowerRadius: level === 3 ? 70 : 90,
    key: { x: center + (upright ? 22 : 0), y: y + 133 },
    again: { x: x + w - 65, y: y + 83 },
    hive: { x: center + (upright ? 236 : 353), y: lifted ? perch.y : y + h - 136 },
    perch,
    tag,
    leaves: [-1, 0, 1].map((i) => ({ x: center + (upright ? 22 : 0) + i * 56, y: y + 222 })),
    sky: { x: center, y: y + 115 },
    cardWidth: short ? 336 : upright ? 548 : 346,
    cardHeight: 170,
    cards: short
      ? [
          { x: center - 178, y: y + 610 },
          { x: center + 178, y: y + 610 },
        ]
      : (upright ? [655, 853] : [290, 498]).map((row) => ({
          x: center + (upright ? 42 : 319),
          y: y + row,
        })),
  };
}
