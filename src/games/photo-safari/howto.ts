import type { GameHowTo } from '../types';

/** The grown-ups' how-to card for this game; src/content/howto.ts gathers every card into HOW_TO. */
export const HOW_TO: GameHowTo = {
  goal: 'Take the photos asked for: listen to a description, or tell the pet which animal to photograph.',
  steps: [
    { to: 1, text: 'Tap any animal to take its photo.' },
    {
      from: 13,
      to: 13,
      text: 'One big friend stands in the meadow. Touch anywhere: click, its photo flies to the album, and the next friend walks in. Say what each friend is doing.',
    },
    { from: 13, to: 13, text: 'Six photos, one of each friend, fill the album.' },
    { from: 2, to: 2, text: 'Listen for the animal named, then tap it to take its photo.' },
    {
      from: 3,
      to: 3,
      text: 'Listen for the animal and what it is doing, like "the bunny jumping", then tap it.',
    },
    {
      from: 4,
      to: 4,
      text: 'Listen for the animal and where it is, like "the duck under the tree", then tap it.',
    },
    {
      from: 5,
      to: 5,
      text: 'All three animals are the same kind. Listen for what it is doing and where it is, like "the cat sleeping behind the bush". Two fit each clue alone; tap the one that fits both.',
    },
    {
      from: 6,
      to: 6,
      text: 'Listen for what the animal is not doing, like "the animal that is not sleeping", then tap it.',
    },
    {
      from: 7,
      to: 7,
      text: 'Use both clues: what the animal is doing and where it is. Two animals fit each clue alone; tap the one that fits both.',
    },
    {
      from: 8,
      to: 8,
      text: 'Tap the camera to photograph the whole meadow; the photo stays pinned at the top. A puff hides everyone, and one friend changes one thing: what it is doing, or (in the third and fourth photos) where it is. Compare with the photo and tap that friend.',
    },
    {
      from: 9,
      to: 9,
      text: 'The pet says something about one animal, like "the duck is sleeping in the pond". Tap that animal to photograph it, then look at the photo: thumbs up if it is true, thumbs down if it is not. Two claims each round are true and two are not.',
    },
    {
      from: 10,
      to: 10,
      text: 'One animal sparkles: the friend wants its photo, but the pet cannot tell which. Tap a picture word only the sparkly animal has, then press Tell. If two animals fit, the pet asks "Which one?"',
    },
    {
      from: 11,
      to: 11,
      text: 'One animal sparkles. Every picture word fits two animals, so tap a doing word and a place word that together fit only the sparkly one, then press Tell.',
    },
    {
      from: 12,
      to: 12,
      text: 'Three friends are each doing something different. Listen for the doing word, like "Who is sleeping?", then tap that friend.',
    },
    {
      from: 14,
      to: 15,
      text: "A visiting friend has picked one animal for a secret photo; it lies face down in the friend's thought bubble. Tap a picture question, like the sleeping or tree card: the friend answers yes or no, and the animals that don't fit step away and sit. When one is left it sparkles; tap it, and the photo flips over to match.",
    },
    {
      from: 15,
      to: 15,
      text: 'Ask the question that sends the most away: a doing word splits six friends three and three, a place only two and four. Tapping a friend among three or more is a guess.',
    },
    {
      from: 16,
      to: 17,
      text: 'The longbell has new seed pods: did the bee or the butterfly bring its pollen? Can we tell yet? Tap the magnifier if the photos fit both.',
    },
    {
      from: 16,
      to: 17,
      text: 'Find the photo that tells them apart: tap a ringed flower or friend for a close-up, then tap who it was.',
    },
    {
      from: 18,
      to: 18,
      text: 'Night sky: listen for the Moon, the cloud or the star, and tap it. Last, find the brightest light.',
    },
    {
      from: 21,
      to: 21,
      text: 'Night friends: tap the owl, the bat or the fireflies. Last, find the friend who is asleep.',
    },
    {
      from: 19,
      to: 19,
      text: "A friend's photo shows only part of the meadow. Tap it to see all of it, then thumbs up if what they said is still true.",
    },
    {
      from: 20,
      to: 20,
      text: 'Two friends took photos from opposite sides. Compare both pictures and tap the thing that was pasted into only one photo.',
    },
  ],
  finish: [
    { from: 16, to: 16, text: 'The round ends when she taps the friend the photos show brought the pollen.' },
    {
      from: 17,
      to: 17,
      text: "The round ends when she taps the friend a photo shows brought the pollen, or taps Can't tell with every photo taken when none decides.",
    },
    { from: 19, to: 19, text: 'Judge four photos to fill the album.' },
    { from: 20, to: 20, text: 'Peel the pasted-in thing off four photos to fill the album.' },
    { to: 18, text: 'The round ends when the photos asked for are taken.' },
    { from: 21, to: 21, text: 'The round ends when the photos asked for are taken.' },
  ],
  note: [
    {
      from: 17,
      to: 17,
      text: "Sometimes every photo still can't tell: then Can't tell, after looking everywhere, is the answer.",
    },
    {
      from: 16,
      to: 17,
      text: "Can't tell is a good answer: an idea can fit the photos without being shown by them. Checking an idea while both still fit is free; only claiming against a deciding photo counts as a miss. These photos file nothing in the journal.",
    },
    { from: 18, to: 18, text: 'The night photos file nothing in the journal.' },
    { from: 21, to: 21, text: 'The night photos file nothing in the journal.' },
    { from: 19, to: 19, text: 'The visitor took these photos, so they file nothing in the journal.' },
    { from: 20, to: 20, text: 'These photos file nothing in the journal.' },
    {
      to: 15,
      text: 'Each action she successfully photographs is added to her discovery journal in the treehouse.',
    },
  ],
};
