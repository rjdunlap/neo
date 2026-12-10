// What this game says, keyed by line id; src/content/voice-script.ts gathers every game's lines into SCRIPT.
// `{fixture}` is "window" or "door" and `{name}` is her name, so each line carries a variable and stays on device speech.
export const VOICE = {
  'common-ground.title': ['A place for you!'],
  'common-ground.start': ['{name}, a friend is coming! Listen to what they would like.'],
  'common-ground.request': ['I would like my cushion by the {fixture}, and my book basket right beside it.'],
  'common-ground.miss.cushion': ['Hmm, my cushion is not by the {fixture} yet.'],
  'common-ground.miss.basket': ['My basket is not beside my cushion yet, {name}.'],
  'common-ground.hint': ['Try the glowing piece, {name}. It goes in the glowing place.'],
  'common-ground.ok': ['Just right. Thank you, {name}!'],
  'common-ground.plant': ['A plant! That is a nice extra.'],
  'common-ground.noplant': ['Cozy, just like I asked, {name}.'],
  'common-ground.change': ['Oh, {name}, could my basket be on a different side of the cushion?'],
  'common-ground.miss.same': ['My basket is still on the same side, {name}.'],
  'common-ground.better': ['That is a better side. Thank you, {name}!'],
  'common-ground.finish': ['You listened and made a place for your friend, {name}.'],
  // Level 7, Now by the door: the fixture changes. Every line carries {name} so it stays on device speech.
  'common-ground.door.change': ['Oh, {name}, could my cushion be by the door instead?'],
  'common-ground.window.change': ['Oh, {name}, could my cushion be by the window instead?'],
  'common-ground.door.kept': [
    'You moved just my cushion, and my basket is still beside it. Thank you, {name}!',
  ],
  'common-ground.door.ok': ['Now I am by the {fixture}. Thank you, {name}!'],
  // Level 3, two residents. Every line carries {name} so it stays on device speech.
  'common-ground.start3': ['{name}, two friends share this room. Listen to what each one needs.'],
  'common-ground.drawer': [
    'I need a place by the window to draw, {name}. It would be nice to have the shelf.',
  ],
  'common-ground.drummer': ['I need a place for my drums, {name}. It would be nice to be by the doorway.'],
  'common-ground.miss.window': ['My easel is not by the window yet, {name}.'],
  'common-ground.miss.beside': [
    'My drums are right next to the drawing, {name}. They need a different place.',
  ],
  'common-ground.clash': [
    'The shelf and the doorway wishes can not both happen in this room. Which plan would you like to try, {name}?',
  ],
  'common-ground.ok.shelf': ['Both needs are kept, {name}, and the drawing is by the shelf.'],
  'common-ground.ok.doorway': ['Both needs are kept, {name}, and the drums are by the doorway.'],
  'common-ground.ok.neither': ['Both needs are kept, {name}. The wishes are for another plan.'],
  'common-ground.again': ['Let us try another plan, {name}.'],
  'common-ground.finish3': ['You found a plan that keeps what each friend needs, {name}.'],
  // Level 4, three residents. Every line carries {name} so it stays on device speech.
  'common-ground.start4': [
    '{name}, three friends share this room, and everyone needs a clear way from the door to the window. Listen to each one.',
  ],
  'common-ground.ask4.drawing': [
    'I need my easel by the window, {name}. It would be nice to have the middle of the window.',
  ],
  'common-ground.ask4.drums': [
    'I need my drums not right next to the drawing, {name}. It would be nice to be by the music poster.',
  ],
  'common-ground.ask4.reading': [
    'I need my reading chair not right next to the drums, {name}. It would be nice to be by the lamp.',
  ],
  'common-ground.miss4.window': ['My easel is not by the window yet, {name}.'],
  'common-ground.miss4.beside': [
    'My drums are right next to the drawing, {name}. They need a different place.',
  ],
  'common-ground.miss4.quiet': ['My chair is right next to the drums, {name}. I can not read there.'],
  'common-ground.miss4.path': [
    '{name}, there is no clear way from the door to the window. Leave a path we can walk.',
  ],
  'common-ground.clash4': [
    'All three wishes together block the way from the door, {name}. Two of them can happen. Which plan would you like?',
  ],
  'common-ground.ok4.two': ['Every need is kept, {name}, and two wishes too.'],
  'common-ground.ok4.one': ['Every need is kept, {name}, and one wish too.'],
  'common-ground.ok4.none': ['Every need is kept, {name}. The wishes are for another plan.'],
  'common-ground.finish4': ['You found a plan for three friends and a way to walk through, {name}.'],
  // Level 5, Guess or ask. Every line carries {name} so it stays on device speech.
  'common-ground.start5': [
    '{name}, three friends share this room. Some cards are real needs and some are guesses. Check each card before we place!',
  ],
  'common-ground.guess5.drawing': [
    'I guess the easel can not go in the middle of the window, {name}. Did anyone ask?',
  ],
  'common-ground.guess5.drums': ['Maybe the drums have to stay by the door, {name}? I did not ask yet.'],
  'common-ground.guess5.reading': [
    'I think the reading chair must stay away from the window, {name}. That is my guess.',
  ],
  'common-ground.real5.drawing': ['I just need my easel anywhere by the window, {name}, even the middle.'],
  'common-ground.real5.drums': ['I only need my drums not right next to the drawing, {name}.'],
  'common-ground.real5.reading': [
    'I only need my reading chair not right next to the drums, {name}. By the window is fine.',
  ],
  'common-ground.ask5.sure': ['I already told you for sure, {name}. Tap Real need for this one.'],
  'common-ground.miss5.guess': ['Hold on, {name}, that was just a guess! Ask the friend first.'],
  'common-ground.tray5': ['Check which cards are guesses first, {name}, then we will place them.'],
  'common-ground.phase2.ready5': ['Every rule is checked, {name}! Now drag each piece onto the floor.'],
  'common-ground.finish5': ['You checked every guess and made a room for all three friends, {name}.'],
  // Level 6, Will it all fit? Every line carries {name} so it stays on device speech.
  'common-ground.start6': [
    '{name}, three friends need this room. Make it work, or tap Won’t fit if it really cannot hold everyone.',
  ],
  'common-ground.need6.drawing': ['I need my easel by the window, {name}.'],
  'common-ground.need6.drums': ['I need my drums not right next to the drawing, {name}.'],
  'common-ground.need6.reading': ['I need my reading chair not right next to the drums, {name}.'],
  'common-ground.extra6.window': ['I need to be by the window too, {name}.'],
  'common-ground.extra6.middle': ['I need the middle of the window, {name}.'],
  'common-ground.extra6.quiet': ['I need the drums not even corner to corner from me, {name}.'],
  'common-ground.wrong6': ['Let me look, {name}. There is a way to fit everyone. Keep trying!'],
  'common-ground.conflict6.window': [
    'Everyone needs the window, {name}, and the way in needs a window spot too. It cannot all fit.',
  ],
  'common-ground.conflict6.middle': [
    'Two friends need the middle of the window, {name}. One spot cannot hold two.',
  ],
  'common-ground.endings6': ['We can use the porch, or someone can come later, {name}. Which?'],
  'common-ground.pick6': ['Tap the card of a friend who needs the same spot, {name}.'],
  'common-ground.refuse6': ['That friend was never in the way, {name}. Who needs the same spot?'],
  'common-ground.out6.porch': ['I will play on the porch, {name}!'],
  'common-ground.out6.later': ['I will come this evening, {name}!'],
  'common-ground.miss6.extra': ['Look at my card again, {name}. I need that spot.'],
  'common-ground.hint6': ['Try the glowing one, {name}.'],
  'common-ground.finish6.fit': ['Everyone fit, {name}!'],
  'common-ground.finish6.porch': ['The porch made room for everyone, {name}.'],
  'common-ground.finish6.later': ['Taking turns made room for everyone, {name}.'],
};
