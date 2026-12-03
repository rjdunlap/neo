// What Letter Bumpers says, keyed by line id; src/content/voice-script.ts gathers every game's lines into SCRIPT.
// The `letter-bumpers.*` prefix is not rendered, so every line stays on device speech until a voice session renders it.
// Words are passed in lower case so speech says them rather than spelling them; letters are passed as capitals.
export const VOICE = {
  'letter-bumpers.title': ['Letter Bumpers!'],
  'letter-bumpers.start': [
    'Catch the letters of {word}! Pick a pad, tilt the aim, and tap Shoot. The dotted line shows where the marble goes.',
  ],
  'letter-bumpers.start.2': [
    'Catch the letters of {word}. The dotted line shows only the first bump, so plan the bank shot. Then tap Shoot.',
  ],
  'letter-bumpers.start.3': [
    'Make words that end in {ending}. Catch a first letter that makes a word. Then make another one!',
  ],
  'letter-bumpers.start.4': [
    'Two signs: {first} and {second}. Finish either one! Their letters are on different shots, so choose a sign and plan for it.',
  ],
  'letter-bumpers.start.5': [
    'Two signs: {first} and {second}. Finish either one. Each sign needs a bank off a bumper, so watch where the first bump sends the marble.',
  ],
  'letter-bumpers.pad': ['This pad.'],
  'letter-bumpers.edge': ['That is as far as the aim tilts.'],
  'letter-bumpers.caught': ['{letters}! Into the tray.'],
  'letter-bumpers.made': ['{word}! The sign lights up.'],
  'letter-bumpers.made.next': ['{word}! Now find another first letter that makes a word.'],
  'letter-bumpers.nothing': ['That one bumped {letters}. {word} still needs {need}. Try another way.'],
  'letter-bumpers.nothing.pair': [
    'That one bumped {letters}. {first} still needs {needFirst}, and {second} still needs {needSecond}.',
  ],
  'letter-bumpers.nothing.family': ['{letters} does not make a new word with {ending}. Try another way.'],
  'letter-bumpers.empty': ['That shot missed the bumpers. Try a tilt.'],
  'letter-bumpers.done': ['{word}! The sign lights up all the way!'],
  'letter-bumpers.done.family': ['{first} and {second}! The sign lights up all the way!'],
  'letter-bumpers.hint': ['Try the one that glows.'],
};
