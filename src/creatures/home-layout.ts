import { nameBelow } from '../content/button-names';
import { pathExtent } from '../content/path-layout';
import { BACK, type Spot } from './friends-layout';

/**
 * Where the root's Home and creature play put things (RW06 slice 2, docs/rework/HOME.md#creature-play-and-home). Both
 * stand on the R06 day backdrop, cover-scaled and anchored at its bottom so the grass is always under the companion.
 * The bottom-left guide corner and, on Home, the top-right corner of the grown-ups' gear and the page's island-games link stay clear. A target
 * never shrinks: the actions are 120 units, the ball 120, Back and Home 100 and 130 apart.
 */

/** The prepared backdrop's size and where its grass begins (`src/art/home/`). */
export const BACKDROP = { w: 1536, h: 1024, floor: 730 };
/** Who's playing, Back and the house-picture Home: 100-unit buttons. */
export const CORNER_RADIUS = 50;
/** Home sits to the right of Back at the root (Friends, Dress, creature play). */
export const HOME_BUTTON: Spot = { x: BACK.x + 130, y: BACK.y };
/** Play with {pet}, Explore and the youngest's ball: 120-unit pictures. */
export const ACTION_RADIUS = 60;
export const BALL_RADIUS = 60;
/** The basket to Friends: its hit box is 124 units. The library's books take the same box. */
export const BASKET = { w: 124, h: 120 };
/** Kept clear: the bottom-left corner where a guide stands, and the island-games link's corner (CSS pixels over a scaled view, so generous). */
export const GUIDE_CORNER = { w: 200, h: 200 };
export const LINK_CORNER = { w: 300, h: 100 };
/** Narrower than the wide design area: only the upright 768 × 1024 area (chunk 31) lays a scene out this narrow. */
const NARROW = 1024;
/** Home's top-right corner: the grown-ups' gear, with the island-games link below it until RW08's cutover. */
export const GEAR_CORNER = { w: 300, h: 150 };
/**
 * How wide each Home button's name (U1) may be: Who's playing in its corner, Explore and Today's six side by side (160
 * apart), and Continue and Play with {pet}, each alone in its row by the right edge.
 */
export const HOME_NAME_W = { who: 2 * BACK.x - 8, pair: 150, alone: 216 } as const;
/** The tune plaque's height (`PLAQUE` in `src/ui/creation-art.ts`, which this Pixi-free module does not import). */
const PLAQUE_H = 130;
/** The picture board's height (`BOARD` in `src/ui/creation-art.ts`), mirrored the same way. */
const BOARD_H = 200;
/**
 * Each kept creation's two buttons in creature play: bring back the earlier one (which swaps back if asked again) and
 * take this one down (still restorable). 100-unit buttons side by side, centred `apart` either side of their spot, which
 * sits over the board or plaque with `gap` units to spare.
 */
export const CREATION_BUTTON = { r: 50, apart: 56, gap: 12 } as const;

export interface Floor {
  x0: number;
  x1: number;
  y0: number;
  y1: number;
}

export interface Backdrop {
  scale: number;
  /** The sprite's bottom-centre. */
  x: number;
  y: number;
  /** Where the grass begins on screen. */
  floorTop: number;
}

export function backdropFit(v: { w: number; h: number }): Backdrop {
  const scale = Math.max(v.w / BACKDROP.w, v.h / BACKDROP.h);
  return { scale, x: v.w / 2, y: v.h, floorTop: v.h - (BACKDROP.h - BACKDROP.floor) * scale };
}

export interface HomeLayout {
  backdrop: Backdrop;
  who: Spot;
  /** The companion's feet and scale. */
  stage: Spot & { scale: number };
  /** Preschool and pre-K with Welcome a New Friend open (RW07): Continue, first in the column. Absent otherwise. */
  continue: Spot | null;
  /** Preschool and older: Play with {pet}. Absent for the youngest. */
  play: Spot | null;
  explore: Spot;
  /** Today's six (D10), every band: beside Explore, toward the middle. */
  daily: Spot;
  /** Lap and toddler: the ball, right here. */
  ball: Spot | null;
  /** Where the ball may land (its centre), clear of every button. */
  floor: Floor;
}

