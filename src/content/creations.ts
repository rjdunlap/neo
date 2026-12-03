import { swatch, type ColorName } from '../art/palette';
import { ROW_STEPS } from '../games/song-maker/logic';

/**
 * Things she made that can hang in the pet's treehouse: one visual work and one tune. A game hands one over when a
 * round of free making ends; she chooses whether to keep it. A visual work (a Stamp Studio picture, a Rainbow
 * Fingers painting, a Pixel Pictures design, a Little Loom cloth or a Tangram Town build) shares the picture board. Keeping is the only way in, and each kind has two
 * places: the one on display and the one before it, so a replaced picture, painting or tune is one touch away.
 * Taking one down leaves the wall empty and keeps that work as the one to bring back. Nothing here is scored,
 * expires or needs her to come back.
 */

/** Append only: the first four are the sticker kinds (`stickerStamp` slices them), so reordering would change saved art. */
export const STAMP_KINDS = [
  'star',
  'flower',
  'fish',
  'cat',
  'duck',
  'whale',
  'crab',
  'starfish',
  'shell',
  'boat',
  'cow',
  'pig',
  'hen',
  'barn',
  'butterfly',
  'ladybug',
  'snail',
  'sunflower',
  'tree',
  'moon',
  'rocket',
  'planet',
  'comet',
  'ufo',
  'apple',
  'cupcake',
  'basket',
  'kite',
  'balloon',
  'ant',
  'house',
  'car',
  'bus',
  'bike',
  'lamp',
  'cloud',
] as const;
export type StampKindId = (typeof STAMP_KINDS)[number];

/** The backdrops a kept picture can remember (Stamp Studio's scenes); a picture without one is on plain paper. */
export const SCENE_IDS = ['sea', 'farm', 'garden', 'space', 'picnic', 'town'] as const;
export type SceneId = (typeof SCENE_IDS)[number];

/** Most stamps a picture holds (Stamp Studio's own limit). */
export const PICTURE_MAX = 24;
/** Enough marks to preserve a small painting while keeping backups and IndexedDB records comfortably bounded. */
export const PAINTING_MAX_MARKS = 320;
export const PAINTING_MIN_MARKS = 3;
export const PIXEL_PICTURE_MIN_SIZE = 4;
export const PIXEL_PICTURE_MAX_SIZE = 6;
export const TUNE_MIN_NOTES = 2;
export const TUNE_MAX_COLS = 8;
export const TUNE_MAX_ROWS = 5;

export interface PictureStamp {
  kind: StampKindId;
  color: ColorName;
  /** Fractions of the paper (0 to 1), so a picture draws the same on any screen. */
  x: number;
  y: number;
  size: number;
  turns: number;
  /** Printed mirrored (Stamp Studio's Butterfly paper); absent on a stamp printed the usual way. */
  flip?: true;
}

export interface StampPictureCreation {
  kind: 'picture';
  stamps: PictureStamp[];
  /** The backdrop the picture was made on, if any. */
  scene?: SceneId;
}

export interface PaintDab {
  shape: 'dab';
  /** Fractions of the paper, so the painting can be redrawn without keeping a bitmap. */
  x: number;
  y: number;
  r: number;
  color: number;
}

export interface PaintFlower {
  shape: 'flower';
  x: number;
  y: number;
  r: number;
  color: ColorName;
}

export type PaintingMark = PaintDab | PaintFlower;

/** A free Rainbow Fingers painting, redrawn from a bounded set of normalized, code-drawn marks. */
export interface PaintingCreation {
  kind: 'picture';
  aspect: number;
  marks: PaintingMark[];
}

export interface PixelPictureCell {
  x: number;
  y: number;
  color: ColorName;
}

/** The last little picture completed in Pixel Pictures, kept as at most a 6 by 6 code-drawn grid. */
export interface PixelPictureCreation {
  kind: 'picture';
  size: 4 | 5 | 6;
  pixels: PixelPictureCell[];
}

/** Version 1 indices are stable: purple dot, blue stripe, red ring, white cross. */
export const CLOTH_PALETTE = ['purple', 'blue', 'red', 'white'] as const;
/** Versioned yarn shades: the palette outlines give all three yarns >=3:1 against white warp. */
export const CLOTH_COLORS = [
  swatch.purple.line,
  swatch.blue.line,
  swatch.red.line,
  swatch.white.fill,
] as const;
export interface ClothCreation {
  kind: 'picture';
  medium: 'cloth';
  version: 1;
  cols: 6;
  rows: 8;
  cells: number[];
}

