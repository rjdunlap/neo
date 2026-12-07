// What this game says, keyed by line id; src/content/voice-script.ts gathers every game's lines into SCRIPT.
export const VOICE = {
  'game.number-trails': ['Number trails!'],
  'nt.start': ['Follow the firefly to draw {n}! Start at the glowing dot.'],
  'nt.teen': ['Let us write {n}! First a 1, then a {d} beside it. Start at the glowing dot.'],
  'nt.ones': ['Now the {d}, right beside the 1!'],
  'nt.ten': ['Ten {things}! A full ten.'],
  'nt.stroke': ['Now follow this trail!'],
  'nt.dots': ['Now draw {n} again. Follow the dots!'],
  'nt.alone': ['One more {n}, all by yourself! Start at the glowing dot and go the way the arrow points.'],
  'nt.wrong': ['Come back to the firefly. We can take our time.'],
  'nt.count': ['{n}!'],
  'nt.made': ['{n} {things}!', 'That is {n} {things}!'],
  'nt.zero': ['Zero! There are no {things}.'],
  'nt.how-many': ['How many {things}? Tap each one to count them.'],
  'nt.basket': ['How many {things} are in the basket?'],
  'nt.which': ['Which number tells how many {things}? Tap it!'],
  'nt.recount': ['Let us count them again together.'],
  'nt.wake': ['Wake up {n} {things}! Count as you tap.'],
  // Level 7's lesson (docs/definitions/pet-lessons.md): device speech until `ntlesson` is rendered.
  'ntlesson.think': ['Before we write {n}, let me show you what it means. I fill a ten-frame first.'],
  'ntlesson.why': [
    '{n} is one full ten and {d} more. So we write a 1 for the ten, and a {d} beside it for the ones.',
  ],
  'ntlesson.ten': [
    '{n} is one full ten and no more. So we write a 1 for the ten, and a 0 beside it: no ones.',
  ],
} satisfies Record<string, string[]>;
