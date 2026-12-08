// What this game says, keyed by line id; src/content/voice-script.ts gathers every game's lines into SCRIPT.
export const VOICE = {
  'game.memory-match': ['Memory Match!'],
  'memory.start': ['Turn over two cards to find a pair!'],
  'memory.number': ['Find the number and that many dots!'],
  'memory.letter': ['Find the big letter and its little letter!'],
  'memory.number-word': ['Find the number word and the numeral that names it!'],
  'memory.clock': ['Find the clocks that show the same time.'],
  'memory.clock-pair': ['Both show {card}. A pair!'],
  'memory.clock-hint': [
    'You have seen {card}. Look at the glowing card. The long hand points to {minute}, and the short hand is {hour}.',
  ],
  'memory.total': ['Find {count} pairs: two groups of dots and the number they make together.'],
  'memory.total-pair': ['{groups} make {total}. A pair!'],
  'memory.total-mix': ['{groups} make {total}, not {other}.'],
  'memory.total-two': ['{groups} make {total}. {others} make {other}.'],
  'memory.total-hint': [
    '{groups}. Count them all: {count}. {total}! You have seen its friend. Look at the glowing card.',
  ],
  'memory.share': ['Find {count} pairs of pictures that shade the same share.'],
  'memory.share-pair': ['{first} and {second} shade the same share. A pair!'],
  'memory.share-mix': ['{first} and {second}. {bigger} shades more.'],
  'memory.share-hint': [
    'You have seen {card}. Look at the glowing card. Cut each piece of {coarse} in two, and it shows {fine}.',
  ],
  'memory.fraction': ['Find the fraction picture and the words that name it!'],
  'memory.fraction-card': ['{amount}.'],
  'memory.card': ['{card}.'],
  'memory.pair-card': ['{card}. A pair!'],
  'memory.explore': ['{first} and {second}. Let us remember where they are.'],
  'memory.wrong-cards': ['{first} and {second}. Try its matching friend!'],
  'memory.wrong': ['Let us remember those cards. Try another pair!'],
  'memory.hint': ['You have seen its friend. Look at the glowing card!'],
  'memory.pair': ['A pair!'],
  // Level 15, Picture friends (every card face up). Its own prefix: `memory.*` is rendered, these wait on a voice pass.
  'memfriend.start': ['Find the friends! Tap a picture, then the one just like it.'],
  'memfriend.wrong': ['{first} and {second}. Find the {first}’s friend!'],
  'memfriend.hint': ['Look at the glowing card. It is the same!'],
} satisfies Record<string, string[]>;
