// What this game says, keyed by line id; src/content/voice-script.ts gathers every game's lines into SCRIPT.
export const VOICE = {
  'game.meadow-pens': ['Meadow pens!'],
  // The pet's lesson at level 3 (the fence goes round the outside, so the same grass can need a different fence): device speech until `mplesson` is rendered.
  'mplesson.fence-look': [
    'Watch me. The fence goes round the outside of the grass, one piece for each outside side.',
  ],
  'mplesson.fence-line': ['Four squares in a line: {n} fence pieces.'],
  'mplesson.fence-square': [
    'Still four squares, but only {n} pieces! Packed together, squares share sides, so the fence is shorter.',
  ],
  'mplesson.fence-you': [
    'Your turn: six squares, using all {n} pieces. Long and thin takes more fence; packed together takes less.',
  ],
  // The pet's lesson at level 2 (count a field a row at a time): device speech until `mplesson` is rendered.
  'mplesson.row': [
    'A field is made of rows. This first row has {n} squares: watch me count them, one by one.',
  ],
  'mplesson.same': [
    'Every row in the field is the same, {n} squares. So I count a whole row at a time: {n} more for each row.',
  ],
  'mplesson.you': [
    'That makes {total} so far. One more row of {n} to go. Count it on: how many squares in the whole field? Tap the card!',
  ],
  'meadow.instruct.1': [
    'Paint squares of grass for a pen. Make it as big as your friend asks, then ring the bell.',
  ],
  'meadow.instruct.2': [
    'How many squares of grass will cover the whole field? Count the rows, then tap a card.',
  ],
  'meadow.instruct.3': [
    'Paint the squares of grass, and use every fence piece on the stack. Then ring the bell.',
  ],
  'meadow.instruct.4': [
    'Look at both pens. Listen for grass or fence, then choose a pen, or choose the same.',
  ],
  'meadow.instruct.5': [
    'The bent field has two parts. Count the squares in both parts, then choose a card for all the grass.',
  ],
  'meadow.instruct.6': [
    'The grass is under the blanket. Count the {unit}, then choose how many squares long it is.',
  ],
  'meadow.instruct.7': [
    'Fill the loft. One tray holds the bales on the floor. Count the {unit}, then choose how many bales fill it.',
  ],
  'meadow.blanket6': ['The rest of the {thing} is under here.'],
  'meadow.bales7': ['{n} bales on one tray.'],
  // Levels 6 and 7 fill the quantities in as words. A slot keeps a line on device speech, so no clip has to be
  // rendered with a feature slice (the Better voice item renders them); the three instruction lines take {unit} and {thing}.
  'meadow.ask6': ['There are {total} squares of grass in {rows} rows. How many squares long is the strip?'],
  'meadow.try6.short': ['{rows} rows, {cols} columns: {sum} squares. We need {total}.'],
  'meadow.try6.many': ['{cols} columns make {total}. That card is too many.'],
  'meadow.lift6': ['{run}. {cols} columns.'],
  'meadow.ask7': ['Each tray holds {bales} bales. The loft is {layers} trays tall. How many bales fill it?'],
  'meadow.stack7': ['{run} bales altogether.'],
  'meadow.ask4.grass': ['Which pen has more squares of grass?'],
  'meadow.ask4.fence': ['Which pen needs more fence pieces?'],
  'meadow.ask5': ['How many squares of grass cover the whole field?'],
  'meadow.choice4.daisy': ['The pen with the daisy.'],
  'meadow.choice4.tulip': ['The pen with the tulip.'],
  'meadow.choice4.same': ['Both have the same.'],
  'meadow.grass-one': ['One square of grass here.'],
  'meadow.grass-total': ['{n} squares of grass here.'],
  'meadow.fence-total': ['{n} fence pieces here.'],
  'meadow.same-grass': ['Both pens have the same number of squares of grass.'],
  'meadow.same-fence': ['Both pens need the same number of fence pieces.'],
  'meadow.more.daisy.grass': ['The daisy pen has more squares of grass.'],
  'meadow.more.tulip.grass': ['The tulip pen has more squares of grass.'],
  'meadow.more.daisy.fence': ['The daisy pen needs more fence pieces.'],
  'meadow.more.tulip.fence': ['The tulip pen needs more fence pieces.'],
  'meadow.parts5.L1': ['Six squares here. Two more here. Eight squares altogether.'],
  'meadow.parts5.L2': ['Eight squares here. Two more here. Ten squares altogether.'],
  'meadow.parts5.L3': ['Nine squares here. One more here. Ten squares altogether.'],
  'meadow.parts5.L4': ['Eight squares here. Four more here. Twelve squares altogether.'],
  'meadow.parts5.L5': ['Ten squares here. Three more here. Thirteen squares altogether.'],
  'meadow.parts5.L6': ['Twelve squares here. Six more here. Eighteen squares altogether.'],
  'meadow.fence5': ['Those are fence pieces. We are counting squares of grass.'],
  'meadow.hint-fixed': ['Watch the count. The glowing card works. Touch a card and I will help.'],
  'meadow.fixed-all': ['Five questions, and everyone is ready. Thank you!'],
  'meadow.ask': ['I need {n} squares of grass!', 'Please, {n} squares of grass!'],
  'meadow.ask3': ['Six squares of grass, and use all {n} fence pieces!'],
  'meadow.flower': ['Join me to the grass!'],
  'meadow.empty': ['Paint some grass, then ring the bell.'],
  'meadow.count': ['{have}. I need {want}.'],
  'meadow.fence-left': ['{have} pieces. {k} are left on the stack.'],
  'meadow.fence-more': ['{have} pieces. The fence needs {k} more pieces.'],
  'meadow.field-ask': ['How many squares of grass will cover the whole field?'],
  'meadow.hint': ['Try the glowing pen.'],
  'meadow.hint-card': ['Count the rows: try the glowing card.'],
  'meadow.in': ['Thank you! What a lovely pen!', 'A lovely pen! Thank you!'],
  'meadow.field-in': ['The whole field is grass! Thank you!'],
  'meadow.all': ['Everyone has a pen!'],
  'meadow8.instruct': [
    'Use every fence piece on the stack, and fit in as much grass as you can. Grass cannot grow on the rocks. Then ring the bell.',
  ],
  'meadow8.ask': ['The most grass you can, with all {n} fence pieces!'],
  'meadow8.rock': ['That is a rock. Grass cannot grow there.'],
  'meadow8.more': [
    'Every piece is used, and the pen holds {have} squares. Another pen with the same fence holds more grass.',
  ],
} satisfies Record<string, string[]>;
