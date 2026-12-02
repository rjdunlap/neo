import type { Rng } from '../../engine/random';
import { planFor, WHO, type WeaverPlan, type WhereId, type WhoId } from './logic';

/**
 * Story Weaver level 4, *My favorite* (WC4, docs/definitions/story-weaver-4.md): a one-page opinion for the owl. Her
 * favorite is never judged; a reason is checked only for being true of the thing she chose. Text is composed only from
 * the authored clauses below: every reason has a singular clause and a base clause, never inflected by code.
 */

export type Topic = 'place' | 'friend';
export type ThingId = WhereId | WhoId;
export type FavPart = 'favorite' | 'because' | 'also' | 'closing';
export type ClosingId = 'why' | 'come';

/** The order the tray offers empty parts in. */
const ORDER: readonly FavPart[] = ['favorite', 'because', 'also', 'closing'];

export const PLACES: readonly WhereId[] = ['pond', 'meadow', 'barn', 'woods'];
export const FRIENDS: readonly WhoId[] = ['bunny', 'duck', 'turtle', 'frog'];
export const thingsOf = (topic: Topic): readonly ThingId[] => (topic === 'place' ? PLACES : FRIENDS);
export const topicOf = (thing: ThingId): Topic =>
  (PLACES as readonly string[]).includes(thing) ? 'place' : 'friend';

/** A thing's name as a sentence subject: places take "the", friends their name. Only the woods are plural. */
export const thingName = (t: ThingId) => (topicOf(t) === 'place' ? `the ${t}` : WHO[t as WhoId]);
const capital = (s: string) => s[0].toUpperCase() + s.slice(1);
export const isPlural = (t: ThingId) => t === 'woods';

export interface ReasonSpec {
  /** After a singular subject: "the pond has lily pads". */
  one: string;
  /** After a plural subject or "Does"/"Do": "the woods have lily pads", "Does the barn have lily pads?". */
  base: string;
}

export const REASONS = {
  lilypad: { one: 'has lily pads', base: 'have lily pads' },
  fish: { one: 'has fish swimming in it', base: 'have fish swimming in them' },
  flowers: { one: 'has lots of flowers', base: 'have lots of flowers' },
  grass: { one: 'has wide, open grass to run on', base: 'have wide, open grass to run on' },
  roof: { one: 'has a roof for rainy days', base: 'have a roof for rainy days' },
  hay: { one: 'has hay to jump in', base: 'have hay to jump in' },
  trees: { one: 'has tall trees', base: 'have tall trees' },
  mushrooms: { one: 'has mushrooms to find', base: 'have mushrooms to find' },
  ears: { one: 'has long, soft ears', base: 'have long, soft ears' },
  tail: { one: 'has a fluffy tail', base: 'have a fluffy tail' },
  feathers: { one: 'has soft feathers', base: 'have soft feathers' },
  quack: { one: 'says quack', base: 'say quack' },
  shell: { one: 'carries a shell', base: 'carry a shell' },
  slow: { one: 'walks slow and steady', base: 'walk slow and steady' },
  jump: { one: 'jumps far', base: 'jump far' },
  ribbit: { one: 'says ribbit', base: 'say ribbit' },
} as const satisfies Record<string, ReasonSpec>;
export type ReasonId = keyof typeof REASONS;
export const REASON_IDS = Object.keys(REASONS) as ReasonId[];

/** Each thing's two true reasons. */
export const TRUE_OF: Record<ThingId, readonly [ReasonId, ReasonId]> = {
  pond: ['lilypad', 'fish'],
  meadow: ['flowers', 'grass'],
  barn: ['roof', 'hay'],
  woods: ['trees', 'mushrooms'],
  bunny: ['ears', 'tail'],
  duck: ['feathers', 'quack'],
  turtle: ['shell', 'slow'],
  frog: ['jump', 'ribbit'],
};

/**
 * Each thing's two untrue reasons, plainly untrue from its picture and everyday knowledge. Pairs a child could fairly
 * argue (water or flowers by the barn, hay in a meadow, trees around a pond, a duck's tail) are left out on purpose.
 */
export const UNTRUE_FOR: Record<ThingId, readonly [ReasonId, ReasonId]> = {
  pond: ['roof', 'hay'],
  meadow: ['roof', 'fish'],
  barn: ['lilypad', 'fish'],
  woods: ['lilypad', 'hay'],
  bunny: ['shell', 'feathers'],
  duck: ['shell', 'ears'],
  turtle: ['feathers', 'ears'],
  frog: ['feathers', 'tail'],
};

export const trueOf = (thing: ThingId, reason: string) =>
  (TRUE_OF[thing] as readonly string[]).includes(reason);

/** A reason's clause after the thing: singular or plural, authored. */
export const reasonClause = (thing: ThingId, r: ReasonId) =>
  isPlural(thing) ? REASONS[r].base : REASONS[r].one;

