import type { RoundRecord } from '../progress/save';

/**
 * When a round opens with the pet's lesson (docs/definitions/pet-lessons.md). The how-to card and the guide hand show *what*
 * to touch; a lesson shows *why the answer is right*. On a level that brings a new idea (`GameModule.lessons`), the pet steps
 * out of its corner and teaches on the real board with the game's own pieces, the way the strongest early-learning apps let a
 * character model a skill: it does one worked example out loud (watch), does a second with her doing the key step
 * (together), then hands over (her turn). Every word is spoken, so it needs no reading.
 *
 * It opens a round when:
 * - the level has a lesson, and the grown-ups have left explaining on (the how-to cards setting, like the guide hand);
 * - she has no round at this level in her recent history (the last `HISTORY_LENGTH` rounds), so it plays the first time she
 *   reaches the level, and again as a refresher if she comes back to it after a while;
 * - the round is a real one: not the how-to card's demonstration, not couch play, not a story's step.
 *
 * The pause sheet's "Show me how" plays it again at any time. A lesson never counts a miss or a hint.
 */
export interface LessonAsk {
  lessons: readonly number[] | undefined;
  level: number;
  history: readonly Pick<RoundRecord, 'level'>[];
  /** The grown-ups' "explain each game" setting (`settings.howToCards`). */
  explaining: boolean;
  /** A story's step, a demonstration or couch play: the round has a job of its own. */
  elsewhere: boolean;
}

export const hasLesson = (lessons: readonly number[] | undefined, level: number): boolean =>
  !!lessons?.includes(level);

export function opensWithLesson(a: LessonAsk): boolean {
  if (!a.explaining || a.elsewhere || !hasLesson(a.lessons, a.level)) return false;
  return !a.history.some((r) => r.level === a.level);
}

/** How much larger the pet stands while it teaches than in its corner (`GUIDE_SCALE`), and how far it steps in. */
export const TEACH = { grow: 1.9, step: 60, seconds: 0.45 };
