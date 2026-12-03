// What Lift Rounds says, keyed by line id; src/content/voice-script.ts gathers every game's lines into SCRIPT.
// The `lift-rounds.*` prefix is not rendered, so every line stays on device speech; every stop and count is a slot.
export const VOICE = {
  'lift-rounds.title': ['Lift Rounds'],
  'lift-rounds.start': [
    'Take every rider to their stop. The lift holds two at a time. Use as few stops as you can.',
  ],
  'lift-rounds.off': ['{stop}. My stop!'],
  'lift-rounds.full': ['The lift is full.'],
  'lift-rounds.moves': ['Delivered in {n} stops. It can be done in {fewest}.'],
  'lift-rounds.best': ['Delivered in {n} stops, the fewest there is.'],
  'lift-rounds.hint.ride': ['Go to {stop}.'],
  'lift-rounds.hint.on': ['Let the rider for {stop} on.'],
};
