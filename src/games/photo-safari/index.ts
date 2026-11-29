import { Container, Graphics } from 'pixi.js';
import { Critter, CRITTERS } from '../../art/critter';
import { swatch } from '../../art/palette';
import { STYLES } from '../../audio/music';
import { Rng } from '../../engine/random';
import { label } from '../../ui/text';
import { WigglyIcon } from '../shared';
import type { GameModule } from '../types';
import { LEVELS, planFor, type Action, type Animal } from './logic';
import { rangeFor } from '../../progress/difficulty';
import { lazyCreate } from '../lazy';
import { Actor } from './common';

const ACTION_FRIEND: Record<Action, Animal> = {
  jumping: 'bunny',
  sleeping: 'cat',
  eating: 'pig',
  dancing: 'duck',
  waving: 'bear',
  swimming: 'duck',
};

/** A still from the safari for the discovery journal's action-word cards. */
export function safariJournalPicture(action: Action): Container {
  const actor = new Actor({
    animal: ACTION_FRIEND[action],
    action,
    spot: action === 'swimming' ? 'pond' : 'tree',
  });
  actor.critter.alive = false;
  actor.glow.visible = false;
  if (action === 'jumping') {
    actor.critter.y = -24;
    actor.addChild(
      new Graphics()
        .moveTo(72, -32)
        .lineTo(72, -145)
        .stroke({ width: 9, color: swatch.blue.line, cap: 'round' })
        .poly([52, -122, 72, -154, 92, -122])
        .fill(swatch.blue.line),
    );
  } else if (action === 'sleeping') {
    const z = label('z z', 34, 0x6b6b8a);
    z.position.set(60, -170);
    actor.addChild(z);
  } else if (action === 'dancing') {
    actor.critter.rotation = -0.18;
    const notes = label('♪ ♫', 34, swatch.purple.line);
    notes.position.set(68, -170);
    actor.addChild(notes);
  }
  return actor;
}

class SafariIcon extends WigglyIcon {
  constructor() {
    const c = new Container();
    const cam = new Graphics()
      .roundRect(-80, -150, 160, 110, 18)
      .fill(0x5a5a6e)
      .stroke({ width: 5, color: 0x2b2b3a });
    cam.roundRect(-40, -170, 50, 26, 6).fill(0x5a5a6e);
    cam
      .circle(0, -95, 38)
      .fill(0x2b2b3a)
      .circle(0, -95, 26)
      .fill(0x7cc4f2)
      .circle(-8, -103, 8)
      .fill({ color: 0xffffff, alpha: 0.7 });
    c.addChild(cam);
    super(c);
  }
}

function sticker(seed: number): Container {
  const rng = new Rng(seed);
  const c = new Container();
  const frame = new Graphics()
    .roundRect(-90, -100, 180, 210, 8)
    .fill(0xffffff)
    .stroke({ width: 5, color: 0xd6dde4 })
    .rect(-74, -84, 148, 148)
    .fill(0xbfe6fb);
  c.addChild(frame);
  const a = new Critter(CRITTERS[rng.pick(['cat', 'dog', 'bunny', 'pig', 'duck', 'bear'] as const)]);
  a.alive = false;
  a.scale.set(0.5);
  a.y = 50;
  c.addChild(a);
  return c;
}

export const photoSafari: GameModule = {
  id: 'photo-safari',
  name: 'Photo Safari',
  titleLine: 'game.photo-safari',
  region: 'story-grove',
  challenge: 'words',
  skills: ['vocabulary', 'verbs', 'positions', 'listening'],
  bands: ['lap', 'toddler', 'preschool', 'prek', 'school'],
  levels: (band) => rangeFor(LEVELS, band),
  entryLevels: [12, 13],
  // Every level lays out upright: the tell and mystery trays stack their cards (layout.ts, upright.test.ts).
  upright: true,
  describeLevel: (level) => planFor(level).name,
  music: STYLES.hub,
  coplayHint:
    'Make an I spy request with an action and a place: "I spy someone jumping in the pond." Look at the album together at the end: "What is the bunny doing? Where is it?" Take turns: one of you picks an animal secretly, the other asks "Is it sleeping?" questions.',
  coplayHintLap:
    'Make an I spy request with an action and a place: "I spy someone jumping in the pond." Look at the album together at the end and say what each friend is doing.',
  offScreen: 'Play "I spy" with places: "I spy a teddy under the table."',
  touchDemo: true,
  hubIcon: () => new SafariIcon(),
  sticker,
  create: lazyCreate('photo-safari', () => import('./game')),
};
