// What this game says, keyed by line id; src/content/voice-script.ts gathers every game's lines into SCRIPT.
export const VOICE = {
  'game.trackway-tales': ['Trackway tales!'],
  'trackway-tales.intro': [
    'Something walked here before the mud dried. How did it move? Tap Play on a card to see.',
  ],
  'trackway-tales.instruct-replay': ['Tap Play on a card first, then drag the gray walker back and forth.'],
  'trackway-tales.instruct-choose': [
    'When a card leaves prints just like the mud, tap the card to put it on the board, then tap Check.',
  ],
  'trackway-tales.instruct-toes': [
    'Which way did it go? Look at the toes. Tap Play on each card, then pick the one that fits.',
  ],
  'trackway-tales.instruct-puddle': [
    'A puddle covers the middle. Can the marks still tell us how it moved? Tap Play on each card to see.',
  ],
  'trackway-tales.mud-dried': ['Soft mud kept the marks, then it dried hard.'],
  'trackway-tales.toe-right': ['The toes point this way. It was going right.'],
  'trackway-tales.toe-left': ['The toes point this way. It was going left.'],
  'trackway-tales.extra-mark': ['Look here. This way leaves a mark the mud does not have.'],
  'trackway-tales.missing-mark': ['Look here. The mud has a mark this way does not make.'],
  'trackway-tales.wrong-toe': ['Same place, but its toes point the other way. Look at the toes.'],
  'trackway-tales.both-fit': [
    'This one fits. But look, this one fits too. Standing still leaves no mark. Can we tell which?',
  ],
  'trackway-tales.cant-tell-wrong': [
    'Look after the puddle. Only one card leaves those marks, so the marks can tell.',
  ],
  'trackway-tales.empty-slot': ['Pick a card first. Tap it to put it on the board.'],
  'trackway-tales.fits-walk': ['One foot, then the other. It walked!'],
  'trackway-tales.fits-hop': ['Both feet together. It hopped!'],
  'trackway-tales.fits-back': ['It went that way, toes first!'],
  'trackway-tales.fits-switch': ['It walked, then it hopped. Every mark fits!'],
  'trackway-tales.fits-cant-tell': [
    "Two ways fit these marks. We can't tell which, and that's a real answer.",
  ],
  'trackway-tales.hint-look-here': ['Look at the glowing place on both strips. The glowing card fits there.'],
  'trackway-tales.done': ['We read the mud like detectives. Good looking, {pet}!'],
  // Level 4 (a turn).
  'trackway-tales.instruct-turn': [
    'It walked out and came back. Where did it turn round? Tap Play on each card.',
  ],
  'trackway-tales.back-row': ['These toes point back. This row is the way home.'],
  'trackway-tales.fits-turn': ['Out along the top, round, and back along the bottom. Every mark fits!'],
  'trackway-tales.both-fit-turn': [
    'This one fits. But look, this one fits too. The puddle hides where it turned. Can we tell which?',
  ],
  'trackway-tales.cant-tell-wrong-turn': [
    'Look past the puddle. The way out stops before it, so the marks can tell.',
  ],
  'trackway-tales.fits-cant-tell-turn': [
    "It turned somewhere under the puddle. We can't tell where, and that's a real answer.",
  ],
  // Level 5 (two creatures): an unrendered prefix on device speech until the voice pass renames it.
  'tracktwo.instruct-two': [
    'Two walkers crossed this mud, a big one and a little one. Look at the sizes. What did each one do? Tap Play on each card.',
  ],
  'tracktwo.big-feet': ["Big feet. Every big print is the gray walker's."],
  'tracktwo.little-feet': ["Little feet. Every little print is the little walker's."],
  'tracktwo.look-big': ['Look at the big feet.'],
  'tracktwo.look-little': ['Look at the little feet.'],
  'tracktwo.fits-two': ['Big feet one way, little feet the other. Every mark fits!'],
  'tracktwo.both-fit-two': [
    'This one fits. But look, this one fits too. The puddle hides what the little one did. Can we tell which?',
  ],
  'tracktwo.cant-tell-wrong-two': [
    'Look at each size on its own. Only one card leaves these marks, so the marks can tell.',
  ],
  'tracktwo.fits-cant-tell-two': [
    "The little one went into the puddle walking. What it did under the water, we can't tell, and that's a real answer.",
  ],
} satisfies Record<string, string[]>;
