// What Word Kitchen says, keyed by line id; src/content/voice-script.ts gathers every game's lines into SCRIPT.
// The `word-kitchen.*` prefix is not rendered, so every line stays on device speech until a voice session renders it.
// Words are written in lower case so speech says the word rather than spelling it.
export const VOICE = {
  'word-kitchen.title': ['Word Kitchen!'],
  'word-kitchen.start': [
    'Your friend is hungry! Tap the order you want to make, then spell each food with the letters.',
  ],
  'word-kitchen.start.2': ['Look at both orders. The letters can make only one of them. Which one?'],
  'word-kitchen.start.3': [
    'Some letters make two words. If the tray spells a different word, tap two letters to swap them.',
  ],
  'word-kitchen.order': ['{a} and {b}.'],
  'word-kitchen.chooseFirst': ['Tap an order first.'],
  'word-kitchen.letter': ['{letter}.'],
  'word-kitchen.made': ['{word}!'],
  'word-kitchen.wrong': ['{letter} is not in {words}.'],
  'word-kitchen.full': ['These letters make {word}. Tap two letters in the tray to swap them.'],
  'word-kitchen.jumble': ['These letters make {word}. Tap two letters in the tray to swap them.'],
  'word-kitchen.found': [
    '{found} is a word too! The same letters make {word}. Tap two letters to swap them.',
  ],
  'word-kitchen.stuck': ['Oh no, there is no {letter} left for {word}. Try the other order.'],
  'word-kitchen.unmade': ['The letters of {word} go back.'],
  'word-kitchen.nothing': ['Tap an order to start.'],
  'word-kitchen.served': ['Yum! {a} and {b}. Thank you!'],
  'word-kitchen.hint': ['Try the one that glows.'],
};