/** `young` is lap or toddler: the companion, one toy, Explore and Today's six. `project` adds Continue above Play (never for the youngest). */
export function homeLayout(v: { w: number; h: number }, young: boolean, project = false): HomeLayout {
  const backdrop = backdropFit(v);
  const right = v.w - 50 - ACTION_RADIUS;
  const mid = Math.max(GEAR_CORNER.h + ACTION_RADIUS + 20, v.h * 0.42);
  // On the 768-unit upright area (chunk 31) the companion keeps right of the guide corner: 150 units either side at its scale.
  const stage = {
    x: Math.round(Math.max(v.w * 0.4, GUIDE_CORNER.w + 150 * 1.2 + 10)),
    y: v.h - 60,
    scale: 1.2,
  };
  const row = 2 * ACTION_RADIUS + 40;
  const cont = !young && project ? { x: right, y: mid } : null;
  const top = cont ? mid + row : mid;
  const explore = { x: right, y: young ? mid + 80 : top + row };
  const play = young ? null : { x: right, y: top };
  const daily = { x: right - row, y: explore.y };
  // The ball rests beside the companion, never against it (the 768-unit upright area brings the two together).
  const ballX = Math.max(
    Math.min(stage.x + 280, right - 2 * ACTION_RADIUS - 60),
    stage.x + 150 * 1.2 + BALL_RADIUS + 20,
  );
  const ball = young ? { x: ballX, y: v.h - 90 } : null;
  // The youngest's Today's six stands well above the grass; an older Explore can sit low, so the floor (unused without the ball) keeps left of it.
  // (On a tall view, upright, every button stands well above the floor, so it runs as far right as the youngest's.)
  const floorY0 = Math.max(backdrop.floorTop + 40, v.h - 220);
  // The buttons' names (U1) reach below them and out past their sides; the ball keeps clear of those too.
  const clear = young || explore.y + nameBelow(ACTION_RADIUS) + BALL_RADIUS < floorY0;
  const floor = {
    x0: GUIDE_CORNER.w + BALL_RADIUS,
    x1: (clear ? right : daily.x) - Math.max(ACTION_RADIUS, HOME_NAME_W.pair / 2) - BALL_RADIUS - 30,
    y0: floorY0,
    y1: v.h - BALL_RADIUS - 20,
  };
  return {
    backdrop,
    who: { x: BACK.x, y: BACK.y },
    stage,
    continue: cont,
    play,
    explore,
    daily,
    ball,
    floor,
  };
}

export interface PlayLayout {
  backdrop: Backdrop;
  back: Spot;
  home: Spot;
  stage: Spot & { scale: number };
  ball: Spot;
  /** The kept picture's board and the tune plaque (`src/ui/creation-art.ts`), on the wall above the grass. */
  board: Spot;
  plaque: Spot;
  /** Where the picture's and the tune's bring-back and take-down pair centre: over the board and over the plaque. */
  pictureButtons: Spot;
  tuneButtons: Spot;
  basket: Spot;
  /** The books on their shelf, to the library (RW08 slice 2): under Back and Home, on the wall. */
  books: Spot;
  /** Welcome a New Friend's basket bed (RW07 slice 3): between the tune plaque and the basket, clear of the ball's floor. */
  bed: Spot;
  /** The sun-and-moon lamp (RW11 slice 3), a second toy on the floor beside the ball, clear of the ball's floor. */
  lamp: Spot;
  floor: Floor;
}

/**
 * The newcomer's basket bed in creature play (RW07 slice 3): her project picture on the upper part (a tap says whose bed
 * it is), and the newcomer curled in the basket below it (a tap wakes it). Each part is at least 100 units tall.
 */
/** The lamp's width in units (RW11 slice 3). */
export const LAMP_W = 120;

export const BED = { w: 180, h: 220, picture: 105 };

