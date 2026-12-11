import { NAMES, QUESTIONS, QUESTION_IDS, title, type Name } from './logic.ts';
import { SPOKEN } from './spoken-lines.ts';

const blanks = Object.fromEntries(
  NAMES.map((name) => [`bridge.blank.${name}`, [`Mark ${title(name)} first.`]]),
) as Record<`bridge.blank.${Name}`, string[]>;

/** Help prefers the first question that splits; Just one Straight? splits every board, so All speak straight? is never named. */
const HINTED = QUESTION_IDS.filter((q) => q !== 'all-straight');

const said = (answer: string) => (answer === 'yes' ? 'Yes' : 'No');
const yesNo = ['yes', 'no'] as const;

/** Level 6: a question that would get the same answer either way, the Help that names one, and a wrong answer. */
const questions = Object.fromEntries([
  ...NAMES.flatMap((name) =>
    yesNo.map((a) => [
      `bridgeask.qmiss.${name}.${a}`,
      [`Both ways still fit. ${title(name)} would say “${said(a)}” either way.`],
    ]),
  ),
  ...NAMES.flatMap((name) =>
    HINTED.map((q) => [`bridgeask.qhint.${name}.${q}`, [`Ask ${title(name)}: “${QUESTIONS[q].words}”`]]),
  ),
  ...NAMES.flatMap((name) =>
    (['straight', 'topsy'] as const).flatMap((kind) =>
      yesNo.map((a) => [
        `bridgeask.amiss.${name}.${kind}.${a}`,
        [
          `${title(name)} is marked ${kind === 'straight' ? 'Straight' : 'Topsy'} and answered “${said(a)}.” With these marks, ${title(name)} would say “${said(a === 'yes' ? 'no' : 'yes')}.”`,
        ],
      ]),
    ),
  ),
]) as Record<string, string[]>;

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
  'bridgeask.start': [
    'Two ways fit what they say. Ask one islander one question, then mark who is who and cross.',
  ],
  'bridgeask.blank.question': ['Choose a question first.'],
  'bridgeask.blank.asker': ['Choose who to ask first.'],
  'bridgeask.reply.yes': ['Yes.'],
  'bridgeask.reply.no': ['No.'],
  'bridge.hint.done': ['Every sentence fits. Tap Cross.'],
  'bridge.done': ['Every sentence fits. Everyone is across!'],
  ...blanks,
  ...questions,
  ...SPOKEN,
};
