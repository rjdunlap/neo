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
  // Level 4, Two kinds of growing (docs/definitions/life-story-lab-4.md): a meadow grasshopper, sourced only for three
  // stages, a wingless look-alike nymph that sheds its tight outer skin as it grows, and wings at adulthood.
  'life.four.ask.watch': ['Here is a grasshopper! Slide the ribbon and take a snapshot of each stage.'],
  'life.four.stage.egg': ['Grasshopper eggs hidden in the soil.'],
  'life.four.stage.nymph': ['A nymph hatched! It looks like a little grasshopper with no wings.'],
  'life.four.stage.adult': ['An adult grasshopper! Now it has full wings.'],
  'life.four.moult': ['It grew bigger and shed its tight outer skin.'],
  'life.four.ask.pair': ['What is new on the adult grasshopper?'],
  'life.four.pair.done': ['Wings and size! Its body kept the same shape, with no chrysalis.'],
  'life.four.ask.chrysalis': [
    'Only the butterfly hangs in a still case while its body changes. Tap the chrysalis!',
  ],
  'life.four.ask.nymph': [
    'Look at the young ones right after the egg. Which young insect already looks like a little grown-up?',
  ],
  'life.four.nudge.chrysalis': ['Look on the butterfly’s row for the still case hanging from a leaf.'],
  'life.four.nudge.caterpillar': [
    'The caterpillar looks very different from the butterfly! Look at the grasshopper’s young one.',
  ],
  'life.four.nudge.afterEgg': ['Tap the young one right after the egg!'],
  'life.four.got.chrysalis': [
    'The chrysalis! A butterfly needs a chrysalis, and a grasshopper never makes one.',
  ],
  'life.four.got.nymph': [
    'The nymph! It already has a grasshopper’s shape. It just needs to grow and get wings.',
  ],
  'life.four.look': ['Look closely at both rows.'],
  'life.four.done': ['Two different ways to grow! A butterfly has four stages, and a grasshopper has three.'],
} satisfies Record<string, string[]>;
