import { Container, Graphics, Rectangle, Sprite, type Texture } from 'pixi.js';
import { ink, swatch, wood } from '../../art/palette';
import { Backdrop } from '../../art/scenery';
import type { View } from '../../engine/view';
import { BUBBLE, BUBBLE_FOOT, BUBBLE_TEXT_H } from '../../ui/caption-layout';
import { label } from '../../ui/text';
import type { GameContext } from '../types';
import { Actor, MEADOW_SKY, SCALE } from './common';
import {
  FRAME_CROP_WIDTH,
  FRAME_HEIGHT,
  FRAME_SLOT_X,
  FRAME_WIDTH,
  type FrameRound,
  type Sighting,
  type Spot,
} from './logic';

export const FRAME_CROP_TOP = 80;
const CROP_HEIGHT = 255;
export const FRAME_GROUND = 300;
const BORDER = 10;

/** One visit's photo. Its picture and crop are both in photo coordinates, even after a rotation. */
export function renderFramePhoto(renderer: GameContext['renderer'], round: FrameRound): Texture {
  const meadow = new Container();
  const backdrop = new Backdrop(MEADOW_SKY, { w: FRAME_WIDTH, h: FRAME_HEIGHT, scale: 1 });
  const places = new Graphics();
  const foreground = new Graphics();
  // Each slot looks the same within its crop whether the place connects to its neighbor or ends there.
  round.sightings.forEach(({ spot }, i) => {
    const x = FRAME_SLOT_X[i];
    drawPlace(places, foreground, spot, x);
    if (spot === 'pond' && round.sightings[i + 1]?.spot === 'pond')
      places
        .rect(x + FRAME_CROP_WIDTH / 2, FRAME_GROUND + 2, FRAME_SLOT_X[i + 1] - x - FRAME_CROP_WIDTH, 27)
        .fill(swatch.blue.fill);
  });
  const friends = round.sightings.map((s, i) => {
    const actor = frozenFrameActor(s);
    actor.position.set(FRAME_SLOT_X[i], FRAME_GROUND);
    return actor;
  });
  meadow.addChild(backdrop, places, ...friends, foreground);
  const texture = renderer.generateTexture({
    target: meadow,
    frame: new Rectangle(0, 0, FRAME_WIDTH, FRAME_HEIGHT),
    resolution: 1,
  });
  meadow.destroy({ children: true });
  return texture;
}

/** A still pose makes the action visible in a photograph, using the Safari friends and props. */
export function frozenFrameActor(sighting: Sighting): Actor {
  const actor = new Actor(sighting);
  actor.critter.alive = false;
  actor.critter.scale.set(SCALE * 0.88);
  if (sighting.action === 'jumping') {
    actor.critter.y = -26;
    const jump = new Graphics();
    for (const side of [-1, 1])
      jump
        .moveTo(side * 37, -27)
        .lineTo(side * 46, -10)
        .stroke({ color: ink, width: 4, cap: 'round' });
    actor.addChild(jump);
  }
  if (sighting.action === 'dancing') {
    actor.critter.rotation = 0.12;
    const notes = label('♪', 32, swatch.purple.line);
    notes.position.set(52, -117);
    actor.addChild(notes);
  }
  if (sighting.action === 'sleeping') {
    const sleep = label('z', 27, swatch.purple.line);
    sleep.position.set(52, -119);
    actor.addChild(sleep);
  }
  return actor;
}

/** A meadow place in a still photo, at `x` on the ground line: what stands behind a friend, and what stands in front. */
export function drawPlace(back: Graphics, front: Graphics, spot: Spot, x: number) {
  const green = swatch.green;
  const blue = swatch.blue;
  if (spot === 'pond') {
    back.ellipse(x, FRAME_GROUND + 14, 108, 36).fill(blue.fill);
    front.ellipse(x, FRAME_GROUND + 26, 105, 22).fill(blue.fill);
    for (const dx of [-69, 59])
      front
        .moveTo(x + dx - 14, FRAME_GROUND + 29)
        .lineTo(x + dx + 14, FRAME_GROUND + 29)
        .stroke(blue.light);
  } else if (spot === 'tree') {
    back.roundRect(x - 19, 103, 38, 197, 10).fill(wood.fill);
    back.ellipse(x, 106, 106, 51).fill(green.line);
    back.ellipse(x - 8, 93, 96, 48).fill(green.fill);
  } else if (spot === 'rock') {
    back.roundRect(x - 106, FRAME_GROUND - 13, 212, 52, 20).fill(swatch.white.fill);
    back
      .moveTo(x - 63, FRAME_GROUND + 16)
      .lineTo(x - 42, FRAME_GROUND + 16)
      .stroke(swatch.white.line);
  } else {
    front.ellipse(x, FRAME_GROUND + 12, 108, 28).fill(green.line);
    front.ellipse(x - 38, FRAME_GROUND - 1, 34, 20).fill(green.fill);
    front.ellipse(x + 40, FRAME_GROUND - 3, 36, 22).fill(green.fill);
  }
}

