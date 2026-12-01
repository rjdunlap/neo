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

  // Levels 7–8, Notes and the model: notes say how much was lit, never which side. Kept out of the rendered clip
  // prefixes (scripts/voice-clips/clips.mjs), so device speech carries them.
  'moonwindow7.note': ['This note says {amount}.'],
  'moonwindow7.instruct': ['Move the Moons until every note agrees.'],
  'moonwindow7.select': ['From here it has {has}. The note says {note}.'],
  'moonwindow7.miss': ['The {tag} Moon has {has} from here. Its note says {note}.'],
  'moonwindow7.right': ['Now the model agrees with every note!'],
  'moonwindow7.done': ['You mended the model!'],
  'moonwindow8.instruct': ['Where could the Moon have been when we made this note?'],
  'moonwindow8.fits': ['This one fits.'],
  'moonwindow8.not': ['Not this one.'],
  'moonwindow8.canttell': ['Right! Two places fit this note. Which note could tell them apart?'],
  'moonwindow8.might': ['It might have been here. It might have been there too. Can we tell yet?'],
  'moonwindow8.still': ["Still can't tell."],
  'moonwindow8.same': ['{note} again. Both places still fit.'],
  'moonwindow8.envelope.same': ['Another note from the same time.'],
  'moonwindow8.envelope.before': ['A note from some days before.'],
  'moonwindow8.envelope.after': ['A note from some days after.'],
  'moonwindow8.miss.place': ['Some days {when}, this place had {has}. The note says {note}.'],
  'moonwindow8.miss.canttell': ['This note tells us.'],
  'moonwindow8.right': ['That place fits both notes!'],
  'moonwindow8.done': ['You kept both places until a note told them apart!'],

  // Levels 9–10, Eclipses: Earth's shadow on the orbit picture, then the tilted path seen edge-on around the year. Kept
  // out of the rendered clip prefixes, so device speech carries them. No viewing advice, equipment or real dates.
  'moonwindow9.instruct': ["Move the Moon to match the picture. Watch Earth's shadow!"],
  'moonwindow9.instruct.solar': [
    'Only the path picture is used here: put the Moon where its small shadow hits Earth.',
  ],
  'moonwindow9.shadow': ["Earth's shadow always points away from the Sun."],
  'moonwindow9.lunar': ["The Moon is in Earth's shadow. It looks dark red."],
  'moonwindow9.miss.phase': ['From here it has {has}. Move until the Moon has {want}.'],
  'moonwindow9.miss.inshadow': ['Here Earth blocks the sunlight, making a dark red full Moon, not {want}.'],
  'moonwindow9.miss.lunar': ["Out here the Moon is not in Earth's shadow. Move it behind Earth."],
  'moonwindow9.miss.solar': [
    "Here the Moon's small shadow misses Earth. Put the Moon between the Sun and Earth.",
  ],
  'moonwindow9.right': ['Yes! The path and the view match.'],
  'moonwindow9.done': ['You told shadows and phases apart!'],
  'moonwindow10.instruct': [
    "Visit each stop around the year, mark both places where the full Moon lines up with Earth's shadow, then Check.",
  ],
  'moonwindow10.in': ["Here the full Moon goes right into Earth's shadow."],
  'moonwindow10.above': ["Here the full Moon passes above Earth's shadow."],
  'moonwindow10.below': ["Here the full Moon passes below Earth's shadow."],
  'moonwindow10.tilt': [
    "In real life the Moon's path tilts only a little. We draw it tilted more so you can see it.",
  ],
  'moonwindow10.miss.above': ["Look edge-on: here the full Moon passes above Earth's shadow."],
  'moonwindow10.miss.below': ["Look edge-on: here the full Moon passes below Earth's shadow."],
  'moonwindow10.miss.count': [
    "Mark both places around the year where the full Moon lines up with Earth's shadow.",
  ],
  'moonwindow10.right': ['Both eclipse places found!'],
  'moonwindow10.done': ['That is why eclipses only happen at two parts of the year!'],
} satisfies Record<string, string[]>;
