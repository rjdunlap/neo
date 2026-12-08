// What this game says, keyed by line id; src/content/voice-script.ts gathers every game's lines into SCRIPT.
// Every dish is pretend: no line calls a menu better, a food good or bad, or a leftover waste.
export const VOICE = {
  'game.picnic-pantry': ['Picnic pantry'],
  'pantry.instruct': ['Four friends are coming. Pick two dishes the pantry can make.'],
  'pantry.dish': ['{dish}. It takes {cost}.'],
  'pantry.jar': ['{ingredient}. {n} left.'],
  'pantry.jar-none': ['{ingredient}. None left.'],
  'pantry.full': ['The blanket holds two dishes. Tap one to put it back.'],
  'pantry.need-two': ['Four friends need two dishes.'],
  'pantry.short': ['{first} and {second} need {sum} {ingredient} together. The pantry has {n}.'],
  'pantry.hint-back': ['Try putting {dish} back.'],
  'pantry.hint-add': ['{dish} would fit.'],
  'pantry.hint-lay': ['That fits. Ring the bell.'],
  'pantry.left': ['Picnic time! {leftovers} left in the pantry.'],
  'pantry.left-none': ['Picnic time! The pantry is empty.'],
  'pantry.another': ['The dishes are back. Is there another menu that works?'],
  'pantry.compare': ['Another menu that works. This time {now} left; last time, {before}.'],
  'pantry.same': ['That is the menu you laid before. It still works.'],
  // Level 2, Batches for six (docs/definitions/picnic-pantry-batches.md): three dish places, and a dish may be made more than once.
  'pantry.batch.instruct': [
    'Six friends are coming. Pick three dishes the pantry can make. You can make a dish more than once.',
  ],
  'pantry.batch.need': ['Six friends need three dishes.'],
  'pantry.batch.full': ['The blanket holds three dishes. Tap one to put it back.'],
  'pantry.batch.times': ['{dish} {times} takes {cost}.'],
  'pantry.batch.short': ['{menu} need {sum} {ingredient} together. The pantry has {n}.'],
  'pantry.batch.short-two': [
    '{menu} need {sum} {ingredient} and {sum2} {ingredient2} together. The pantry has {n} and {n2}.',
  ],
  // Level 3, Two wishes (docs/definitions/picnic-pantry-wishes.md): two friends each wish for one ingredient. A wish is always
  // something a friend would like, never something to avoid. The slot-free instruction ships as pantrywish.instruct on device
  // speech until its clip is rendered (the clips test wants a clip for every slot-free pantry.* line).
  'pantrywish.instruct': [
    'Four friends are coming, and two of them have a wish. Pick two dishes that keep both wishes and that the pantry can make.',
  ],
  'pantry.wish.friend': ['{friend} would like something with {ingredient}.'],
  'pantry.wish.miss': [
    '{friend} would like something with {ingredient}. {first} and {second} have no {ingredient}.',
  ],
} satisfies Record<string, string[]>;
