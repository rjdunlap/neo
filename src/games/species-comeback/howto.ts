import type { GameHowTo } from '../types';

/** The grown-ups' how-to card for this game; src/content/howto.ts gathers every card into HOW_TO. */
export const HOW_TO: GameHowTo = {
  goal: 'Pair the turtles so the next hatchlings come from distant relatives, then settle them somewhere with everything they need.',
  steps: [
    {
      from: 1,
      to: 3,
      text: 'Tap two turtles to put them in a nest; tap a nest to undo it. Each nest needs one mother and one father.',
    },
    { from: 1, to: 1, text: 'Brothers and sisters never share a nest.' },
    {
      from: 2,
      to: 3,
      text: 'Nor cousins, nor an aunt or uncle with a niece or nephew: follow the lines up to the grandparents.',
    },
    {
      from: 4,
      to: 4,
      text: "Read the keeper's note, then tap the plan that fits this year and the card that says why. The plan's pairs go into the nests by themselves.",
    },
    {
      from: 5,
      to: 5,
      text: 'Tap two turtles for each nest, one mother and one father: never brothers and sisters, cousins, or an aunt or uncle with a niece or nephew.',
    },
    {
      from: 5,
      to: 5,
      text: "Each place already has one turtle: no nest's young may have close family there.",
    },
    { from: 2, text: 'Swipe the tree sideways on an upright phone.' },
    { to: 2, text: 'Press Spring when every nest is full.' },
    {
      from: 3,
      to: 4,
      text: 'Press Spring when the nests are full, then pick the place with every need on the card.',
    },
    { from: 5, to: 5, text: 'After Spring, tap a brood, then a place it may go to.' },
  ],
  finish: [
    { from: 1, to: 2, text: 'Hatchlings appear under every nest.' },
    { from: 3, to: 4, text: 'The hatchlings walk to their new home.' },
    { from: 5, to: 5, text: 'Each brood walks to its new home.' },
  ],
  note: [
    { from: 1, to: 3, text: 'Several plans are right; any plan the rule allows is a good plan.' },
    {
      from: 1,
      to: 3,
      text: 'Undoing a nest, hearing a name and pressing Spring too early are never counted.',
    },
    {
      from: 1,
      to: 3,
      text: 'A pair the rule forbids counts as a miss, with the shared relative shown; after two, the next good pair glows, which counts as a hint.',
    },
    { from: 3, to: 4, text: 'A place missing a need counts as a miss, with the need named.' },
    {
      from: 4,
      to: 4,
      text: "Both of the keeper's plans follow the rule; the note says which fits this year. Picking the other, or a reason that does not match, counts as a miss with the trade explained; after two, the fitting card glows, which counts as a hint. Hearing the note or a name is never counted.",
    },
    {
      from: 5,
      to: 5,
      text: 'A pair the rule forbids, a nest whose young would have nowhere to go, or a brood sent to a place with family counts as a miss with the relative shown; after two, the next good move glows, which counts as a hint. Undoing a nest, lifting a brood and hearing a name or a sign are never counted.',
    },
  ],
};
