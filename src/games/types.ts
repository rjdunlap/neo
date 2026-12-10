import type { FinishedMeadows } from '../content/finished-meadows';
import type { WordKey } from '../content/words/pt-PT';
import type { LifetimeContext } from '../engine/lifetime';
import type { Container, Renderer } from 'pixi.js';
import type { Updatable } from '../app/Scene';
import type { Companion, CompanionRig } from '../creatures/companion';
import type { Creation } from '../content/creations';
import type { RegionId } from '../content/world';
import type { Particles } from '../art/particles';
import type { MusicStyle } from '../audio/music';
import type { LineVars, VoicePreset } from '../audio/voice';

/**
 * Off-screen lines by band: `all` for every band without its own entry, a band key for that band's own sentence, `null` to
 * withhold the line at that band (the grown-ups' page then skips the game). Keys name only bands the game lists (a test checks).
 */
export type OffScreenLines = { all: string } & Partial<Record<Band, string | null>>;
import type { LineId } from '../content/voice-script';
import type { Rng } from '../engine/random';
import type { Tweener } from '../engine/tween';
import type { View } from '../engine/view';
import type { Band } from '../progress/bands';
import type { LevelRange } from '../progress/difficulty';
import type { CouchControls } from '../engine/controller';

/** A point on a display object, in that object's own coordinates ((0, 0) unless given). */
export interface Spot {
  on: Container;
  x?: number;
  y?: number;
}

/**
 * What a capable child would do with one finger next, for the ghost finger on the island's how-to card.
 * Every gesture is sent to the first spot's object (or the intent's `receiver`), the one whose `onTap` or `draggable`
 * handlers a real finger would reach, so the game only has to say which object and where.
 */
export type TouchIntent =
  /** Touch down on the spot and lift. */
  (
    | { tap: Spot }
    /** Pick the object up at the spot and carry it so that it lands on `to`; it rides `lift` units above the finger (40, like `draggable`). */
    | { drag: Spot; to: Spot; lift?: number }
    /** Put the finger down at the spot and keep it down while it follows `via`, in order (tracing, steering). */
    | { trace: Spot; via: Spot[] }
  ) & {
    /** Send the touch to this object instead of the first spot's, for a layer that takes touches anywhere (a steering ground) while the finger points at something that moves. */
    receiver?: Container;
    /** Seconds to rest after this gesture before the game is asked again (0.55 by default; shorter when the next touch belongs with this one, such as the first card of a pair). */
    pause?: number;
    /**
     * Press only when this returns true: the hand travels to the first spot and waits over it (for up to six seconds, then gives
     * the touch up) for a touch that has to land at a moment, such as a flipper meeting a ball. Checked every frame; it can
     * return 'cancel' to give the touch up at once because the moment has gone.
     */
    when?: () => boolean | 'cancel';
  };

/** The object that stands for a game in the hub. Its feet sit on (0, 0). */
export type HubIcon = Container & Updatable;

/**
 * Grown-up-facing help for a touch game, written in `src/content/howto.ts` and shown on a card: by itself
 * every time the game opens (the shell's intro, with Play), and during a round from the hold-to-open "?"
 * in the game shell. The round itself still gives its short, spoken instruction
 * through `ctx.instruct`; this fills in gestures, finish controls and rules that a direct entry into a
 * later level cannot assume were learned earlier.
 */
/** A line of a how-to card that holds for some levels only. `from` and `to` are inclusive; leave either off for "and up" or "and down". */
export interface LevelLine {
  text: string;
  from?: number;
  to?: number;
}

export interface GameHowTo {
  /** What the player is trying to make happen, true at every level. */
  goal: string;
  /**
   * One to four concrete touch actions, in the order a player normally uses them. A plain string holds at every level; a
   * `LevelLine` only at the levels it names, so the card for a level says what to do at that level and nothing about the others.
   */
  steps: readonly (string | LevelLine)[];
  /** How this round ends, including an explicit finish/check control for open-ended play. A list gives the first line that holds at the level. */
  finish: string | readonly LevelLine[];
  /** An unusual rule worth knowing, such as a prediction not counting as a mistake. A list gives the first line that holds, and none is fine. */
  note?: string | readonly LevelLine[];
}

