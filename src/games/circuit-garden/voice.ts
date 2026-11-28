// What this game says, keyed by line id; src/content/voice-script.ts gathers every game's lines into SCRIPT.
export const VOICE = {
  // Circuit Garden: a toy lantern lights only when the wires make a complete loop through it and back to the battery.
  'game.circuit-garden': ['Circuit Garden!'],
  'circuit.instruct.1': ['Join the gap so the lantern has a way back to the battery.'],
  'circuit.instruct.2': ['Try the switch. Watch the lantern on and off.'],
  'circuit.closed': ['The connections make a complete loop through the lamp.'],
  'circuit.open': ['There is a break. The lantern is off.'],
  'circuit.supply-break': ['Join this gap from the battery to the lamp.'],
  'circuit.return-break': ['Join this gap back to the battery.'],
  'circuit.unseen-on': ['Try the switch to see the lantern on.'],
  'circuit.unseen-off': ['Try the switch to see the lantern off.'],
  'circuit.can-finish': ['You saw it! Press the tick when you are done.'],
  'circuit.instruct.3': ['Mend the two gaps. Then check if the lantern lights.'],
  'circuit.check-first': ['Check your connections. Press the magnifier to see if the lantern lights.'],
  'circuit.checked': ['The lantern lights. You can finish.'],

  // The pet's lesson at level 1 (docs/definitions/pet-lessons.md): a complete loop lights the lantern.
  'circuitlesson.watch': [
    'Watch me! The power goes out of the battery, along the wire, through the lantern...',
  ],
  'circuitlesson.think': [
    'A lantern needs a loop: out of one end of the battery, through the lantern, and back to the other end.',
  ],
  'circuitlesson.stuck': ['...and it stops at the gap. No way back, so the lantern stays off.'],
  'circuitlesson.mend': ['I join the gap. Now it can go all the way round!'],
  'circuitlesson.round': ['A complete loop, back to the battery. The lantern lights!'],
  'circuitlesson.break': ['If I take it out, there is a break again. Off!'],
  'circuitlesson.why': ['Any break stops the loop, so the lantern goes off.'],
  'circuitlesson.together': ['Now you! Give the lantern a way back. Drag the piece into the gap.'],
  'circuitlesson.finish': ['There is the break. You finish the loop! Drag the piece into the gap.'],
  'circuitlesson.nudge': ['Put the piece here!'],
  'circuitlesson.yes': ['You made a complete loop!'],
  'circuitlesson.you': ['Now it is your turn. Make the loop, then press the tick.'],
} satisfies Record<string, string[]>;
