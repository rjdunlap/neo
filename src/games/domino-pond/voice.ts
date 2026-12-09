export const VOICE = {
  'game.domino-pond': ['Domino Pond'],
  'domino-pond.match': ['Match the dots on both ends.'],
  'domino-pond.rows': ['Make each row add up to its number.'],
  'domino-pond.columns': [
    'Count the dots in each column. The left needs fewer than {left}, the middle exactly {middle}, and the right more than {right}.',
  ],
  'dominogrid.instruct': [
    'Every row and every column has a sign. Lay all six stones so the dots meet every one.',
  ],
  'domino-pond.mismatch': ['This end needs {n} dots.'],
  'domino-pond.need-equal': ['The {patch} needs exactly {n} dots.'],
  'domino-pond.need-less': ['The {patch} needs fewer than {n} dots.'],
  'domino-pond.need-more': ['The {patch} needs more than {n} dots.'],
  'domino-pond.remove': ['Tap the glowing stone to lift it back out.'],
  'domino-pond.hint-east': [
    'Pick the glowing stone. Turn it so its marked end is on the left. Start at the marked spot.',
  ],
  'domino-pond.hint-south': [
    'Pick the glowing stone. Turn it so its marked end is on top. Start at the marked spot.',
  ],
  'domino-pond.hint-west': [
    'Pick the glowing stone. Turn it so its marked end is on the right. Start at the marked spot.',
  ],
  'domino-pond.hint-north': [
    'Pick the glowing stone. Turn it so its marked end is on the bottom. Start at the marked spot.',
  ],
  'domino-pond.hint-check': ['Tap the check mark.'],
  'domino-pond.cross': ['The stepping stones fit. Here comes the duck!'],
  // The pet's lessons at levels 1 and 2 and their see-why (docs/definitions/pet-lessons.md): device speech until
  // `dominolesson` is rendered.
  'dominolesson.spot': [
    'Look at this spot. It shows {n} dots. The stone that goes here needs {n} on its end.',
  ],
  'dominolesson.stone': ['This stone has {n} on one end and {m} on the other.'],
  'dominolesson.turn': ['I turn it so the {n} is next to the {n} dots.'],
  'dominolesson.match': ['{n} on {n}, and {m} on {m}. Both ends match!'],
  'dominolesson.you': [
    'Your turn! The first spot shows {n}. Lay the stones so every end matches the dots under it.',
  ],
  'dominolesson.think': [
    'The top row needs {n}. I lay one stone, then add up the dots in each row it touches.',
  ],
  'dominolesson.full': ['The {patch} has {got} dots. It needs {n}, so that row is done.'],
  'dominolesson.part': ['The {patch} has {got} so far. It needs {n}, so its other spot needs {left} more.'],
  'dominolesson.you2': ['Your turn! Count every row before you check. The top row needs {n}.'],
  'dominolesson.mismatch': [
    'This spot shows {n} dots, but this end has {m}. Turn the stone, or try another one.',
  ],
  'dominolesson.over': ['The {patch} has {a} and {b}. That makes {got}, more than {n}. Swap in fewer dots.'],
  'dominolesson.under': ['The {patch} has {a} and {b}. That makes {got}, less than {n}. Swap in more dots.'],
};
