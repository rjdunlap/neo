// What Rainbreak says, keyed by line id; src/content/voice-script.ts gathers every game's lines into SCRIPT.
// The `rainbreak.*` prefix is not rendered, so every line stays on device speech until a voice session renders it.
export const VOICE = {
  'rainbreak.title': ['Rainbreak!'],
  'rainbreak.start': [
    'Rain is coming! Spell a helper with the letters, put it on a circle, then tap the cloud to make it rain.',
  ],
  'rainbreak.start.2': [
    'Two lanes of leaves! A fan blows leaves out of its lane and the next one. Spell helpers, then tap the cloud.',
  ],
  'rainbreak.start.3': ['Only one A this time! Spell helpers for both circles, then tap the cloud.'],
  'rainbreak.start.4': [
    'Two friends today, one on the bridge. A helper up high keeps both paths dry; a helper down low only keeps the bottom path dry.',
  ],
  'rainbreak.start.5': [
    'The bridge crosses a leaf lane. A fan blows into the next lane too, so think about where it goes.',
  ],
  'rainbreak.start.6': ['The bridge crosses two leaf lanes. Choose which helpers go up high.'],
  'rainbreak.letter': ['{letter}.'],
  'rainbreak.helper.dam': ['Dam. D, A, M. A dam stops water.'],
  'rainbreak.helper.net': ['Net. N, E, T. A net catches the leaves in its lane.'],
  'rainbreak.helper.fan': ['Fan. F, A, N. A fan blows leaves away, out of its lane and the next one.'],
  'rainbreak.made': ['You spelled {word}! Tap a circle to put it there.'],
  'rainbreak.notword': ["That isn't a helper. Our helpers are dam, net and fan."],
  'rainbreak.placed': ['The {word} is ready.'],
  'rainbreak.back': ['Letters back in the tray.'],
  'rainbreak.spot.empty': ['Spell a helper first, then tap a circle.'],
  'rainbreak.preview': ["Let's see where the rain goes."],
  'rainbreak.full': ['Both circles have helpers. Tap the cloud to make it rain!'],
  'rainbreak.full.all': ['Every circle has a helper. Tap the cloud to make it rain!'],
  'rainbreak.miss.water': ['Water ran onto the path. A dam stops water.'],
  'rainbreak.miss.leaves': ['Leaves blew onto the path. A net or a fan stops leaves.'],
  'rainbreak.miss.both': ['Water and leaves reached the path. Try different helpers.'],
  'rainbreak.miss.bridge': [
    'The bottom path stayed dry, but rain reached the bridge. Only a helper up high keeps the bridge dry.',
  ],
  'rainbreak.clear': ['The path stayed clear! Off to the picnic!'],
  'rainbreak.clear.both': ['Both paths stayed clear! Off to the picnic!'],
  'rainbreak.hint': ['Try the one that glows.'],
};
