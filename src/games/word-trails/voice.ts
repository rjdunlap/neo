// What Word Trails says, keyed by line id; src/content/voice-script.ts gathers every game's lines into SCRIPT.
// The `word-trails.*` prefix is not rendered, so every line stays on device speech until a voice session renders it.
export const VOICE = {
  'word-trails.title': ['Word Trails!'],
  'word-trails.start': [
    'Help the frog reach its friend! Spell a word with two letters from the bottom and one letter on the map. It makes stepping stones. Then tap Go.',
  ],
  'word-trails.start.2': [
    'Look! The same letter is in two places. Pick the place where your word reaches the friend, then tap Go.',
  ],
  'word-trails.start.3': [
    'The friend is far away. Cross the trail with one word, then cross your new word with another. Then tap Go.',
  ],
  'word-trails.start.4': [
    'Two friends are waiting! Lay a word to each of them, so the stones reach both. Then tap Go.',
  ],
  'word-trails.start.5': [
    'One friend is near and one is far. Before you spell, check which letters the far friend will need.',
  ],
  'word-trails.start.6': [
    'The long way round! One friend needs several words. Plan the whole trail, so you keep the letters it needs.',
  ],
  'word-trails.letter': ['{letter}.'],
  'word-trails.needtrail': ['Now tap a letter on the map, so your word crosses the trail.'],
  'word-trails.onetrail': ['Just one letter from the map in each word.'],
  'word-trails.crossed': ['Two words cross there already. Pick another letter on the map.'],
  'word-trails.placed': ['{word}! The trail grows.'],
  'word-trails.placed.reach': ['{word}! That reaches the friend. Tap Go!'],
  'word-trails.placed.one': ['{word}! That reaches one friend. Now the other.'],
  'word-trails.placed.both': ['{word}! The stones reach both friends. Tap Go!'],
  'word-trails.notword': ["That isn't a word I know. The letters go back."],
  'word-trails.noroom': ['No room for {word} there. Try another letter on the map.'],
  'word-trails.back': ['Letters back.'],
  'word-trails.undo': ['{word} comes off the map.'],
  'word-trails.nothing': ['Spell a word first. The back arrow takes it off again.'],
  'word-trails.short': ['The frog went as far as the stones go. Add a word to reach the friend.'],
  'word-trails.short.other': [
    'The frog visited one friend, but the stones stop short of the other. Add a word.',
  ],
  'word-trails.stuck': ['The stones stop short. Tap the back arrow and try your word in another place.'],
  'word-trails.reach': ['The frog hopped all the way to its friend!'],
  'word-trails.reach.both': ['The frog visited both friends!'],
  'word-trails.hint': ['Try the one that glows.'],
};