/** A minigame describes itself and builds rounds. Everything around a round belongs to the shell. */
/** A level's name, its spoken explanation and a picture fitting a 112-unit square centered on (0, 0), made fresh each call. */
export interface LevelCard {
  name: string;
  line: LineId;
  picture: () => Container;
}

/**
 * What a round mostly asks of her, for Today's six's mix (`src/content/daily.ts`; docs/definitions/todays-six.md#r4-the-six-and-the-mix):
 * `numbers` count, compare, add, measure; `words` letters, sounds, reading; `logic` patterns, rules, deduction, evidence;
 * `space` building, routes, shapes, fitting, planning a layout; `music` listening, rhythm, tunes; `noticing` memory, spotting,
 * sorting what was seen, science observation; `hands` aiming, tracing, steering, timing a touch.
 */
export const CHALLENGE_KINDS = ['numbers', 'words', 'logic', 'space', 'music', 'noticing', 'hands'] as const;
export type ChallengeKind = (typeof CHALLENGE_KINDS)[number];

export interface GameModule {
  id: string;
  /** For grown-ups (parent zone). Kids hear `titleLine` instead. */
  name: string;
  /** Spoken when the game is picked. */
  titleLine: LineId;
  region: RegionId;
  /** The kind of challenge a round mostly is, so Today's six can mix kinds. Every touch game names one (a registry test checks). */
  challenge?: ChallengeKind;
  skills: string[];
  bands: Band[];
  levels(band: Band): LevelRange;
  /**
   * Easy levels with high IDs, appended above the ladder and placed earlier by a band's `order` (Bubble Pop 15, Day by Day 10).
   * A band that does not list one starts at its own easiest level when a saved level or pin is an entry (`landing`).
   */
  entryLevels?: readonly number[];
  /** What a level plays like, in a few words for grown-ups ("Pop one color, 3 colors"). */
  describeLevel(level: number): string;
  /**
   * A short name, a picture and a spoken explanation for a level, shown on the intro and "?" cards (the intro also lays a
   * row of the band's levels in play order). Optional: a game without it keeps the plain card. Bubble Pop only, for now.
   */
  levelCard?: (level: number) => LevelCard;
  music: MusicStyle;
  /**
   * Upright-ready (chunk 31, docs/definitions/phone-portrait.md): every level lays out on the upright 768 × 1024 area, its
   * targets at least 100 units, inside the view and clear of the pet and corners, so a phone held upright plays it without
   * the turn prompt. A registry test lists these games.
   */
  upright?: true;
  /** Optional maximum width of the landscape caption bubble when the board needs the opposite side. */
  captionBubbleWidth?(level: number): number | undefined;
  /** When the full intro has a demonstration, speak this level’s opening explanation with it. */
  demoNarration?(level: number): LineId | undefined;
  /** Levels with an upright layout in a game whose other levels still use the turn prompt. */
  uprightLevels?: readonly number[];
  /** A prompt for the grown-up in early bands (lap and toddler). `{name}` is the child's name. Read through `tipFor`. */
  coplayHint?: string;
  /**
   * The lap band's own tip, when `coplayHint` asks more than a one-year-old can give (U5a): a lap tip never asks her to name,
   * say, count, tell, answer or take a speaking turn. `false` shows no tip at lap. Only on games that list `lap`.
   */
  coplayHintLap?: string | false;
  /**
   * A real-world activity that carries the same skill off the screen, for the parent zone. A plain string serves every band;
   * `OffScreenLines` gives a band its own sentence (`null` withholds it there). Read through `offScreenFor` (`src/content/offscreen.ts`),
   * which picks the band she plays the game at and fills `{name}`.
   */
  offScreen?: string | OffScreenLines;
  hubIcon(): HubIcon;
  /**
   * What can play it on the island: `touch` (a finger or a mouse; the default) and/or `controller` (keys and gamepad, through
   * `control()`). A game that lists only `controller` cannot be played in the island's `GameScene`, so the island opens its couch
   * puzzle-shelf course instead (see `go.game`). Touch for such a game is its own slice; it adds `touch` here when it has it.
   */
  inputs?: readonly ('touch' | 'controller')[];
  /**
   * The game takes a controller while it runs: it calls nothing on `ctx.couch` when it is built, and turns its focus ring on at the
   * first `control()` call. The island then hands it `control()` once a key or button is used, at the levels couch play has played.
   * A game that chooses touch or controller when it is built (`ctx.couch`) leaves this off. Building the touch version whenever
   * `ctx.couch` is unset is what counts: a game may read `ctx.couch?.course` or `?.versus`. A game that re-lays itself out for
   * the controller implements `touchReturned()` to come back.
   */
  liveController?: true;
  /**
   * The game reads the keyboard itself in a round (its own arrow, number or letter keys), so the island's pad pointer
   * (`src/app/pad-pointer.ts`) takes only a pad there, never the arrows and Enter.
   */
  ownKeys?: true;
  /** A keyboard typing game (Pond Typing): couch play hands it the letter keys pressed (`CouchControls.typed`) while its round is on screen. */
  typing?: true;
  /**
   * Couch play hands the game the A–Z keys pressed (`CouchControls.typed`) while its round is on screen, without being a typing
   * game: the how-to diagram, help reminder and every other key stay as for any controller game (the crossword's letter wheel).
   */
  couchLetters?: true;
  /**
   * `false` keeps the game out of Today's six (`src/content/daily.ts`): a round that does not suit a ready-made challenge for the
   * day. It stays everywhere else. Unset means eligible.
   */
  daily?: false;
  /** The game's `create()` returns a game with `autotouch()`, so its how-to card shows the ghost finger at her level. */
  touchDemo?: true;
  /**
   * Levels that bring a new idea and open with the pet's lesson (`src/app/lesson.ts`): the pet steps forward and shows the
   * idea on the real board with the game's own pieces (watch), does one more with her (together), then hands over (her turn).
   * The game plays it when `GameContext.lesson` is set, and again from the pause sheet's "Show me how" (`Game.showLesson`).
   */
  lessons?: readonly number[];
  /** The sticker for finishing a round, rebuilt from its seed. */
  sticker(seed: number): Container;
  /**
   * Builds a round. A game whose gameplay is its own chunk hands this to `lazyCreate` (`src/games/lazy.ts`); then it
   * works once `loadGame(mod)` has resolved, which `go.game` awaits.
   */
  create(ctx: GameContext): Game;
}