export function playLayout(v: { w: number; h: number }): PlayLayout {
  const backdrop = backdropFit(v);
  const basket = { x: v.w - 50 - BASKET.w / 2, y: v.h - 50 - BASKET.h / 2 };
  // The upright area (768 wide, chunk 31) has no room beside the guide corner: her friend stands further up the grass,
  // above the corner, with the ball in front of it.
  const stage =
    v.w < NARROW
      ? { x: Math.round(v.w / 2), y: v.h - 240, scale: 1.1 }
      : { x: Math.round(v.w * 0.36), y: v.h - 70, scale: 1.1 };
  const top = BACK.y + BACK.r + 130;
  const plaque = { x: v.w - 50 - 80, y: top };
  const board = { x: plaque.x - 80 - 40 - 130, y: top };
  // The lamp stands left of the basket, on the right of the grass, and the ball's floor ends before it. The upright
  // area has no room for that, so there it stands above the guide's corner, clear of the floor.
  const lamp =
    v.w < NARROW
      ? { x: GUIDE_CORNER.w / 2 + 40, y: v.h - 340 }
      : { x: basket.x - BASKET.w / 2 - LAMP_W / 2 - 20, y: v.h - 110 };
  const floor = {
    x0: GUIDE_CORNER.w + BALL_RADIUS,
    x1: v.w < NARROW ? basket.x - BASKET.w / 2 - BALL_RADIUS - 30 : lamp.x - LAMP_W / 2 - BALL_RADIUS - 20,
    y0: Math.max(backdrop.floorTop + 40, v.h - 220),
    y1: v.h - BALL_RADIUS - 20,
  };
  const books = { x: Math.round((BACK.x + HOME_BUTTON.x) / 2), y: top };
  // Midway between the plaque's foot and the basket's top, over the basket.
  const bed = { x: basket.x, y: Math.round((plaque.y + PLAQUE_H / 2 + basket.y - BASKET.h / 2) / 2) };
  return {
    backdrop,
    back: { x: BACK.x, y: BACK.y },
    home: HOME_BUTTON,
    stage,
    ball: { x: Math.round(v.w * 0.62), y: v.h - 100 },
    board,
    plaque,
    pictureButtons: { x: board.x, y: board.y - BOARD_H / 2 - CREATION_BUTTON.gap - CREATION_BUTTON.r },
    tuneButtons: { x: plaque.x, y: board.y - BOARD_H / 2 - CREATION_BUTTON.gap - CREATION_BUTTON.r },
    basket,
    books,
    bed,
    lamp,
    floor,
  };
}

export const TUNE_COMPARE = {
  width: 656,
  height: 446,
  cardWidth: 292,
  cardHeight: 272,
  closeRadius: 54,
};

export function tuneCompareLayout(v: { w: number; h: number }) {
  const { width, height, cardWidth, closeRadius } = TUNE_COMPARE;
  const x = v.w / 2;
  const y = v.h / 2;
  const offset = (cardWidth + 24) / 2;
  return {
    panel: { x, y },
    onDisplay: { x: x - offset, y: y + 56 },
    otherTune: { x: x + offset, y: y + 56 },
    close: { x: x + width / 2 - closeRadius - 18, y: y - height / 2 + closeRadius + 16 },
  };
}

/**
 * Explore's location cards (RW13, docs/rework/HOME.md#home-homescene-the-roots-hub): 150 units, one page holding every
 * location there will be (eleven), in rows of at most four.
 */
export const EXPLORE_CARD = 150;
export const EXPLORE_MAX = 11;
/** Cards to a row, and the distance from one row's centre to the next (a card, its name and a gap). */
const EXPLORE_ROW = 4;
/** Explore's own entries (Places, Favorites, Arcade, and Little surprises at lap and toddler); a page of games holds at most `EXPLORE_ROW`. */
const EXPLORE_ENTRY_MAX = 5;
const EXPLORE_PITCH = 220;

export interface ExploreLayout {
  backdrop: Backdrop;
  back: Spot;
  /** Each card's centre, in the order given. */
  cards: Spot[];
}

/**
 * Rows of up to four cards, the fuller rows on top (so the narrower last row is the one that comes down beside the
 * guide corner), Back top-left, clear of the guide and link corners. One row sits across the middle, as it always has.
 */
export function exploreLayout(v: { w: number; h: number }, n: number): ExploreLayout {
  if (n < 1 || n > EXPLORE_MAX) throw new Error(`Explore holds one to ${EXPLORE_MAX} locations, not ${n}`);
  const gap = 80;
  const step = EXPLORE_CARD + gap;
  // Four to a row where they fit, three on the 768-unit upright area (chunk 31).
  const perRow = Math.min(EXPLORE_ROW, Math.max(1, Math.floor((v.w - 2 * 40 + gap) / step)));
  const rows = Math.ceil(n / perRow);
  const y0 =
    rows === 1
      ? Math.round(v.h * 0.45)
      : Math.max(200, Math.round(v.h * 0.42 - ((rows - 1) * EXPLORE_PITCH) / 2));
  const cards: Spot[] = [];
  for (let r = 0, left = n; r < rows; r++) {
    const inRow = Math.ceil(left / (rows - r));
    const x0 = v.w / 2 - ((inRow - 1) * step) / 2;
    for (let i = 0; i < inRow; i++) cards.push({ x: Math.round(x0 + i * step), y: y0 + r * EXPLORE_PITCH });
    left -= inRow;
  }
  return { backdrop: backdropFit(v), back: { x: BACK.x, y: BACK.y }, cards };
}

