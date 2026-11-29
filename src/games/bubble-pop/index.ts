import { Container, Graphics } from 'pixi.js';
import { Critter, CRITTERS } from '../../art/critter';
import { ink, RAINBOW, swatch, type ColorName } from '../../art/palette';
import { STYLES } from '../../audio/music';
import { Rng } from '../../engine/random';
import type { GameModule } from '../types';
import { drawBubble } from './bubble';
import { modePicture } from './mode-art';
import { LEVELS, modeCardFor, FRIENDS, planFor } from './logic';
import { rangeFor } from '../../progress/difficulty';
import { lazyCreate } from '../lazy';

/** The hub's bubble machine: a happy box that blows a bubble now and then. */
class BubbleMachine extends Container {
  private readonly puffs: { g: Graphics; vx: number; vy: number; life: number }[] = [];
  private readonly box = new Container();
  private next = 0.5;
  private clock = 0;

  constructor() {
    super();
    const sw = swatch.teal;
    const line = (color: number, width = 7) => ({
      width,
      color,
      join: 'round' as const,
      cap: 'round' as const,
    });
    const g = new Graphics()
      .roundRect(-66, -14, 34, 16, 7)
      .roundRect(32, -14, 34, 16, 7)
      .fill(sw.line)
      .roundRect(-22, -170, 44, 40, 12)
      .fill(swatch.yellow.fill)
      .stroke(line(swatch.yellow.line, 6))
      .circle(0, -186, 24)
      .stroke(line(swatch.pink.fill, 8))
      .roundRect(-86, -136, 172, 128, 30)
      .fill(sw.fill)
      .stroke(line(sw.line))
      .roundRect(-62, -66, 124, 44, 16)
      .fill(sw.light)
      .stroke(line(sw.line, 5));
    // Bubbles waiting in the window.
    const waiting = (['pink', 'yellow', 'blue'] as const).map((color, i) => {
      const b = drawBubble(new Graphics(), [12, 9, 13][i], color);
      b.position.set([-28, 4, 34][i], [-44, -40, -46][i]);
      return b;
    });
    const face = new Graphics()
      .circle(-26, -102, 11)
      .circle(26, -102, 11)
      .fill(0xffffff)
      .circle(-24, -100, 6)
      .circle(28, -100, 6)
      .fill(ink)
      .moveTo(-10, -86)
      .quadraticCurveTo(0, -78, 10, -86)
      .stroke(line(ink, 4));
    this.box.addChild(g, ...waiting, face);
    this.addChild(this.box);
  }

  update(dt: number) {
    this.clock += dt;
    this.box.scale.y = 1 + 0.02 * Math.sin(this.clock * 3);
    this.next -= dt;
    if (this.next <= 0 && this.puffs.length < 8) {
      this.next = 0.5 + Math.random() * 0.8;
      const colors: (ColorName | null)[] = [null, 'pink', 'blue', 'yellow', 'green', 'purple'];
      const g = drawBubble(
        new Graphics(),
        10 + Math.random() * 14,
        colors[Math.floor(Math.random() * colors.length)],
      );
      g.position.set(0, -190);
      this.addChild(g);
      this.puffs.push({ g, vx: (Math.random() - 0.5) * 70, vy: -50 - Math.random() * 40, life: 2.6 });
    }
    for (const p of [...this.puffs]) {
      p.life -= dt;
      p.g.x += p.vx * dt + Math.sin(this.clock * 2 + p.vx) * 0.4;
      p.g.y += p.vy * dt;
      p.g.alpha = Math.min(1, p.life);
      if (p.life <= 0) {
        this.puffs.splice(this.puffs.indexOf(p), 1);
        p.g.destroy();
      }
    }
  }
}

function sticker(seed: number): Container {
  const rng = new Rng(seed);
  const c = new Container();
  const friend = new Critter(CRITTERS[rng.pick(FRIENDS)]);
  friend.alive = false;
  friend.scale.set(0.42);
  friend.y = 58;
  c.addChild(friend, drawBubble(new Graphics(), 100, rng.chance(0.5) ? rng.pick(RAINBOW) : null, 0.25));
  return c;
}

/** What a count level asks for, in words for a grown-up. */
function countLevel(level: number): string {
  const p = planFor(level);
  if (p.steps?.includes(-1)) return `Count back to 1 from a number between ${p.start![0]} and ${p.start![1]}`;
  if (p.steps) return 'Count by tens or fives (10, 20, 30 … or 5, 10, 15 …)';
  if (p.start)
    return `Start at a number between ${p.start[0]} and ${p.start[1]} and count up (${p.goal} bubbles)`;
  return `Numbers in order, 1 to ${p.goal}`;
}

export const bubblePop: GameModule = {
  id: 'bubble-pop',
  name: 'Bubble Pop',
  titleLine: 'game.bubble-pop',
  region: 'bubble-beach',
  challenge: 'hands',
  skills: ['cause-effect', 'tracking', 'colors', 'counting'],
  bands: ['lap', 'toddler', 'preschool', 'prek', 'school'],
  upright: true,
  levels: (band) => rangeFor(LEVELS, band),
  entryLevels: [15],
  describeLevel: (level) => {
    const p = planFor(level);
    if (p.anywhere)
      return `Tap anywhere on the screen to pop the nearest bubble, ${p.goal} pops (lap's first level)`;
    if (p.blow)
      return `Swipe a finger across the screen to blow bubbles, then pop them, ${p.goal} pops (lap plays it after level 1)`;
    if (p.mode === 'free') return `Pop anything, ${p.goal} pops`;
    if (p.mode === 'size')
      return `Pop one size, big or little, as asked (${p.goal} pops; toddler plays it between levels 3 and 4)`;
    if (p.mode === 'dots')
      return `Pop the bubble with the number of dots asked for, 1 to ${p.dotsTo}, no numerals (${p.goal} asks; preschool plays it between levels 6 and 7)`;
    if (p.mode === 'match')
      return `Match dots to numerals, 1 to ${p.dotsTo}: tap one, then its partner (${p.goal} pairs; preschool plays it between levels 7 and 8)`;
    if (p.mode === 'color') return `Pop one color, ${p.colors} colors in play`;
    if (p.mode === 'bonds') return `Pop two bubbles that make ${p.sum} together (${p.goal} pairs)`;
    return countLevel(level);
  },
  levelCard: (level) => {
    const card = modeCardFor(level);
    return { name: card.name, line: card.line, picture: () => modePicture(card.picture) };
  },
  music: STYLES.bubbles,
  coplayHint: 'Say "pop!" together, name the colors as {name} pops them, and count any dots together.',
  coplayHintLap: 'Say "pop!" as {name} pops each bubble, name its color, and count any dots out loud.',
  offScreen: 'Blow real bubbles outside and pop them together. Count the pops out loud.',
  hubIcon: () => new BubbleMachine(),
  touchDemo: true,
  sticker,
  create: lazyCreate('bubble-pop', () => import('./game')),
};