/** Tangram Town's shapes and tray colors, in the order a saved piece names them (append only). */
export const TANGRAM_SHAPES = ['square', 'roof', 'triangle', 'rectangle', 'hull', 'parallelogram'] as const;
export type TangramShapeId = (typeof TANGRAM_SHAPES)[number];
export const TANGRAM_COLORS = ['pink', 'teal', 'yellow', 'purple'] as const;
export type TangramColorName = (typeof TANGRAM_COLORS)[number];
/** A built picture has at least two shapes and at most twelve (Tangram Town's board limit). */
export const TANGRAM_MIN_PIECES = 2;
export const TANGRAM_MAX_PIECES = 12;

export interface TangramPieceItem {
  shape: TangramShapeId;
  color: TangramColorName;
  /** Fractions of the board (0 to 1), so the picture draws uniformly on the treehouse board. */
  x: number;
  y: number;
  turns: number;
  /** Mirrored left to right before turning; omitted when false. */
  flip?: true;
}

/** A picture built from shapes in Tangram Town's Build and keep (level 12). */
export interface TangramCreation {
  kind: 'picture';
  medium: 'tangram';
  version: 1;
  pieces: TangramPieceItem[];
}

/** The one picture-board slot is shared by stamped pictures, finger paintings, pixel pictures, cloth and tangrams. */
export type PictureCreation =
  StampPictureCreation | PaintingCreation | PixelPictureCreation | ClothCreation | TangramCreation;

/** A song on a loop: which beat (column) and pitch (row, 0 = top) each jelly sits on. */
export interface TuneCreation {
  kind: 'tune';
  cols: number;
  rows: number;
  notes: { col: number; row: number }[];
}

export type Creation = PictureCreation | TuneCreation;

/** One kind's two places: what is on display, and what was there before (to bring back). */
export interface Slot<T extends Creation> {
  current: T | null;
  previous: T | null;
}

export interface CreationsSave {
  picture: Slot<PictureCreation>;
  tune: Slot<TuneCreation>;
}

export const emptyCreations = (): CreationsSave => ({
  picture: { current: null, previous: null },
  tune: { current: null, previous: null },
});

const isObj = (v: unknown): v is Record<string, unknown> =>
  typeof v === 'object' && v !== null && !Array.isArray(v);
const fraction = (v: unknown) =>
  typeof v === 'number' && Number.isFinite(v) ? Math.min(1, Math.max(0, v)) : null;

function cleanStamp(raw: unknown): PictureStamp | null {
  if (!isObj(raw)) return null;
  const kind = STAMP_KINDS.find((k) => k === raw.kind);
  const color = typeof raw.color === 'string' && raw.color in swatch ? (raw.color as ColorName) : null;
  const x = fraction(raw.x);
  const y = fraction(raw.y);
  if (!kind || !color || x === null || y === null) return null;
  const size =
    typeof raw.size === 'number' && Number.isFinite(raw.size) ? Math.min(2, Math.max(0.5, raw.size)) : 1;
  const turns =
    typeof raw.turns === 'number' && Number.isFinite(raw.turns) ? ((Math.round(raw.turns) % 4) + 4) % 4 : 0;
  // Only a true `flip` is kept; anything else is a stamp printed the usual way.
  return { kind, color, x, y, size, turns, ...(raw.flip === true ? { flip: true as const } : {}) };
}

function cleanMark(raw: unknown): PaintingMark | null {
  if (!isObj(raw)) return null;
  const x = fraction(raw.x);
  const y = fraction(raw.y);
  const r =
    typeof raw.r === 'number' && Number.isFinite(raw.r) ? Math.min(0.12, Math.max(0.006, raw.r)) : null;
  if (x === null || y === null || r === null) return null;
  if (raw.shape === 'dab') {
    const color =
      typeof raw.color === 'number' && Number.isFinite(raw.color)
        ? Math.min(0xffffff, Math.max(0, Math.round(raw.color)))
        : null;
    return color === null ? null : { shape: 'dab', x, y, r, color };
  }
  if (raw.shape === 'flower') {
    const color = typeof raw.color === 'string' && raw.color in swatch ? (raw.color as ColorName) : null;
    return color ? { shape: 'flower', x, y, r, color } : null;
  }
  return null;
}

