import type { Rng } from '../../engine/random';
import { hinted, missEvery, type Tally } from '../../progress/coach';
import type { BandLevels } from '../../progress/difficulty';
import { FAMILIES, familyOf, rhymes } from '../rhyme-time/logic';

/**
 * Rhyme Rally: a little band waits while she finishes a two-verse song. Each verse is a couplet whose second line ends
 * in a blank; she taps picture cards to hear each ending in the line (free), then taps Play. An ending that rhymes gets
 * the band's phrase and the couplet sung; one that does not gets a boing and a spoken hint. A drum pad adds her own
 * beat at any time and never judges. The fifth word and arcade playtest prototype (docs/IDEAS.md#word-and-arcade-hybrids,
 * READY "Word and arcade playtest builds"): does she replay to hear a different rhyme she found?
 */

export const LEVELS: BandLevels = { school: { min: 1, max: 3 }, grownup: { min: 4, max: 4 } };

export interface Plan {
  level: number;
  /** Picture cards for the second line's ending. */
  cards: number;
  /** The first line offers two endings to choose from (level 3). */
  chooseLead: boolean;
  /** The blank takes a whole second line, chosen for its rhyme and its beats (the grown-up rung). */
  lines: boolean;
  name: string;
}

export const PLANS: readonly Plan[] = [
  {
    level: 1,
    cards: 3,
    chooseLead: false,
    lines: false,
    name: 'Finish the song: one of three pictures rhymes',
  },
  {
    level: 2,
    cards: 4,
    chooseLead: false,
    lines: false,
    name: 'Two of four pictures rhyme, and one starts like the line ends',
  },
  {
    level: 3,
    cards: 3,
    chooseLead: true,
    lines: false,
    name: 'Your verse: choose how the first line ends, then find its rhyme',
  },
  {
    level: 4,
    cards: 3,
    chooseLead: false,
    lines: true,
    name: 'Choose a whole second line that rhymes and keeps the beat',
  },
];

export const planFor = (level: number) => PLANS[Math.max(0, Math.min(PLANS.length - 1, level - 1))];
export const describeLevel = (level: number) => planFor(level).name;

/** Verses in a song. */
export const VERSES = 2;

/** Families with three pictured words, so a blank always has two rhymes besides the line's own ending. */
export const SONG_FAMILIES = ['at', 'og', 'ee', 'ar', 'ear', 'ug', 'ock', 'ail'] as const;
export const SONG_WORDS: readonly string[] = SONG_FAMILIES.flatMap((f) => FAMILIES[f]);

/** A first line for each word it can end on: the words before the ending. */
export const LEADS: Record<string, string> = {
  hat: 'I put on my funny',
  cat: 'Out on the step I met a',
  bat: 'Up in the dark there flew a',
  dog: 'I took a walk out with my',
  frog: 'Down by the pond there sat a',
  log: 'I sat down on a mossy',
  bee: 'Up in the flowers buzzed a',
  tree: 'I climbed up high into a',
  key: 'I opened up the door with my',
  star: 'Up in the night I saw a',
  car: 'We drove to town inside a',
  jar: 'I filled a great big glass',
  bear: 'Into the woods there walked a',
  pear: 'For lunch I had a juicy',
  chair: 'I sat down on a comfy',
  bug: 'Under a leaf I found a',
  mug: 'I drank my milk out of a',
  rug: 'I danced around upon the',
  sock: 'I lost my stripy',
  rock: 'I sat upon a sunny',
  clock: 'Tick, tock, I heard the',
  snail: 'Along the path there crept a',
  pail: 'I filled my little sandy',
  whale: 'Out in the sea there swam a',
};

/** First lines that fit any ending, for the level where she chooses it. */
export const OPEN_LEADS: readonly string[] = [
  'Out in the yard I saw a',
  'This morning I drew a',
  'At the park I spotted a',
  'In my dream I met a',
];

/** Second lines, the words before the blank: any picture can end them, which is what makes a silly song fun. */
export const STEMS: readonly string[] = [
  'and then along came a',
  'and right beside me was a',
  'I waved hello to a',
  'and in my bag I found a',
  'and close behind me was a',
  'and then I hugged a',
];

/**
 * The first sound of the words that share one with another family's word (cat and car; bat and bee), for level 2's
 * card that starts like the line ends but does not rhyme. Words left out start with a sound no other family shares.
 */
