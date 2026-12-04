// What Word Herd says, keyed by line id; src/content/voice-script.ts gathers every game's lines into SCRIPT.
// The `word-herd.*` prefix is not rendered, so every line stays on device speech until a voice session renders it.
// Calls are written in lower case so speech says the word rather than spelling it.
export const VOICE = {
  'word-herd.title': ['Word Herd!'],
  'word-herd.start': [
    'Help the sheep get home to the barn! Tap the letters to spell call, then tap a bell. The sheep walk toward the bell until something stops them.',
  ],
  'word-herd.start.2': [
    'A new call: wait. Spell wait and tap a stump, and the sheep will stop on it. Then spell call and tap a bell.',
  ],
  'word-herd.start.3': [
    'Two rocks! Look at the pen first. You may need to walk the sheep somewhere before a wait can help.',
  ],
  'word-herd.start.4': [
    'Two herds! Both walk when you call, and one herd stops the other. A wait keeps its letters until a herd stops on it, so only one can stand at a time.',
  ],
  'word-herd.letter': ['{letter}.'],
  'word-herd.call': ['Call! Now tap a bell.'],
  'word-herd.wait': ['Wait! Now tap a stump.'],
  'word-herd.wrong': ['{letter} does not come next. Spell {calls}.'],
  'word-herd.spellcall': ['Spell call first, then tap a bell.'],
  'word-herd.spellwait': ['Spell wait first, then tap a stump.'],
  'word-herd.blocked.rock': ['A rock is right there, so the sheep cannot walk that way. Try another bell.'],
  'word-herd.blocked.fence': [
    'The fence is right there, so the sheep cannot walk that way. Try another bell.',
  ],
  'word-herd.blocked.herd': [
    'The other herd is right there, so nothing can walk that way. Try another bell.',
  ],
  'word-herd.taken': ['The sheep cannot wait on that stump right now.'],
  'word-herd.waitset': ['The sheep will stop on this stump.'],
  'word-herd.held': ['The sheep stopped to wait on the stump.'],
  'word-herd.unwalk': ['The sheep walk back.'],
  'word-herd.unwait': ['The wait comes off the stump.'],
  'word-herd.nothing': ['Spell a call with the letters.'],
  'word-herd.home': ['The sheep are home in the barn!'],
  'word-herd.onehome': ['One herd is in the barn. Now the other!'],
  'word-herd.hint': ['Try the one that glows.'],
};