export interface RoundResult {
  misses: number;
  hints: number;
  /** The immutable board ID of a finished Bunny Patches level-5 meadow. */
  meadowId?: string;
  /**
   * Couch face-off only (the child's shell ignores it). One player's result on their own board, as
   * a number the game says how to compare in `COUCH_INFO`: for example slides over the best route.
   */
  score?: number;
  /** Couch face-off on one shared board: [player 1, player 2]. */
  scores?: [number, number];
  /**
   * Something she made or completed in this round (a stamped picture, finger painting, pixel picture or song) that she may
   * choose to hang in the pet's treehouse. The shell offers it after the round; nothing is kept unless she says so. A song
   * copied from a card is not hers.
   */
  creation?: Creation;
  /**
   * Journal entry ids (see `src/content/journal.ts`) for observations this completed round actually showed her: a thing
   * watched in water, an animal eating, a photographed action, a changed balance, two compared pulls or a visitor whose
   * food/water/shelter habitat was completed. The shell files
   * the new ones in her discovery journal.
   */
  discoveries?: string[];
  /**
   * The flower kind that bloomed for a request from the collection book (RW11 slice 2: Garden Grow level 2's `request`). The
   * shell grows the matching form from it, never from the request alone, so the blossom is exactly what she grew.
   */
  grew?: string;
}

/**
 * A challenge course in couch play: a fixed run of parts (ponds, clouds) in a row, with the run's numbers handed
 * to the shell as they change. A "try" is whatever the game counts: a slide, a launch.
 */
