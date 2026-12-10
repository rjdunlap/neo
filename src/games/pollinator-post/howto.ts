import type { GameHowTo } from '../types';

export const HOW_TO: GameHowTo = {
  goal: 'Help bees carry pollen to flowers of the same kind.',
  steps: [
    { text: 'Tap a flower and the bee flies there for a sip.', to: 2 },
    { text: 'Then tap the other flower and watch the pollen move.', to: 1 },
    { text: 'Look at the key. The dots fit flowers of the same shape.', from: 2, to: 2 },
    { text: 'Tap each card’s flower trail to watch its bee fly.', from: 3, to: 3 },
    { text: 'Compare the pollen marks that appear under each trail.', from: 3, to: 3 },
    { text: 'Look at the key. Tap a flower with the same shape as the bee’s dots.', from: 4, to: 4 },
    { text: 'If no flower has the same shape as the dots, tap the leaf arrow to fly on.', from: 4, to: 4 },
    { text: 'Before they fly, tap the bee you think will help more. Any guess is fine.', from: 5, to: 5 },
    { text: 'Tap each card’s flower trail to watch its bee fly.', from: 5, to: 5 },
    { text: 'Compare the pollen marks that appear under each trail.', from: 5, to: 5 },
    { text: 'Look at the bee’s dots. Tap every flower with the same shape as one of them.', from: 6 },
    { text: 'When no flower left fits, tap the leaf arrow to fly on.', from: 6 },
  ],
  finish: [
    { text: 'Tap the hive when it appears.', to: 1 },
    { text: 'Find another flower that matches the pollen the bee started with.', from: 2, to: 2 },
    { text: 'Tap the bee that helped more flowers.', from: 3, to: 3 },
    { text: 'Help or fly on at all three patches.', from: 4, to: 4 },
    { text: 'Tap the bee that helped more flowers.', from: 5, to: 5 },
    { text: 'Help every flower that fits at all three patches.', from: 6 },
  ],
  note: 'Bees come for nectar and pollen. Some pollen sticks to them along the way. Real bees can carry mixed loads, while some plants use wind, other animals or their own pollen.',
};
