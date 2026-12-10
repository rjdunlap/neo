// What Mixing Room says, keyed by line id; src/content/voice-script.ts gathers every game's lines into SCRIPT.
// Every count, letter and paint is a slot, so these lines stay on device speech.
export const VOICE = {
  'mixing-room.title': ['Mixing Room'],
  'mixing-room.start': ['Pour whole jars to match the sample. Tap Check when you’re ready.'],
  'mixing-room.start.room': [
    'Pour whole jars to match the sample. Tap Check when you’re ready. Keep an eye on the room in the vat.',
  ],
  'mixing-room.start.order': [
    'Pour whole jars to match the sample. Fill the order: exactly {order} drops. Tap Check when you’re ready.',
  ],
  'mixing-room.sample': ['The sample is {recipe}.'],
  'mixing-room.full': ['That jar needs {needs} spaces. You have {left}.'],
  'mixing-room.first': ['Pour a jar first.'],
  'mixing-room.short': ['That’s the right colour, but the order is {order} drops. You have {drops}.'],
  'mixing-room.more': ['There’s a bigger share of {paint} in your vat.'],
  'mixing-room.less': ['There’s a smaller share of {paint} in your vat.'],
  'mixing-room.stuck': ['Nothing left fits to fix it. Try Undo.'],
  'mixing-room.hint.pour': ['Try jar {letter}.'],
  'mixing-room.hint.undo': ['Take the last jar back with Undo.'],
  'mixing-room.hint.check': ['That matches. Tap Check.'],
  'mixing-room.best': ['You matched it in {n} jars, the fewest for this recipe.'],
  'mixing-room.more-jars': ['You matched it in {n} jars. Fewest for this recipe is {par}.'],
  'mixing-room.order.best': ['You filled the order in {n} jars, the fewest for this order.'],
  'mixing-room.order.more-jars': ['You filled the order in {n} jars. Fewest for this order is {par}.'],
};
