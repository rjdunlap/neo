import type { GameHowTo } from '../types';

/** The grown-ups' how-to card for this game; src/content/howto.ts gathers every card into HOW_TO. */
export const HOW_TO: GameHowTo = {
  goal: 'Set, read and change times on a clock.',
  steps: [
    { to: 1, text: 'Touch the middle to turn the short hour hand to the time asked, then ring the bell.' },
    {
      to: 1,
      text: 'For preschoolers a little clock beside the big one shows the hour to copy, from the start; it is not counted as help.',
    },
    {
      from: 2,
      to: 4,
      text: 'Touch the middle to turn the short hour hand and the edge to turn the long minute hand, then ring the bell.',
    },
    {
      from: 5,
      to: 5,
      text: 'Match the big clock to an appointment in a friend’s pretend plan, then tap its picture. Each picture has a little clock and a digital time; tap the time to hear it for free.',
    },
    {
      from: 6,
      to: 6,
      text: 'Turn the hands to one hour after the time on the sign, then ring the bell. After a check, compare the faint old clock with the moving hour hand beside it: the minutes stay the same.',
    },
    {
      from: 7,
      to: 7,
      text: 'Turn the hands to the time on the sign, like 3:25. The small numbers around the edge count by fives for the long hand; zero is at 12. A whole turn is 60 minutes and starts the next hour at zero. Then ring the bell.',
    },
    {
      from: 8,
      to: 8,
      text: 'Turn the hands to one hour before the time on the sign, then ring the bell. After a check, compare the faint starting clock with the hour hand moving back beside it: the minutes stay the same.',
    },
    {
      from: 9,
      to: 9,
      text: 'Turn the hands to half an hour (30 minutes) after the starting time on the sign, moving to the next hour when the long hand crosses 12, then ring the bell.',
    },
    {
      from: 10,
      to: 10,
      text: 'Two clocks show when something starts and when it ends. Choose how long it took: tap plus or minus for whole hours, and tap the half-hour button if there is half an hour more. The words below the buttons say what you chose. Then ring the bell.',
    },
    {
      from: 11,
      to: 11,
      text: 'The sign says when a friend is free and how long a visit takes. Tap the one start time where the whole visit fits inside the free time (starting right as they are free, or finishing right as it ends, both fit). Then turn the hands to that start and ring the bell.',
    },
    { to: 4, text: 'Tap the time sign to hear the request again for free.' },
    { from: 6, to: 10, text: 'Tap the time sign to hear the request again for free.' },
    { from: 11, to: 11, text: 'Tap the free-time sign to hear it again for free.' },
  ],
  finish: [{ to: 11, text: 'Four correct answers complete the round.' }],
  note: [
    {
      to: 4,
      text: 'After two misses on a time, yellow hands show the answer to copy. Turning or replaying is free.',
    },
    {
      from: 5,
      to: 5,
      text: 'After two misses on a time, the matching picture glows. Replaying appointment times is free; this is a pretend plan, never a required home routine.',
    },
    {
      from: 6,
      to: 6,
      text: 'After two misses on a time, yellow hands show the answer to copy. Turning or replaying is free.',
    },
    {
      from: 7,
      to: 7,
      text: 'After two misses on a time, yellow hands show the answer to copy, with spoken counting by fives and an arc from zero to the target minute. Turning or replaying is free.',
    },
    {
      from: 8,
      to: 8,
      text: 'After two misses on a time, yellow hands show the answer to copy. Turning or replaying is free.',
    },
    {
      from: 9,
      to: 9,
      text: 'After two misses on a time, yellow hands show the answer to copy; each miss also shows a 30-minute arc halfway around the clock. Turning or replaying is free.',
    },
    {
      from: 10,
      to: 10,
      text: 'After two misses on a time, the hours are counted from the start clock on a strip, then the half hour, and the controls still to set glow. You can change your choice any time before ringing the bell; it is never timed.',
    },
    {
      from: 11,
      to: 11,
      text: 'Each choice draws the visit on the time strip above the green free time. A wrong start says whether it is too early or finishes too late. After two misses on a visit (choosing and setting together), the fitting time glows, or yellow hands show the start to copy; that counts one hint. Never timed.',
    },
  ],
};
