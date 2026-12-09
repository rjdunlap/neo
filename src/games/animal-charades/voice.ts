// What Animal Charades says, keyed by line id; src/content/voice-script.ts gathers every game's lines into SCRIPT.
// `{name}` is her name, `{a}` an animal, `{does}` its motion word ("hops") and, at level 2, `{doing}` its action word
// ("eating"), so every line carries a slot and stays on
// device speech. Level 4's family lines (`family-start`, `family-act`, `hint-column`) are slot-free because the actor and
// guessers at a family table are not the profile's owner; they stay on device speech until a clips pass renders them.
// The Peek card has no line at all: nothing is spoken or played while it is open. No line says right,
// wrong, correct or mistake; "Watch again!" is the only correction.
export const VOICE = {
  'game.animal-charades': ['Who is moving, {name}?'],
  'animal-charades.start': ['{name}, do you want to play with the pet, or with a friend next to you?'],
  'animal-charades.ask-guess': ['Watch how it moves, {name}. Who is it?'],
  'animal-charades.ask-friend': ['Your friend acts it out, {name}. Then pick who it is.'],
  'animal-charades.wrong': ['A {a} {does}. Watch again, {name}!'],
  'animal-charades.hint': ['Look at this one, {name}.'],
  'animal-charades.reveal': ['It was the {a}, {name}! The {a} {does}.'],
  'animal-charades.show-me': ['Here it is, {name}. A {a}.'],
  'animal-charades.swap': ['Your turn, {name}. Show me an animal any way you like.'],
  'animal-charades.pet-guess': ['Is it a {a}, {name}?'],
  'animal-charades.pet-found': ['I got it, {name}!'],
  'animal-charades.pet-reveal': ['It was the {a}, {name}!'],
  'animal-charades.ask-both': ['Watch how it moves and what it does, {name}. Who is it?'],
  'animal-charades.wrong-doing': ['This {a} is {doing}. Watch what it does, {name}!'],
  'animal-charades.wrong-who': ['A {a} {does}. Watch how it moves, {name}!'],
  'animal-charades.reveal-both': ['It was the {a}, {doing}! The {a} {does}.'],
  'animal-charades.show-me-both': ['Here it is, {name}. A {a}, {doing}.'],
  'animal-charades.pet-guess-both': ['Is it a {a}, {doing}, {name}?'],
  'animal-charades.pet-reveal-both': ['It was the {a}, {doing}, {name}!'],
  'animal-charades.family-start': ['Actor, take a peek and pick a card. Everyone else, look away!'],
  'animal-charades.family-act': ['Act it out, no names! Everyone, find it on the board.'],
  'animal-charades.wrong-neither': ['A {a} {does}, and this one is {doing}. Watch both!'],
  'animal-charades.hint-column': ['It is one of these. Watch what it does!'],
  'animal-charades.swap-hand': ['Your turn, {name}. Peek, pick a card and show me.'],
  'animal-charades.finish': ['What a lot of ways to move, {name}!'],
};
