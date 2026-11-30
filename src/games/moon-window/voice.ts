// What this game says, keyed by line id; src/content/voice-script.ts gathers every game's lines into SCRIPT.
export const VOICE = {
  'game.moon-window': ['Moon window!'],

  // Moon Window: a round window on the night sky, a Later button, cards that match and compare how much is lit.
  'moonwindow.intro': ['Look out of the window!'],
  'moonwindow.instruct.look': ['Press the button to see how the Moon looks later.'],
  'moonwindow.instruct.big': ['Touch anywhere to see how the Moon looks later.'],
  'moonwindow.instruct.same': ['Which card looks the same as the window?'],
  'moonwindow.instruct.more': ['Which Moon shows more light?'],
  'moonwindow.instruct.less': ['Which Moon shows less light?'],
  'moonwindow.view.none': ['No Moon to see this time.'],
  'moonwindow.view.slice': ['A thin slice of Moon.'],
  'moonwindow.view.half': ['Half of it is lit.'],
  'moonwindow.view.most': ['Most of it is lit.'],
  'moonwindow.view.full': ['All of it is lit! A full Moon.'],
  'moonwindow.later': ['Some days later…'],
  'moonwindow.miss.same': ['This one has {has}. The window has {want}.'],
  'moonwindow.miss.compare': ['This one has {a}. That one has {b}.'],
  'moonwindow.right': ['It fits! The same Moon.', 'The same! It fits.'],
  'moonwindow.hint': ['Try the glowing card.'],
  'moonwindow.done': ['You looked at the Moon so carefully!', 'What a lot of Moon to see!'],

  // Levels 5–6, Linked views: a strip with one empty frame; the Moon moved round the Earth until the window matches.
  'moonwindow5.instruct': ['Which Moon goes in the empty frame?'],
  'moonwindow5.gap': ['What goes here?'],
  'moonwindow5.miss': ['This one has {has}. Before it came {before}, and after it came {after}.'],
  'moonwindow5.done': ['The record is whole again!'],
  'moonwindow6.instruct': ['Move the Moon until the window shows this Moon.'],
  'moonwindow6.predict': ['The window is shut. Where will the Moon look like this?'],
  'moonwindow6.sun': ['The Sun lights half of the Moon all the time.'],
  'moonwindow6.miss': ['From here it has {has}. We want {want}.'],
  'moonwindow6.right': ['From Earth, it looks just like that.'],
  'moonwindow6.done': ['You made every view!'],
} satisfies Record<string, string[]>;