export class FramePhoto extends Container {
  readonly texture: Texture;
  private readonly paper = new Graphics();
  private readonly crop = new Graphics();
  private readonly picture: Sprite;
  private readonly targetX: number;

  constructor(texture: Texture, round: FrameRound) {
    super();
    this.texture = texture;
    this.targetX = FRAME_SLOT_X[round.target];
    this.picture = new Sprite(texture);
    this.picture.mask = this.crop;
    this.addChild(this.paper, this.picture, this.crop);
    this.interactiveChildren = false;
  }

  /** The expanding mask and the paper edges show more of the same photo. */
  layout(view: View, reveal: number) {
    const upright = view.w < view.h;
    const width = FRAME_CROP_WIDTH + (FRAME_WIDTH - FRAME_CROP_WIDTH) * reveal;
    const height = CROP_HEIGHT + (FRAME_HEIGHT - CROP_HEIGHT) * reveal;
    const left = (this.targetX - FRAME_CROP_WIDTH / 2) * (1 - reveal);
    const top = FRAME_CROP_TOP * (1 - reveal);
    this.crop
      .clear()
      .rect(-width / 2, -height / 2, width, height)
      .fill(0xffffff);
    this.picture.position.set(-left - width / 2, -top - height / 2);
    this.paper
      .clear()
      .roundRect(-width / 2 - BORDER, -height / 2 - BORDER, width + 2 * BORDER, height + 2 * BORDER, 10)
      .fill(0xffffff)
      .stroke({ width: 3, color: swatch.blue.line });
    this.hitArea = new Rectangle(
      -width / 2 - BORDER,
      -height / 2 - BORDER,
      width + 2 * BORDER,
      height + 2 * BORDER,
    );
    // In a narrow sideways game view the shell can place its caption over the board.
    const side = !upright && view.w < 1120;
    const bottom = view.h - BUBBLE_FOOT - BUBBLE_TEXT_H - 2 * BUBBLE.railPadY - BUBBLE.tail - 8;
    const safeHeight = side ? bottom - 100 : view.h - 220;
    const fullScale = Math.min(
      (upright ? view.w - 80 : view.w * 0.6) / FRAME_WIDTH,
      safeHeight / (FRAME_HEIGHT + 2 * BORDER),
    );
    const cropScale = Math.min(1.25, safeHeight / (CROP_HEIGHT + 2 * BORDER));
    this.scale.set(cropScale + (fullScale - cropScale) * reveal);
    const cropX = view.w * (upright ? 0.46 : 0.39);
    const y = side ? bottom - safeHeight / 2 : view.h * (0.4 - 0.04 * reveal);
    this.position.set(cropX + (view.w / 2 - cropX) * reveal, y);
  }

  /** A photographed friend who was outside the crop gets a moment in the spotlight. */
  peerGlow(index: number) {
    const glow = new Graphics()
      .ellipse(this.picture.x + FRAME_SLOT_X[index], this.picture.y + FRAME_GROUND - 58, 89, 86)
      .stroke({ color: swatch.yellow.fill, width: 8 });
    this.addChild(glow);
    return glow;
  }
}

export function frameAlbumCard(texture: Texture): Container {
  const card = new Container();
  const frame = new Graphics()
    .roundRect(-80, -90, 160, 190, 8)
    .fill(0xffffff)
    .stroke({ width: 4, color: swatch.blue.line });
  const pic = new Sprite(texture);
  pic.anchor.set(0.5);
  pic.scale.set(142 / FRAME_WIDTH);
  pic.y = -7;
  card.addChild(frame, pic);
  return card;
}