/** The 120-unit page arrows under a page of game cards (RW08). */
export const PAGE_ARROW_RADIUS = 60;

export interface ExploreGridLayout {
  backdrop: Backdrop;
  back: Spot;
  home: Spot;
  /** Each card's centre, in reading order. */
  cards: Spot[];
  /** The previous and next arrows, under the cards (drawn only when they have somewhere to go). */
  prev: Spot;
  next: Spot;
  /** The last place's postcard above the cards (RW14 slice 8), or null when there is none. */
  postcard: Spot | null;
}

/** The last place's postcard on Explore (RW14 slice 8): a picture larger than a card, its name on a pill under it. */
export const EXPLORE_POSTCARD = { w: 320, h: 200 };

/**
 * Explore's entries, a page of up to four games (RW08 slice 1,
 * docs/rework/RW08-CUTOVER.md#slice-1-explores-four-entries): 150-unit cards with their names under them, in one row
 * when the view is wider than tall and two by two when it is taller; Back and Home top left as in creature play, and
 * the page arrows centred under the cards, clear of the guide corner.
 */
export function exploreGridLayout(
  v: { w: number; h: number },
  n: number,
  postcard = false,
): ExploreGridLayout {
  if (n < 1 || n > EXPLORE_ENTRY_MAX)
    throw new Error(`An Explore page holds one to ${EXPLORE_ENTRY_MAX} cards, not ${n}`);
  const step = EXPLORE_CARD + 80;
  // Explore's five entries take two rows (three over two) even when the view is wide: five in a row would not fit 1024.
  const perRow = v.h > v.w && n > 2 ? 2 : n > EXPLORE_ROW ? Math.ceil(n / 2) : n;
  const rows = Math.ceil(n / perRow);
  let y0 = rows === 1 ? Math.round(v.h * 0.42) : Math.round(v.h * 0.4 - ((rows - 1) * EXPLORE_PITCH) / 2);
  // The postcard stands just above where the cards would be; where that is too high it keeps to the top (below Back and
  // Home where it would reach across them), and the cards come down under its name.
  let card: Spot | null = null;
  if (postcard) {
    const { w, h } = EXPLORE_POSTCARD;
    const above = h + 50 + 20 + EXPLORE_CARD / 2;
    const highest =
      v.w / 2 - w / 2 < HOME_BUTTON.x + CORNER_RADIUS + 20 ? HOME_BUTTON.y + CORNER_RADIUS + 10 : 40;
    const top = Math.max(highest, y0 - above);
    card = { x: Math.round(v.w / 2), y: top + h / 2 };
    y0 = top + above;
  }
  const cards: Spot[] = [];
  for (let r = 0, left = n; r < rows; r++) {
    const inRow = Math.min(perRow, left);
    const x0 = v.w / 2 - ((inRow - 1) * step) / 2;
    for (let i = 0; i < inRow; i++) cards.push({ x: Math.round(x0 + i * step), y: y0 + r * EXPLORE_PITCH });
    left -= inRow;
  }
  // Under the last row's names, a card's width apart either side of the middle.
  const arrowY = y0 + (rows - 1) * EXPLORE_PITCH + EXPLORE_CARD / 2 + 50 + 30 + PAGE_ARROW_RADIUS;
  return {
    backdrop: backdropFit(v),
    back: { x: BACK.x, y: BACK.y },
    home: { ...HOME_BUTTON },
    cards,
    prev: { x: Math.round(v.w / 2 - 160), y: arrowY },
    next: { x: Math.round(v.w / 2 + 160), y: arrowY },
    postcard: card,
  };
}

