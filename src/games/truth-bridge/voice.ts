import { NAMES, title, type Name } from './logic.ts';
import { SPOKEN } from './spoken-lines.ts';

const blanks = Object.fromEntries(
  NAMES.map((name) => [`bridge.blank.${name}`, [`Mark ${title(name)} first.`]]),
) as Record<`bridge.blank.${Name}`, string[]>;

export const VOICE = {
  'game.truth-bridge': ['Truth Bridge!'],
  'bridge.start': ['Mark who speaks straight and who is Topsy, then cross.'],
  'bridge.start.planks': ['Mark who speaks straight and who is Topsy. Choose the sound plank, then cross.'],
  'bridge.start.either': [
    'One speaks straight, one is Topsy, and one goes either way. Mark who is who, then cross.',
  ],
  'bridge.miss.one-each': ['One speaks straight, one is Topsy, and one goes either way.'],
  'bridge.topsy': [
    'On Lantern Night, a Topsy islander says the opposite of what is so. Everyone else speaks straight.',
  ],
  'bridge.next': ['Two more at the gate. This time, one sentence helps you read the other.'],
  'bridge.blank.plank': ['Choose a plank first.'],
  'bridge.hint.done': ['Every sentence fits. Tap Cross.'],
  'bridge.done': ['Every sentence fits. Everyone is across!'],
  ...blanks,
  ...SPOKEN,
};
