// What this game says, keyed by line id; src/content/voice-script.ts gathers every game's lines into SCRIPT.
export const VOICE = {
  'game.fruit-sums': ['Fruit sums!'],
  'fsums.start': ['Make {n}! Tap two fruit, then tap the check to add them up.'],
  'fsums.start3': ['Make {n}! Tap two fruit and a sign, then tap the check.'],
  'fsums.num': ['{n}!'],
  'fsums.plus': ['Plus!'],
  'fsums.minus': ['Take away!'],
  'fsums.times': ['Times!'],
  'fsums.fill': ['Tap two fruit first, then the check.'],
  'fsums.fillsign': ['Tap two fruit and a sign first, then the check.'],
  'fsums.right': ['{a} {op} {b} makes {n}!', 'Yes! {a} {op} {b} is {n}!'],
  'fsums.again': ['Can you make {n} a different way?'],
  'fsums.same': ['That is the same way. Can you find a different one?'],
  'fsums.below': ['We cannot take {b} away from {a}. Try them the other way round!'],
  'fsums.wrong': ['{a} {op} {b} makes {m}. We need {n}.', '{a} {op} {b} is {m}. Let us make {n}.'],
  'fsums.hint': ['Follow the glow! It shows the next step.'],
  'fsums.done': ['Two ways to make {n}! Great thinking!'],
  'fsums.start4': [
    'Look at the sign: {p} plus {q}. Tap two other fruit that make the same, then tap the check.',
  ],
  'fsums.right4': [
    '{a} plus {b} is the same as {p} plus {q}!',
    'Yes! {a} plus {b} makes the same as {p} plus {q}!',
  ],
  'fsums.wrong4': ['{a} plus {b} makes {m}. {p} plus {q} makes {n}.'],
  'fsums.again4': ['Can you find two different fruit that make the same as {p} plus {q}?'],
  'fsums.samesign': ['That is the sum on the sign! Can you find two different fruit?'],
  'fsums.done4': ['Two ways to make the same as {p} plus {q}! Great thinking!'],
  'fsums.start5': [
    'Make {n}! Tap two fruit that make {n}, then tap the check. Can you clear the whole tree?',
  ],
  'fsums.right5': ['{a} plus {b} makes {n}! Into the basket!', 'Yes! {a} plus {b} is {n}! Into the basket!'],
  'fsums.again5': ['Which two fruit make {n} now?'],
  'fsums.done5': ['The tree is empty! Every fruit found a partner to make {n}!'],
  'fsums.start6': ['Make {n} with three fruit! Tap three fruit, then tap the check to add them up.'],
  'fsums.fill6': ['Tap three fruit first, then the check.'],
  'fsums.third': ['Tap a third fruit first, then the check.'],
  'fsums.right6': ['{a} plus {b} plus {c} makes {n}!', 'Yes! {a} plus {b} plus {c} is {n}!'],
  'fsums.wrong6': ['{a} plus {b} plus {c} makes {m}. We need {n}.'],
  'fsums.done6': ['Two ways to make {n} with three fruit! Great thinking!'],
  'fsums.start7': ['Make {n}! Tap two fruit and a sign: plus, take away or times. Then tap the check.'],
  'fsums8.start': [
    'Make {n} with all four fruit! Tap two fruit and a sign, then the check, and they join into one fruit. Keep joining until one fruit is left.',
  ],
  'fsums8.divide': ['Divided by!'],
  'fsums8.join': ['{a} {op} {b} makes {m}.'],
  'fsums8.uneven': ['{a} does not divide evenly by {b}. Try another pair.'],
  'fsums8.wrong': ['The last fruit is {m}. We need {n}. The tree grows its fruit back.'],
  'fsums8.regrow': ['The tree grows its fruit back.'],
  'fsums8.right': ['Yes! All four fruit make {n}!'],
  'fsums8.next': ['A new tree! Make {n} with all four fruit.'],
  'fsums8.done': ['Two trees, and every fruit used! Great thinking!'],
  // The pet's lesson at level 1 and the see-why at levels 1–2 (docs/definitions/pet-lessons.md): device speech until
  // `fsumslesson` is rendered.
  'fsumslesson.think': [
    'I need {n}. I could try fruit at random, but I start with one fruit, the {a}, and ask: {a} and how many more make {n}? Count on.',
  ],
  'fsumslesson.watch': ['I need {n}. I start with the {a}. How many more make {n}? Count on.'],
  'fsumslesson.gap': ['From {a} to {n} is {b} more. Is there a {b}? Yes!'],
  'fsumslesson.why': [
    '{a} plus {b} makes {n}. Start with one fruit, then find the fruit that fills the gap.',
  ],
  'fsumslesson.start': ['Now a different way. I start with the {a}. Which fruit makes {n} with it?'],
  'fsumslesson.finish': ['You finish: count on from {a} to {n}, tap that fruit, then the check.'],
  'fsumslesson.over': ['That is {d} too many. Keep the {a}, and swap the {b} for a smaller fruit.'],
  'fsumslesson.under': ['That is {d} too few. Keep the {a}, and swap the {b} for a bigger fruit.'],
  // Level 4: equals means the same as.
  'fsumslesson.sign4': ['The sign says {p} plus {q}. Together that makes {n}.'],
  'fsumslesson.same4': [
    'I need the same amount with other fruit. I start with the {a}, and count on to {n}.',
  ],
  'fsumslesson.why4': [
    '{a} plus {b} makes {n} too. Different fruit, same amount: {a} + {b} = {p} + {q}. Equals means the same as.',
  ],
  'fsumslesson.finish4': [
    'You finish: which fruit makes {n} with the {a}, the same as {p} plus {q}? Tap it, then the check.',
  ],
  // Level 6: make ten first, then add the third fruit.
  'fsumslesson.ten6': [
    'I need {n} with three fruit. My trick: find two that make ten first. {a} and {b} make ten!',
  ],
  'fsumslesson.pair6': ['I need {n} with three fruit. I start with two: {a} and {b} make {s}.'],
  'fsumslesson.on6': ['{a} plus {b} plus {c} is {n}. Make ten first, then the last fruit is easy to add.'],
  'fsumslesson.on6b': ['{s} and {c} more is {n}. So {a} plus {b} plus {c} is {n}.'],
  'fsumslesson.start6': [
    'Now a different way. I put in the {a} and the {b}. They make {s}. How many more to {n}?',
  ],
  'fsumslesson.finish6': ['You finish: count on from {s} to {n}, tap that fruit, then the check.'],
  'fsumslesson.ten6why': ['{a} and {b} make ten, and {c} more makes {m}. {n} is ten and {d}.'],
  'fsumslesson.noten6': [
    'Look for two fruit that make ten first. {n} is ten and {d} more, so then find the {d}.',
  ],
} satisfies Record<string, string[]>;