/**
 * Welcome a New Friend's page (RW07, docs/rework/WELCOME-BUILD.md#routes-and-scenes): Back and Home top left, the
 * newcomer in its basket on the left (above the guide corner), and the step cards in a row, each with room for its green
 * Play arrow below it. Cards are 150 units, the arrow 120, the basket's touch 200 across.
 */
export const PROJECT_CARD = 150;
export const PROJECT_PLAY_RADIUS = 60;
export const NEWCOMER_REACH = 100;

export interface ProjectLayout {
  backdrop: Backdrop;
  back: Spot;
  home: Spot;
  /** The basket's centre; the newcomer peeks out of it. */
  basket: Spot;
  cards: Spot[];
  /** Each card's Play arrow, under it. */
  plays: Spot[];
}

export function projectLayout(v: { w: number; h: number }, n: number): ProjectLayout {
  const backdrop = backdropFit(v);
  // As low as the guide corner allows, towards the grass.
  const basket = {
    x: Math.round(Math.max(GUIDE_CORNER.w + 20, v.w * 0.24)),
    y: Math.round(Math.min(v.h - GUIDE_CORNER.h - NEWCOMER_REACH - 20, backdrop.floorTop - 70)),
  };
  const step = PROJECT_CARD + 70;
  const left = basket.x + NEWCOMER_REACH + 40 + PROJECT_CARD / 2;
  const span = (n - 1) * step;
  const y = Math.round(Math.max(BACK.y + BACK.r + 40 + PROJECT_CARD / 2, v.h * 0.36));
  // The upright area (768 wide) centres the cards across the page; the basket stands lower, under their Play arrows.
  const cx =
    v.w < NARROW
      ? v.w / 2
      : Math.max(left + span / 2, Math.min(v.w * 0.62, v.w - 40 - PROJECT_CARD / 2 - span / 2));
  const cards = Array.from({ length: n }, (_, i) => ({ x: Math.round(cx - span / 2 + i * step), y }));
  const plays = cards.map((c) => ({ x: c.x, y: c.y + PROJECT_CARD / 2 + 30 + PROJECT_PLAY_RADIUS }));
  return { backdrop, back: { x: BACK.x, y: BACK.y }, home: HOME_BUTTON, basket, cards, plays };
}

/**
 * The ending of Welcome a New Friend (RW07 slice 3, docs/rework/WELCOME-BUILD.md#the-ending-slice-3), on the page's
 * layout: the newcomer's basket where it was, her picture hanging over it and the plates on the grass beside it, the
 * companion who leads the newcomer in standing on the grass to its right, the newcomer's three names as 200 × 120 buttons
 * where the cards were, and the green arrow under the middle name.
 */
export const NAME_BUTTON = { w: 200, h: 120 };
/** The picture over the basket, as a scale of the 260 × 200 board, and the plates' box beside it. */
export const ENDING_PICTURE = 0.6;
export const ENDING_PLATES = { w: 150, h: 130 };

export interface EndingLayout extends ProjectLayout {
  names: Spot[];
  arrow: Spot;
  picture: Spot;
  plates: Spot;
  /** The companion's feet and scale. */
  companion: Spot & { scale: number };
}

export function endingLayout(v: { w: number; h: number }): EndingLayout {
  const l = projectLayout(v, 3);
  const pitch = NAME_BUTTON.w + 20;
  const names = l.cards.map((c, i) => ({ x: l.cards[1].x + (i - 1) * pitch, y: c.y }));
  const arrow = { ...l.plays[1] };
  const picture = { x: l.basket.x, y: l.basket.y - 70 - (200 * ENDING_PICTURE) / 2 - 10 };
  const plates = {
    x: l.basket.x + NEWCOMER_REACH + ENDING_PLATES.w / 2 + 10,
    y: Math.round(l.basket.y + 60),
  };
  const companion = {
    x: Math.round(Math.max(plates.x + ENDING_PLATES.w / 2 + 120, names[0].x)),
    y: Math.round(v.h - 40),
    scale: 0.8,
  };
  return { ...l, names, arrow, picture, plates, companion };
}

/** A thing standing in Home's yard: its foot on the grass and its scale (`src/art/home/yard.ts`). */
export interface YardSpot {
  x: number;
  y: number;
  scale: number;
}

