// What Word Stack says, keyed by line id; src/content/voice-script.ts gathers every game's lines into SCRIPT.
// The `word-stack.*` prefix is not rendered, so every line stays on device speech until a voice session renders it.
// Words are passed in lower case so speech says them rather than spelling them.
export const VOICE = {
  'word-stack.title': ['Word Stack!'],
  'word-stack.start': [
    'Build a bridge so the frog can cross! Tap letters to spell a word, then tap the block button. A long word can reach across. Then tap Go.',
  ],
  'word-stack.start.2': [
    'A post holds up the middle. A block needs something under it on both sides of its middle. Choose which word goes first, then tap Go.',
  ],
  'word-stack.start.3': [
    'Two posts this time. A word that fits between two supports makes a steady block. Then tap Go.',
  ],
  'word-stack.start.4': [
    'Two gaps and one set of letters for both! Build the top bridge first, and save letters for the lower one. Then tap Go.',
  ],
  'word-stack.made': ['{word}! A block {n} letters long.'],
  'word-stack.empty': ['Tap the letters to spell a word first.'],
  'word-stack.short': ['A block needs a word of three letters or more.'],
  'word-stack.notword': ['{word} is not one of our words. Try another.'],
  'word-stack.noroom': ['There is no room for {word}. Tap the back arrow to take a block off.'],
  'word-stack.unmake': ['{word} comes back off.'],
  'word-stack.uncross': ['{word} comes back off the top bridge, and its frog hops back.'],
  'word-stack.crossed': ['The top bridge holds! Now build the lower one with the letters that are left.'],
  'word-stack.crossed.stuck': [
    'The top bridge holds, but the letters left cannot build the lower one. The back arrow takes {word} back.',
  ],
  'word-stack.nothing': ['Nothing to take back. Tap the letters to spell a word.'],
  'word-stack.noblocks': ['Make a word block first, then tap Go.'],
  'word-stack.tip': [
    '{word} tipped into the gap. A block needs a support on both sides of its middle. Its letters are back.',
  ],
  'word-stack.tip.more': [
    '{word} tipped into the gap. A block needs a support on both sides of its middle. It and the blocks after it are back in letters.',
  ],
  'word-stack.shortbridge': [
    'The blocks hold, but the bridge stops short. Make another word to reach the far side.',
  ],
  'word-stack.across': ['The bridge holds! The frog crossed to its friend.'],
  'word-stack.across.both': ['Both bridges hold! Both frogs crossed to their friends.'],
  'word-stack.hint': ['Try the one that glows.'],
};