function cleanPixelPicture(raw: Record<string, unknown>): PixelPictureCreation | null {
  const size =
    typeof raw.size === 'number' &&
    Number.isInteger(raw.size) &&
    raw.size >= PIXEL_PICTURE_MIN_SIZE &&
    raw.size <= PIXEL_PICTURE_MAX_SIZE
      ? (raw.size as PixelPictureCreation['size'])
      : null;
  if (size === null || !Array.isArray(raw.pixels)) return null;
  const seen = new Set<string>();
  const pixels: PixelPictureCell[] = [];
  for (const pixel of raw.pixels) {
    if (!isObj(pixel)) continue;
    const x = typeof pixel.x === 'number' && Number.isInteger(pixel.x) ? pixel.x : NaN;
    const y = typeof pixel.y === 'number' && Number.isInteger(pixel.y) ? pixel.y : NaN;
    const color =
      typeof pixel.color === 'string' && pixel.color in swatch ? (pixel.color as ColorName) : null;
    const key = `${x}:${y}`;
    if (!(x >= 0 && x < size && y >= 0 && y < size) || !color || seen.has(key)) continue;
    seen.add(key);
    pixels.push({ x, y, color });
  }
  pixels.sort((a, b) => a.y - b.y || a.x - b.x);
  return pixels.length ? { kind: 'picture', size, pixels } : null;
}

function cleanTangramPicture(raw: Record<string, unknown>): TangramCreation | null {
  if (raw.kind !== 'picture' || raw.version !== 1 || !Array.isArray(raw.pieces)) return null;
  const pieces: TangramPieceItem[] = [];
  for (const p of raw.pieces) {
    if (!isObj(p)) continue;
    const shape = TANGRAM_SHAPES.find((s) => s === p.shape);
    const color = TANGRAM_COLORS.find((c) => c === p.color);
    const x = fraction(p.x);
    const y = fraction(p.y);
    if (!shape || !color || x === null || y === null) continue;
    const turns =
      typeof p.turns === 'number' && Number.isFinite(p.turns) ? ((Math.round(p.turns) % 4) + 4) % 4 : 0;
    pieces.push({ shape, color, x, y, turns, ...(p.flip === true ? { flip: true as const } : {}) });
  }
  const kept = pieces.slice(0, TANGRAM_MAX_PIECES);
  return kept.length >= TANGRAM_MIN_PIECES
    ? { kind: 'picture', medium: 'tangram', version: 1, pieces: kept }
    : null;
}

/** A visual work from anything: damaged marks are dropped and the rest bounded; null if too little remains. */
export function cleanPicture(raw: unknown): PictureCreation | null {
  if (!isObj(raw)) return null;
  // A malformed tagged picture (cloth or tangram) never falls through to a different picture representation.
  if ('medium' in raw || 'cells' in raw) {
    if (raw.medium === 'tangram') return cleanTangramPicture(raw);
    if (
      raw.kind !== 'picture' ||
      raw.medium !== 'cloth' ||
      raw.version !== 1 ||
      raw.cols !== 6 ||
      raw.rows !== 8 ||
      !Array.isArray(raw.cells) ||
      raw.cells.length !== 48 ||
      !Array.from(raw.cells).every((c) => Number.isInteger(c) && c >= 0 && c < CLOTH_PALETTE.length)
    )
      return null;
    return { kind: 'picture', medium: 'cloth', version: 1, cols: 6, rows: 8, cells: [...raw.cells] };
  }
  if (Array.isArray(raw.stamps)) {
    const stamps = raw.stamps
      .map(cleanStamp)
      .filter((s): s is PictureStamp => !!s)
      .slice(0, PICTURE_MAX);
    // An unknown or damaged scene is dropped; the picture itself is kept.
    const scene = SCENE_IDS.find((id) => id === raw.scene);
    return stamps.length ? { kind: 'picture', stamps, ...(scene ? { scene } : {}) } : null;
  }
  if (Array.isArray(raw.pixels)) return cleanPixelPicture(raw);
  if (!Array.isArray(raw.marks)) return null;
  const marks = raw.marks
    .map(cleanMark)
    .filter((m): m is PaintingMark => !!m)
    .slice(0, PAINTING_MAX_MARKS);
  if (marks.length < PAINTING_MIN_MARKS) return null;
  const aspect =
    typeof raw.aspect === 'number' && Number.isFinite(raw.aspect)
      ? Math.min(2, Math.max(0.5, raw.aspect))
      : 4 / 3;
  return { kind: 'picture', aspect, marks };
}

