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
  // The lantern workshop (docs/definitions/circuit-garden-lantern-workshop.md).
  'circuitws.instruct.4': [
    'Try the two switches. Which lantern lights when either switch is closed on its own?',
  ],
  'circuitws.instruct.4-both': [
    'Try the two switches. Which lantern lights only when both switches are closed?',
  ],
  'circuitws.need-diff': ['Try closing just one switch to see how the two lanterns differ.'],
  'circuitws.see-diff': ['Only A is closed now. See which lantern lights.'],
  'circuitws.either-fail': [
    'This lantern stays off with only A closed. The path stops at the open switch B.',
  ],
  'circuitws.both-fail': ['This lantern lights with only A closed. It has its own path through switch A.'],
  'circuitws.choose-board': ['Tap the board that fits the question, then check.'],
  'circuitws.pick-board': ['Try the board with the bright outline, then check.'],
  'circuitws.check-board': ['Pick a board and check with the magnifier before you finish.'],
  'circuitws.solved.4': ['You found the lantern that fits! Press the tick when you are done.'],
  'circuitws.instruct.5': [
    'Build it so switch A or switch B lights the lantern, but both open keeps it off. Try the four tests, then check.',
  ],
  'circuitws.always-on': [
    'With both switches open, the lantern still lights. Two plain wires make a path with no switch on it.',
  ],
  'circuitws.missing-a': ['With only A closed, the lantern stays off. Switch A is not on the board yet.'],
  'circuitws.missing-b': ['With only B closed, the lantern stays off. Switch B is not on the board yet.'],
  'circuitws.series-a': [
    'With only A closed, the lantern stays off. The path stops at switch B, which is open. Give each switch its own path.',
  ],
  'circuitws.series-b': [
    'With only B closed, the lantern stays off. The path stops at switch A, which is open. Give each switch its own path.',
  ],
  'circuitws.gap-a': ["With only A closed, the lantern stays off. There is a gap on switch A's path."],
  'circuitws.gap-b': ["With only B closed, the lantern stays off. There is a gap on switch B's path."],
  'circuitws.edit': ['Try this piece here.'],
  'circuitws.check-first': ['Check all four tests. Press the magnifier.'],
  'circuitws.solved.5': ['All four tests pass. Switch A or switch B lights the lantern. You can finish.'],
  'circuitws.instruct.6': [
    'One of these two circuits is hidden in the box. Set the switches and press Test, then pick the one that fits.',
  ],
  'circuitws.uninformative': ['Both circuits would do the same here, so this test cannot tell them apart.'],
  'circuitws.test-lit': ['The box lantern lit. Which circuit lights like that?'],
  'circuitws.test-dark': ['The box lantern stayed off. Which circuit stays off like that?'],
  'circuitws.need-test': ['Both circuits match your tests so far. Test one switch closed and one open.'],
  'circuitws.choose-circuit': ['Tap the circuit you think is in the box, then check.'],
  'circuitws.contradicts-series': [
    'With one switch closed, the box lit. This circuit would stay off: its path stops at the open switch.',
  ],
  'circuitws.contradicts-parallel': [
    'With one switch closed, the box stayed off. This circuit would light: the closed switch has its own path.',
  ],
  'circuitws.run-diff': ['Now A is closed and B is open. Press Test to see what the box does.'],
  'circuitws.pick-candidate': ['Try the circuit with the bright outline, then check.'],
  'circuitws.check-circuit': ['Pick a circuit and check with the magnifier before you finish.'],
  'circuitws.solved.6': ['Your tests found the circuit in the box! Press the tick when you are done.'],
} satisfies Record<string, string[]>;
