// What this game says, keyed by line id; src/content/voice-script.ts gathers every game's lines into SCRIPT.
export const VOICE = {
  'game.letter-trails': ['Letter Trails!'],
  'trails.start': ['Follow the firefly to draw {letter}! Start at the glowing dot.'],
  'trails.stroke': ['Now follow this trail!'],
  'trails.wrong': ['Come back to the firefly. We can take our time.'],
  'trails.picture': ['{letter} is for {word}!'],
  'trails.word': ['Let us draw {word}!'],
  'trails.made': ['{word}! You drew {word}!'],
  'trails.name': ['You wrote your name, {name}!'],
  'trails.wrote': ['You wrote {word}!'],
  'trails.dots': ['Now draw {letter} again. Follow the dots!'],
  'trails.little': ['Follow the firefly to draw a little {letter}! Start at the glowing dot.'],
  'trails.big': [
    'Here is a big {letter}. Draw the little {letter} that goes with it! Start at the glowing dot.',
  ],
  'trails.alone': [
    'One more {letter}, all by yourself! Start at the firefly and go the way the arrow points.',
  ],
  // Slotted, so device speech says it (no rendered clip): her name, then the first step.
  'trails.shape': ['{name}, follow the firefly to make a picture! Start at the glowing dot.'],
  'trails.became': ['It is a {word}!'],
} satisfies Record<string, string[]>;
