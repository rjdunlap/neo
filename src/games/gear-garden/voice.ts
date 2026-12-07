// What this game says, keyed by line id; src/content/voice-script.ts gathers every game's lines into SCRIPT.
export const VOICE = {
  'game.gear-garden': ['Gear garden!'],
  'gears.instruct.turn': ['Tap the machine to turn the flower!'],
  'gears.instruct.gap': ['A gear is missing. Put it in the gap, then turn!'],
  'gears.instruct.choose': ['Pick a machine to fix!'],
  'gears.still': ["The flower can't turn yet. Something isn't touching."],
  'gears.snap': ['Clunk! Now they touch.'],
  'gears.same': ['Your flower turns the same way as the handle!'],
  'gears.other': ['Your flower turns the other way!'],
  'gears.bloom': ['It bloomed!', 'Look, a flower!', 'Spin, spin, bloom!'],
  'gears.hint': ['Look at the gap. The gear goes there.'],
  'gears.done': ['Every flower bloomed. What a garden!'],

  // Level 4, Turn this way (a prefix without rendered clips yet, so device speech says these until a voice batch adds it).
  'gearway.instruct': ['Mend it, then turn the flower the way its sign points!'],
  'gearway.opposite': ['The flower went this way. Try the other turn arrow.'],
  'gearway.hint.turn': ['Tap the machine. Watch the flower turn the way its sign points.'],
  'gearway.hint.back': ['Tap the round arrow. Watch the flower turn the way its sign points.'],

  // Level 5, Big and small (also a prefix without rendered clips yet).
  'gearsize.choose': ['Pick a machine to try!'],
  'gearsize.instruct': ['Turn the handle all the way once.'],
  'gearsize.other': ['Try the other machine.'],
  'gearsize.half': ['The flower made half a turn.'],
  'gearsize.two': ['The flower made two turns.'],
  'gearsize.finish': ['You tried both machines! Look again, or tap the green tick.'],

  // The pet's lesson at level 3 (docs/definitions/pet-lessons.md): touching gears turn opposite ways.
  'gearlesson.watch': ['Watch me! I turn the handle.'],
  'gearlesson.two': ['The handle gear goes this way. The gear it touches goes the other way!'],
  'gearlesson.together': ['Now three gears. You turn the handle! Tap the machine.'],
  'gearlesson.three': ['This way, that way, this way. The flower turns the same way as the handle!'],
  'gearlesson.nudge': ['Tap the machine to turn it!'],
  'gearlesson.think': [
    'Why does the flower turn the same way, or the other way? Watch where the gears touch.',
  ],
  'gearlesson.why': [
    'Each gear pushes the gear it touches the other way. Two gears: the flower turns the other way.',
  ],
  'gearlesson.three-why': ['Three gears: the other way, then back again. The same way as the handle.'],
  'gearlesson.finish': [
    'Four gears. The second turns the other way, the third the same way... You finish it! Turn the handle and watch the flower.',
  ],
  'gearlesson.four': [
    'The other way! An even number of gears turns it the other way. An odd number, the same way.',
  ],
  'gearlesson.you': ['Now you try! Mend a machine, then watch which way the flower turns.'],
} satisfies Record<string, string[]>;