/**
 * Home as a yard to tap around (the developer, 2026-11-28: "you should just be able to click things and things should
 * happen", like a point-and-click adventure). Each way out is a thing in the picture: the treehouse door (creature
 * play), a notice board of six cards (Today's six), an arcade cabinet (every game), a signpost on the path (out to the
 * island) and a picnic blanket (family play); Welcome a New Friend's basket while that project is open. A bush and a
 * patch of flowers only do something. Two layouts: the upright 768-wide area of a phone held upright, and the wide one.
 * Only Who's playing (top left) and the grown-ups' gear (top right) stay buttons.
 */
export interface YardLayout {
  backdrop: Backdrop;
  who: Spot;
  /** The folded island map beside Players (`YARD_MAP`). */
  map: Spot;
  stage: Spot & { scale: number };
  treehouse: YardSpot;
  board: YardSpot;
  arcade: YardSpot;
  /**
   * "Next door" (2026-11-29): the paths out to the places either side of Home, a sign in each bottom corner pointing
   * off the screen. Each spot is the middle of the sign's foot box (`YARD_SIZE.path`), not its post.
   */
  pathLeft: YardSpot;
  pathRight: YardSpot;
  /** Family play is grown-up couch play: no blanket for lap and toddler, whose ball takes its corner. */
  blanket: YardSpot | null;
  basket: YardSpot | null;
  /** Pick for me's kite (D7a), in the sky for every band; its foot is the string's end. */
  kite: YardSpot;
  /** Lantern Lodge on the hill, for the bands that earn shells (`earnsShells`, grown-ups): placed always, drawn only for them. */
  lodge: YardSpot;
  bush: YardSpot;
  flowers: YardSpot;
  /** The upright area's own sun (the backdrop's stands off to the right, out of an upright phone's view). */
  sun: YardSpot | null;
  ball: Spot | null;
  floor: Floor;
}

/** The folded island map's button in the yard: beside Players, its name pill clear of Players' ("Next door", 2026-11-30). */
export const YARD_MAP = { x: BACK.x + HOME_NAME_W.who + 12, y: BACK.y };

/** Roughly how big each yard thing is at scale 1, its foot at the bottom centre (for clearance tests and hit boxes). */
export const YARD_SIZE = {
  /** The house and its trunk, not the whole canopy, so the bush and the cabinet beside it keep their own taps. */
  treehouse: { w: 400, h: 640 },
  board: { w: 210, h: 250 },
  arcade: { w: 130, h: 230 },
  /** A path sign (`PathSign`): its post, arm and the picture on top. */
  path: { w: pathExtent(1).w, h: -pathExtent(1).y },
  blanket: { w: 220, h: 100 },
  basket: { w: 140, h: 120 },
  kite: { w: 150, h: 240 },
  lodge: { w: 190, h: 150 },
  bush: { w: 180, h: 110 },
  flowers: { w: 130, h: 120 },
} as const;

