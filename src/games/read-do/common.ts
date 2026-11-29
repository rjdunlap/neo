import { Container, Graphics } from 'pixi.js';
import { Critter, CRITTERS } from '../../art/critter';
import { cream, swatch } from '../../art/palette';
import { label } from '../../ui/text';
import type { Choice } from './logic';

// What both the listing (`index.ts`) and the gameplay (`game.ts`) draw or read, so neither imports the other.

/** Pictures are choices; the printed sign never gives away its answer with color or an animal picture. */
export function picture(choice: Choice): Container {
  const node = new Container();
  if (choice.kind === 'hat') {
    const color = swatch[choice.color];
    node.addChild(
      new Graphics()
        .roundRect(-43, -50, 86, 65, 17)
        .fill(color.fill)
        .stroke({ width: 5, color: color.line })
        .roundRect(-66, 6, 132, 22, 10)
        .fill(color.fill)
        .stroke({ width: 5, color: color.line })
        .rect(-42, -4, 84, 12)
        .fill(cream),
    );
  } else {
    const animal = new Critter(CRITTERS[choice.animal]);
    animal.alive = false;
    animal.scale.set(choice.kind === 'size' ? (choice.size === 'big' ? 0.42 : 0.23) : 0.32);
    animal.position.set(choice.kind === 'action' ? -20 : 0, 55);
    if (choice.kind === 'action' && choice.action === 'sleep') animal.setMood('sleepy');
    node.addChild(animal);
    if (choice.kind === 'action') {
      const mark =
        choice.action === 'sleep'
          ? label('Z', 34, swatch.blue.line)
          : new Graphics()
              .moveTo(50, 35)
              .lineTo(50, -30)
              .moveTo(32, -12)
              .lineTo(50, -30)
              .lineTo(68, -12)
              .stroke({ width: 8, color: swatch.green.line, cap: 'round', join: 'round' });
      if (choice.action === 'sleep') mark.position.set(50, -20);
      mark.eventMode = 'none';
      node.addChild(mark);
    }
  }
  node.eventMode = 'none';
  return node;
}
