import type { GameHowTo } from '../types';

export const HOW_TO: GameHowTo = {
  goal: 'Pour whole jars into the vat until its totals keep the sample’s proportions.',
  steps: [
    'Tap a jar to pour all of it into the vat; its counts join the vat’s totals.',
    'Undo takes the last jar back. Empty returns every jar.',
    { from: 2, text: 'The vat holds only so many drops: a jar that would overflow stays on the shelf.' },
    {
      from: 3,
      text: 'The order says how many drops: Check needs the sample’s proportions and exactly that many.',
    },
  ],
  finish: 'Tap Check when the vat matches. Any exact match finishes; the fewest jars is shown after.',
  note: 'A wrong Check names one paint with too big or too small a share; two bring a glow on the next step. Help lights it sooner.',
};
