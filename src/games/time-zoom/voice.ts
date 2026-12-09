// What this game says, keyed by line id; src/content/voice-script.ts gathers every game's lines into SCRIPT.
// No line says anything died out (docs/deep-dives/subjects/deep-time.md, decision 3).
export const VOICE = {
  'timezoom.title': ['Time zoom!'],
  'timezoom.instruct': ['Zoom in to the piece of the line where it lived, then hang it.'],
  'timezoom.instruct4': ['Zoom in to where it lived, then look closer and hang it.'],
  'timezoom.earth': [
    "This line is all of Earth's story, from Earth forming, about 4 and a half billion years ago, to now.",
  ],
  'timezoom.card.stromatolites': [
    'Stromatolites, the oldest known fossils of living things, about 3 and a half billion years ago.',
  ],
  'timezoom.card.anomalocaris': ['Anomalocaris, 510 to 505 million years ago.'],
  'timezoom.card.arthropleura': [
    'Arthropleura, a giant millipede as long as a small car, 346 to 290 million years ago.',
  ],
  'timezoom.card.stegosaurus': ['Stegosaurus, 152 to 145 million years ago.'],
  'timezoom.card.iguanodon': ['Iguanodon, 140 to 110 million years ago.'],
  'timezoom.card.tyrannosaurus': ['Tyrannosaurus, 68 to 66 million years ago.'],
  'timezoom.view': ['From {from} to {to} years ago.'],
  'timezoom.viewNow': ['From {from} years ago to now.'],
  'timezoom.older': ['{name} lived {dates}. This piece is {piece}, {how}.'],
  'timezoom.younger': ['{name} lived {dates}. This piece is {piece}, not long enough ago.'],
  'timezoom.pickFirst': ['Tap the piece where it lived first.'],
  'timezoom.hang': ['Now it has room. Drag the card onto the line where it lived, then tap Hang it.'],
  'timezoom.dragFirst': ['Drag the card onto the line first.'],
  'timezoom.nearer': ['{name} lived {dates}. That is nearer now than the {mark} mark.'],
  'timezoom.olderMark': ['{name} lived {dates}. That is older than the {mark} mark.'],
  'timezoom.glowPiece': ['Look, the glowing piece holds its dates.'],
  'timezoom.glowLine': ['Look, the glowing part of the line is where it goes.'],
  'timezoom.hung': ['{name}, {dates}. It fits here.'],
  'timezoom.next': ["Back to Earth's whole line. Here is another card."],
  'timezoom.finish.dino': [
    "{name} is in this thin end of Earth's story. Most of Earth's story came before the dinosaurs.",
  ],
  'timezoom.finish.anomalocaris': ["Most of Earth's story came before Anomalocaris too."],
  'timezoom.finish.arthropleura': ["Most of Earth's story came before Arthropleura too."],
  'timezoom.finish.stromatolites': ["Stromatolites are near the start of Earth's story."],
  'timezoom.finish2': ['{older} lived long, long before {younger}.'],
  'timezoom.finish3': [
    "Anomalocaris, then Arthropleura, then {dinosaur}. All three lived in the last billion years of Earth's story.",
  ],
  'timezoom.birds': ['Birds are dinosaurs too, the ones living today.'],
  // Level 4, A closer look (docs/definitions/time-zoom-closer-look.md).
  'timezoom.lookCloser': ['Now look closer. Open any piece you like.'],
  'timezoom.pickLook': ['Tap the piece where you want to look.'],
  'timezoom.lookAgain': ['Back out and look again.'],
  'timezoom.goesOn': ["{name}'s time goes on past {edge} years ago, into the next piece."],
  'timezoom.finish4': [
    "Up close, {name}'s {n} million years take up this much of the line. On Earth's whole line, they are a tiny sliver.",
  ],
  'timezoom.finish4long': [
    "{name}'s {n} million years are too long for one piece up close. On Earth's whole line, they are a tiny sliver.",
  ],
};
