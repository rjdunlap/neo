import { describe, expect, it } from 'vitest';
import { stepHz } from '../audio/notes';
import { gameById } from '../games/registry';
import { playBand, type Band } from '../progress/bands';
import {
  CONCERT_CHORUS,
  ENVELOPE_GLOW_AFTER,
  INVITATIONS_BAND,
  INVITATIONS_GAME_STEPS,
  invitationsLine,
} from './invitations';
import { BOOK_NAMES, libraryBooks } from './library';
import { SCRIPT } from './voice-script';
import { INVITATIONS_STEPS } from './world';

describe('The Mixed-Up Invitations', () => {
  it('plays both rounds inside Relay Woods school range, at the levels the story names', () => {
    for (const step of INVITATIONS_GAME_STEPS) {
      const mod = gameById(step.game)!;
      expect(mod, step.game).toBeDefined();
      expect(playBand(mod.bands, INVITATIONS_BAND)).toBe('school');
      const range = mod.levels('school');
      expect(step.level, step.id).toBeGreaterThanOrEqual(range.min);
      expect(step.level, step.id).toBeLessThanOrEqual(range.max);
    }
    // The levels mean what Hazel asks for: the short way, then the numbered pieces.
    const names = Object.fromEntries(
      INVITATIONS_GAME_STEPS.map((s) => [s.id, gameById(s.game)!.describeLevel(s.level)]),
    );
    expect(names.route).toMatch(/short way/i);
    expect(names.pieces).toMatch(/pieces/i);
  });

  it('has a round for each game job, the envelope in the scene, and speaks every line', () => {
    expect(INVITATIONS_GAME_STEPS.map((s) => s.id)).toEqual(['route', 'pieces']);
    expect([...INVITATIONS_STEPS]).toEqual(['route', 'pieces', 'envelope']);
    for (const id of INVITATIONS_STEPS)
      for (const line of Object.values(invitationsLine[id])) expect(SCRIPT[line], line).toBeDefined();
    for (const line of [
      'invitations.spot',
      'invitations.hello',
      'invitations.back',
      'invitations.next',
      'invitations.postcard',
      'invitations.envelope-choice',
      'invitations.postcard-seen',
      'invitations.ready',
      'invitations.reveal',
      'invitations.keepsake',
      'invitations.thanks',
      'invitations.card',
      'invitations.again',
    ] as const)
      expect(SCRIPT[line], line).toBeDefined();
    expect(ENVELOPE_GLOW_AFTER).toBe(2);
  });

  it('plays a stated chorus of pentatonic steps', () => {
    const played = CONCERT_CHORUS.filter((n): n is number => n !== null);
    expect(played.length).toBeGreaterThan(4);
    for (const n of played) expect(Number.isInteger(n) && Number.isFinite(stepHz(n))).toBe(true);
  });

  it('shows its Library card only at the school band, as the fifth card there', () => {
    expect(libraryBooks('school')).toEqual(['journal', 'windy', 'woodland', 'invitations', 'collection']);
    for (const band of ['lap', 'toddler', 'preschool', 'prek', 'grownup'] as Band[])
      expect(libraryBooks(band)).not.toContain('invitations');
    expect(BOOK_NAMES.invitations).toBe('Mixed-Up Invitations');
  });
});
