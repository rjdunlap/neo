import type { GameHowTo } from '../types';

/** The grown-ups' how-to card for this game; src/content/howto.ts gathers every card into HOW_TO. */
export const HOW_TO: GameHowTo = {
  goal: 'Copy what the pet does.',
  steps: [
    { to: 1, text: 'Watch the pet, then do the move yourself away from the screen.' },
    {
      from: 2,
      to: 2,
      text: 'Listen to the body word, then find it on yourself away from the screen. Last comes the "head, shoulders, tummy, toes" song: one more word goes quiet each time, but keep touching.',
    },
    {
      from: 3,
      to: 3,
      text: 'Do the two moves in order, away from the screen: "stomp three times, then clap". The pet counts the beats.',
    },
    {
      from: 4,
      to: 4,
      text: 'Move only when you hear the pet\'s name first, away from the screen. Another name is a trick too. "Do this" means copy; "do that" means stay still.',
    },
    {
      from: 5,
      to: 5,
      text: 'Dance the way the pet dances while the music plays. When it stops, freeze like the statue the pet names: a tree, a star, a flamingo.',
    },
    {
      from: 6,
      to: 6,
      text: 'A sun means copy the pet. A moon means do the opposite: it reaches up high, so you crouch down low. After the arrow, the pet shows the opposite.',
    },
    {
      from: 7,
      to: 7,
      text: 'Turned around: dance while it is quiet, and freeze when the music plays. The pet freezes too, and waits for the arrow when the song ends.',
    },
    {
      from: 8,
      to: 8,
      text: 'More opposites, mostly moons: stomp or tiptoe, wiggle fast or slowly, clap loudly or softly, arms wide or a hug. Watch how the pet moves, then do it the other way.',
    },
    {
      from: 9,
      to: 9,
      text: 'Act out four stops with the pet. Listen at each new place, then do the move together away from the screen.',
    },
    {
      from: 10,
      to: 10,
      text: 'Watch and listen for the sign on each of the eight turns. Copy the pet on a sun. Do the opposite on a moon. The sign changes during the round.',
    },
    {
      from: 11,
      to: 11,
      text: 'Listen for the pet’s name first. If you hear “Pip says: reach up high,” crouch down low. If you only hear “reach up high,” stay still.',
    },
    {
      from: 12,
      to: 12,
      text: 'One mitten lights up, blue or red. Wave the same hand yourself. Then the pet only says left or right, like a mirror: its right hand is on your right. A grown-up can hold the orange button to light the hand again.',
    },
    {
      from: 4,
      to: 4,
      text: 'To see a turn again, a grown-up holds the orange button above the arrow (it counts as help). Tapping the pet shows the move again for free.',
    },
    {
      from: 6,
      to: 6,
      text: 'To see a turn again, a grown-up holds the orange button above the arrow (it counts as help). Tapping the pet shows the move again for free.',
    },
    {
      from: 8,
      to: 12,
      text: 'To see a turn again, a grown-up holds the orange button above the arrow (it counts as help). Tapping the pet shows the move again for free.',
    },
    {
      from: 13,
      to: 13,
      text: 'Tap anywhere to pat the pet. Each pat makes it do its next move: wave, clap, jump, peekaboo, pat-a-cake. Do the move together if you like.',
    },
    {
      from: 14,
      to: 14,
      text: 'Your turn! Tap one of the three move cards. The pet does that move, then everyone does it together. Any card is fine; each pick shows three new cards.',
    },
    { to: 9, text: 'A grown-up taps the arrow to go on.' },
    {
      from: 10,
      to: 10,
      text: 'A grown-up taps the arrow to go on. On a moon turn the first tap shows the opposite and the next tap goes on.',
    },
    {
      from: 11,
      to: 11,
      text: 'On a turn with the pet’s name, the first arrow tap shows the opposite and the second goes on. On a trick, one tap goes on.',
    },
  ],
  finish: [
    { to: 12, text: 'The round ends after the last move.' },
    { from: 13, to: 13, text: 'The round ends after the fifth move; the pet cheers by itself.' },
    { from: 14, to: 14, text: 'The round ends after the fourth pick; the pet cheers by itself.' },
  ],
  note: 'This is a body game; the screen is the guide.',
};
