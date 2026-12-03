// What Word Hop says, keyed by line id; src/content/voice-script.ts gathers every game's lines into SCRIPT.
// The `word-hop.*` prefix is not rendered, so every line stays on device speech until a voice session renders it.
// Words are passed in lower case so speech says them rather than spelling them.
export const VOICE = {
  'word-hop.title': ['Word Hop!'],
  'word-hop.start': [
    'Help the frog hop up to its friend! Tap a word that changes just one letter, then the next one. Then tap Jump.',
  ],
  'word-hop.start.2': [
    'Plan the hops to the friend. Look ahead: one way stops short. Change just one letter each time, then tap Jump.',
  ],
  'word-hop.start.3': [
    'A long climb! Plan the hops to the rest ledge with the flag first. Then plan the next part.',
  ],
  'word-hop.start.4': [
    'Two ways go up to the friend, and one is shorter. Look ahead, plan the hops, then tap Jump.',
  ],
  'word-hop.start.5': [
    'Plan the hops to the friend. Sometimes a hop down is the shortcut. Change just one letter each time.',
  ],
  'word-hop.start.6': [
    'A long climb in two parts. Find a short way to the rest ledge with the flag, then a short way to the friend.',
  ],
  'word-hop.word': ['{word}.'],
  'word-hop.planned': ['{from} to {to}. One letter changes.'],
  'word-hop.planned.goal': ['{to}! That reaches the friend. Tap Jump to hop.'],
  'word-hop.planned.ledge': ['{to}! That reaches the rest ledge. Tap Jump to hop.'],
  'word-hop.two': ['{from} to {to} changes {n} letters. Find a word that changes just one.'],
  'word-hop.backto': ['Back to {word}. Plan the next hop from here.'],
  'word-hop.atgoal': ['The plan reaches the end. Tap Jump to hop!'],
  'word-hop.noplan': ['Plan a hop first: tap a word that changes one letter.'],
  'word-hop.unplan': ['{word} comes off the plan.'],
  'word-hop.hopback': ['The frog hops back to {word}.'],
  'word-hop.nothing': ['The frog is at the start. Tap a word that changes one letter.'],
  'word-hop.stuck': ['This way stops here. Tap the back arrow to hop back and try another word.'],
  'word-hop.ledge': ['The rest ledge! Take a look at the next part, then plan your hops.'],
  'word-hop.home': ['The frog hopped all the way up to its friend!'],
  'word-hop.home.shortest': ['Up to the friend in {n} hops: the shortest way!'],
  'word-hop.home.longer': [
    'Up to the friend in {n} hops! There is a way in {best}, if you want to look for it.',
  ],
  'word-hop.hint': ['Try the one that glows.'],
};
