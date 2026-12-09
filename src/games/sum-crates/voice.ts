// What this game says, keyed by line id; src/content/voice-script.ts gathers every game's lines into SCRIPT.
export const VOICE = {
  'game.sum-crates': ['Sum Crates!'],
  'sum-crates.start': [
    'Fill the crates so every row and every column adds up to its number. Never use the same fruit twice in one line.',
  ],
  'sum-crates.makes': ['This makes {m}. We need {n}.'],
  'sum-crates.repeat': ['The same fruit is in one line twice. Change one of them.'],
  'sum-crates.miss': ['The {n} {dir} needs different fruit.'],
  'sum-crates.miss-repeat': ['A line has the same fruit twice. Change one of them.'],
  'sum-crates.hint': ['The glowing crate has only one fruit that fits. Look at the {n} {dir}.'],
  'sum-crates.hint-remove': ['This fruit cannot be part of the answer. Tap it to take it back.'],
  'sumlittle.start': ['Put two different fruit in each line, so they make the number on its sign.'],
  'sumlittle.sign': ['These two make {n}.'],
  'sumlittle.makes': ['These make {m}. We need {n}.'],
  'sumlittle.miss': ['Look at the {n}. It needs two different fruit that make {n}.'],
  'sumlittle.hint': ['Only one fruit fits the glowing crate. {n} is {a} and {b}.'],
  'sumlittle.twoways': [
    'Only one fruit fits the glowing crate. {n} can be {a} and {b}, or {c} and {d}. The other sign says which.',
  ],
  'sum-crates.done': ['Every line adds up! The crates are loaded.'],
} satisfies Record<string, string[]>;
