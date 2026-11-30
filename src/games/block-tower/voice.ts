// What this game says, keyed by line id; src/content/voice-script.ts gathers every game's lines into SCRIPT.
export const VOICE = {
  'game.block-tower': ['Block tower!'],
  'tower.tumble': ['Tap to stack the blocks. Then knock them down!'],
  'tower.knock': ['Tap to knock it down!', 'Ready? Knock it down!'],
  'tower.friend': [
    'Tap anywhere to stack the blocks as tall as the {friend}! Then tap again to knock them down.',
  ],
  'tower.as-tall': ['As tall as the {friend}!'],
  'tower.flag': [
    'Build the tower up to the flag. That is {n} blocks! Tap the basket for blocks, then ring the bell.',
  ],
  'tower.short': ['Not up to the flag yet. Tap the basket for more blocks.'],
  'tower.right': ['Right up to the flag! {n} blocks!'],
  'tower.count-hint': ['Let us count the blocks together.'],
  'tower.want': ['We want {n}.'],
  'tower.match-same': [
    "{friend} built a tower. Make yours just as tall as {friend}'s. Tap the basket for blocks, then ring the bell.",
  ],
  'tower.match-taller': [
    "{friend} built a tower. Make yours one block taller than {friend}'s. Tap the basket for blocks, then ring the bell.",
  ],
  'tower.match-shorter': [
    "{friend} built a tower. Make yours one block shorter than {friend}'s. Tap the basket for blocks, then ring the bell.",
  ],
  'tower.match-wrong': ["{friend}'s tower has {bear} blocks, and yours has {have}. We want {want}."],
  'tower.match-right': ["Yes! Yours has {have}, and {friend}'s has {bear}."],
  'tower.stand': ['Which tower will stand? Tap it to let go.'],
  'tower.watch-again': ['Watch the same towers again.'],
  'tower.stand-result': ['One stands. One falls: its upper blocks’ middle is at or past the support edge.'],
  'tower.result-controls': ['Round arrow: watch again. Forward arrow: continue.'],
  'tower.reach': [
    'Stack blocks on the table so one touches the star line, without tipping over! Drag a block onto the table.',
  ],
  'tower.fell-table': ['Tip! The middle of the blocks was past the edge of the table.'],
  'tower.fell-block': ['Tip! The middle of the top blocks was past the edge of the block below.'],
  'tower.not-yet': [
    'Everything stands, but nothing touches the star line yet. Move the top block, or take one off.',
  ],
  'tower.reach-hint': ['Try a block on the glowing place.'],
  'tower.reach-off': ['Take the glowing top block off, and try again.'],
  'tower.star': ['You touched the star!'],
  'tower.mend': [
    'This tower leans too far, so the ropes hold it. Drag the top block to mend it, then tap the green button to let go.',
  ],
  'tower.mend-move': ['Move the top block first, then let go.'],
  'tower.mend-stands': ['It stands! The middle of the blocks on top is over the block below.'],
  'tower.mend-try': ['Round arrow: watch again. Rope: hold the tower again and try a new place.'],
  // Level 8. `towerweight` is not a rendered clip prefix (scripts/voice-clips/clips.mjs), so these play with device speech.
  'towerweight.task': [
    'This block touches the star, but the tower would tip off the table, so the ropes hold it. Put the last block on top to hold it down, then tap the green button to let go.',
  ],
  'towerweight.place-first': ['Put the last block on top first, then let go.'],
  'towerweight.stands': [
    'It stands, and it still touches the star! The block at the back keeps the middle of all the blocks over the table.',
  ],
  // Level 9 uses device speech like level 8.
  'towerspare.task': [
    'This tower touches the star with one block too many. Pull one block out by its tab, then tap the green button to let go.',
  ],
  'towerspare.take-first': ['Pull one block out first, then let go.'],
  'towerspare.stands': ['It still stands, and it still touches the star! That block was spare.'],
  'towerspare.short': ['It stands, but no block touches the star now. That block was doing the reaching.'],
  'towerspare.try': ['Round arrow: watch again. Rope: hold the tower again, then try a different block.'],
  'towerspare.hint': ['Try taking out the glowing block.'],
  'tower.done': ['What a block builder!'],
} satisfies Record<string, string[]>;
