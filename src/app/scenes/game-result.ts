import type { Container } from 'pixi.js';
import { SEASON_SHORT, type SeasonGoal } from '../../content/seasons';
import { STAMP_SHORT, type StampKind } from '../../content/stamps';
import { shellTag, stampTag } from '../../ui/shells';

/** What a round earned toward the progression loop, as the result draws it under its sticker. */
export interface RoundEarnings {
  /** Shells, season and stamp bonuses included: 0 for a band that does not earn them, or at the day's cap. */
  shells: number;
  /** Stamps earned, in goal order. */
  stamps: StampKind[];
  /** Season goals met. */
  goals: SeasonGoal[];
}

/**
 * A grown-up's shells ride under the result's sticker (the progression loop), so they move with it; nothing is drawn at
 * the day's cap or for a band that does not earn. Under it, unless a journal card will need that room (a short, wide
 * view): then beside it. Split out of `GameScene` (G7).
 */
export function addEarningTags(
  sticker: Container,
  earned: RoundEarnings,
  { viewH, journalCard }: { viewH: number; journalCard: boolean },
) {
  if (earned.shells <= 0) return;
  const tag = shellTag(`+${earned.shells} shells`, 26, true);
  const lines = (earned.stamps.length ? 1 : 0) + (earned.goals.length ? 1 : 0);
  const short = viewH * (0.555 - 0.33) < 220 + lines * 46;
  if (journalCard && short) tag.x = 110 + 24 + tag.width / 2;
  else tag.y = 142;
  tag.rotation = 0.08; // level, against the sticker's tilt
  sticker.addChild(tag);
  if (earned.stamps.length) {
    // One or two are named; more (a first round straight at a clean top level) are counted, to fit an upright phone.
    const n = earned.stamps.length;
    const words =
      n > 2
        ? `${n} new stamps`
        : `New stamp${n > 1 ? 's' : ''}: ${earned.stamps.map((k) => STAMP_SHORT[k]).join(', ')}`;
    const stamp = stampTag(words, 22);
    stamp.rotation = 0.08;
    // Under the shells, or (beside the sticker) under them there.
    stamp.position.set(tag.x + (tag.x ? (stamp.width - tag.width) / 2 : 0), tag.y + 46);
    sticker.addChild(stamp);
  }
  if (earned.goals.length) {
    const n = earned.goals.length;
    const words = n > 1 ? `${n} season goals met` : `Season goal: ${SEASON_SHORT[earned.goals[0]]}`;
    const goal = stampTag(words, 22);
    goal.rotation = 0.08;
    goal.position.set(tag.x + (tag.x ? (goal.width - tag.width) / 2 : 0), tag.y + 46 * lines);
    sticker.addChild(goal);
  }
}
