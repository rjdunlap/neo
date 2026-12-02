import { Container, Graphics, Rectangle } from 'pixi.js';
import { cream, ink, swatch, wood } from '../../art/palette';
import type { LineId } from '../../content/voice-script';
import { label } from '../../ui/text';
import type { GameContext } from '../types';
import type { Choice, Word } from './logic';
import { picture } from './common';

// What two or more of the game classes share: word lines, the act-out, the speaker and the buttons and sockets.

export const WORD_LINES: Record<Word, LineId> = {
  red: 'read.red',
  blue: 'read.blue',
  yellow: 'read.yellow',
  green: 'read.green',
  pink: 'read.pink',
  big: 'read.big',
  small: 'read.small',
  duck: 'read.duck',
  cat: 'read.cat',
  pig: 'read.pig',
  dog: 'read.dog',
  the: 'read.the',
  can: 'read.can',
  jump: 'read.jump',
  sleep: 'read.sleep',
  jumps: 'read.jumps',
  sleeps: 'read.sleeps',
};
export interface Tile {
  node: Container;
  bg: Graphics;
  choice: Choice;
}

/** The animal performs a choice: a jump is the arc, anything else a small rock. */
export async function actOut(ctx: GameContext, actor: Container, choice: Choice) {
  actor.removeChildren().forEach((c) => c.destroy({ children: true }));
  const art = picture(choice);
  art.scale.set(1.3);
  actor.addChild(art);
  if (choice.kind === 'action' && choice.action === 'jump') {
    await ctx.tw.to(art, { y: -55 }, { duration: 0.25 });
    await ctx.tw.to(art, { y: 0 }, { duration: 0.3 });
  } else {
    await ctx.tw.to(art, { rotation: 0.08 }, { duration: 0.18 });
    await ctx.tw.to(art, { rotation: 0 }, { duration: 0.18 });
  }
}
export function speaker() {
  const node = new Container();
  node.addChild(
    new Graphics()
      .roundRect(-55, -50, 110, 100, 24)
      .fill(cream)
      .stroke({ width: 4, color: wood.line })
      .poly([-32, -12, -18, -12, 0, -28, 0, 28, -18, 12, -32, 12])
      .fill(ink)
      .moveTo(12, -24)
      .quadraticCurveTo(40, 0, 12, 24)
      .stroke({ width: 5, color: ink, cap: 'round' }),
  );
  node.hitArea = new Rectangle(-55, -50, 110, 100);
  return node;
}
export function button(text: string, fill: number, line: number, icon: Graphics, width = 200) {
  const node = new Container();
  const narrow = width < 200;
  icon.position.set(-width / 2 + (narrow ? 26 : 32), 0);
  if (narrow) icon.scale.set(0.6);
  const words = label(text, narrow ? 26 : 30);
  words.x = narrow ? 18 : 26;
  node.addChild(
    new Graphics()
      .roundRect(-width / 2, -50, width, 100, 26)
      .fill(fill)
      .stroke({ width: 5, color: line }),
    icon,
    words,
  );
  node.hitArea = new Rectangle(-width / 2, -50, width, 100);
  return node;
}
export const sendIcon = () => new Graphics().poly([-22, -22, 24, 0, -22, 22, -12, 0]).fill(swatch.green.line);
export const eyeIcon = () =>
  new Graphics()
    .ellipse(0, 0, 26, 16)
    .fill(swatch.white.fill)
    .stroke({ width: 4, color: ink })
    .circle(0, 0, 8)
    .fill(ink);
/** A plain dotted rectangle (a square by default): where a full stop or a word can go, never highlighted until help. */
export function socketArt(hw = 46, hh = 46, color: number = wood.line) {
  const g = new Graphics();
  for (let i = -hw; i < hw; i += 16)
    g.moveTo(i, -hh)
      .lineTo(Math.min(hw, i + 8), -hh)
      .moveTo(i, hh)
      .lineTo(Math.min(hw, i + 8), hh);
  for (let i = -hh; i < hh; i += 16)
    g.moveTo(-hw, i)
      .lineTo(-hw, Math.min(hh, i + 8))
      .moveTo(hw, i)
      .lineTo(hw, Math.min(hh, i + 8));
  return g.stroke({ width: 4, color, cap: 'round' });
}
