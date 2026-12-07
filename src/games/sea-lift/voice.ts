// What this game says, keyed by line id; src/content/voice-script.ts gathers every game's lines into SCRIPT.
export const VOICE = {
  'game.sea-lift': ['Sea lift!'],
  'sealift.intro': ['The water is zero. Friends wait above it and below it.'],
  'sealift.instruct.updown': [
    'The water is zero. Friends ask for stops above and below it. Tap where the lift should go.',
  ],
  'sealift.instruct.through': [
    'Friends in the lift ask to go up or down. The ride goes through the water. Tap where it ends.',
  ],
  'sealift.instruct.deepest': ['Pick up the deepest friend first! Then the next deepest.'],
  'sealift.instruct.highest': ['Pick up the highest friend first! Then the next highest.'],
  'sealift.ask.up': ['Take me {n} above the water!', 'Please take me {n} above the water!'],
  'sealift.ask.down': ['Take me {n} below the water, please!', 'I want to go {n} below the water!'],
  'sealift.ride.up': ['Take me {n} up, please!', 'Please go {n} up!'],
  'sealift.ride.down': ['Take me {n} down, please!', 'Please go {n} down!'],
  'sealift.at': ['{where}. Thank you!', '{where}. Here I am!'],
  'sealift.count': ['{count}.'],
  'sealift.miss.updown': ['{where}. I need {want}!'],
  'sealift.miss.through': ['{count}. That is {where}. I wanted {want}!'],
  'sealift.miss.deeper': ["I'm deeper, down here!"],
  'sealift.miss.higher': ["I'm higher, up here!"],
  'sealift.hint': ['Try the glowing stop.'],
  'sealift.aboard': ['All aboard!'],
  'sealift.done': ['Every friend is where they wanted to be. Thank you, {pet}!'],
  'sealift.instruct.howfar': ['How many stops from one friend to the other? Tap the number.'],
  'sealift.instruct.twin': [
    'Each friend has a twin just as far from the water, on the other side. Tap where the twin lives.',
  ],
  'sealift.ask.howfar': ['How many stops from the {a} to the {b}?'],
  'sealift.ask.twin': [
    'My twin lives just as far from the water, on the other side.',
    'My twin lives on the other side of the water, just as far away.',
  ],
  'sealift.ask.twin.dock': ['I live at the water. Where does my twin live?'],
  'sealift.howfar.right': ['{n} stops! Thank you.'],
  'sealift.howfar.count': ['{to} stops to the water, and {more} more.'],
  'sealift.twin.right': ["There's my twin!"],
  'sealift.miss.twin': ['That is {where}. I live {mine}.'],
  'sealift.twin.here': ["I'm here already."],
  'sealift6.instruct': [
    'Read the ride log: each leg goes up or down so many stops. Tap the stop where the friend ends, or where they got on.',
  ],
  'sealift6.ask.end': ['I rode {legs}. Where do I end up?'],
  'sealift6.ask.back': ['I rode {legs}, and here I am. Where did I get on?'],
  'sealift6.miss.end': ['{where}? Follow the log from where I start: {legs}.'],
  'sealift6.miss.back': ['{where}? If I got on there and rode {legs}, would I end up here?'],
  'sealift6.got-on': ['{where}. That is where I got on!'],
  // The pet's lesson at level 4 (docs/definitions/pet-lessons.md): device speech until `sealiftlesson` is rendered.
  'sealiftlesson.think': [
    'How far from {a} above the water to {b} below? I split the ride at the water, because that is where the counting turns over.',
  ],
  'sealiftlesson.part': ['{n} stops up to the water.'],
  'sealiftlesson.more': ['And {n} more below it.'],
  'sealiftlesson.why': [
    '{a} to the water and {b} past it. {a} plus {b} makes {n}, so the whole ride is {n} stops.',
  ],
  'sealiftlesson.start': [
    'Now your friends. The {a} is {n} stops from the water. You finish: how far in all?',
  ],
  'sealiftlesson.you.same': [
    'These two are on the same side of the water. Count the stops from the {a} to the {b}, then tap the number.',
  ],
  'sealiftlesson.you': ['Count on from the water to the {b}, then tap the number for the whole ride.'],
  // The pet's lesson at level 1 (stops counted from the water both ways) and its see-why.
  'sealiftlesson1.think': [
    'The water is zero. I count every stop from the water: up from it is above, down from it is below.',
  ],
  'sealiftlesson1.above': ['{count}. That is {n} above the water, so this stop is {n}.'],
  'sealiftlesson1.below': [
    '{count}. That is {n} below the water. Below the water, the number wears a minus sign.',
  ],
  'sealiftlesson1.why': ['Up or down, I count the same way from the water. Minus {n} just means {n} below.'],
  'sealiftlesson1.you': ['Your turn! Start at the water and count.'],
  'sealiftlesson1.seewhy': ['Start at the water and count to {want}.'],
  // The pet's lesson at level 2 (a ride through the water, split at the water) and its see-why.
  'sealiftlesson2.think': [
    'My friend wants {n} down from {a} above. The water is in the way, so I split the ride there.',
  ],
  'sealiftlesson2.part': ['Going down {n} gets me to the water. Still {left} more to go.'],
  'sealiftlesson2.more': ['{count}. That is {n} below the water.'],
  'sealiftlesson2.why': ['So going down {n} is {a} to the water and {b} past it. I land {b} below.'],
  'sealiftlesson2.start': [
    'Now your friend wants to go {way} {n}. The first {a} take us to the water. You count the {left} more!',
  ],
  'sealiftlesson2.you': ['Your turn: count on past the water to finish {n} {way}.'],
  'sealiftlesson2.seewhy': ['Split it at the water: {a} to get there, then {b} more. That is {want}.'],
} satisfies Record<string, string[]>;
