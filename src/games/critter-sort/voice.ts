// What this game says, keyed by line id; src/content/voice-script.ts gathers every game's lines into SCRIPT.
export const VOICE = {
  'game.critter-sort': ['Critter sort!'],
  'sort.butnot': [
    'This hoop needs critters that fit {a}, but not {b}. The red line crosses out {b}. Put every other critter on the leaf mat.',
  ],
  'sort.butnot.in': ['The {who} fits {a} and does not fit {b}. It belongs in the hoop!'],
  'sort.butnot.both': [
    'The {who} fits {a}, but also fits {b}. This hoop needs {a} but not {b}, so it belongs on the leaf mat.',
  ],
  'sort.butnot.onlyb': [
    'The {who} fits {b}, but does not fit {a}. This hoop needs {a} but not {b}, so it belongs on the leaf mat.',
  ],
  'sort.butnot.neither': [
    'The {who} does not fit {a} or {b}. This hoop needs {a} but not {b}, so it belongs on the leaf mat.',
  ],
  'sort.first': [
    'Put every critter {a} in the hoop. Put the others on the leaf mat. Then we will try a new sign!',
  ],
  'sort.again': [
    'A new sign! These are the same six friends. Now put every critter {a} in the hoop, and the others on the leaf mat.',
  ],
  'sort.one': ['Put every critter {a} in the hoop!'],
  'sort.two': [
    'One hoop is for critters {a}, the other is for critters {b}. Critters that fit neither go on the leaf mat!',
  ],
  'sort.newcomer': [
    'These critters are sorted. This hoop is for critters {a}, that one for critters {b}. Where does the new friend go? The middle fits both, the leaf mat neither.',
  ],
  'sort.venn': [
    'One hoop is for critters {a}, the other for critters {b}. Critters that are both go in the middle! Critters that fit neither go on the leaf mat!',
  ],
  'sort.not': [
    'This hoop is for critters not {a}. The picture has a red line through it! Critters that fit the picture go on the leaf mat!',
  ],
  'sortpick.choose': ['You choose the rules! Tap two signs to put on the hoops.'],
  'sortpick.go': [
    'Your hoops! One is for critters {a}, the other for critters {b}. Critters that fit both go in the middle. Critters that fit neither go on the leaf mat.',
  ],
  'sortpick.nomiddle': [
    'No critter fits both of your signs, so the middle stays empty. That is a real answer!',
  ],
  'sortpick.yay': ['You made your own sort! Your hoops were critters {a} and critters {b}.'],
  'sort.mat.yes': ['The {who} fits neither hoop. It belongs on the leaf mat!'],
  'sort.mat.not': ['The {who} is {rule}, so it belongs on the leaf mat outside the not hoop!'],
  'sort.mat.hoop': ['The {who} is {rule}. It belongs in that hoop, away from the leaf mat.'],
  'sort.example': ['Look, the {who} is already in its place.'],
  'sort.examples': ['Look, the {a} and the {b} are already in their places.'],
  'sort.guess': ['These critters are already sorted. What is the rule for the hoop? Tap the picture!'],
  'sort.not.in': ['The {who} is {rule}, so it stays out of this hoop.'],
  'sort.not.out': ['The {who} is not {rule}, so it goes in this hoop.'],
  'sort.isnot': ['The {who} is not {rule}.'],
  'sort.both': ['The {who} is {a} and {b}, so it goes in the middle, in both hoops!'],
  'sort.notguess.out': ['But the {who} is {rule}, and it is not in the hoop.'],
  'sort.notguess.in': ['But the {who} is in the hoop, and it is not {rule}.'],
  'sort.yay': ['All sorted!', 'Every critter is in the right place!'],
  'sort.guessyay': ['Yes! The rule is: {rule}!'],
  'sort.howmany.sort': [
    'Sort the critters. One hoop is for critters {a}, the other for critters {b}. Put the others on the leaf mat. Then we can count!',
  ],
  'sort.howmany.count': [
    'All sorted! Tap the critters in each part to count them. A ring shows each one you counted. You can hear its number again. Which part has more critters? Tap its picture below.',
  ],
  'sort.howmany.try': [
    'That part has {small}. Another part has {big}. Count the critters again. Which part has more?',
  ],
  'sort.plant.one': [
    'These little plants grew from the big plant\u2019s seeds. Put every little plant {a} in the hoop, like the big plant!',
  ],
  'sort.plant.venn': [
    'These little plants grew from the big plant\u2019s seeds. One hoop is for little plants {a}, like the big plant. The other is for little plants {b}, like the big plant. Little plants like it both ways go in the middle. Little plants that look different both ways go on the leaf mat.',
  ],
  'sort.plant.isnot': ['This little plant has {have}. The big plant has {parent}.'],
  'sort.plant.both': ['This little plant has {have}, like the big plant both ways. It goes in the middle!'],
  'sort.plant.mat': ['This little plant looks different both ways. It belongs on the leaf mat!'],
  'sort.plant.hoop': ['This little plant has {have}, like the big plant in one way. It goes in a hoop!'],
  'sort.plant.family': ['They all grew from the same big plant. Some look like it, and some look different!'],
  'sort.plant.example': ['Look, this little plant is already in its place.'],
  'sort.done': ['Super sorting!'],

  // Material Match (level 14): every line names its thing or sign, so all stay on device speech until rendered.
  'sort.matter.one': ['Pick each thing up and see. Put every thing that is {prop} in the hoop!'],
  'sort.matter.example.soft': ['Look, the {thing} is already in. Press it: it squishes!'],
  'sort.matter.example.hard': ['Look, the {thing} is already in. Press it: it does not squish. It is hard!'],
  'sort.matter.example.bendy': ['Look, the {thing} is already in. Carry it: it bends!'],
  'sort.matter.example.seethrough': ['Look, the {thing} is already in. You can see the stripes through it!'],
  'sort.matter.isnot.soft': ['The {thing} did not squish. It is not soft.'],
  'sort.matter.isnot.hard': ['The {thing} squished. It is not hard.'],
  'sort.matter.isnot.bendy': ['The {thing} stayed straight. It is not bendy.'],
  'sort.matter.isnot.seethrough': ['You cannot see the stripes through the {thing}. It is not see-through.'],
  'sort.matter.done': ['You tested them all! The {prop} things are in the hoop.'],

  // Galaxy shapes (level 15): invented galaxy pictures; one seen edge-on is right in either place.
  'sortgalaxy.sort': [
    'These are pictures of galaxies, giant crowds of stars. Put every galaxy {rule} in the hoop, and the rest on the leaf mat!',
  ],
  'sortgalaxy.example': ['Look, this galaxy {shows}. It is already in.'],
  'sortgalaxy.edge': [
    'We see this one from its edge, like a plate held sideways. We cannot see if it has {feature}, so either place is fine!',
  ],
  'sortgalaxy.belongs': ['Look closer: this galaxy {shows}, so it goes in the hoop.'],
  'sortgalaxy.isnot.spiral': ['This galaxy has arms, but no bar across the middle.'],
  'sortgalaxy.isnot.oval': ['This galaxy is a smooth oval, with no arms and no bar.'],
  'sortgalaxy.isnot.patchy': ['This galaxy is loose clumps with no set shape: no arms and no bar.'],
  'sortgalaxy.sorted': ['All sorted! Every galaxy is in its place.'],
  'sortgalaxy.guess': ['These galaxies are already sorted. What is the rule for the hoop? Tap the picture!'],
  'sortgalaxy.notguess.out': ['But this galaxy {shows}, and it is not in the hoop.'],
  'sortgalaxy.notguess.in': ['But this galaxy is in the hoop, and it {shows}.'],
  'sortgalaxy.edgeguess': ['The edge-on one could go either way, so it fits too.'],
  'sortgalaxy.done': ['You sorted galaxies like a sky scientist! We live in a spiral galaxy.'],

  // Which Example? (level 16): two signs fit the sorted critters; the telling critter splits them.
  'sortwhich.ask': [
    'Two rules fit these critters: {a}, or {b}! Tap the critter on the grass that tells them apart.',
  ],
  'sortwhich.both': ['The {who} is {a} and {b}. Both rules put it in the hoop, so we still can\u2019t tell!'],
  'sortwhich.neither': [
    'The {who} is not {a} and not {b}. Both rules put it on the leaf mat, so we still can\u2019t tell!',
  ],
  'sortwhich.in': ['The {who} is {rule} and not {other}. It went in the hoop, so the rule is {rule}!'],
  'sortwhich.out': [
    'The {who} is not {rule}, and it is {other}. It went on the leaf mat, so the rule is {rule}!',
  ],
  'sortwhich.done': ['You picked the critters that told the rules apart!'],

  // Whose seeds? (level 17): sort by looks, then the seed packets tell which look-alike grew from the big plant.
  'sortseed.sort': [
    "Match the big plant's leaves and petals. If a plant matches both signs, put it in the middle.",
  ],
  'sortseed.match': ['These two plants match both signs.'],
  'sortseed.big': ['This packet shows seeds from the big plant.'],
  'sortseed.neighbour': ['This one shows seeds from its neighbour.'],
  'sortseed.tap': [
    "One packet shows the big plant. The other shows its neighbour. Tap the little plant that grew from the big plant's seeds.",
  ],
  'sortseed.wrong': ["That packet shows the neighbour's seeds. Look for the big plant on the packet."],
  'sortseed.yes': ['Both plants looked alike. The packets showed whose seeds they grew from.'],

  // The pet's lessons at levels 6 and 2 (docs/definitions/pet-lessons.md): check every critter against the sign.
  'sortlesson.sign-one': ['Watch me! The sign shows critters {a}. I check each critter.'],
  'sortlesson.in': ['Is the {who} {rule}? Yes! In the hoop.'],
  'sortlesson.out': ['Is the {who} {rule}? No. It stays out.'],
  'sortlesson.your-one': ['Now you! Is the {who} {rule}? If it is, put it in the hoop.'],
  'sortlesson.sign-two': [
    'Watch me! One hoop is for critters {a}, the other for critters {b}. I check each critter with both signs.',
  ],
  'sortlesson.think-two': [
    'Each hoop has its own sign. For every critter I ask two questions: is it {a}? Is it {b}? If it is neither, it goes on the leaf mat.',
  ],
  'sortlesson.left': ['The {who} is {a}. This hoop!'],
  'sortlesson.right': ['The {who} is {b}. That hoop!'],
  'sortlesson.neither': ['The {who} is not {a}, and not {b}. The leaf mat!'],
  'sortlesson.your-two': ['Now you! Where does the {who} go? Check both signs.'],
  'sortlesson.finish-two': ['Is the {who} {a}? Is it {b}? You finish it! Put it where it goes.'],
  'sortlesson.nudge': ['Drag it here!'],
  'sortlesson.yes': ['Yes! You checked the sign.'],
  'sortlesson.you': ['Now you try! Check the sign for every critter.'],
} satisfies Record<string, string[]>;
