// What this game says, keyed by line id; src/content/voice-script.ts gathers every game's lines into SCRIPT.
export const VOICE = {
  'game.splish-splash': ['Bath time!'],

  'bath.free': ['{pet} is {messy}! Scrub scrub!'],
  'bath.pat': ['{pet} is {messy}! Pat pat pat!'],
  'bath.friend': ['Look who is in the tub! The {friend} is {messy}!'],
  'bath.part': ['Wash {part}!', 'Now wash {part}!'],
  'bath.clue': ['Wash {clue}!', 'Now wash {clue}!'],
  'bath.clueno': ["Hee hee! That's my {touched}. {job} Wash {clue}!"],
  'bath.cluenos': ['Hee hee! Those are my {touched}. {job} Wash {clue}!'],
  'bath.notthat': ["Hee hee! That's my {touched}! Wash {part}!"],
  'bath.notthose': ['Hee hee! Those are my {touched}! Wash {part}!'],
  'bath.two': ['Wash {a} and {b}!'],
  'bath.order': ['First wash {a}, then {b}!'],
  'bath.three': ['First wash {a}, then {b}, then {c}!'],
  'bath.first': ['First {a}! Then {b}.'],
  'bath.named': ['My {part}!'],
  'bath.cleanpart': ['Clean {part}!', 'Shiny clean {part}!'],
  'bath.toy': ['A {toy}!', 'My {toy}! Squeak!'],
  'bath.soap': ['{pet} is {messy}! First the soap!'],
  // Every soap, scrub, rinse line carries the pet's name, so it stays on device speech (no rendered clip to keep).
  'bath.scrub': ['Soapy {pet}! Now scrub scrub!', 'Now scrub {pet} all clean!'],
  'bath.rinse': ['{pet} is all scrubbed! Now the shower!', 'Now rinse {pet} with the shower!'],
  'bath.soapfirst': ['Oops, no soap on {pet} yet! Soap first!'],
  'bath.scrubfirst': ['{pet} is still messy! Scrub first!'],
  // Both drip lines name the pet too, so they stay on device speech.
  'bath.drips': ['{pet} is {messy}! Scrub scrub! Careful, it can drip down.'],
  'bath.drip': ['Drip! It ran down on {pet}. Start at the top!'],
  'bath.clean': ['Squeaky clean!', 'All clean! Thank you!'],
} satisfies Record<string, string[]>;
