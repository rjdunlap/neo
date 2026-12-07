// What this game says, keyed by line id; src/content/voice-script.ts gathers every game's lines into SCRIPT.
export const VOICE = {
  'game.little-helpers': ['Little helpers!'],
  'helpers.tap': ['Tap it! A little helper will carry it home.'],
  'helpers.send': ['Tap it to send helpers. This one needs {n}!'],
  'helpers.count': ['This one needs {n} helpers. Send them, then blow the whistle!'],
  'helpers.more': ['{m} helpers are here. It needs {n}. How many more?'],
  'helpers.heavy': ['Too heavy! It needs {n} helpers.'],
  'helpers.extra': ['Too many! It only needs {n}.'],
  'helpers.groups': [
    '{n} of them, and each one needs {m} helpers. Tap each one to send it a team, then blow the whistle!',
  ],
  'helpers.team.full': ['This one has {m}! Try another one.'],
  'helpers.split': [
    '{total} helpers, and two things to carry. One needs {a}, and one needs {b}. Send helpers to each, then blow the whistle!',
  ],
  'helpers.split.wrong': ['Not yet! One needs {a} and one needs {b}. {a} and {b} make {total}.'],
  'helpers.split.total': ['{a} and {b} make {total}!'],
  'helpers.strong': [
    'This one needs {n}. Big helpers count for two! Send any team that makes {n}, then blow the whistle.',
  ],
  'helpers.strong.short': ['Too heavy! It needs {n}. A big helper counts for two.'],
  'helpers.strong.extra': ['Too many! It only needs {n}. A big helper counts for two.'],
  'helpers.groups.short': ['Too heavy! {m} helpers for each one. Count by {m}: {list}.'],
  'helpers.groups.extra': ['Too many! {m} helpers for each one. Count by {m}: {list}.'],
  'helpers.groups.total': ['{n} groups of {m} make {total}!'],
  'helpers.lift': ['Heave ho!', 'Lift!'],
  'helpers.done': ['Everything is home! Thank you, helpers!'],
  'helpers.busy': ['Everyone is busy helping!', 'All the helpers are already helping!'],
  'helpers.whistle.empty': ['Send some helpers first! Tap it.'],
  'helpers.whistle.fill': ['Send helpers to fill every ring. When the rings are all full, blow the whistle!'],
  'helpers.whistle.notfull': [
    'Not full yet! Fill every ring.',
    'Some rings are still empty. Send more helpers!',
  ],
  'helpers.full': ["It's full! Blow the whistle!", 'Every ring is full. Blow the whistle!'],
  // The pet's lesson at level 5 and its see-why (docs/definitions/pet-lessons.md): device speech until `helperslesson` is rendered.
  'helperslesson.watch': [
    'Look! It needs {n}, and some are already holding on: {m}. I start at {m} and count on!',
  ],
  'helperslesson.made': ['{m} and {gap} more make {n}. So it needed {gap} more!'],
  'helperslesson.think': [
    'It needs {n}. I could count everyone from one, but I can already see {m} holding on. So I start at {m} and count on.',
  ],
  'helperslesson.why': [
    'I counted on {gap} to reach {n}. {m} plus {gap} makes {n}, so it needed {gap} more.',
  ],
  'helperslesson.start': ['Your turn to count on from {m}. I will send the first one: {next}...'],
  'helperslesson.finish': ['You finish! Count on to {n}, then blow the whistle.'],
  'helperslesson.you': ['Your turn! Start at {m}, count on to {n}, then blow the whistle.'],
  'helperslesson.seewhy': ['Start at the ones holding on, {m}, and count on to {n}.'],
  'helperslesson.gap': ['{gap} more!', 'It needs {gap} more!'],
  // Level 6's lesson (equal groups) and see-why.
  'helperslesson.groups.watch': [
    'Look! {n} of them, and each one needs {m} helpers. I send a team of {m} to each one.',
  ],
  'helperslesson.groups.made': ['{n} teams of {m}. Count by {m}: {list}. That makes {total}!'],
  'helperslesson.groups.think': [
    'Each one needs {m}. Every team is the same size, so I do not count from one. I count by {m}: {list}.',
  ],
  'helperslesson.groups.start': [
    'Your turn. I send the first team of {m}. You send the others, then blow the whistle.',
  ],
  'helperslesson.groups.you': ['Your turn! A team of {m} for each one, then blow the whistle.'],
  'helperslesson.groups.seewhy': ['Each one needs {m}. Count by {m}: {list}.'],
  // Level 8's lesson (a big helper counts two).
  'helperslesson.strong.watch': ['It needs {n}. Watch: a big helper is as strong as two little ones!'],
  'helperslesson.strong.think': [
    'It needs {n}. A big helper is as strong as two little ones, so I count two for each big one, then one for each little one.',
  ],
  'helperslesson.strong.made': ['Big ones count two, little ones count one. That makes {n}!'],
  'helperslesson.strong.start': [
    'Your turn. I send one big helper: that is two already. You make {n}, then blow the whistle.',
  ],
  'helperslesson.strong.you': ['Your turn! Make {n}: a big helper counts two. Then blow the whistle.'],
} satisfies Record<string, string[]>;
