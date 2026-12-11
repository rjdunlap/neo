// What Box Balance says, keyed by line id; src/content/voice-script.ts gathers every game's lines into SCRIPT.
// The `box-balance.*` prefix is not rendered, so every line stays on device speech; every number and letter is a slot.
export const VOICE = {
  'box-balance.title': ['Box Balance'],
  'box-balance.start': ['Find what each lettered box weighs. Anything you do to one tray, do to the other.'],
  'box-balance.found': ['{letter} weighs {n}.'],
  'box-balance.pick': ['Pick a tray with a box on it.'],
  'box-balance.done': ['Every letter has its weight. {weights}.'],
  'box-balance.moves': ['Found in {n} moves. It can be done in {fewest}.'],
  'box-balance.best': ['Found in {n} moves, the fewest there is.'],
  'box-balance.hint.same': ['Take {thing} off both trays.'],
  'box-balance.hint.share': ['Share this seesaw in {n}.'],
  'box-balance.hint.swap': ['This tray balances {what}. Swap it in here.'],
  'box-balance.hint.double': ['Double this seesaw.'],
  'box-balance.hint.put': ['Put {n} blocks on both trays.'],
  'box-balance.hint.back': ['That way has no finish. Take a move back.'],
};
