import { safeArea, type View } from '../../engine/view';

export const KEY = { w: 480, h: 116 };
export const HIVE = 142;
export const RESTART = 108;
export const CHOOSE = 120;

export function patchLayout(view: View, level: number) {
  const { x, y, w, h } = safeArea(view);
  const upright = Boolean(view.upright);
  const center = x + w / 2;
  const short = upright && view.h < 1300;
  const flowers = (xs: number[], ys: number[]) =>
    ys.flatMap((row) => xs.map((dx) => ({ x: center + dx, y: y + row })));
  const top = level === 3 ? (upright ? 225 : 280) : upright ? 370 : 365;
  const plot =
    level === 1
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
    hive: { x: center + (upright ? 236 : 353), y: y + h - 136 },
    perch: { x: center, y: y + (level === 3 ? (upright ? 523 : 590) : h * 0.77) },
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