export const ONSET: Record<string, string> = {
  cat: 'k',
  car: 'k',
  key: 'k',
  bat: 'b',
  bee: 'b',
  bear: 'b',
  bug: 'b',
  pear: 'p',
  pail: 'p',
  rug: 'r',
  rock: 'r',
};

// ---- the grown-up rung: whole lines ----

/**
 * A couplet for the grown-up rung, written with its syllables apart (spaces and hyphens), so its beats are counted
 * rather than declared. The first line has eight beats; `good` rhymes and keeps them; `off` rhymes but has at least four
 * beats more or fewer; `decoy` keeps the beats but does not rhyme (`look`: its ending is spelled like a rhyme).
 * Words whose syllable count varies by speaker (every, quiet, hours, fire) and accent-dependent rhymes are left out.
 */
export interface Couplet {
  lead: string;
  good: string;
  off: string;
  decoy: string;
  look?: boolean;
}

export const COUPLETS: readonly Couplet[] = [
  {
    lead: 'The ket-tle whis-tled on the stove',
    good: 'and filled the house with smells of clove',
    off: 'and smelled of clove',
    decoy: 'as warm as an-y win-ter glove',
    look: true,
  },
  {
    lead: 'I wan-dered down the road a-lone',
    good: 'and found a smooth and speck-led stone',
    off: 'and found a stone',
    decoy: 'un-til the sun-ny day was done',
    look: true,
  },
  {
    lead: 'We drove to town in-side a car',
    good: 'and stopped to buy a hon-ey jar',
    off: 'and then we stopped and bought a great big hon-ey jar',
    decoy: 'and waved to friends a-long the way',
  },
  {
    lead: 'The snow came drift-ing through the night',
    good: 'and turned the sleep-ing gar-den white',
    off: 'and all was white',
    decoy: 'and lay there soft-ly, cold and deep',
  },
  {
    lead: 'My grand-ma baked a loaf of bread',
    good: 'and spread it thick with jam in-stead',
    off: 'and spread it thick with sweet and stick-y jam in-stead',
    decoy: 'and called us in from out of doors',
  },
  {
    lead: 'The cat curled up up-on the mat',
    good: 'and purred and dreamed and grew quite fat',
    off: 'and dreamed of all the fish she ev-er chased, and that was that',
    decoy: "and did-n't care for who or what",
    look: true,
  },
  {
    lead: 'A lit-tle boat went out to sea',
    good: 'and brought a fish back home for tea',
    off: 'and home for tea',
    decoy: 'and sailed be-yond the rock-y shore',
  },
  {
    lead: 'The wind blew hard a-cross the plain',
    good: 'and brought the clouds and then the rain',
    off: 'and brought the dark grey clouds and then the cold and heav-y rain',
    decoy: 'and shook the branch-es of the trees',
  },
];

/** How each line ending sounds at its end: two endings rhyme when their sounds match, however they are spelled. */
export const SOUNDS: Record<string, string> = {
  stove: 'ohv',
  clove: 'ohv',
  glove: 'uhv',
  alone: 'ohn',
  stone: 'ohn',
  done: 'uhn',
  car: 'ar',
  jar: 'ar',
  way: 'ay',
  night: 'ite',
  white: 'ite',
  deep: 'eep',
  bread: 'ed',
  instead: 'ed',
  doors: 'orz',
  mat: 'at',
  fat: 'at',
  that: 'at',
  what: 'ut',
  sea: 'ee',
  tea: 'ee',
  shore: 'or',
  plain: 'ayn',
  rain: 'ayn',
  trees: 'eez',
};

