// What Rhyme Rally says, keyed by line id; src/content/voice-script.ts gathers every game's lines into SCRIPT.
// The `rhyme-rally.*` prefix is not rendered, so every line stays on device speech until a voice session renders it.
// Words are passed in lower case so speech says them rather than spelling them.
export const VOICE = {
  'rhyme-rally.title': ['Rhyme Rally!'],
  'rhyme-rally.start': [
    'The band is waiting for the end of the song! Tap a picture to hear it in the line. When it rhymes, tap Play.',
  ],
  'rhyme-rally.start.2': [
    'Two pictures rhyme this time. Listen to how the words end, not how they start. Then tap Play.',
  ],
  'rhyme-rally.start.3': [
    'Your verse! Choose how the first line ends. Then find a picture that rhymes with it, and tap Play.',
  ],
  'rhyme-rally.start.4': [
    'Choose a second line that rhymes with the first and has the same number of beats. Tap a line to hear it, then tap Play.',
  ],
  'rhyme-rally.line': ['{line}'],
  'rhyme-rally.yes': ['{lead} and {end} rhyme!'],
  'rhyme-rally.again': ['{lead} and {end} rhyme too!'],
  'rhyme-rally.off': [
    '{lead} and {end} end differently. Listen to the ends: {lead}, {end}. Try another picture.',
  ],
  'rhyme-rally.beats': [
    'That line rhymes, but it has {beats} beats, and the first line has {target}. Count the dots, and try another line.',
  ],
  'rhyme-rally.look': ['{lead} and {end} look alike, but they do not sound alike. Try another line.'],
  'rhyme-rally.beats.free': ['That one rhymes but trips over the beat. Fun to hear, though!'],
  'rhyme-rally.off.free': ['{lead} and {end} do not rhyme, but that was a silly song!'],
  'rhyme-rally.next': ['Next verse!'],
  'rhyme-rally.next.free': ['Try another rhyme, or tap the arrow for the next verse.'],
  'rhyme-rally.last': ['Try another rhyme, or tap the arrow to sing the whole song.'],
  'rhyme-rally.lead': ['First, choose how the first line ends.'],
  'rhyme-rally.done': ['What a song! The band loved it.'],
  'rhyme-rally.hint': ['Try the one that glows.'],
};
