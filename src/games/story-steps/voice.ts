// What this game says, keyed by line id; src/content/voice-script.ts gathers every game's lines into SCRIPT.
export const VOICE = {
  'game.story-steps': ['Story Steps!'],
  'story.start': [
    '{story}! Drag the picture that comes next into the glowing space. The music button tells the pictures we have placed.',
  ],
  // One picture grows (level 15): slotted, so it stays on device speech.
  'story.grow': ['Put the picture in the space, {name}, and watch it grow!'],
  // Press the picture to watch (level 16): slotted, so it stays on device speech.
  'story.watch.start': ['{story}! Tap each glowing picture to watch the story.'],
  'story.wrong': ['What happened before this picture? Let us try another one.'],
  'story.hint': ['Try this glowing picture next!'],
  'story.step': ['{step}'],
  'story.cause.start': ['{effect} What made that happen? Drag its picture into the glowing space before it.'],
  'story.cause.wrong': ['{action} That makes something else happen. What made the picture above happen?'],
  'theater.start': [
    'Let’s make a picnic show! Pick a friend, the weather, and something to bring. Tap the stage with the triangle to watch. Every story is yours.',
  ],
  'theater.start.compare': [
    'Make a picnic show! Pick a friend, the weather, and something to bring. Watch it, then change one thing and watch what happens differently.',
  ],
  'theater.choose': ['Choose one picture from each pair: who, the weather, and what to bring.'],
  'theater.pick.bunny': ['Bunny will star in your show.'],
  'theater.pick.bear': ['Bear will star in your show.'],
  'theater.pick.sun': ['Sunshine for your story.'],
  'theater.pick.rain': ['Rain for your story.'],
  'theater.pick.blanket': ['Bring a picnic blanket.'],
  'theater.pick.umbrella': ['Bring an umbrella.'],
  'theater.keepcast': [
    'Keep the same friend for this comparison. Change the weather or what your friend brings.',
  ],
  'theater.scene.bunny': ['Bunny sets off for a picnic.'],
  'theater.scene.bear': ['Bear sets off for a picnic.'],
  'theater.scene.sun': ['The sun shines on the picnic spot.'],
  'theater.scene.rain': ['Then rain begins to fall on the picnic spot.'],
  'theater.scene.blanket': ['Our friend spreads out a picnic blanket.'],
  'theater.scene.umbrella': ['Our friend opens an umbrella.'],
  'theater.end.sun-blanket': ['The grass is dry. Our friend sits on the blanket for a sunny picnic!'],
  'theater.end.sun-umbrella': ['The umbrella makes a shady spot. Our friend enjoys a picnic in the shade!'],
  'theater.end.rain-blanket': [
    'The blanket gets wet in the rain. Our friend takes it inside and has a cozy indoor picnic!',
  ],
  'theater.end.rain-umbrella': [
    'The umbrella keeps the rain off. Our friend stays outside for a sheltered picnic!',
  ],
  'theater.revise': [
    'Now change the weather or what your friend brings, then tap the stage to watch again. We will compare it with the first show.',
  ],
  'theater.bow': [
    'That is your story! Tap the green check to take a bow, or choose something different and watch another show.',
  ],
  'theater.undo': ['Your last choice is back.'],
  'theater.watchfirst': [
    'Watch your whole story before taking a bow. Pick one picture from each pair, then tap the stage with the triangle.',
  ],
  'theater.help.choose': [
    'The glowing picture is one choice you could make. Any picture in that pair belongs in your story.',
  ],
  'theater.help.change': [
    'Try changing the weather. The first show stays beside the stage. Then watch again to see what changes.',
  ],
  'theater.help.watch': ['Tap the glowing stage with the triangle to watch your story.'],
  'theater.help.bow': ['Your show is ready. Tap the glowing green check to take a bow and finish.'],
  'theater.compare.weather.blanket': [
    'We kept the blanket and changed the weather. In sunshine the picnic stays outside. In rain the blanket gets wet, so our friend goes inside. Tap the green check when you are ready to take a bow.',
  ],
  'theater.compare.weather.umbrella': [
    'We kept the umbrella and changed the weather. In sunshine it makes shade. In rain it keeps the rain off. Tap the green check when you are ready to take a bow.',
  ],
  'theater.compare.prop.sun': [
    'We kept the sunshine and changed what our friend brought. The blanket is a place to sit. The umbrella makes shade. Tap the green check when you are ready to take a bow.',
  ],
  'theater.compare.prop.rain': [
    'We kept the rain and changed what our friend brought. With the blanket our friend goes inside. The umbrella keeps the rain off for a picnic outside. Tap the green check when you are ready to take a bow.',
  ],
  'theater.done': ['A bow for the storyteller!'],
  'viewpoints.start': [
    'Bunny and Bear set out a picnic, then unexpected music starts! Tap both friends to hear what each one says, then choose an ending.',
  ],
  'viewpoints.account.music': ['{friend} says: I love this lively music! It makes me want to dance.'],
  'viewpoints.account.quiet': [
    '{friend} says: The music is too loud for my ears. I want a quiet spot for my snack.',
  ],
  'viewpoints.hearfirst': ['Tap both friends first so we hear what each one asks for!'],
  'viewpoints.pickfirst': ['Choose an ending card below, then tap the stage to watch.'],
  'viewpoints.pick.stay-loud': ['Stay right by the horn.'],
  'viewpoints.pick.turn-off': ['Turn the music off.'],
  'viewpoints.pick.two-spots': ['Try two spots across the meadow.'],
  'viewpoints.pick.soft-spot': ['Move to the shady hill where it sounds soft.'],
  'viewpoints.scene.mishap': [
    'Bunny and Bear spread the picnic blanket, when a little horn begins to play lively music!',
  ],
  'viewpoints.scene.both': [
    '{musicFriend} loves the lively beat, while {quietFriend} asks for a quiet spot.',
  ],
  'viewpoints.end.stay-loud': [
    'They stay beside the horn. {musicFriend} dances, while {quietFriend} covers their ears: it is still too loud for a quiet snack!',
  ],
  'viewpoints.end.turn-off': [
    'They put the horn away. {quietFriend} has a quiet snack, while {musicFriend} sighs: now there is no music to dance to!',
  ],
  'viewpoints.end.two-spots': [
    '{musicFriend} dances by the blanket while {quietFriend} enjoys a quiet snack by the shady tree, and both friends wave!',
  ],
  'viewpoints.end.soft-spot': [
    'They move up to the shady hill. The music sounds soft for {quietFriend} and lively enough for {musicFriend} to tap a toe!',
  ],
  'viewpoints.miss': [
    'Remember what {unmetFriend} asked for. Let us pick an ending that works for both friends.',
  ],
  'viewpoints.ready': [
    'Both friends got what they asked for! Tap the green check to take a bow, or watch the other ending to compare.',
  ],
  'viewpoints.help.hear': ['Tap the glowing friend to hear what they say.'],
  'viewpoints.help.choose': ['Try this glowing ending so both friends get what they asked for.'],
  'viewpoints.help.show': ['Tap the glowing stage to watch your ending.'],
  'viewpoints.help.bow': ['Tap the glowing green check to take a bow!'],
  'viewpoints.bowfirst': [
    'Hear both friends and watch an ending that keeps both wishes before taking a bow.',
  ],
  'viewpoints.undo': ['Your last choice is back.'],
  'viewpoints.done': ['You listened to both viewpoints! A bow for the storyteller!'],
  // Level 17, Which comes first?: one event and one action in both orders (device speech until clips are rendered).
  'theater.arrange.start': [
    "{cast}'s picnic! Put the two pictures in the numbered spaces, then tap the stage to watch. Then swap them and watch again.",
  ],
  'theater.arrange.fill': ['Put both pictures in the numbered spaces, then tap the stage.'],
  'theater.arrange.first': ['First.'],
  'theater.arrange.next': ['Next.'],
  'theater.arrange.tryswap': ['Now tap the swap arrows to put the other picture first, and watch again.'],
  'theater.arrange.swap': ['Swapped! Now the other picture comes first. Tap the stage to watch.'],
  'theater.arrange.bow': ['You watched it both ways! Tap the green check to take a bow, or watch again.'],
  'theater.arrange.bowfirst': ['Watch the story both ways first: tap the stage, swap, and watch again.'],
  'theater.arrange.done': ['Same two pictures, two different stories! A bow for the storyteller!'],
  'theater.arrange.setoff': ['{cast} sets off for a picnic.'],
  'theater.arrange.scene.rain.event': ['Rain starts to fall.'],
  'theater.arrange.scene.rain.action': ['{cast} opens the umbrella.'],
  'theater.arrange.scene.wind.event': ['A gust of wind blows!'],
  'theater.arrange.scene.wind.action': ['{cast} closes the basket lid.'],
  'theater.arrange.scene.sun.event': ['The sun gets hot.'],
  'theater.arrange.scene.sun.action': ['{cast} puts on a sun hat.'],
  'theater.arrange.end.rain.action-first': [
    'The umbrella was already up when the rain came, so {cast} stays dry all picnic.',
  ],
  'theater.arrange.end.rain.event-first': [
    "Rain dripped on {cast}'s ears and the sandwiches. Then the umbrella went up, and the rest of the picnic stays dry.",
  ],
  'theater.arrange.end.wind.action-first': [
    'The lid was shut when the wind blew, so the napkins stay inside.',
  ],
  'theater.arrange.end.wind.event-first': [
    'The wind blew the napkins into a bush! {cast} fetches them and shuts the lid.',
  ],
  'theater.arrange.end.sun.action-first': ['The hat was on before the sun got hot, so {cast} stays cool.'],
  'theater.arrange.end.sun.event-first': [
    '{cast} squints and feels hot. Then the hat makes shade, and {cast} cools down.',
  ],
  'theater.arrange.compare.rain': [
    'When the umbrella came first, {cast} stayed dry. When the rain came first, {cast} got wet ears first.',
  ],
  'theater.arrange.compare.wind': [
    'When the lid closed first, the napkins stayed inside. When the wind came first, the napkins blew into a bush.',
  ],
  'theater.arrange.compare.sun': [
    'When the hat went on first, {cast} stayed cool. When the sun came first, {cast} got hot first.',
  ],
  'theater.arrange.help.place': ['Tap the glowing picture to put it in the next numbered space.'],
  'theater.arrange.help.watch': ['Tap the glowing stage to watch the story in this order.'],
  'theater.arrange.help.swap': ['Tap the glowing swap arrows to put the other picture first.'],
  'theater.arrange.help.bow': ['Tap the glowing green check to take a bow!'],
  'story.predict.start': [
    'Look at the three pictures. What will happen next? Drag an ending into the glowing space. Tap a picture to hear it, or the music button to hear the clues again.',
  ],
  'story.predict.try': ['That could happen, but look at {clue}. Try the ending that this clue points to.'],
  'story.predict.reason': ['{reason}'],
  'story.untangle.start': [
    "Two stories! {first} is the top row. {second} is the bottom row. Drag each picture to the next glowing space in its own story. Tap a row's picture to hear its name.",
  ],
  'story.untangle.row': ['{story}. Put this story in the row beside this picture.'],
  'story.untangle.wrong': [
    'Does this picture belong with {first} or {second}? What happens next in this row?',
  ],
  'story.repair.start': [
    '{story}! These pictures are mixed up. Tap one picture, then another, to swap them. The music button tells this story; the curved arrow undoes your last swap.',
  ],
  'story.repair.select': ['{step} Tap another picture to swap these two.'],
  'story.repair.swap': ['The pictures swapped. Does the story happen in this order?'],
  'story.repair.undo': ['We put those two pictures back. Try another order.'],
  'story.repair.hint': [
    'The glowing picture is out of place. This part belongs there: {step} Find its picture and swap them.',
  ],
  'story.repair.done': ['The story is in order! Let us hear what happens.'],
  'story.cause.because': ['{explanation}'],
  // Journal "Stories I know": a whole story she has put in order, told back from STORIES (new prefix: device speech).
  'storyjournal.flower': [
    'A flower grows. A seed rests in the soil. A little sprout grows. A bud grows on the stem. The flower opens!',
  ],
  'storyjournal.tower': [
    'Build a tower. One block sits on the ground. We add a second block. We add a third block. A fourth block goes on top!',
  ],
  'storyjournal.snow': [
    'Make a snow friend. We roll a big snowball. We put another snowball on top. We add a small snowball for the head. A hat, a face, and a scarf. Hello, snow friend!',
  ],
  'storyjournal.butterfly': [
    'A butterfly grows. A tiny egg rests on a leaf. A caterpillar hatches and eats leaves. The caterpillar changes inside a chrysalis. A butterfly comes out and opens its wings!',
  ],
  'storyjournal.sandcastle': [
    'Build a sandcastle. We fill a bucket with sand. We tip the bucket over and make a tower. We make more sand towers. We put a flag on top!',
  ],
  'storyjournal.sandwich': [
    'Make a sandwich. We start with a slice of bread. We spread jam on the bread. We add a slice of cheese. We put the top slice on. Yum!',
  ],
  'storyjournal.apple': [
    'An apple tree grows. An apple seed rests in the soil. A little tree sprout grows. The tree grows tall and green. A red apple grows on the tree!',
  ],
  'storyjournal.dog': [
    'Wash the dog. The dog is muddy. We scrub the dog with soap. We rinse the soap away. The dog is clean and fluffy!',
  ],
  'storyjournal.laundry': [
    'Wash the picnic blanket. The picnic blanket has a jam spot. We scrub the blanket in the tub. We hang the wet blanket on the line. The blanket is dry and ready for a picnic!',
  ],
  'storyjournal.rain': [
    'A rainy day. The sun is shining. Gray clouds come. Rain falls down. A rainbow shines over the puddles!',
  ],
  'storyjournal.bedtime': [
    'Get ready for bed. We play with our toys. We take a bubble bath. We put on our pajamas. We get tucked in. Goodnight!',
  ],
} satisfies Record<string, string[]>;
