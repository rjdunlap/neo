// What this game says, keyed by line id; src/content/voice-script.ts gathers every game's lines into SCRIPT.
export const VOICE = {
  'bubble-cannon.title': ['Bubble Cannon'],
  'bubble-cannon.intro': ['Bring every friend down to the water!'],
  'bubble-cannon.instruct-match': ['Point where the bubble should go, and let go. Three of a colour pop!'],
  'bubble-cannon.instruct-post': ['Bounce it off the post to reach your friend!'],
  'bubble-cannon.instruct-bunch': ['Pop the bubble that holds them up!'],
  'bubble-cannon.instruct-bounce': ['Where will it go after the post?'],
  'bubble-cannon.colour': ['A {colour} one!'],
  'bubble-cannon.rainbow': ['A rainbow bubble! It pops whatever it touches.'],
  'bubble-cannon.find': ["That's a {colour} one. Find the {colour}s!"],
  'bubble-cannon.watch-post': ['Watch where it goes after the post.'],
  'bubble-cannon.holds': ['Which bubble holds them up?'],
  'bubble-cannon.drift': ['Bloop! That one floated away.'],
  'bubble-cannon.splash': ['{friend} is down!', 'Splash! {friend} is in the pool!'],
  'bubble-cannon.hint': ['See the shining path? Let go along it.'],
  'bubble-cannon.done': ['Every friend is in the tide pool!'],
} satisfies Record<string, string[]>;
