// What this game says, keyed by line id; src/content/voice-script.ts gathers every game's lines into SCRIPT.
// The `life.*` prefix is not rendered, so every line stays on device speech until a voice session renders it.
// Only facts the definition's opened source supports (docs/definitions/life-story-lab.md): no eating, legs or day counts.
export const VOICE = {
  'life.title': ['Butterfly story'],
  'life.ask.watch': ['Slide the ribbon to watch a butterfly’s life. In real life this takes many days.'],
  'life.ask.snap': ['Stop at each picture and take a snapshot!'],
  'life.stage.egg': ['A tiny egg on a milkweed leaf.'],
  'life.stage.caterpillar': ['A caterpillar hatched!'],
  'life.stage.chrysalis': ['The caterpillar made a chrysalis. It changes inside.'],
  'life.stage.butterfly': ['A butterfly came out!'],
  'life.moult': ['It grew bigger and shed its skin.'],
  'life.back': ['Looking back.'],
  'life.ask.compare': ['What is new on the butterfly?'],
  'life.ask.compare.caterpillar': ['What is new on the caterpillar?'],
  'life.ask.compare.chrysalis': ['What is new on the chrysalis?'],
  'life.change.wings': ['Wings!'],
  'life.change.shape': ['A whole new shape.'],
  'life.change.size': ['It got much bigger.'],
  'life.change.head': ['Now it has a head.'],
  'life.change.still': ['It stays still.'],
  'life.look': ['Look closely at the two pictures.'],
  'life.finish': ["Tap the basket when you're done."],
  'life.done': ['You watched it all change!'],
} satisfies Record<string, string[]>;
