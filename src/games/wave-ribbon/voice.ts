// What this game says, keyed by line id; src/content/voice-script.ts gathers every game's lines into SCRIPT.
export const VOICE = {
  // Wave Ribbon: a pulse runs along a ribbon; the bead rises and settles in place while the wave reaches the flag.
  'game.wave-ribbon': ['Wave Ribbon, {name}!'],
  'wave-ribbon.instruct.1': ['Tap Send. Watch the bead and the flag.'],
  'wave-ribbon.instruct.2': ['Send a small pulse and a tall pulse. Then pick the matching picture.'],
  'wave-ribbon.instruct.3': ['Test a small pulse and a tall pulse. Check which picture fits the marks.'],
  'wave-ribbon.observe-first': ['Tap Send and watch the pulse reach the flag.'],
  'wave-ribbon.need-both': ['Send both small and tall first, so you can compare them.'],
  'wave-ribbon.same-size': ['Both pulses are the same size. Switch one lane to compare small and tall.'],
  'wave-ribbon.pick-card': ['Tap a picture first, then press Check.'],
  'wave-ribbon.wrong-height': ['Watch how high the bead goes on this pulse.'],
  'wave-ribbon.wrong-sideways': ['The bead goes up and down in place. Only the wave travels.'],
  'wave-ribbon.equal-arrival': ['Look at the time marks. Both pulses reach the flag at the same mark.'],
  'wave-ribbon.ready-done': ['You got it! Tap the tick when you are done.'],
  // Level 4 (grown-up), two pulses meet: its own prefix, device speech until the clips are rendered.
  'ribbonmeet.instruct': [
    'Set the right pulse, send both and watch them meet. Then pick what happens after they meet.',
  ],
  'ribbonmeet.send-first': ['Tap Send and watch the two pulses meet.'],
  'ribbonmeet.look-alike': [
    'Two tall pulses look the same passing or bouncing. Make the right one small, or turn it upside down.',
  ],
  'ribbonmeet.watch-through': ['Send them and watch until both reach the far ends.'],
  'ribbonmeet.wrong-bounce': ['Watch which side the tall pulse ends on. It carries on through.'],
  'ribbonmeet.wrong-vanish': [
    'Watch after they meet. Even when the ribbon goes flat for a moment, both pulses come out the other side.',
  ],
  'ribbonmeet.right': ['Yes: they add while they overlap, then each carries on as before. Tap the tick.'],
  'ribbonmeet.help-run': ['A tall pulse up and a tall pulse down. Watch the middle, then watch both ends.'],
  'ribbonmeet.help-pick': ['This picture matches: each pulse carries on through the other.'],
} satisfies Record<string, string[]>;