/** A line as it is read and sung: the syllable marks taken out. */
export const plain = (line: string) => line.replace(/-/g, '');
/** A line's beats: one per syllable. */
export const beatsOf = (line: string) => line.split(/[\s-]+/).filter(Boolean).length;
/** A line's last word, lower case and without punctuation. */
export const endOf = (line: string) =>
  plain(line)
    .toLowerCase()
    .replace(/[^a-z' ]/g, '')
    .trim()
    .split(/\s+/)
    .pop()!;

/** Why a second line does or does not fit the first: its rhyme and its beats. */
export function lineFit(lead: string, line: string) {
  const rhyme = SOUNDS[endOf(lead)] === SOUNDS[endOf(line)];
  const beats = beatsOf(line),
    target = beatsOf(lead);
  return { rhyme, beats, target, fits: rhyme && beats === target };
}

export interface Verse {
  /** The first line, without its ending. */
  lead: string;
  /** The first line's ending: one word, or two to choose from (level 3). */
  leadEnds: string[];
  /** The second line, without its ending. */
  stem: string;
  /** Picture cards for the blank, in screen order (whole lines, with their syllable marks, on the grown-up rung). */
  cards: string[];
  /** The grown-up rung: `lead` is the whole first line (with its ending), and each card is a whole second line. */
  lines?: boolean;
}

const others = (word: string) => FAMILIES[familyOf(word)].filter((w) => w !== word);
const take = <T>(rng: Rng, items: readonly T[], n: number) => rng.shuffle([...items]).slice(0, n);

/** A seeded song: two verses on different families, with different second lines. */
export function makeSong(level: number, rng: Rng): Verse[] {
  const plan = planFor(level);
  if (plan.lines)
    return take(rng, COUPLETS, VERSES).map((c) => ({
      lead: c.lead,
      leadEnds: [endOf(c.lead)],
      stem: '',
      cards: rng.shuffle([c.good, c.off, c.decoy]),
      lines: true,
    }));
  const families = take(rng, SONG_FAMILIES, plan.chooseLead ? 4 : 2);
  const stems = take(rng, STEMS, VERSES);
  const leads = take(rng, OPEN_LEADS, VERSES);
  return stems.map((stem, v) => {
    if (plan.chooseLead) {
      // Two endings from two families, a rhyme for each among the cards, and a card that rhymes with neither.
      const [fa, fb] = [families[(2 * v) % families.length], families[(2 * v + 1) % families.length]];
      const a = rng.pick(FAMILIES[fa]),
        b = rng.pick(FAMILIES[fb]);
      const rest = SONG_FAMILIES.filter((f) => f !== fa && f !== fb);
      const odd = rng.pick(FAMILIES[rng.pick(rest)]);
      return {
        lead: leads[v],
        leadEnds: [a, b],
        stem,
        cards: rng.shuffle([rng.pick(others(a)), rng.pick(others(b)), odd]),
      };
    }
    const fam = families[v];
    const end = rng.pick(FAMILIES[fam]);
    const rest = SONG_FAMILIES.filter((f) => f !== fam);
    let cards: string[];
    if (plan.cards === 3) {
      const [f1, f2] = take(rng, rest, 2);
      cards = [rng.pick(others(end)), rng.pick(FAMILIES[f1]), rng.pick(FAMILIES[f2])];
    } else {
      // Both rhymes, a word that starts like the ending (or a rhyme) where one exists, and one more that does not rhyme.
      const pair = others(end);
      const sounds = [end, ...pair].map((w) => ONSET[w]).filter(Boolean);
      const alike = SONG_WORDS.filter((w) => familyOf(w) !== fam && sounds.includes(ONSET[w]));
      const decoy = alike.length ? rng.pick(alike) : rng.pick(FAMILIES[rng.pick(rest)]);
      const last = rest.filter((f) => f !== familyOf(decoy));
      cards = [...pair, decoy, rng.pick(FAMILIES[rng.pick(last)])];
    }
    return { lead: LEADS[end], leadEnds: [end], stem, cards: rng.shuffle(cards) };
  });
}

/** The next helpful touch. */
export type Move = { lead: number } | { card: number } | { play: true } | { next: true };

export type PlayOutcome =
  | { kind: 'none' }
  /** A rhyme: the band plays and the couplet is sung. */
  | { kind: 'sung'; lead: string; end: string; first: boolean }
  /** Not a rhyme. `miss` is false once the verse is already sung (exploring is free). */
  | {
      kind: 'off';
      lead: string;
      end: string;
      miss: boolean;
      glow: boolean;
      /** Whole lines: it rhymes but has `beats` beats where the first line has `target`; or it only looks like a rhyme. */
      why?: { rhyme: boolean; look: boolean; beats: number; target: number };
    };

/** One song's state: which verse, what fills each blank, and the round's misses and hints. */
export class Song implements Tally {
  verse = 0;
  /** The first line's chosen ending (always 0 unless she chooses it). */
  lead: number | null;
  /** The card in the second line's blank. */
  card: number | null = null;
  /** The current verse has been sung with a rhyme: Next is open, and further Plays are free. */
  sung = false;
  /** Every verse sung: the round is over. */
  done = false;
  misses = 0;
  hints = 0;
  /** Endings heard in each verse's line (for the playtest question: does she try another?). */
  readonly heard: string[][] = [];
  /** Rhymes sung in each verse. */
  readonly rhymed: string[][] = [];
  /**
   * The couplet each verse was last sung with: its first-line ending and its rhyme, or on the grown-up rung the whole
   * second line (for the whole song at the end).
   */
  readonly sungAs: ([string, string] | null)[] = [];
  glowing = false;

  constructor(
    readonly level: number,
    readonly verses: readonly Verse[],
  ) {
    this.lead = this.current.leadEnds.length > 1 ? null : 0;
    for (let i = 0; i < verses.length; i++) {
      this.heard.push([]);
      this.rhymed.push([]);
      this.sungAs.push(null);
    }
  }

  get current() {
    return this.verses[this.verse];
  }
  get leadWord() {
    return this.lead === null ? null : this.current.leadEnds[this.lead];
  }
  get cardWord() {
    return this.card === null ? null : this.current.cards[this.card];
  }
  /** Both blanks are filled, so Play can sing them. */
  get ready() {
    return this.leadWord !== null && this.cardWord !== null;
  }

  /** Chooses the first line's ending (level 3). Free: either ending makes a song. */
  chooseLead(i: number): boolean {
    if (this.done || i < 0 || i >= this.current.leadEnds.length) return false;
    this.lead = i;
    this.glowing = false;
    return true;
  }

  /** Puts a card in the blank to hear it. Free. */
  chooseCard(i: number): boolean {
    if (this.done || i < 0 || i >= this.current.cards.length) return false;
    this.card = i;
    const w = this.current.cards[i];
    if (!this.heard[this.verse].includes(w)) this.heard[this.verse].push(w);
    this.glowing = false;
    return true;
  }

  /** Whether card `i` finishes the verse: it rhymes with the ending `lead` (and, a whole line, keeps the beat). */
  private fits(lead: string, i: number) {
    const v = this.current;
    return v.lines ? lineFit(v.lead, v.cards[i]).fits : rhymes(lead, v.cards[i]);
  }

  /** Play: sings the couplet when the ending rhymes; otherwise one miss, unless the verse is already sung. */
  play(): PlayOutcome {
    const lead = this.leadWord,
      card = this.cardWord;
    if (this.done || lead === null || card === null || this.card === null) return { kind: 'none' };
    const v = this.current;
    const end = v.lines ? endOf(card) : card;
    if (this.fits(lead, this.card)) {
      const first = !this.sung;
      this.sung = true;
      this.glowing = false;
      if (!this.rhymed[this.verse].includes(card)) this.rhymed[this.verse].push(card);
      this.sungAs[this.verse] = [lead, card];
      return { kind: 'sung', lead, end, first };
    }
    let why: { rhyme: boolean; look: boolean; beats: number; target: number } | undefined;
    if (v.lines) {
      const f = lineFit(v.lead, card);
      // Spelled like a rhyme (the same last two letters) but sounding different.
      why = {
        rhyme: f.rhyme,
        look: !f.rhyme && lead.slice(-2) === end.slice(-2),
        beats: f.beats,
        target: f.target,
      };
    }
    if (this.sung) return { kind: 'off', lead, end, miss: false, glow: false, why };
    const glow = missEvery(this);
    if (glow) {
      hinted(this);
      this.glowing = true;
    }
    return { kind: 'off', lead, end, miss: true, glow, why };
  }

  /** On to the next verse once this one is sung; the last one ends the song. */
  next(): boolean {
    if (!this.sung || this.done) return false;
    if (this.verse === this.verses.length - 1) {
      this.done = true;
      return true;
    }
    this.verse++;
    this.sung = false;
    this.card = null;
    this.lead = this.current.leadEnds.length > 1 ? null : 0;
    this.glowing = false;
    return true;
  }

  /** The cards that rhyme with the first line's ending (or with either choice, before she has made one). */
  rhymingCards(): number[] {
    const leads = this.lead === null ? this.current.leadEnds : [this.current.leadEnds[this.lead]];
    return this.current.cards.flatMap((_, i) => (leads.some((l) => this.fits(l, i)) ? [i] : []));
  }

  /** The next helpful touch: an ending for the first line, a rhyming card, Play, then Next. */
  nextMove(): Move | null {
    if (this.done) return null;
    if (this.sung) return { next: true };
    if (this.lead === null) return { lead: 0 };
    const good = this.rhymingCards();
    if (this.card === null || !good.includes(this.card)) return { card: good[0] };
    return { play: true };
  }

  /** Show a hint: counts one and lights the next helpful touch. */
  takeHint(): Move | null {
    const m = this.nextMove();
    if (m) {
      hinted(this);
      this.glowing = true;
    }
    return m;
  }

  /** A card that does not rhyme (a scripted play's wrong answer). */
  wrongCard(): number | null {
    if (this.lead === null) return null;
    const good = this.rhymingCards();
    const i = this.current.cards.findIndex((_, k) => !good.includes(k));
    return i < 0 ? null : i;
  }
}

/** The couplet as it is sung, with whatever is in the blanks (on the grown-up rung, `end` is the whole second line). */
export const couplet = (v: Verse, lead: string, end: string) =>
  v.lines ? `${plain(v.lead)}, ${plain(end)}.` : `${v.lead} ${lead}, ${v.stem} ${end}.`;

// ---- the band's phrase ----

/** Seconds per beat while the band plays. */
export const BEAT = 0.46;
/** Pentatonic steps the band plays for a sung verse: a short rising phrase that lands home. */
export const PHRASE = [0, 2, 4, 7, 4, 7, 9, 12] as const;
/** A drum tap this close to a beat lands on it (only for a sparkle; nothing is judged). */
export const ON_BEAT = 0.14;
/** Whether a tap at `t` seconds into the phrase lands on a beat. */
export const onBeat = (t: number) => {
  const k = Math.round(t / BEAT);
  return k >= 0 && k < PHRASE.length && Math.abs(t - k * BEAT) <= ON_BEAT;
};

// ---- layout ----

export interface Box {
  x: number;
  y: number;
  w: number;
  h: number;
}
const box = (x: number, y: number, w: number, h: number): Box => ({ x, y, w, h });

const HOME_W = 115,
  HOME_H = 210,
  GUIDE_W = 150,
  GUIDE_H = 170;

export interface RallyLayout {
  upright: boolean;
  /** The song sheet: the two lines. */
  sheet: Box;
  /** The first line's ending choices (level 3), side by side at the sheet's foot. */
  leads: Box[];
  /** The cards for the blank. */
  cards: Box[];
  drum: Box;
  play: Box;
  next: Box;
}

const CARD_MAX = 210;
const BTN = 150;

/** A row of `n` equal boxes centred in [x0, x1] at y, as large as fits up to `max`. */
function row(n: number, x0: number, x1: number, y: number, max: number, h: number, gap = 18): Box[] {
  const w = Math.min(max, (x1 - x0 - gap * (n - 1)) / n);
  const total = n * w + gap * (n - 1);
  const start = (x0 + x1) / 2 - total / 2 + w / 2;
  return Array.from({ length: n }, (_, i) => box(start + i * (w + gap), y, w, h));
}

/** Whole-line cards: as tall as this, at most. */
const LINE_MAX = 150;

/** A column of `n` equal boxes from y0 down to y1, as tall as fits up to `max`, centred in that span. */
function column(n: number, x: number, w: number, y0: number, y1: number, max: number, gap = 18): Box[] {
  const h = Math.min(max, (y1 - y0 - gap * (n - 1)) / n);
  const total = n * h + gap * (n - 1);
  const start = (y0 + y1) / 2 - total / 2 + h / 2;
  return Array.from({ length: n }, (_, i) => box(x, start + i * (h + gap), w, h));
}

/**
 * Lays the stage out from the view. Upright: the song sheet under Home, the lead choices, the cards, and the drum, Play
 * and Next along the bottom clear of the guide. Sideways: the sheet and cards to the right of Home, the buttons in a
 * column at the right edge. `stacked` (the grown-up rung's whole lines): the cards are full-width rows, one above
 * another, upright; sideways they stand in a column beside the sheet. Null when a target would not fit.
 */
export function rallyLayout(
  view: { w: number; h: number },
  cards: number,
  leads: number,
  stacked = false,
): RallyLayout | null {
  const { w, h } = view;
  const upright = h > w;
  let sheet: Box, leadBoxes: Box[], cardBoxes: Box[], drum: Box, play: Box, next: Box;
  if (stacked && upright) {
    const by = h - 24 - BTN / 2;
    [drum, play, next] = row(3, GUIDE_W + 14, w - 16, by, BTN + 40, BTN, 22);
    const sheetTop = HOME_H + 10;
    const foot = by - BTN / 2 - 30;
    // The cards take what the sheet (at least 240 tall) leaves, up to LINE_MAX each.
    const cardH = Math.min(LINE_MAX, (foot - sheetTop - 240 - 30 - 14 * (cards - 1)) / cards);
    // On a tall screen the cards rise clear of the grown-ups' caption bubble above the guide.
    const spare = foot - sheetTop - 240 - 30 - cards * cardH - 14 * (cards - 1);
    const bottom = foot - Math.max(0, Math.min(130, spare - 200));
    const cardsTop = bottom - cards * cardH - 14 * (cards - 1);
    cardBoxes = column(cards, w / 2, w - 32, cardsTop, bottom, cardH, 14);
    const sheetBottom = cardsTop - 30;
    sheet = box(w / 2, (sheetTop + sheetBottom) / 2, w - 32, sheetBottom - sheetTop);
    leadBoxes = [];
  } else if (stacked) {
    const bx = w - 24 - BTN / 2;
    [next, play, drum] = [0, 1, 2].map((i) => box(bx, h - 24 - BTN / 2 - i * (BTN + 22), BTN, BTN));
    const x0 = GUIDE_W + 20,
      x1 = bx - BTN / 2 - 26;
    // The sheet on the left, clear of Home and the guide, the lines in a column on the right.
    const mid = x0 + (x1 - x0) * 0.36;
    sheet = box((x0 + mid) / 2, h / 2, mid - x0, h - 32);
    const cx0 = mid + 20;
    cardBoxes = column(cards, (cx0 + x1) / 2, x1 - cx0, 16, h - 16, LINE_MAX);
    leadBoxes = [];
  } else if (upright) {
    const by = h - 24 - BTN / 2;
    [drum, play, next] = row(3, GUIDE_W + 14, w - 16, by, BTN + 40, BTN, 22);
    const cardH = Math.min(CARD_MAX + 30, (h - HOME_H - 24 - BTN - 60) / 3);
    const cy = by - BTN / 2 - 40 - cardH / 2;
    cardBoxes = row(cards, 16, w - 16, cy, CARD_MAX, cardH);
    const leadH = Math.min(170, cardH * 0.8);
    const sheetTop = HOME_H + 10;
    const sheetBottom = cy - cardH / 2 - 30;
    sheet = box(w / 2, (sheetTop + sheetBottom) / 2, w - 32, sheetBottom - sheetTop);
    leadBoxes = leads > 1 ? row(leads, 60, w - 60, sheetBottom - 20 - leadH / 2, 200, leadH) : [];
  } else {
    const bx = w - 24 - BTN / 2;
    [next, play, drum] = [0, 1, 2].map((i) => box(bx, h - 24 - BTN / 2 - i * (BTN + 22), BTN, BTN));
    const x0 = HOME_W + 20,
      x1 = bx - BTN / 2 - 26;
    const cardH = Math.min(CARD_MAX + 30, (h - 40) * 0.36);
    const cy = h - 24 - cardH / 2;
    cardBoxes = row(cards, Math.max(x0, GUIDE_W + 14), x1, cy, CARD_MAX, cardH);
    const sheetBottom = cy - cardH / 2 - 24;
    sheet = box((x0 + x1) / 2, (16 + sheetBottom) / 2, x1 - x0, sheetBottom - 16);
    const leadH = Math.min(150, sheet.h * 0.4);
    leadBoxes = leads > 1 ? row(leads, x0 + 40, x1 - 40, sheetBottom - 16 - leadH / 2, 190, leadH) : [];
  }
  const targets = [...leadBoxes, ...cardBoxes, drum, play, next];
  if (targets.some((b) => Math.min(b.w, b.h) < 100)) return null;
  if (targets.some((b) => b.x - b.w / 2 < GUIDE_W && b.y + b.h / 2 > h - GUIDE_H)) return null;
  if (targets.some((b) => b.x - b.w / 2 < HOME_W && b.y - b.h / 2 < HOME_H)) return null;
  return { upright, sheet, leads: leadBoxes, cards: cardBoxes, drum, play, next };
}

/** A sticker's look from its seed: the picture on the song sheet. */
export const STICKER_WORDS = ['star', 'bee', 'frog', 'snail'] as const;
export const stickerWord = (seed: number) => STICKER_WORDS[Math.abs(Math.floor(seed)) % STICKER_WORDS.length];
