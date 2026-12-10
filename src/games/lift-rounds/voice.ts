// What Lift Rounds says, keyed by line id; src/content/voice-script.ts gathers every game's lines into SCRIPT.
// The `lift-rounds.*` prefix is not rendered, so every line stays on device speech; every stop and count is a slot.
export const VOICE = {
  'lift-rounds.title': ['Lift Rounds'],
  'lift-rounds.start': [
    'Take every rider to their stop. The lift holds two at a time. Use as few stops as you can.',
  ],
  'lift-rounds.start.three': [
    'Take every rider to their stop. The lift holds three at a time. Use as few stops as you can.',
  ],
  'lift-rounds.start.direction': [
    'Nobody rides away from their stop. Let off the nearest rider before going farther. Take everyone to their stop.',
  ],
  'lift-rounds.start.wait': [
    'Take every rider to their stop. The lift holds two at a time. A rider can get off to wait and get back on later. Use as few stops as you can.',
  ],
  'lift-rounds.start.two': [
    'Take every rider to their stop. There are two lifts with two seats each. Pick a lift, then tap where it goes. Every stop either lift travels counts. Use as few stops as you can.',
  ],
  'lift-rounds.full.lift': ['The {lift} is full.'],
  'lift-rounds.hint.send': ['Send the {lift} to {stop}.'],
  'lift-rounds.hint.board': ['Let the rider for {stop} into the {lift}.'],
  'lift-rounds.refuse.ride': ['We’re going {way}. Let the nearest rider off first.'],
  'lift-rounds.refuse.on': ['I’m going {way}. I’ll wait.'],
  'lift-rounds.refuse.water': ['Not in the water. I’ll ride on.'],
  'lift-rounds.wait': ['I’ll wait here.'],
  'lift-rounds.off': ['{stop}. My stop!'],
  'lift-rounds.full': ['The lift is full.'],
  'lift-rounds.moves': ['Delivered in {n} stops. It can be done in {fewest}.'],
  'lift-rounds.best': ['Delivered in {n} stops, the fewest there is.'],
  'lift-rounds.hint.ride': ['Go to {stop}.'],
  'lift-rounds.hint.on': ['Let the rider for {stop} on.'],
  'lift-rounds.hint.wait': ['Let the rider for {stop} wait here.'],
};
