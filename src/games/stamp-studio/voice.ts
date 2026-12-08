// What this game says, keyed by line id; src/content/voice-script.ts gathers every game's lines into SCRIPT.
export const VOICE = {
  'game.stamp-studio': ['Stamp studio!'],
  'stamp.pats': ['Pat the paper! Pat, pat, pat!'],
  'stamp.sparkle': ['Tap the sparkle! A stamp lands there.'],
  'stamp.stars': ['Tap the paper to press your stamp! The green arrow finishes your picture.'],
  'stamp.friends': ['Choose a stamp, then tap the paper! The green arrow finishes your picture.'],
  'stamp.picture': [
    'Choose a stamp and a color, then tap the paper. Drag your stamps to arrange them. Finish with the green arrow.',
  ],
  'stamp.sizes': ['Make a picture! Touch a stamp to choose it, then turn it or make it big or small.'],
  'stamp.garden': [
    'What grows in your imaginary garden? Make any picture you like! Tell me about it, then tap the green arrow.',
  ],
  'stamp.story': [
    'Make a picture of two friends on an adventure. Your story can be anything! Finish with the green arrow.',
  ],
  'stamp.kind': ['{kind}! Tap the paper to stamp it.'],
  'stamp.ask': ['Stamp a {animal}!'],
  'stamp.wrong': ["That's {got}! Find the {want}."],
  'stamp.free': ['You stamped them all! Now make any picture you like, then tap the green arrow.'],
  'stamp.places': ['Put the {kind} {place}!'],
  'stamp.elsewhere': ['What a picture! Can you put the {kind} {place}?'],
  'stamp.placesdone': ['You found all {count} places! Add anything you like, then tap the green arrow.'],
  'stamp.relationsdone': ['You did all {count}! Add anything you like, then tap the green arrow.'],
  'stamp.pattern': ['Look: {items}! Make it go on! Tap the paper to fill the row.'],
  'stamp.patternown': ['Make your own pattern! Tap the paper to fill the row of {count}.'],
  'stamp.patternmade': ['{items}: a pattern! Add anything you like, then tap the green arrow.'],
  'stamp.patternyours': [
    "That's your own pattern: {items}! Add anything you like, then tap the green arrow.",
  ],
  // Butterfly paper (level 15): slotted, so device speech says them until clips are rendered (as stamp.patternown).
  'stamp.butterfly': [
    'Make a butterfly, or anything you like! Tap one side of the fold, and the {side} side gets one too.',
  ],
  'stamp.bothsides': ['The same on {both} sides!'],
  // Wrapping paper (level 16): slotted, so device speech says them until clips are rendered (as stamp.butterfly).
  'stamp.wrapping': [
    'Make wrapping paper for a {present}! Stamp in the top-left square, and the whole paper repeats it.',
  ],
  'stamp.repeats': ['Your {tile} repeats!'],
  'stamp.full': [
    'Your paper has lots of stamps! Undo a stamp with the back arrow, or finish with the green arrow.',
  ],
  'stamp.count': ['{n}!'],
  'stamp.done': ['You made your own picture!'],
  'stamp.tell': ['I see {things}!'],
  'stamp.tellbig': ['I see {things}! The biggest is {one}!'],
  'stamp.leaf': ['Pat the mud! The leaf leaves its shape.'],
  'stamp.leafmark': ['Look! The leaf left its shape in the mud.'],
  'stamp.feet': ['Tap a foot, then tap the mud to make a footprint!'],
  'stamp.foot': ['{kind}! Tap the mud.'],
  'stamp.pair': ['Duck prints and paw prints! Each foot leaves its own shape.'],
  'stamp.printsdone': ['Look at all your prints in the mud!'],
  // Which foot made this print? (level 17): slot-free, so rendered clips can replace device speech later.
  'whosefoot.start': ['Someone walked in the mud! Which foot made this print? Tap it.'],
  'whosefoot.next': ['Another print! Which foot made this one?'],
  'whosefoot.yes': ['Yes! The same shape!'],
  'whosefoot.no': ['A different shape! Look at the two prints.'],
  'whosefoot.lookduck': ['Look for three long toes, joined like a fan.'],
  'whosefoot.lookpaw': ['Look for one round pad and four round toes.'],
  'whosefoot.lookboot': ['Look for a long sole with stripes across it.'],
  'whosefoot.done': ['You found who made every print!'],
} satisfies Record<string, string[]>;