export interface CouchCourse {
  /** Which course; the game knows its parts. */
  id: string;
  /** Where to begin: `done` holds the tries taken on each finished part, and `attempts` those already spent on the one in progress. */
  resume: { board: number; done: number[]; attempts: number; assisted: boolean };
  /** Told after every try, finished part and shown hint, so a reload cannot lose the numbers. */
  progress(p: CourseProgress): void;
}

export interface CourseProgress {
  /** The part in play, counting from 0. */
  board: number;
  boards: number;
  /** Tries taken on each finished part. Every successful try counts, including a slide later undone and a launch that missed. */
  done: number[];
  /** Tries taken so far on the part in play. */
  attempts: number;
  /** The fewest tries for this part, and for the whole course. */
  par: number;
  minimum: number;
  /** A hint has been shown at some point in the run. */
  assisted: boolean;
}

export interface GameContext extends LifetimeContext {
  /** Draw here; it sits under the pet, the home button and the particles. */
  stage: Container;
  view: View;
  level: number;
  band: Band;
  rng: Rng;
  tw: Tweener;
  particles: Particles;
  renderer: Renderer;
  /** The guide in the corner: the companion (RW05). It cheers, and tapping it repeats the last instruction. */
  pet: Companion;
  /** A large-pet game's star: the companion's own species rig, undressed, with named parts (`CompanionRig`). The game adds, tracks and destroys it. */
  companion(): CompanionRig;
  childName: string;
  /** Her friend's name (the companion), or null before she has met one. Absent in couch play. */
  petName?: string | null;
  /** "Words that matter": the words a grown-up typed on the grown-ups' page (`SaveData.myWords`, Letter Trails level 18). Absent in couch play. */
  myWords?: readonly string[];
  /** This profile's finished boards and best hint counts, supplied to Bunny Patches level 5. */
  finishedMeadows?: FinishedMeadows;
  track<T extends Updatable>(obj: T): T;
  untrack(obj: Updatable): void;
  /** Speak an instruction; the pet repeats the latest one when tapped. */
  instruct(id: LineId, vars?: LineVars): Promise<void>;
  say(id: LineId, vars?: LineVars): Promise<void>;
  /** Speak a line in another voice (a puppet's): always device speech with the preset, never the pet's rendered clip. */
  sayIn(id: LineId, preset: VoicePreset, vars?: LineVars): Promise<void>;
  /**
   * After the line just started with `say` or `instruct` ends on its own, the pet adds this one word in the grown-ups'
   * second language (WL2), if it is on. Call it right after that line, before awaiting it. Each key speaks at most once
   * a round; off, muted, no exact voice, a cut line or a key already used say nothing and never delay the game.
   */
  sayWord(key: WordKey | null): void;
  /**
   * Set only by couch play. `versus`: a face-off on one shared board, so the game alternates the two players.
   * `course`: a challenge run on fixed boards, played in a row as one round.
   */
  couch?: { versus: boolean; course?: CouchCourse };
  /**
   * What the round was asked for by the collection book's path: Paint Mixer level 5's recipe (RW10 slice 2) or Garden Grow
   * level 2's first flower kind (RW11 slice 2, reported back as `RoundResult.grew`). A game that
   * cannot honour it ignores it; a round opened any other way has none.
   */
  request?: string;
  /** Set while the how-to card's demonstration plays the game, so a long round can show a short one (a bed with most squares already filled). */
  demo?: true;
  /** This round opens with the level's lesson (`GameModule.lessons`): she has not played this level lately. */
  lesson?: true;
  /**
   * The pet steps out of its corner to teach (true), larger, and goes back when the lesson hands over (false). Resolves once
   * it has moved. Only the island's rounds have it; a lesson plays the same without it.
   */
  teach?(on: boolean): Promise<void>;
  /** End the round. The shell celebrates, saves the result and offers "again". */
  finish(result: RoundResult): void;
}

