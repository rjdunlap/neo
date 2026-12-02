import { Container, Graphics, Rectangle } from 'pixi.js';
import { cream, swatch } from '../art/palette';
import type { Box, Rect } from '../content/lands';
import type { GameModule, HubIcon } from '../games/types';
import { playsByTouch } from '../games/registry';
import { keycap } from './keycap';
import { Sparkle } from './sparkle';
import { FLAT_PICTURES, STAND_LIFT, standFor } from '../art/stands';

/** One game standing in a place or a land: its own drawing on a soft shadow, and a twinkle if she has not played it yet. */
export interface Landmark {
  mod: GameModule;
  node: Container;
  icon: HubIcon;
  sparkle: Sparkle | null;
}

/**
 * Builds a game's landmark, its drawing scaled to fit `box` with its feet on (0, 0). The touch area is `hit`
 * (in the node's units) when given, otherwise one that covers the drawing and is never under 100 across. The
 * caller tracks `icon` and `sparkle` so they animate, and wires the touch. `plate` stands the drawing on a soft cream plate
 * under its feet, inside its touch area, so a code-drawn icon reads on a painted ground (a location's picture, RW14 slice 4).
 */
export function makeLandmark(mod: GameModule, box: Box, fresh: boolean, hit?: Rect, plate = false): Landmark {
  const icon = mod.hubIcon();
  const b0 = icon.getLocalBounds();
  // A flat card, tile or board stands on an easel or two posts, so it reads as a thing in the place (2026-12-02).
  const flat = FLAT_PICTURES.has(mod.id);
  const fit0 = Math.min(1, box.w / b0.width, box.h / b0.height);
  const lift = flat ? STAND_LIFT : 0;
  const s = flat ? Math.min(1, (box.w * 0.92) / b0.width, (box.h - lift) / b0.height) : fit0;
  const b = b0;
  const stand = flat ? standFor(b.width * s, b.height * s) : null;
  icon.scale.set(s);
  // Center the drawing over its spot, feet on the ground (or on its stand).
  icon.position.set(-(b.x + b.width / 2) * s, -(b.y + b.height) * s - lift);
  const node = new Container();
  // On a painted ground the shadow becomes a soft cream plate under its feet, so the drawing reads standing on it.
  if (plate)
    node.addChild(
      new Graphics()
        .ellipse(0, -2, Math.min(box.w / 2 + 12, (b.width * s) / 2 + 26), 26)
        .fill({ color: cream, alpha: 0.85 })
        .stroke({ color: swatch.green.line, alpha: 0.3, width: 3 }),
    );
  node.addChild(
    new Graphics()
      .ellipse(0, 0, Math.min(box.w / 2 + 15, (b.width * s) / 2 + 20), 18)
      .fill({ color: swatch.green.line, alpha: 0.18 }),
    ...(stand ? [stand.back] : []),
    icon,
    ...(stand ? [stand.front] : []),
  );
  // A twinkle on a game she has not finished a round of yet. It never blocks a touch.
  let sparkle: Sparkle | null = null;
  if (fresh) {
    sparkle = new Sparkle();
    sparkle.position.set(Math.min(box.w / 2, (b.width * s) / 2 - 4), -b.height * s - lift + 6);
    node.addChild(sparkle);
  }
  // A game that takes only a keyboard or a controller says so with a key cap; tapping it still opens its couch course.
  if (!playsByTouch(mod)) {
    const cap = keycap();
    cap.position.set(Math.min(box.w / 2 - 22, (b.width * s) / 2), -26);
    node.addChild(cap);
  }
  node.eventMode = 'static';
  node.cursor = 'pointer';
  node.hitArea = hit
    ? new Rectangle(hit.x, hit.y, hit.w, hit.h)
    : new Rectangle(
        -Math.max(55, (b.width * s) / 2 + 15),
        -Math.max(100, b.height * s + lift + 20),
        Math.max(110, b.width * s + 30),
        Math.max(100, b.height * s + lift + 20) + 25,
      );
  return { mod, node, icon, sparkle };
}