/** The owl's question about an untrue reason, made from the base clause: "Does the barn have lily pads?" */
export const owlQuestion = (thing: ThingId, r: ReasonId) =>
  `${isPlural(thing) ? 'Do' : 'Does'} ${thingName(thing)} ${REASONS[r].base}?`;

export const CLOSINGS: readonly ClosingId[] = ['why', 'come'];

export function closingText(thing: ThingId, c: ClosingId): string {
  const name = thingName(thing);
  if (c === 'why') return `That's why ${name} ${isPlural(thing) ? 'are' : 'is'} my favorite!`;
  return `Come and ${topicOf(thing) === 'place' ? 'see' : 'meet'} ${name}!`;
}

export interface FavStory {
  favorite?: ThingId;
  because?: ReasonId;
  also?: ReasonId;
  closing?: ClosingId;
}

/** One page read aloud, or empty. Page 1 names the favorite, 2 the reasons, 3 the closing. */
export function favoritePageText(s: FavStory, page: number): string {
  const t = s.favorite;
  if (!t) return '';
  const name = thingName(t);
  if (page === 1) return `My favorite ${topicOf(t)} is ${name}.`;
  if (page === 2) {
    if (!s.because) return '';
    const also = s.also ? ` ${capital(name)} also ${reasonClause(t, s.also)}.` : '';
    return `I like ${name} because ${name} ${reasonClause(t, s.because)}.${also}`;
  }
  return s.closing ? closingText(t, s.closing) : '';
}

export const favoriteText = (s: FavStory) =>
  [1, 2, 3]
    .map((p) => favoritePageText(s, p))
    .filter(Boolean)
    .join(' ');

/** What a tile's touch says: a thing's name, a reason's clause or a closing's sentence. */
export function favoriteClause(part: FavPart, id: string, fav?: ThingId): string {
  if (part === 'favorite') return thingName(id as ThingId);
  if (part === 'closing') return fav ? closingText(fav, id as ClosingId) : id;
  return fav ? reasonClause(fav, id as ReasonId) : REASONS[id as ReasonId].one;
}

export type FavPlace =
  | { kind: 'placed'; cleared: FavPart[]; answered: boolean }
  /** An untrue reason did not land: the first in a round is free, later ones count a miss (two glow the true ones). */
  | { kind: 'untrue'; free: boolean; glow: boolean }
  | { kind: 'none' };

/**
 * One level 4 round's rules, with no drawing: the tray, the truth check on reasons, the owl's question about the first
 * missing part and the accounting. The scene shows it and speaks; tests and the ghost finger drive it directly.
 */
export class FavoriteRound {
  readonly plan: WeaverPlan;
  readonly topic: Topic;
  readonly story: FavStory = {};
  active: FavPart = 'favorite';
  phase: 'build' | 'done' = 'build';
  /** The part the owl asked about, until she adds it. */
  owlAsk: FavPart | null = null;
  misses = 0;
  hints = 0;
  /** The first untrue reason of the round was free. */
  freeUsed = false;
  /** The open slot's true reasons glow (after two counted misses or the star button). */
  glowReasons = false;
  private readonly things: ThingId[];
  private readonly reasonOrder: Record<string, ReasonId[]> = {};

  constructor(level: number, rng: Rng, seed: number) {
    this.plan = planFor(level);
    this.topic = seed % 2 === 0 ? 'place' : 'friend';
    this.things = rng.shuffle([...thingsOf(this.topic)]);
    for (const t of this.things) this.reasonOrder[t] = rng.shuffle([...TRUE_OF[t], ...UNTRUE_FOR[t]]);
  }

  get level() {
    return this.plan.level;
  }

  /** All three pages are open at once, as at levels 2–3. */
  pageOpen(page: number) {
    return page >= 1 && page <= this.plan.pages;
  }

  placed(part: FavPart): string | undefined {
    return this.story[part];
  }

  tray(): string[] {
    const s = this.story;
    if (this.active === 'favorite') return [...this.things];
    if (!s.favorite) return [];
    if (this.active === 'because') return [...this.reasonOrder[s.favorite]];
    if (this.active === 'also')
      return s.because ? this.reasonOrder[s.favorite].filter((r) => r !== s.because) : [];
    return [...CLOSINGS];
  }

  /** The tiles that glow: the true reasons after help, or the owl's asked part. */
  glowing(): string[] {
    const fav = this.story.favorite;
    if (this.glowReasons && fav && (this.active === 'because' || this.active === 'also'))
      return this.tray().filter((r) => trueOf(fav, r));
    if (this.owlAsk && this.active === this.owlAsk) return this.tray();
    return [];
  }

  /** Point the tray at a part (tapping a page slot). Reasons and closings need a favorite; an also needs a reason. */
  setActive(part: FavPart): boolean {
    if (this.phase === 'done') return false;
    if (part !== 'favorite' && !this.story.favorite) part = 'favorite';
    if (part === 'also' && !this.story.because) part = 'because';
    this.active = part;
    return true;
  }

