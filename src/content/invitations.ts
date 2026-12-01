import type { LineId } from './voice-script';
import type { InvitationsStep } from './world';

/**
 * The Mixed-Up Invitations, a school Island Errand opened from the Library (docs/definitions/mixed-up-invitations.md).
 * Hazel's concert invitations arrived mixed up, and three jobs, in any order, get them to her friends:
 *
 * - **route**, Relay Woods 4 (*The short way*): pass the meeting picture along the connected stumps.
 * - **pieces**, Relay Woods 5 (*In pieces*): route three numbered strips and put each in its numbered space.
 * - **envelope**, in the scene itself: choose a closed envelope over an open postcard so the bird carrying it
 *   cannot see the surprise song.
 *
 * Finishing a round completes its step whatever its misses and hints; the blanket's change for each job is a fixed
 * picture, and the ending plays the stated `CONCERT_CHORUS`. Both levels are in Relay Woods' `school` range (a test
 * reads the game's own levels).
 */
export interface InvitationsGameStep {
  id: Exclude<InvitationsStep, 'envelope'>;
  game: string;
  level: number;
}

export const INVITATIONS_GAME_STEPS: InvitationsGameStep[] = [
  { id: 'route', game: 'relay-woods', level: 4 },
  { id: 'pieces', game: 'relay-woods', level: 5 },
];

/** The band the story belongs to: its Library card shows only there. */
export const INVITATIONS_BAND = 'school' as const;

export const invitationsLine: Record<InvitationsStep, { ask: LineId; done: LineId; recap: LineId }> = {
  route: { ask: 'invitations.route', done: 'invitations.route-done', recap: 'invitations.route-recap' },
  pieces: { ask: 'invitations.pieces', done: 'invitations.pieces-done', recap: 'invitations.pieces-recap' },
  envelope: {
    ask: 'invitations.envelope',
    done: 'invitations.envelope-done',
    recap: 'invitations.envelope-recap',
  },
};

/** Postcard tries before the envelope glows. */
export const ENVELOPE_GLOW_AFTER = 2;

/** The surprise song's short chorus, as pentatonic steps (`src/audio/notes.ts`); a rest is null. */
export const CONCERT_CHORUS: (number | null)[] = [5, 7, 9, 7, 8, null, 9, 10, 12, 10, 9, null];
