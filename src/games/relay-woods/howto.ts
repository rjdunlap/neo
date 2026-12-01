import type { GameHowTo } from '../types';

/** The grown-ups' how-to card for this game; src/content/howto.ts gathers every card into HOW_TO. */
export const HOW_TO: GameHowTo = {
  goal: 'Pass a picture along visible paths to the waving receiver.',
  steps: [
    'Tap a connected friend to move the picture one hop. Wait for it to arrive before tapping again.',
    { from: 2, to: 2, text: 'Either route works. You can retrace your steps.' },
    {
      from: 3,
      to: 3,
      text: 'A log blocks one path. Retrace to find a clear way, or use the blue Start over arrow.',
    },
    {
      from: 4,
      to: 4,
      text: 'Compare the hop ribbons. A longer arrival is shown, then the same picture starts again. Find the route with the fewest hops.',
    },
    {
      from: 5,
      to: 5,
      text: 'Send each piece along a path, then drag it to the space with its number. The pieces leave in a mixed-up order.',
    },
    {
      from: 6,
      to: 6,
      text: 'The pieces go by themselves. One falls in the pond: tap its copy, send it, and put it in the gap.',
    },
    {
      from: 7,
      to: 7,
      text: 'The pieces go by themselves behind a hill. Watch the ticks come back. Send the piece that has no tick.',
    },
    {
      from: 8,
      to: 8,
      text: 'Friends on the way can see a postcard. Put the surprise in an envelope, then send it.',
    },
    { from: 9, to: 9, text: "Lock the surprise with your friend's padlock. Only their key opens it." },
    {
      from: 10,
      to: 10,
      text: 'Tap two friends to add a path, so no single washed-out path cuts anyone off.',
    },
    {
      from: 11,
      to: 11,
      text: 'Tap a friend to ask if they carried the postcard. Pick questions that rule out the most routes.',
    },
    {
      from: 12,
      to: 12,
      text: 'Tap two friends on a dotted line to build a path, then tap the cloud to test. Use as few paths as you can.',
    },
    {
      to: 10,
      text: 'The blue arrow starts this picture again. The yellow light shows a next step; ask again to watch the finger carry it through.',
    },
    { from: 11, to: 11, text: 'Help lights a best friend to ask; ask again to watch the finger.' },
    {
      from: 12,
      text: 'Tapping a built path’s two friends again takes it away. Help lights the next path to build or take away, or the cloud; ask again to watch the finger.',
    },
  ],
  finish: [
    { to: 3, text: 'Any clear walk that reaches the receiver finishes the round.' },
    { from: 4, to: 4, text: 'Reach the receiver using exactly the fewest hops.' },
    { from: 5, to: 6, text: 'Every space holds its own piece.' },
    { from: 7, to: 7, text: 'Every piece has a tick.' },
    { from: 8, to: 8, text: 'Both messages arrive, the surprise in an envelope.' },
    { from: 9, to: 9, text: 'The friend opens it with their key.' },
    { from: 10, to: 10, text: 'Every friend stays joined. A wrong path goes back.' },
    { from: 11, to: 11, text: 'Everyone who carried it holds up the postcard.' },
    {
      from: 12,
      text: 'Every friend stays joined in the rain. A rain test that cuts someone off keeps your paths.',
    },
  ],
  note: 'A fictional chain of friends. Retracing and restarting are free. Help stays recorded through retries. A lost piece is never her mistake. A postcard others saw, or a lock that would not open, is shown and tried again, never a lost round. You may optionally Keep the delivered mosaic (at 8, the surprise) in the shared picture slot.',
};