export function yardLayout(v: { w: number; h: number }, young: boolean, project = false): YardLayout {
  const backdrop = backdropFit(v);
  const g = backdrop.floorTop;
  const upright = v.w < NARROW;
  const ballSpot = (stage: Spot) => ({ x: stage.x + 230, y: v.h - 80 });
  if (upright) {
    // 768 wide: the treehouse on the left hill, the cabinet and board up on the grass's back edge, the signpost by the
    // path's end on the right, the blanket in front of the board; her friend in the middle, right of the guide corner.
    // A tall phone (the area runs to about 1,660 units) scales the backdrop up, so the yard's things grow with it.
    const k = Math.min(1.35, backdrop.scale);
    // Her friend stands a little smaller here than on a wide screen, so the grass in front keeps room for the basket,
    // the flowers and every name pill (the yard's phone pass, 2026-11-28).
    // A short phone (the grass under about 420 units) stands her smaller still, and the blanket and signpost step in.
    const short = v.h - g < 420;
    const stage = { x: short ? 400 : 410, y: v.h - 40, scale: short ? 0.85 : 1 };
    const ps = short ? 0.56 : 0.62;
    // On a short phone the ball waits in the bottom corner, clear of the signpost's name.
    const ball = young ? (short ? { x: 700, y: v.h - 70 } : ballSpot(stage)) : null;
    return {
      backdrop,
      who: { x: BACK.x, y: BACK.y },
      map: YARD_MAP,
      stage,
      treehouse: { x: 170, y: Math.round(g + 70 * k), scale: 0.62 * k },
      board: { x: 630, y: Math.round(g + 10 * k), scale: 0.85 * k },
      arcade: { x: 425, y: Math.round(g - 25 * k), scale: 0.85 * k },
      // The youngest have no blanket: the signpost stands in its place, and the ball has the bottom right.
      // The paths leave from the bottom corners, each arm's point just in from its edge.
      pathLeft: { x: Math.round((YARD_SIZE.path.w / 2) * ps) + 4, y: v.h - 46, scale: ps },
      pathRight: { x: 768 - Math.round((YARD_SIZE.path.w / 2) * ps) - 4, y: v.h - 46, scale: ps },
      // On a short upright screen (a tablet held upright) the grass is shallow: the blanket steps left of the signpost.
      blanket: young
        ? null
        : {
            x: k < 1.2 ? 540 : short ? 590 : 610,
            y: Math.round(g + (short ? 95 : 105) * k),
            scale: 0.85 * k,
          },
      // Beside the treehouse's foot: the bottom corners are the paths out.
      basket:
        project && !young
          ? { x: 322, y: Math.round(Math.min(g + 72 * k, stage.y - 270 * stage.scale - 72)), scale: 0.85 }
          : null,
      // High enough that its name pill stays over the sky, clear of the treehouse's canopy.
      kite: { x: 360, y: Math.round(Math.max(330, g - 560 * k)), scale: 0.9 * k },
      bush: { x: 40, y: Math.round(g + 215 * k), scale: 0.7 * k },
      // With the basket out, the flowers step down beside her friend.
      flowers:
        project && !young
          ? { x: 225, y: Math.round(g + 200 * k), scale: 0.6 }
          : { x: 300, y: Math.round(g + 110 * k), scale: 0.7 },
      lodge: { x: 640, y: Math.round(g - 270 * k), scale: 0.75 * k },
      sun: { x: 600, y: Math.round(Math.max(260, g - 520 * k)), scale: k },
      ball,
      floor: { x0: GUIDE_CORNER.w + BALL_RADIUS, x1: v.w - 200, y0: v.h - 160, y1: v.h - BALL_RADIUS - 20 },
    };
  }
  // Wide: left to right along the back of the grass, treehouse, board, cabinet, then the signpost at the right edge.
  const s = Math.min(1, Math.max(0.8, (v.h - g) / 260));
  const stage = {
    x: Math.round(Math.max(v.w * 0.33, GUIDE_CORNER.w + 150 * 1.2 + 10)),
    y: v.h - 60,
    scale: 1.2,
  };
  const ball = young ? ballSpot(stage) : null;
  return {
    backdrop,
    who: { x: BACK.x, y: BACK.y },
    map: YARD_MAP,
    stage,
    treehouse: { x: Math.round(Math.max(250, v.w * 0.17)), y: g + 50, scale: 0.6 },
    board: { x: Math.round(v.w * 0.5), y: g + 10, scale: 0.9 * s },
    arcade: { x: Math.round(v.w * 0.63), y: g + 15, scale: 0.95 * s },
    pathLeft: { x: Math.round((YARD_SIZE.path.w / 2) * 0.68) + 4, y: v.h - 46, scale: 0.68 },
    pathRight: { x: Math.round(v.w - (YARD_SIZE.path.w / 2) * 0.68) - 4, y: v.h - 46, scale: 0.68 },
    blanket: young ? null : { x: Math.round(v.w * 0.58), y: v.h - 60, scale: s },
    basket: project && !young ? { x: Math.round(v.w * 0.72), y: g + 30, scale: 0.9 * s } : null,
    // Up in the sky between the treehouse and the board, over her friend's head.
    kite: { x: Math.round(v.w * 0.38), y: Math.round(g - 230), scale: 0.8 * s },
    bush: { x: Math.round(v.w * 0.42), y: g + 5, scale: 0.8 },
    flowers: { x: Math.round(v.w * 0.77), y: v.h - 25, scale: 0.8 },
    sun: null,
    lodge: { x: Math.round(v.w * 0.8), y: g - 110, scale: 0.8 * s },
    ball,
    floor: {
      x0: GUIDE_CORNER.w + BALL_RADIUS,
      x1: Math.round(v.w * 0.55) - BALL_RADIUS,
      y0: Math.max(g + 40, v.h - 220),
      y1: v.h - BALL_RADIUS - 20,
    },
  };
}
