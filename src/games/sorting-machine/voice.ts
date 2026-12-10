// What this game says, keyed by line id; src/content/voice-script.ts gathers every game's lines into SCRIPT.
export const VOICE = {
  'game.sorting-machine': ['Sorting Machine!'],
  'sm.instruct.1': [
    'Tap a friend, then tap Send. Watch the sensor read the friend, and see what the door does!',
  ],
  'sm.instruct.hat': [
    'The sign says friends with a hat may come in. Pick the sensor the machine needs, then Check every friend.',
  ],
  'sm.instruct.whiskers': [
    'The sign says friends with whiskers may come in. Pick the sensor the machine needs, then Check every friend.',
  ],
  'sm.instruct.boots': [
    'The sign says friends with boots may come in. Pick the sensor the machine needs, then Check every friend.',
  ],
  'sm.instruct.both.hat-whiskers': [
    'The sign says only friends with a hat and whiskers may come in. Pick the gate the machine needs, then Check every friend.',
  ],
  'sm.instruct.both.hat-boots': [
    'The sign says only friends with a hat and boots may come in. Pick the gate the machine needs, then Check every friend.',
  ],
  'sm.instruct.both.whiskers-boots': [
    'The sign says only friends with whiskers and boots may come in. Pick the gate the machine needs, then Check every friend.',
  ],
  'sm.pick-friend': ['Tap a friend first, then Send.'],
  'sm.pick-first': ['Pick a sensor first. Tap the empty slot.'],
  'sm.door-open': ['The sensor read yes, so the door opened!'],
  'sm.door-shut': ['The sensor read no, so the door stayed shut.'],
  'sm.value-true': ['A star: the sensor read yes.'],
  'sm.value-false': ['A ring: the sensor read no.'],
  'sm.value-incomplete': ['A question mark: the machine has no sensor to read with yet.'],
  'sm.picked': ['Sensor in! Send a friend to try it, or tap Check.'],
  'sm.check-pass': ['Every friend got the door the sign wants. The machine is right!'],
  'sm.check-fail.hat': [
    "That door doesn't match the sign. The sign says friends with a hat may come in. Look at what the sensor read.",
  ],
  'sm.check-fail.whiskers': [
    "That door doesn't match the sign. The sign says friends with whiskers may come in. Look at what the sensor read.",
  ],
  'sm.check-fail.boots': [
    "That door doesn't match the sign. The sign says friends with boots may come in. Look at what the sensor read.",
  ],
  'sm.pick-gate-first': ['Pick a gate first. Tap the empty slot.'],
  'sm.gate-true': ['A star after the gate: the gate says yes.'],
  'sm.gate-false': ['A ring after the gate: the gate says no.'],
  'sm.gate-incomplete': ['A question mark: the machine has no gate to join the sensors yet.'],
  'sm.picked.and': [
    'The and gate is in. It says yes only when both sensors say yes. Send a friend to try it, or tap Check.',
  ],
  'sm.picked.or': [
    'The or gate is in. It says yes when either sensor says yes. Send a friend to try it, or tap Check.',
  ],
  'sm.check-fail.both.hat-whiskers': [
    "That door doesn't match the sign. The sign says only friends with both a hat and whiskers may come in. Look at what each sensor read.",
  ],
  'sm.check-fail.both.hat-boots': [
    "That door doesn't match the sign. The sign says only friends with both a hat and boots may come in. Look at what each sensor read.",
  ],
  'sm.check-fail.both.whiskers-boots': [
    "That door doesn't match the sign. The sign says only friends with both whiskers and boots may come in. Look at what each sensor read.",
  ],
  'sm.instruct.either.hat-whiskers': [
    'The sign says friends with a hat or whiskers may come in, and friends with both may come in too. Pick the gate the machine needs, then Check every friend.',
  ],
  'sm.instruct.either.hat-boots': [
    'The sign says friends with a hat or boots may come in, and friends with both may come in too. Pick the gate the machine needs, then Check every friend.',
  ],
  'sm.instruct.either.whiskers-boots': [
    'The sign says friends with whiskers or boots may come in, and friends with both may come in too. Pick the gate the machine needs, then Check every friend.',
  ],
  'sm.check-fail.either.hat-whiskers': [
    "That door doesn't match the sign. The sign says friends with a hat or whiskers, or both, may come in. Look at what each sensor read.",
  ],
  'sm.check-fail.either.hat-boots': [
    "That door doesn't match the sign. The sign says friends with a hat or boots, or both, may come in. Look at what each sensor read.",
  ],
  'sm.check-fail.either.whiskers-boots': [
    "That door doesn't match the sign. The sign says friends with whiskers or boots, or both, may come in. Look at what each sensor read.",
  ],
  'sm.check-pass.either.hat-whiskers': [
    'Every friend got the door the sign wants. The friend with a hat and whiskers came in too: or means one or both.',
  ],
  'sm.check-pass.either.hat-boots': [
    'Every friend got the door the sign wants. The friend with a hat and boots came in too: or means one or both.',
  ],
  'sm.check-pass.either.whiskers-boots': [
    'Every friend got the door the sign wants. The friend with whiskers and boots came in too: or means one or both.',
  ],
  'sm.send-other': ['Send the other friend too.'],
  'sm.done': ['You watched the sensor read each friend, and the door answered. Nice looking!'],
  'sm.help.send': ['Try this friend, and watch what the sensor reads.'],
  'sm.help.installed': ['I put in the sensor the sign asks for. Tap Check to try every friend.'],
  'sm.help.send.both': ['Try this friend, and watch what each sensor reads.'],
  'sm.help.installed.gate': ['I put in the gate the sign asks for. Tap Check to try every friend.'],
  // Level 5 (No hat needed): one line per sensor property, so device speech never fills a template.
  'sm.not.instruct.hat': [
    'The sign says friends with no hat may come in. Pick the part that goes after the sensor, then Check every friend.',
  ],
  'sm.not.instruct.whiskers': [
    'The sign says friends with no whiskers may come in. Pick the part that goes after the sensor, then Check every friend.',
  ],
  'sm.not.instruct.boots': [
    'The sign says friends with no boots may come in. Pick the part that goes after the sensor, then Check every friend.',
  ],
  'sm.not.check-fail.hat': [
    "That door doesn't match the sign. This friend has no hat, so the sensor read no, but the sign says friends with no hat may come in. Look at what the part after the sensor did.",
  ],
  'sm.not.check-fail.whiskers': [
    "That door doesn't match the sign. This friend has no whiskers, so the sensor read no, but the sign says friends with no whiskers may come in. Look at what the part after the sensor did.",
  ],
  'sm.not.check-fail.boots': [
    "That door doesn't match the sign. This friend has no boots, so the sensor read no, but the sign says friends with no boots may come in. Look at what the part after the sensor did.",
  ],
  'sm.not.check-pass.hat': [
    'Every friend got the door the sign wants. The sensor said no hat, and not turned that no into yes.',
  ],
  'sm.not.check-pass.whiskers': [
    'Every friend got the door the sign wants. The sensor said no whiskers, and not turned that no into yes.',
  ],
  'sm.not.check-pass.boots': [
    'Every friend got the door the sign wants. The sensor said no boots, and not turned that no into yes.',
  ],
  'sm.not.help.send.hat': [
    'Try this friend with no hat, and watch what the sensor reads and what the door does.',
  ],
  'sm.not.help.send.whiskers': [
    'Try this friend with no whiskers, and watch what the sensor reads and what the door does.',
  ],
  'sm.not.help.send.boots': [
    'Try this friend with no boots, and watch what the sensor reads and what the door does.',
  ],
  'sm.not.help.installed': ['I put in the part the sign asks for. Tap Check to try every friend.'],
  'sm.not.pick-first': ['Pick a part first. Tap the empty slot.'],
  'sm.not.picked.same': [
    "The same part is in. It passes the sensor's answer straight to the door. Send a friend to try it, or tap Check.",
  ],
  'sm.not.picked.not': [
    "The not part is in. It flips the sensor's answer: no becomes yes, and yes becomes no. Send a friend to try it, or tap Check.",
  ],
  'sm.not.part-true': ['A star after the part: the door will open.'],
  'sm.not.part-false': ['A ring after the part: the door will stay shut.'],
  'sm.not.part-incomplete': ['A question mark: the machine has no part after the sensor yet.'],
  // Level 6 (Hat, without whiskers): one line per ordered pair P-Q (P plain, Q crossed out), so device speech never fills a template.
  'sm.instruct.without.hat-whiskers': [
    'The sign says friends with a hat may come in, but not if they have whiskers. Fill both slots, then Check every friend.',
  ],
  'sm.check-fail.without.hat-whiskers': [
    "That door doesn't match the sign. The sign says friends with a hat and no whiskers may come in. Watch what each sensor read, what the part did, and what the gate did.",
  ],
  'sm.check-pass.without.hat-whiskers': [
    'Every friend got the door the sign wants. The hat sensor said yes, the whiskers sensor said no, not turned that no into yes, and the and gate let in only the friend with two yeses.',
  ],
  'sm.help.send.without.hat-whiskers': [
    'Try the friend with a hat and no whiskers: the only friend the sign lets in.',
  ],
  'sm.instruct.without.whiskers-hat': [
    'The sign says friends with whiskers may come in, but not if they have a hat. Fill both slots, then Check every friend.',
  ],
  'sm.check-fail.without.whiskers-hat': [
    "That door doesn't match the sign. The sign says friends with whiskers and no hat may come in. Watch what each sensor read, what the part did, and what the gate did.",
  ],
  'sm.check-pass.without.whiskers-hat': [
    'Every friend got the door the sign wants. The whiskers sensor said yes, the hat sensor said no, not turned that no into yes, and the and gate let in only the friend with two yeses.',
  ],
  'sm.help.send.without.whiskers-hat': [
    'Try the friend with whiskers and no hat: the only friend the sign lets in.',
  ],
  'sm.instruct.without.hat-boots': [
    'The sign says friends with a hat may come in, but not if they have boots. Fill both slots, then Check every friend.',
  ],
  'sm.check-fail.without.hat-boots': [
    "That door doesn't match the sign. The sign says friends with a hat and no boots may come in. Watch what each sensor read, what the part did, and what the gate did.",
  ],
  'sm.check-pass.without.hat-boots': [
    'Every friend got the door the sign wants. The hat sensor said yes, the boots sensor said no, not turned that no into yes, and the and gate let in only the friend with two yeses.',
  ],
  'sm.help.send.without.hat-boots': [
    'Try the friend with a hat and no boots: the only friend the sign lets in.',
  ],
  'sm.instruct.without.boots-hat': [
    'The sign says friends with boots may come in, but not if they have a hat. Fill both slots, then Check every friend.',
  ],
  'sm.check-fail.without.boots-hat': [
    "That door doesn't match the sign. The sign says friends with boots and no hat may come in. Watch what each sensor read, what the part did, and what the gate did.",
  ],
  'sm.check-pass.without.boots-hat': [
    'Every friend got the door the sign wants. The boots sensor said yes, the hat sensor said no, not turned that no into yes, and the and gate let in only the friend with two yeses.',
  ],
  'sm.help.send.without.boots-hat': [
    'Try the friend with boots and no hat: the only friend the sign lets in.',
  ],
  'sm.instruct.without.whiskers-boots': [
    'The sign says friends with whiskers may come in, but not if they have boots. Fill both slots, then Check every friend.',
  ],
  'sm.check-fail.without.whiskers-boots': [
    "That door doesn't match the sign. The sign says friends with whiskers and no boots may come in. Watch what each sensor read, what the part did, and what the gate did.",
  ],
  'sm.check-pass.without.whiskers-boots': [
    'Every friend got the door the sign wants. The whiskers sensor said yes, the boots sensor said no, not turned that no into yes, and the and gate let in only the friend with two yeses.',
  ],
  'sm.help.send.without.whiskers-boots': [
    'Try the friend with whiskers and no boots: the only friend the sign lets in.',
  ],
  'sm.instruct.without.boots-whiskers': [
    'The sign says friends with boots may come in, but not if they have whiskers. Fill both slots, then Check every friend.',
  ],
  'sm.check-fail.without.boots-whiskers': [
    "That door doesn't match the sign. The sign says friends with boots and no whiskers may come in. Watch what each sensor read, what the part did, and what the gate did.",
  ],
  'sm.check-pass.without.boots-whiskers': [
    'Every friend got the door the sign wants. The boots sensor said yes, the whiskers sensor said no, not turned that no into yes, and the and gate let in only the friend with two yeses.',
  ],
  'sm.help.send.without.boots-whiskers': [
    'Try the friend with boots and no whiskers: the only friend the sign lets in.',
  ],
  'sm.pick-first.without': ['Fill both slots first. Tap a slot with a question mark.'],
  // Level 6 Slow: the part's answer goes into the gate, not to the door, so these lines don't promise a door.
  'sm.part-true.without': ['A star after the part: it goes into the gate.'],
  'sm.part-false.without': ['A ring after the part: it goes into the gate.'],
  'sm.part-incomplete.without': ['A question mark: the machine has no part in that slot yet.'],
  'sm.help.installed.without.one': [
    'I changed one part for you. Send a friend to see what it does, or tap Check.',
  ],
  'sm.help.installed.without.two': ['I put in both parts the sign asks for. Tap Check to try every friend.'],
  // Festival Signals (levels 8–9): one line per pair wherever a badge is named, so device speech never fills a template.
  'sm.fs.instruct.8.hat-whiskers': [
    'Build a machine that lights the lantern for a friend with just one badge: a hat or whiskers, but not both. Tap a slot to choose its part.',
  ],
  'sm.fs.instruct.8.hat-boots': [
    'Build a machine that lights the lantern for a friend with just one badge: a hat or boots, but not both. Tap a slot to choose its part.',
  ],
  'sm.fs.instruct.8.whiskers-boots': [
    'Build a machine that lights the lantern for a friend with just one badge: whiskers or boots, but not both. Tap a slot to choose its part.',
  ],
  'sm.fs.instruct.9.hat-whiskers': [
    'This lantern lights for a hat or whiskers, but it should rest when a friend has both. Try the friend with both, then fix the machine.',
  ],
  'sm.fs.instruct.9.hat-boots': [
    'This lantern lights for a hat or boots, but it should rest when a friend has both. Try the friend with both, then fix the machine.',
  ],
  'sm.fs.instruct.9.whiskers-boots': [
    'This lantern lights for whiskers or boots, but it should rest when a friend has both. Try the friend with both, then fix the machine.',
  ],
  'sm.fs.check-fail.00.hat-whiskers': [
    'The friend with no badge lit the lantern, but the sign says it rests without a hat or whiskers.',
  ],
  'sm.fs.check-fail.01.hat-whiskers': [
    'The friend with only whiskers left the lantern dark, but the sign says it lights for just whiskers.',
  ],
  'sm.fs.check-fail.10.hat-whiskers': [
    'The friend with only a hat left the lantern dark, but the sign says it lights for just a hat.',
  ],
  'sm.fs.check-fail.11.hat-whiskers': [
    'The friend with both a hat and whiskers lit the lantern, but the sign says it rests for both.',
  ],
  'sm.fs.check-fail.00.hat-boots': [
    'The friend with no badge lit the lantern, but the sign says it rests without a hat or boots.',
  ],
  'sm.fs.check-fail.01.hat-boots': [
    'The friend with only boots left the lantern dark, but the sign says it lights for just boots.',
  ],
  'sm.fs.check-fail.10.hat-boots': [
    'The friend with only a hat left the lantern dark, but the sign says it lights for just a hat.',
  ],
  'sm.fs.check-fail.11.hat-boots': [
    'The friend with both a hat and boots lit the lantern, but the sign says it rests for both.',
  ],
  'sm.fs.check-fail.00.whiskers-boots': [
    'The friend with no badge lit the lantern, but the sign says it rests without whiskers or boots.',
  ],
  'sm.fs.check-fail.01.whiskers-boots': [
    'The friend with only boots left the lantern dark, but the sign says it lights for just boots.',
  ],
  'sm.fs.check-fail.10.whiskers-boots': [
    'The friend with only whiskers left the lantern dark, but the sign says it lights for just whiskers.',
  ],
  'sm.fs.check-fail.11.whiskers-boots': [
    'The friend with both whiskers and boots lit the lantern, but the sign says it rests for both.',
  ],
  'sm.fs.empty-slot': ['This slot needs a part, and a signal for each of its inputs.'],
  'sm.fs.off-path': ["That slot isn't wired to the lantern yet."],
  'sm.fs.part.and': ['And: it says yes only when both of its signals say yes.'],
  'sm.fs.part.or': ['Or: it says yes when either of its signals says yes.'],
  'sm.fs.part.not': ['Not: it flips its signal. Yes becomes no, and no becomes yes.'],
  'sm.fs.help.run': ['Watch this friend, and read each slot. The sign wants something else for this one.'],
  'sm.fs.help.fixed': [
    'I set one thing for you, and kept the rest of your machine. Send a friend to see what changed.',
  ],
  'sm.fs.help.check': ['Your machine matches the sign on every row. Tap Check.'],
  'sm.fs.check-pass': ["Every friend's lantern matches the sign. The machine is right!"],
} satisfies Record<string, string[]>;
