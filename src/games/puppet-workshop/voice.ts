// What this game says, keyed by line id; src/content/voice-script.ts gathers every game's lines into SCRIPT.
// Every line is about this box on screen, never about real machines (docs/definitions/puppet-workshop.md, decision 3).
export const VOICE = {
  'game.puppet-workshop': ['Puppet workshop, {name}!'],
  'workshop.instruct.turn': ['Tap the crank to make your show move!'],
  'workshop.instruct.ask.bow': ['Make the bird bow when the flower looks at it!'],
  'workshop.instruct.ask.stretch': ['Make the bird stretch up when the flower looks at it!'],
  'workshop.instruct.show': ['Your show! Fit the cam the way you like, then take a bow.'],
  'workshop.refit': ['Flip! The bump is on the other side now.'],
  'workshop.bowed': ['The bird bowed to the flower!'],
  'workshop.stretched': ['The bird stretched up to the flower!'],
  'workshop.not.bow': ['That was a stretch. Can you make it bow?'],
  'workshop.not.stretch': ['That was a bow. Can you make it stretch?'],
  'workshop.met': ['Just what your friend asked for!', 'What a show!'],
  'workshop.hint': ['Try the cam the other way round.'],
  'workshop.bow': ['Take a bow!'],
  // Level 3, two riders.
  'workshop.instruct.ask.turns': ['Make the two birds take turns when the flower looks!'],
  'workshop.instruct.ask.together': ['Make the two birds move together when the flower looks!'],
  'workshop.turns': ['They took turns!'],
  'workshop.together': ['They moved together!'],
  'workshop.not.turns': ['They moved together. Can you make them take turns?'],
  'workshop.not.together': ['They took turns. Can you make them move together?'],
  'workshop.hint.two': ['Try one cam the other way round.'],
} satisfies Record<string, string[]>;
