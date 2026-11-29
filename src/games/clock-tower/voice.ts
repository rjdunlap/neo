// What this game says, keyed by line id; src/content/voice-script.ts gathers every game's lines into SCRIPT.
export const VOICE = {
  'game.clock-tower': ['Clock tower!'],
  'clock.hour': ['Turn the short hand to make it {time}. Then ring the bell!'],
  'clock.copy': [
    'Look at the little clock: {time}. Turn the short hand on the big clock to match it. Then ring the bell!',
  ],
  'clock.copy.wrong': [
    'The big clock says {now}. The little clock says {time}. Turn the short hand to match.',
  ],
  'clock.set': ['Make the clock say {time}. Turn the hands, then ring the bell!'],
  'clock.control.hour': ['Touch the middle of the clock to turn the short hour hand.'],
  'clock.controls': [
    'Touch the middle to turn the short hour hand. Touch near the edge to turn the long minute hand. Tap the time sign to hear the request again.',
  ],
  'clock.read': [
    'Here is a pretend plan for a friend. Which picture has the same time as the big clock? Tap a picture to choose. Tap its time to hear it.',
  ],
  'clock.later': ['The clock says {time}. Make it say one hour later, then ring the bell!'],
  'clock.shows': ['The clock says {now}. We want {time}.'],
  'clock.later.wrong': [
    'That says {now}. Watch: {from} becomes {time}, one hour later. The minutes stay the same.',
  ],
  'clock.later.example': ['One hour later: {from} becomes {time}. The minutes stay the same.'],
  'clock.earlier': ['The clock says {time}. Make it say one hour earlier, then ring the bell!'],
  'clock.earlier.wrong': [
    'That says {now}. Watch: {from} goes back to {time}, one hour earlier. The minutes stay the same.',
  ],
  'clock.earlier.example': ['One hour earlier: {from} goes back to {time}. The minutes stay the same.'],
  'clock.half-later': ['The clock says {time}. Make it say half an hour later, then ring the bell!'],
  'clock.half-later.wrong': ['That says {now}. Halfway around from {from} is {time}, thirty minutes later.'],
  'clock.half-later.wrong.cross': [
    'That says {now}. Thirty minutes from {from} crosses twelve to {time}, in the next hour.',
  ],
  'clock.half-later.example': ['Half an hour after {from} is {time}, thirty minutes around the clock.'],
  'clock.how-long': [
    'The clock starts at {from} and ends at {time}. How long was that? Choose the hours and the half hour, then ring the bell!',
  ],
  'clock.how-long.wrong': [
    'That is {chosen}. From {from}, that would end at {end}, but the clock ends at {time}. Try again.',
  ],
  'clock.how-long.zero': ['That is no time at all. The clock moves from {from} to {time}. Try again.'],
  'clock.how-long.help': ['{count} Choose the same hours and half hour.'],
  'clock.visit': [
    'Our friend is free from {open} to {close}. A visit takes {length}. Which start time fits? Tap it.',
  ],
  'clock.visit.early': ['{start} is too early. Our friend is not free until {open}. Try another time.'],
  'clock.visit.late': [
    "From {start}, a visit of {length} finishes at {finish}. That is after {close}, when our friend's free time ends. Try another time.",
  ],
  'clock.visit.hint': ['The glowing time, {start}, fits: the whole visit is inside the green free time.'],
  'clock.visit.fits': ['Yes! From {start}, the visit finishes at {finish}. That fits.'],
  'clock.visit.set': ['Now set the big clock to {start}, then ring the bell!'],
  'clock.visit.set.wrong': ['The clock says {now}. The visit starts at {start}.'],
  'clock.visit.yay': ['Ding dong! The visit is from {start} to {finish}, while our friend is free.'],
  'clock.five.zero': [
    'At 12, the digital clock shows zero minutes. A full turn is sixty minutes: the next hour starts at zero.',
  ],
  'clock.five.help': ['Count from zero by fives: {counts} minutes. Copy the yellow hands for {time}.'],
  'clock.read.wrong': [
    'Compare both hands on the big clock with the little clocks beside the pictures. You can tap each time to hear it.',
  ],
  'clock.hint': ['Look at the yellow hands. Turn yours to match them.'],
  'clock.hint.read': ['The glowing picture matches the clock.'],
  'clock.itis': ['In this pretend plan, {event} is at {time}!'],
  'clock.appointment': ['In this pretend plan, {event} is at {time}.'],
  'clock.yay': ['Ding dong! Right on time!', 'Tick tock, you did it!'],
  'clock.done': ['The clock tower is right on time. Thank you!'],
  // The pet's lesson at level 3 and its "see why" (docs/definitions/pet-lessons.md): device speech until `clocklesson` is rendered.
  'clocklesson.watch': ['Watch the clock! It is {time}: the long hand points straight up, at 12.'],
  'clocklesson.half': ['The long hand goes halfway round, down to 6. Now it is {time}!'],
  'clocklesson.together': ['Now you! It is {time}. Turn the long hand halfway round, down to 6.'],
  'clocklesson.again': ['Halfway round is the 6, at the bottom. Turn the long hand there.'],
  'clocklesson.nudge': ['Turn the long hand to the yellow one, at 6!'],
  'clocklesson.yes': ['{time}! See? The short hand moved halfway, between {h} and {next}.'],
  'clocklesson.think': [
    'It is {time}. The long hand counts the minutes: one whole turn around the clock is one hour, 60 minutes. So half a turn is 30 minutes.',
  ],
  'clocklesson.why': [
    'Watch: half a turn, down to 6. Now it is {time}. The short hand goes halfway to the next number too, because half the hour has gone by.',
  ],
  'clocklesson.faded': ['I set {time}. You finish it: make it {half}!'],
  'clocklesson.done': ['{time}: 30 minutes, half a turn. The short hand is halfway between {h} and {next}.'],
  'clocklesson.you': ['Now you try! For half past, the long hand goes to 6.'],
  'clocklesson.whyLong': ['Half past means the long hand has gone halfway round, from 12 down to 6.'],
  'clocklesson.whyShort': ['At half past {h}, the short hand is halfway from {h} to {next}.'],
} satisfies Record<string, string[]>;
