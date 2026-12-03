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

export const LEVELS: BandLevels = { school: { min: 1, max: 3 } };

export interface Plan {
  level: number;
  /** Picture cards for the second line's ending. */
  cards: number;
  /** The first line offers two endings to choose from (level 3). */
  chooseLead: boolean;
  name: string;
}

export const PLANS: readonly Plan[] = [
  { level: 1, cards: 3, chooseLead: false, name: 'Finish the song: one of three pictures rhymes' },
  {
    level: 2,
    cards: 4,
    chooseLead: false,
    name: 'Two of four pictures rhyme, and one starts like the line ends',
  },
  {
    level: 3,
    cards: 3,
    chooseLead: true,
    name: 'Your verse: choose how the first line ends, then find its rhyme',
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

export interface Verse {
  /** The first line, without its ending. */
  lead: string;
  /** The first line's ending: one word, or two to choose from (level 3). */
  leadEnds: string[];
  /** The second line, without its ending. */
  stem: string;
  /** Picture cards for the blank, in screen order. */
  cards: string[];
}

const others = (word: string) => FAMILIES[familyOf(word)].filter((w) => w !== word);
const take = <T>(rng: Rng, items: readonly T[], n: number) => rng.shuffle([...items]).slice(0, n);

/** A seeded song: two verses on different families, with different second lines. */
export function makeSong(level: number, rng: Rng): Verse[] {
  const plan = planFor(level);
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
  | { kind: 'off'; lead: string; end: string; miss: boolean; glow: boolean };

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
  /** The couplet each verse was last sung with: its first-line ending and its rhyme (for the whole song at the end). */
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

  /** Play: sings the couplet when the ending rhymes; otherwise one miss, unless the verse is already sung. */
  play(): PlayOutcome {
    const lead = this.leadWord,
      end = this.cardWord;
    if (this.done || lead === null || end === null) return { kind: 'none' };
    if (rhymes(lead, end)) {
      const first = !this.sung;
      this.sung = true;
      this.glowing = false;
      if (!this.rhymed[this.verse].includes(end)) this.rhymed[this.verse].push(end);
      this.sungAs[this.verse] = [lead, end];
      return { kind: 'sung', lead, end, first };
    }
    if (this.sung) return { kind: 'off', lead, end, miss: false, glow: false };
    const glow = missEvery(this);
    if (glow) {
      hinted(this);
      this.glowing = true;
    }
    return { kind: 'off', lead, end, miss: true, glow };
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
    return this.current.cards.flatMap((c, i) => (leads.some((l) => rhymes(l, c)) ? [i] : []));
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

/** The couplet as it is sung, with whatever is in the blanks. */
export const couplet = (v: Verse, lead: string, end: string) => `${v.lead} ${lead}, ${v.stem} ${end}.`;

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

/**
 * Lays the stage out from the view. Upright: the song sheet under Home, the lead choices, the cards, and the drum, Play
 * and Next along the bottom clear of the guide. Sideways: the sheet and cards to the right of Home, the buttons in a
 * column at the right edge. Null when a target would not fit.
 */
export function rallyLayout(
  view: { w: number; h: number },
  cards: number,
  leads: number,
): RallyLayout | null {
  const { w, h } = view;
  const upright = h > w;
  let sheet: Box, leadBoxes: Box[], cardBoxes: Box[], drum: Box, play: Box, next: Box;
  if (upright) {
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
