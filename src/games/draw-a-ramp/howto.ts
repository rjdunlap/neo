import type { GameHowTo } from '../types';

export const HOW_TO: GameHowTo = {
  goal: 'Make a ramp so the marble rolls to the star balloon.',
  steps: [
    { text: 'Drag the big handle to tip the slide down, then tap Go', from: 6, to: 6 },
    { text: 'Drag a line to draw a ramp, then tap Go', from: 1, to: 1 },
    { text: 'Draw one or two ramps over the block, then tap Go', from: 2, to: 2 },
    { text: 'Send the marble past the shelf, then draw a ramp back to the balloon', from: 3, to: 3 },
    { text: 'Draw ramps for both marbles, then tap Go to roll them one after the other', from: 4, to: 4 },
    { text: 'Draw a ramp that dives into the pit and climbs up to the balloon, then tap Go', from: 5, to: 5 },
    { text: 'Use Undo or Clear any time to change your ramps', to: 5 },
  ],
  finish: 'Pop the balloons on both puzzles.',
  note: 'Trying a run that misses is always free and leaves a dotted trail to help you adjust. After two misses, or on Hint, a dashed guide shows one ramp that works. With two marbles, a balloon one marble popped stays popped until you change the ramps. On the tipping slide, any tip down works; after two runs that miss, or on Hint, the handle tips the slide down by itself.',
};
