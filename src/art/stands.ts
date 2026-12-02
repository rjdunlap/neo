import { Graphics } from 'pixi.js';
import { swatch, wood } from './palette';

/**
 * Games whose picture is a flat card, tile or board (a grid, a set of cards, a number block). Standing in a place's
 * scenery (2026-12-02) such a picture is set up on something that stands in the world, an easel or a board on two posts,
 * so it reads as a thing in the place rather than a sticker on the grass.
 */
export const FLAT_PICTURES: ReadonlySet<string> = new Set([
  // Lantern Lake
  'brain-break',
  'pyramid-solitaire',
  'number-nook',
  'gem-swap',
  'tile-pairs',
  'lantern-lights',
  'sudoku-garden',
  'picture-logic',
  'word-search',
  'island-bridges',
  'pond-conga',
  'word-code',
  'sum-crates',
  'tide-tables',
  'truth-bridge',
  'shadow-play',
  'fence-the-field',
  'key-it-out',
  'harbor-orders',
  'outcrop-detective',
  'two-tablets',
  // Counting Cove
  'pet-kitchen',
  'picture-graph',
  // Rainbow Meadow
  'dot-link',
  'treasure-map',
  'block-garden',
  // Bubble Beach
  'peg-garden',
  'bounce-back',
  'bumper-garden',
  'sink-float',
  'tide-line',
  'drift-cards',
  'down-we-go',
  // Music Mountain
  'song-maker',
  'beat-builder',
  // Painted Canyon
  'little-loom',
  'movie-night',
  'stamp-studio',
  'pixel-pictures',
  'cut-along',
  'draw-the-pattern',
  // Barnyard
  'look-it-up',
  'animal-charades',
  'who-am-i',
  // Cozy Village, Puzzle Peaks, Story Grove, Tinker Lab
  'memory-match',
  'puzzle-pals',
  'quick-tricks',
  'day-by-day',
  'secret-code',
  'logic-grid',
  'garden-rows',
  'relay-woods',
  'shell-rows',
  'mossy-path',
  'bunny-patches',
  'campsite',
  'story-steps',
  'goodnight-room',
  'read-do',
  'log-roll',
  'crossword',
  'pond-typing',
  'dream-cards',
  'cue-studio',
  'sense-detective',
  'measuring-post',
]);

/** How high a stand lifts its picture's foot off the ground. */
export const STAND_LIFT = 34;

const leg = (g: Graphics, x0: number, y0: number, x1: number, y1: number, w: number, color: number) =>
  g.poly([x0 - w / 2, y0, x0 + w / 2, y0, x1 + w / 2, y1, x1 - w / 2, y1]).fill(color);

function tufts(g: Graphics, xs: number[]) {
  for (const x of xs)
    g.poly([x - 14, 0, x - 8, -16, x - 3, -2, x, -20, x + 4, -2, x + 9, -14, x + 14, 0]).fill(
      swatch.green.fill,
    );
}

/**
 * What a flat picture `w` × `h` stands on, its foot at (0, 0), and how high it lifts the picture's foot. Upright or
 * square pictures go on an easel; wide ones on a board between two posts.
 */
export function standFor(w: number, h: number): { back: Graphics; front: Graphics; lift: number } {
  const back = new Graphics();
  const front = new Graphics();
  if (h >= w * 0.75) {
    // An easel: a back leg, two front legs splayed on the grass, and a ledge the picture rests on.
    const lift = STAND_LIFT;
    const top = -lift - h * 0.9;
    leg(back, 0, 0, 0, top, 9, wood.line);
    leg(back, -w * 0.42, 0, -w * 0.12, top, 11, wood.fill);
    leg(back, w * 0.42, 0, w * 0.12, top, 11, wood.fill);
    front.roundRect(-w * 0.5 - 8, -lift - 4, w + 16, 12, 4).fill(wood.fill);
    tufts(front, [-w * 0.42, w * 0.42]);
    return { back, front, lift };
  }
  // A board on two posts driven into the ground, like a notice by a path.
  const lift = STAND_LIFT;
  for (const x of [-w * 0.36, w * 0.36])
    back.roundRect(x - 7, -lift - h * 0.7, 14, lift + h * 0.7 + 4, 5).fill(wood.fill);
  tufts(front, [-w * 0.36, w * 0.36]);
  return { back, front, lift };
}
