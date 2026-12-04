// What this game says, keyed by line id; src/content/voice-script.ts gathers every game's lines into SCRIPT.
export const VOICE = {
  'game.drift-cards': ['Drift cards!'],
  'drift.instruct.1': [
    'The arrows show which way the sea is moving. Where will the card wash up? Tap a beach.',
  ],
  'drift.instruct.2': ['{friend} wants a card. Which boat should drop it?'],
  'drift.landed': ['Found by {friend} on the {beach} beach!'],
  'drift.first': ['It went this way. Follow the arrows with it next time.'],
  'drift.wrong.1': ['Not there. Follow the arrows: it goes {dir}, then {dir2}.'],
  'drift.wrong.2': ["That one reached {friend2}. Which boat's arrows lead to {friend}?"],
  'drift.hint.1': ['Follow it all the way.'],
  'drift.hint.2': ['Try this boat.'],
  'drift.real': [
    'Scientists drop wooden drift cards into the sea and ask the people who find them to say where. That shows where the water went.',
  ],
  'drift.done': ['Every card was found!'],
  'drift.instruct.3': [
    'Some of the sea is foggy. The cards came back from these beaches. Which arrows fit every card?',
  ],
  'drift.wrong.3': ['With these arrows, card {n} would wash up here, but {friend} found it there.'],
  'drift.hint.3': ["Card {n} can't land where it was found with this one."],
  'drift.hint.3fit': ['These arrows send every card home. Press the green check.'],
  'drift.right.3': ['Yes! These arrows send every card to the beach where it was found.'],
  'drift.limits': ['Real currents change with the wind and the tides. This pretend sea stays still.'],
  'drift4.instruct': ['We only have two cards. Which two boats would tell us which patch is under the fog?'],
  'drift4.drop': ['These two land somewhere different for every patch, so whatever they show tells us.'],
  'drift4.same': [
    "With patch {a} or patch {b}, both cards land in the same places, so we still couldn't tell.",
  ],
  'drift4.blind': ["This boat's card never goes into the fog."],
  'drift4.hint': ["Start with this boat. Which other card splits the patches it can't?"],
  'drift4.read': ['The cards came back. Which patch sends both where they were found?'],
  'drift4.real': [
    'Researchers dropped drift cards from several places and used the reported finds to learn where the water went.',
  ],
  'drift5.instruct': [
    "There's an island in the sea, and {friend} lives on it. Where will the card wash up? Tap a beach or the island.",
  ],
  'drift5.shore': ['It ran into the island! {friend} found it on the shore.'],
  'drift5.round': ['The island split the current. This card went round it on the {side}.'],
  'drift6.summer': ['In summer the wind blows this way. Watch where the cards wash up.'],
  'drift6.flag': ["Now it's winter, and the wind turns round. Tap the flag."],
  'drift6.instruct': ['The currents turned with the wind. Where will each card wash up now? Tap a beach.'],
  'drift6.moved': ['Same boat, new beach! The wind turned the current.'],
  'drift6.same': ['Same beach as in summer. This card only rode the currents going down.'],
  'drift6.same.2': ['Same beach as in summer, by a different way.'],
  'drift6.wrong': ["That's where it went in summer. The arrows have turned. Follow them now."],
  'drift6.real': [
    'In some seas the wind turns round with the seasons, and the currents near the top of the water turn round with it.',
  ],
  'drift7.instruct': [
    'Four patches could be under the fog, and we only have two cards. Which two boats would tell all four apart?',
  ],
  'drift7.drop': ['These two land a different way for every patch, so whatever they show tells us.'],
  'drift7.hint': [
    'This card tells some patches apart. Which other card splits the patches that still look the same?',
  ],
} satisfies Record<string, string[]>;