/** A tune from anything: a grid Song Maker can draw, with every note on it once; null if it is too short to be a tune. */
export function cleanTune(raw: unknown): TuneCreation | null {
  if (!isObj(raw)) return null;
  const whole = (v: unknown) => (typeof v === 'number' && Number.isInteger(v) ? v : NaN);
  const cols = whole(raw.cols);
  const rows = whole(raw.rows);
  if (
    !(cols >= 2 && cols <= TUNE_MAX_COLS) ||
    !(rows in ROW_STEPS) ||
    rows > TUNE_MAX_ROWS ||
    !Array.isArray(raw.notes)
  )
    return null;
  const seen = new Set<string>();
  const notes: { col: number; row: number }[] = [];
  for (const n of raw.notes) {
    if (!isObj(n)) continue;
    const col = whole(n.col);
    const row = whole(n.row);
    if (!(col >= 0 && col < cols && row >= 0 && row < rows) || seen.has(`${col}:${row}`)) continue;
    seen.add(`${col}:${row}`);
    notes.push({ col, row });
  }
  notes.sort((a, b) => a.col - b.col || a.row - b.row);
  return notes.length >= TUNE_MIN_NOTES ? { kind: 'tune', cols, rows, notes } : null;
}

/** Whatever a game offers, made safe to keep (null if there is nothing worth hanging). */
export function cleanCreation(raw: unknown): Creation | null {
  if (!isObj(raw)) return null;
  return raw.kind === 'picture' ? cleanPicture(raw) : raw.kind === 'tune' ? cleanTune(raw) : null;
}

function cleanSlot<T extends Creation>(raw: unknown, clean: (r: unknown) => T | null): Slot<T> {
  const r = isObj(raw) ? raw : {};
  return { current: clean(r.current), previous: clean(r.previous) };
}

/** The creations a restored or hand-edited save may keep. Never throws, never keeps more than two of a kind. */
export function cleanCreations(raw: unknown): CreationsSave {
  const r = isObj(raw) ? raw : {};
  return { picture: cleanSlot(r.picture, cleanPicture), tune: cleanSlot(r.tune, cleanTune) };
}

const same = (a: Creation | null, b: Creation | null) => JSON.stringify(a) === JSON.stringify(b);

/**
 * Hang something she made. It takes the place on display and the one it replaces becomes the one to bring back.
 * Keeping what is already on display changes nothing, so a second tap cannot push the earlier one out.
 */
export function keepCreation(save: CreationsSave, made: Creation): CreationsSave {
  const clean = cleanCreation(made);
  if (!clean) return save;
  if (clean.kind === 'picture') {
    const slot = save.picture;
    return same(slot.current, clean)
      ? save
      : { ...save, picture: { current: clean, previous: slot.current ?? slot.previous } };
  }
  const slot = save.tune;
  return same(slot.current, clean)
    ? save
    : { ...save, tune: { current: clean, previous: slot.current ?? slot.previous } };
}

/** Whether there is an earlier one to bring back. */
export const canUndo = (save: CreationsSave, kind: Creation['kind']) =>
  (kind === 'picture' ? save.picture.previous : save.tune.previous) !== null;

/** Bring the earlier one back. The one on display becomes the earlier one, so asking again puts things as they were. */
export function undoCreation(save: CreationsSave, kind: Creation['kind']): CreationsSave {
  if (!canUndo(save, kind)) return save;
  return kind === 'picture'
    ? { ...save, picture: { current: save.picture.previous, previous: save.picture.current } }
    : { ...save, tune: { current: save.tune.previous, previous: save.tune.current } };
}

/**
 * Leave this place on the wall empty. The work that was showing becomes the one to bring back, so taking it down
 * is reversible; an older backup makes room for it, as it would when a newly kept creation replaces that backup.
 */
export function takeDownCreation(save: CreationsSave, kind: Creation['kind']): CreationsSave {
  if (kind === 'picture') {
    const slot = save.picture;
    return slot.current ? { ...save, picture: { current: null, previous: slot.current } } : save;
  }
  const slot = save.tune;
  return slot.current ? { ...save, tune: { current: null, previous: slot.current } } : save;
}

/** What a tune sounds like, beat by beat: the scale steps of the jellies in each column (empty for a quiet beat). */
export function tuneBeats(tune: TuneCreation): number[][] {
  const steps = ROW_STEPS[tune.rows];
  return Array.from({ length: tune.cols }, (_, col) =>
    tune.notes.filter((n) => n.col === col).map((n) => steps[n.row]),
  );
}
