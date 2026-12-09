// What this game says, keyed by line id; src/content/voice-script.ts gathers every game's lines into SCRIPT.
export const VOICE = {
  'game.mail-carrier': ['Mail carrier!'],
  'mail.clue-between': [
    'This letter is for the house between the {a} house and the {b} house, across the top of the map. Tap Hazel to hear the clue again.',
  ],
  'mail.clue-left': [
    'This letter is for the house next to the {a} house, on its left, across the top of the map. Tap Hazel to hear it again.',
  ],
  'mail.clue-nearest': [
    'This letter is for the house nearest the post office, in a straight line. Tap Hazel to hear it again.',
  ],
  'mail.clue-farthest': [
    'This letter is for the house farthest from the post office, in a straight line. Tap Hazel to hear it again.',
  ],
  'mail.clue-wrong': ['That is the {sign} house. Listen to Hazel’s clue again.'],
  'mail.clue-hint': ['Hazel means the {sign} house. Look for its glowing sign.'],
  // The pet's lesson at level 11 (odd and even sides, counting by twos): device speech until `mclesson` is rendered.
  'mclesson.odd': [
    'Look along the top side. It starts at {n} and counts up by twos, skipping one each time. Those are the odd numbers.',
  ],
  'mclesson.even': ['The bottom side starts at {n} and counts up by twos too. Those are the even numbers.'],
  'mclesson.find': [
    'This letter says {n}. {n} is {side}, so it lives on the {where} side. I count along that side by twos.',
  ],
  'mclesson.you': ['Now you finish: which house is number {n}? Post the letter there!'],
  'mail.side-for': [
    'Odd numbers live on the upper side of the street. Even numbers live on the lower side. Both sides count up as you go right. Where does {n} go?',
  ],
  'mail.side-wrong': ['That side is the {side} side. {target} is {wanted}. Try the other side.'],
  'mail.side-order': ['I’m number {n}. {target} is {direction}.'],
  'mail.drop': ['Tap a mailbox to post a letter!'],
  'mail.color': ['This letter is for the {color} door!'],
  'mail.numeral': ['This letter is for number {n}!'],
  'mail.count': ['Count the dots on the letter. Which house is it for?'],
  'mail.number': ['Number {n}!'],
  'mail.counted': ['{counted} Number {n}!'],
  'mail.thanks': [
    'Thank you!',
    'A letter for me! Thank you!',
    'Oh, mail! Just what I was hoping for!',
    'Hooray, a letter! Thanks, mail carrier!',
  ],
  'mail.notme.color': ['Not for me! My door is {color}.'],
  'mail.notme.number': ["Not for me! I'm number {n}."],
  'mail.tool': ['This letter has {tool} on it. Tap the door with {tool}!'],
  'mail.notme.tool': ['Not me! My sign is {tool}.'],
  'mail.help': ['Someone needs help! Who has the right tool? Tap their house.'],
  'mail.notme.help': ['I have {tool}. {use} Who helps with {problem}?'],
  'mail.help-fixed': ['{Tool} for {problem}! Fixed!'],
  'mail.teen-for': ['This letter is for number {word}!'],
  'mail.teen': ['{word}! {parts}'],
  'mail.done': ['All the mail is delivered!'],
  'mail.map': [
    'Hazel the squirrel has letters for Wonder Woods! This one is for the {animal}. Find the {animal} in the picture key, then tap the house with their sign.',
  ],
  'mail.map-for': ['A letter for the {animal}! Find the {animal} in the picture key.'],
  'mail.map-wrong': [
    'That is the {sign} house. The {resident} lives there. Find the {animal} in the picture key.',
  ],
  'mail.map-hint': ['The {animal} lives at the {sign} house. It is glowing!'],
  'mail.key-make': [
    'Hazel’s key got wet! Tap a sign row, then the house with that sign. The neighbours are at their doors.',
  ],
  'mail.key-make-row': ['Who lives at the {sign} house? Tap the house with the {sign} sign.'],
  'mail.key-make-wrong': ['That is the {actual} house. Find the {sign} sign.'],
  'mail.key-make-filled': ['The {animal} lives at the {sign} house! You filled that row.'],
  'mail.key-make-next': ['Choose another sign row, then find its house.'],
  'mail.key-make-ready': ['You made the key! Now use it to deliver two letters.'],
  'mail.key': ['The {animal} lives at the {sign} house.'],
  'mail.any-order': [
    'Three letters: the {first}, the {second} and the {third}. Plan them in any order, then tap the green arrow. We will count the stones all the way back.',
  ],
  'mail.any-order-nobody': ['No letter for the {resident} in this bag. Look at the three letters.'],
  'mail.any-order-hint': [
    'There is a letter for the {animal}. Their {sign} house is glowing. Any order is welcome.',
  ],
  'mail.any-order-count': ['{n} stones, all the way back!'],
  'mail.any-order-choice': [
    'Want to try another way? Tap the blue circle arrow to plan these three stops again, or the green arrow for the next bag. Both are fine!',
  ],
  'mail.any-order-again': [
    'Try these same three stops in any order. This is just to compare. Then tap the green arrow and watch the stone count.',
  ],
  'mail.any-order-shorter': [
    '{second} stones! Your first walk was {first}. This walk is shorter. Both ways delivered all three letters!',
  ],
  'mail.any-order-longer': [
    '{second} stones! Your first walk was {first}. This walk is longer. Both ways delivered all three letters!',
  ],
  'mail.any-order-same': [
    '{second} stones! Your first walk was {first} too. These walks are the same length. Both ways delivered all three letters!',
  ],
  'mail.route': [
    'Two letters at once! Plan the walk: tap the house for letter one, then the house for letter two. Then tap the green arrow.',
  ],
  'mail.route-for': ['Letter one is for the {first}. Letter two is for the {second}.'],
  'mail.route-ready': ['That is our plan! Tap the green arrow to walk it.'],
  'mail.route-undo': ['Okay! Plan that stop again.'],
  'mail.route-later': ['The {animal} gets letter {n}. Who gets letter one?'],
  'mail.route-nobody': ['No letter for the {resident} today. Look at the two letters.'],
  'mail.route-hint': ['Letter {n} is for the {animal}. Their house is glowing.'],
  'mail.shorter-for': [
    'A letter for the {animal}! Find the {animal} in the picture key, then tap their house.',
  ],
  'mail.shorter': ['Two paths reach the {animal}. Look at the stepping stones and tap the shorter path.'],
  'mail.shorter-hint': ['The short path has {n} stones. The other has {m}. Try the one with fewer stones.'],
} satisfies Record<string, string[]>;