  private nextActive() {
    for (const p of ORDER) if (!this.story[p]) return void (this.active = p);
  }

  /** Place a tray tile in the active slot. A reason is checked as true of the favorite when it is placed. */
  place(id: string): FavPlace {
    const part = this.active;
    const s = this.story;
    if (this.phase === 'done' || !this.tray().includes(id)) return { kind: 'none' };
    const cleared: FavPart[] = [];
    if (part === 'favorite') {
      if (s.favorite && s.favorite !== id)
        for (const p of ['because', 'also', 'closing'] as const)
          if (s[p]) {
            cleared.push(p);
            s[p] = undefined;
          }
      s.favorite = id as ThingId;
    } else if (part === 'because' || part === 'also') {
      if (!trueOf(s.favorite!, id)) {
        if (!this.freeUsed) {
          this.freeUsed = true;
          return { kind: 'untrue', free: true, glow: false };
        }
        this.misses++;
        const glow = this.misses >= 2 && !this.glowReasons;
        if (glow) this.showHint();
        return { kind: 'untrue', free: false, glow };
      }
      s[part] = id as ReasonId;
    } else s.closing = id as ClosingId;
    const answered = this.owlAsk === part;
    if (answered) this.owlAsk = null;
    this.nextActive();
    return { kind: 'placed', cleared, answered };
  }

  /**
   * Take a placed tile back. The favorite takes its reasons and closing with it; taking back the reason while an also is
   * placed moves the also up into the reason slot, so her work is kept. Returns the parts whose tiles changed.
   */
  remove(part: FavPart): FavPart[] {
    const s = this.story;
    if (this.phase === 'done' || !s[part]) return [];
    const gone: FavPart[] = [part];
    if (part === 'favorite') {
      for (const p of ['because', 'also', 'closing'] as const) if (s[p]) gone.push(p);
      s.favorite = s.because = s.also = s.closing = undefined;
    } else if (part === 'because' && s.also) {
      s.because = s.also;
      s.also = undefined;
      gone.push('also');
      this.active = 'also';
      return gone;
    } else s[part] = undefined;
    this.active = part;
    return gone;
  }

  /** "Read it to the owl" is there once a favorite is placed. */
  canRead() {
    return this.phase === 'build' && !!this.story.favorite;
  }

  /**
   * Read the page to the owl. Returns the part the owl asks about (the reason, then the closing; never the also) or null
   * for a complete page, which ends the round. The question is never a miss and costs no hint.
   */
  read(): FavPart | null {
    if (!this.canRead()) return null;
    const s = this.story;
    const ask: FavPart | null = !s.because ? 'because' : !s.closing ? 'closing' : null;
    this.owlAsk = ask;
    if (ask) this.active = ask;
    else this.phase = 'done';
    return ask;
  }

  /** "That's my page" needs a reason: without one there is no opinion yet. */
  canDecline() {
    return this.phase === 'build' && !!this.story.because;
  }

  decline(): boolean {
    if (!this.canDecline()) return false;
    this.owlAsk = null;
    this.phase = 'done';
    return true;
  }

  /** The star button is there while a reason or also slot is open, until the true reasons glow. */
  canHint() {
    return (
      this.phase === 'build' &&
      !!this.story.favorite &&
      (this.active === 'because' || this.active === 'also') &&
      !this.glowReasons
    );
  }

  /** The true reasons glow; counted once per round. */
  showHint(): boolean {
    if (this.phase !== 'build' || this.glowReasons || !this.story.favorite) return false;
    this.glowReasons = true;
    if (this.hints === 0) this.hints = 1;
    return true;
  }
}

export type FavBotStep = { tile: string } | { slot: FavPart } | { read: true } | { mine: true };

/**
 * The ghost finger at level 4: the first favorite in the tray, then its first true reason, on even seeds its other true
 * reason as the also; read to the owl; then add the closing the owl asks for (even seeds) or say that's my page (odd).
 * It never places an untrue reason.
 */
export function favoriteBotStep(r: FavoriteRound, seed: number): FavBotStep | null {
  if (r.phase === 'done') return null;
  const s = r.story;
  const firstTrue = () => {
    const t = r.tray().find((id) => trueOf(s.favorite!, id));
    return t ? { tile: t } : null;
  };
  if (!s.favorite) return r.active === 'favorite' ? { tile: r.tray()[0] } : { slot: 'favorite' };
  if (!s.because) return r.active === 'because' ? firstTrue() : { slot: 'because' };
  if (seed % 2 === 0 && !s.also && !r.owlAsk && r.active !== 'closing')
    return r.active === 'also' ? firstTrue() : { slot: 'also' };
  if (r.owlAsk !== 'closing') return { read: true };
  if (seed % 2 === 1) return { mine: true };
  return r.active === 'closing' ? { tile: r.tray()[0] } : { slot: 'closing' };
}