export interface Game {
  /** Optional semantic input for explicitly supported couch games; ordinary touch play is unchanged. */
  control?(input: CouchControls, dt: number): void;
  /**
   * A finger, pen or mouse went down on the island after keys or a pad had been used: a game that re-laid itself out for the
   * controller on its first `control()` puts its touch layout back (and drops a drag or pull in progress). Not called in couch
   * play or while the game is hidden behind a card; the touch that triggered it may be lost.
   */
  touchReturned?(): void;
  /**
   * Things a finger would touch that the pad pointer cannot find by their listeners, because the game hears touches on a
   * layer or the stage and picks the nearest thing itself (Bubble Pop's bubbles). The hand jumps to them and follows them as
   * they move (`src/app/pad-pointer.ts`). A place with nothing drawn to name it (a landing, a square of a board) is a point
   * in `ctx.stage` units. Never a hint: list every candidate, right or wrong.
   */
  pointerSpots?(): readonly (Container | { x: number; y: number })[];
  /**
   * What a capable player would press this frame, for the couch intro's "watch me" demo. The demo
   * hands it straight to `control()`, so it can only do what a real controller can.
   */
  autoplay?(dt: number): CouchControls;
  /**
   * What a capable child would touch next, for the ghost finger on the island's how-to card (touch play, so the
   * couch never calls it). Return null while there is nothing to do yet, such as during an animation. The shell
   * plays the gesture with a drawn hand into the object's own handlers, so it can only do what a finger can; the
   * game chooses targets and a test can check its rule. A game that has this sets `touchDemo` on its module.
   */
  autotouch?(dt: number): TouchIntent | null;
  /**
   * A move to show a player on the real board (guided first play, `src/app/round-guide.ts`): on her first round of the game,
   * and when nothing has been touched for a while. The shell points at it with a drawn hand that touches nothing, so this
   * must have no side effects; it may be called at any time. Aim at a right answer where there is one, and show the action
   * the round asks for (the first card to flip, not the hidden pair). Return null while there is nothing to do yet, or for
   * a move that only makes sense at a moment. `autotouch` is often the same rule, but a bot may plan, err on purpose or
   * keep timers, so a game opts in here explicitly.
   */
  showMove?(): TouchIntent | null;
  /**
   * The pause sheet's "Show me how", for a level in `GameModule.lessons`: the level's lesson plays again on the board, now if
   * the board is waiting for her and otherwise as soon as it is. Tries already made keep counting; the lesson itself counts none.
   */
  showLesson?(): void;
  /**
   * The couch pause menu's "start this again", and the island pause sheet's (`GameScene.pauseActions`, labelled the
   * couch's way, plainly for a grown-up-only game, or with an explicit label): put the board back to its first
   * position. Tries already made keep counting, so a restart is never a way to improve a score. May be
   * called mid-animation; the game finishes what it is doing first.
   */
  restart?(): void;
  /** Explicit island pause label for restarting the current level. */
  restartLabel?: string;
  /** Optional typing coach, changed only in the couch pause menu; round-local, never saved. */
  keyCoach?: { shown: boolean; toggle(): void };
  /**
   * The couch pause menu's and the island pause sheet's "show a hint", for a game whose help is something she asks for (a puzzle with no misses to count).
   * A hint shown marks a challenge run as helped for good, the same as the games whose help arrives by itself.
   */
  askForHint?(): void;
  /**
   * The guide was tapped. A game whose next ask waits behind a right answer's line (U7 R4) says that ask now and
   * returns true, so the guide does not repeat the previous question's instruction.
   */
  sayWaitingAsk?(): boolean;
  /** Optional look under a stack, available without changing the round's input mode. */
  togglePeek?(): void;
  /** Explicit island pause label for requested help on a level outside the couch/grown-up catalog. */
  hintLabel?: string;
  start(): void;
  update(dt: number): void;
  resize(view: View): void;
  destroy(): void;
}

/**
 * The grown-up tip a round shows at `band` (lap and toddler only; U5a): lap takes `coplayHintLap` when the game sets one
 * (`false` shows none), otherwise the shared `coplayHint`; toddler and older read `coplayHint`.
 */
export function tipFor(
  mod: Pick<GameModule, 'coplayHint' | 'coplayHintLap'>,
  band: Band,
): string | undefined {
  if (band === 'lap' && mod.coplayHintLap !== undefined) return mod.coplayHintLap || undefined;
  return mod.coplayHint;
}
