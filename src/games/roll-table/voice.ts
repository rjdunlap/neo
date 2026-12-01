// What this game says, keyed by line id; src/content/voice-script.ts gathers every game's lines into SCRIPT.
// Every line names the child with a slot, so device speech says it and no recorded clip has to be rendered for a new game.
export const VOICE = {
  'game.roll-table': ['Roll table, {name}!'],
  'roll-table.intro': ['Pull back the ball and let go, {name}. It rolls the other way!'],
  'roll-table.instruct-1': ['Pull back and let go, {name}. Can you knock all the pins down?'],
  'roll-table.instruct-2': ['Slide each stone so it stops in the ring, {name}. How hard should you push?'],
  'roll-table.instruct-3': ['Roll the white ball into the coloured ball, {name}, and bump it into a pocket.'],
  'roll-table.pull-more': ['Pull back a bit farther, {name}.'],
  'roll-table.left': ['Try a little to the left, {name}.'],
  'roll-table.right': ['Try a little to the right, {name}.'],
  'roll-table.softer': ['That went too far. Try a softer push, {name}.'],
  'roll-table.harder': ['It stopped short. Try a harder push, {name}.'],
  'roll-table.other-side': ['Close! Hit it on the other side, {name}.'],
  'roll-table.pin': ['Clack! Down they go, {name}!', 'You knocked them over, {name}!'],
  'roll-table.home': ['It stopped in the ring, {name}!', 'Right in the ring, {name}!'],
  'roll-table.pot': ['In the pocket, {name}!', 'Bumped it in, {name}!'],
  'roll-table.white-home': ['The white ball rolls back home, {name}.'],
  'roll-table.hint': ['Watch the ghost, {name}. Pull this way, this far.'],
  'roll-table.done': ['You did it, {name}!', 'What a roll, {name}!'],
} satisfies Record<string, string[]>;
