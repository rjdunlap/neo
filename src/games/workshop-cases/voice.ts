// What this game says, keyed by line id; src/content/voice-script.ts gathers every game's lines into SCRIPT.
// The `workshopcases` prefix stays outside the voice-clip PREFIXES: device speech, nothing rendered in the build.
export const VOICE = {
  'workshopcases.title': ['Workshop Cases'],
  'workshopcases.instruct.1': [
    'Read the table. Each neighbor tested a cart. Build one cart that passes all four. Try is free; Give checks it.',
  ],
  'workshopcases.instruct.2': [
    'Read the table and build one cart that passes all four. Watch out for the low gate!',
  ],
  'workshopcases.instruct.3': ['Build one cart that passes all four. Can you do it with only two parts?'],
  'workshopcases.inspect': ['{who}’s cart has {parts}.'],
  'workshopcases.inspect.none': ['{who}’s cart is empty.'],
  'workshopcases.empty': ['The bench is empty. Tap a part, then a socket.'],
  'workshopcases.pick': ['Now tap a socket on the cart.'],
  'workshopcases.pass.try': ['It passes all four! Give it when you are ready.'],
  'workshopcases.fail.socket': ['It stops at the {condition}. Nothing on the cart handles that yet.'],
  'workshopcases.fail.gate': ['Too tall for the low gate! {part} sticks up.'],
  'workshopcases.give': ['Not yet.'],
  'workshopcases.same': ['That is the same cart as before.'],
  'workshopcases.glow': ['Look at the glowing socket. The glowing part could help there.'],
  'workshopcases.installed': ['I put {part} in the {socket} socket.'],
  'workshopcases.removed': ['I took the part out of the {socket} socket.'],
  'workshopcases.nohint': ['This cart already passes. Give it!'],
  'workshopcases.done': ['It passes all four! The neighbors want one too.'],
  'workshopcases.fewest': ['Only two parts. That is the fewest on this bench!'],
  'workshopcases.more': ['Built with three parts. Two parts can do it too!'],
};
