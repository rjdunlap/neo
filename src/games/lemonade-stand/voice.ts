// What this game says, keyed by line id; src/content/voice-script.ts gathers every game's lines into SCRIPT.
export const VOICE = {
  // Lemonade Stand: read the forecast, choose how many cups, watch who comes, read the table.
  'game.lemonade-stand': ['Lemonade stand!'],
  'lemon.forecast': ['Day {day}! It will be a {weather} day.'],
  'lemon.forecast.ferry': ['Day {day}! It will be a {weather} day, and the ferry is bringing visitors!'],
  'lemon.forecast.quiet': ['Day {day}! It will be a {weather} day, and a quiet one. Many friends are away.'],
  'lemon.choose': ['How many cups will you make? Tap a batch, then tap the open sign!'],
  'lemon.choose.price': [
    'How many cups, and how many shells for each cup? Tap a batch and a price, then tap the open sign!',
  ],
  'lemon.choose.purse': [
    'A lemon makes two cups and costs one shell. Tap a batch and a price, then tap the open sign!',
  ],
  'lemon.pick': ['Tap a batch of cups first!'],
  'lemon.pick.price': ['Tap a price too!'],
  'lemon.toomuch': ['That batch costs {n} shells, and the purse has {purse}. Try a smaller one!'],
  'lemon.open': ['The stand is open!'],
  'lemon.out': [
    'All sold out! {n} more friends wanted a cup.',
    'You ran out of cups, and {n} friends were still waiting.',
  ],
  'lemon.left': [
    '{n} cups are left. They go to a picnic with friends!',
    'Look, {n} cups to share at the picnic!',
  ],
  'lemon.good': ['Nearly every cup sold. What a good batch!', 'Just about right!'],
  'lemon.loss': ['The spare cups go to a picnic, but they cost shells to make.'],
  'lemon.row.out': ['Day {day}, {weather}. You made {made} and sold {sold}. You ran out!'],
  'lemon.row.left': ['Day {day}, {weather}. You made {made}, sold {sold}, and had {left} left.'],
  'lemon.row.good': ['Day {day}, {weather}. You made {made} and sold {sold}.'],
  'lemon.row.shells': ['You earned {shells} shells.'],
  'lemon.row.cost': [
    'You earned {shells} shells and the lemons cost {cost}. The purse has {purse} shells now.',
  ],
  'lemon.help.out': ['Last {weather} day you made {made} cups and ran out. More friends wanted lemonade!'],
  'lemon.help.out.price': ['Last {weather} day, at {price} shells a cup, you made {made} cups and ran out.'],
  'lemon.help.left': [
    'Last {weather} day you made {made} cups and {left} were left. A smaller batch would have sold just as well.',
  ],
  'lemon.help.left.price': [
    'Last {weather} day, at {price} shells a cup, you made {made} and {left} were left. A smaller batch would have sold just as well.',
  ],
  'lemon.help.good': ['Last {weather} day you made {made} cups and nearly all of them sold.'],
  'lemon.help.good.price': [
    'Last {weather} day, at {price} shells a cup, you made {made} cups and nearly all of them sold.',
  ],
  'lemon.help.other': ['On the {then} day, {n} friends came. A {weather} day brings {more} friends.'],
  'lemon.help.event.ferry': ['The ferry brings extra friends today!'],
  'lemon.help.event.quiet': ['Many friends are away today, so fewer will come.'],
  'lemon.help.weather': [
    'Today is {weather}. Sunny days bring lots of thirsty friends, and rainy days bring just a few.',
  ],
  'lemon.help.price': ['A higher price means fewer friends buy, but each cup earns more shells.'],
  'lemon.sum.price': [
    'On {weather} days, {lowN} friends came when a cup cost {low}, and only {highN} when it cost {high}.',
  ],
  'lemon.sum.weather': [
    '{hotN} friends came on the {hot} day, and {coolN} on the {cool} day. Nicer weather brings more friends!',
  ],
  'lemon.sum.best': ['Your best day was day {day}, the {weather} day. You kept {shells} shells!'],
  'lemon.sum.right': ['On day {day} you made {made} cups and sold {sold}. That was just right!'],
  'lemon.sum.plain': ['You ran the stand for the whole week!'],
  'lemon.restock': ['The ferry captain gives you {n} shells so the stand can open tomorrow!'],
  'lemon.done': ['The stand is closed. What a good week of lemonade!'],
  'lemon.choose.boat': [
    'Two lemons make a batch of four cups. Tap a batch and a price, then tap the open sign!',
  ],
  'lemon.boat.choose': [
    'Two boats are selling lemons. The left boat sells {left}, and the right boat sells {right}. Tap the boat that sells lemons cheaper!',
  ],
  'lemon.boat.wrong': ['This boat wants {dear} for 2 lemons. That one wants {cheap}.'],
  'lemon.boat.good': ['Toot toot! The cheaper boat brings your lemons.', 'Toot toot! Good buy!'],
  'lemon.help.boat': [
    'Count the shells for 2 lemons. The {side} boat wants {cheap}, and the other boat wants {dear}.',
  ],
  'lemon.boat.wrong.rate': [
    'This boat sells {dearOffer}. That is {dear} for every 2 lemons. That boat sells {cheapOffer}: only {cheap} for every 2 lemons.',
  ],
  'lemon.help.boat.rate': [
    'Put the lemons on each sign in twos, and share out the shells. The {side} boat wants {cheap} for every 2 lemons, and the other boat wants {dear}.',
  ],
  'lemon.sum.boats': ['Picking the cheaper boat saved you {n} shells this week!'],
  'lemon.lots.batch': ['Choose a batch of {small}, {medium}, or {large} cups. Two cups use one lemon.'],
  'lemon.lots.instruct': [
    'We need {lemons} lemons. Each lot: left, {left}. Right, {right}. Which boat sells what we need for fewer shells?',
  ],
  'lemon.lots.wrong': ['For {lemons} this boat needs {lots} of {size}. That costs {cost}.'],
  'lemon.lots.help': [
    'The left boat needs {leftLots} of {leftLemons} for {leftCost}. The right boat needs {rightLots} of {rightLemons} for {rightCost}.',
  ],
  'lemon.lots.dim': [
    'The purse has {purse}. {cups} cups need {lemons} lemons. Neither boat can sell that many for what you have.',
  ],
  'lemon.lots.price': ['Toot toot! Your {lots} cost {cost}. Tap a price per cup, then tap the open sign.'],
  'lemon.lots.spare': ['{lemons} left from the lots {verb} to the picnic too.'],
  'lemon.lots.sum': ['Pricing what you needed saved {n} shells this week.'],
  'lemon.lots.trap': ['On day {day}, the boat with cheaper lemons cost more for what you needed.'],
  // A typical sunny day (level 7): level the three sunny towers, then make cups for one more sunny day.
  'lemon.typical.level': [
    'Here are the friends who came on the sunny days. Move friends from a tall tower to a short one until the towers are even!',
  ],
  'lemon.typical.taller': ['Oops, that tower got taller. Take a friend from a tall tower to a short one.'],
  'lemon.help.towers': [
    'Take a friend from the tallest tower, the glowing one, and put it on the shortest tower.',
  ],
  'lemon.typical.found': ['The towers are even! A typical sunny day: {n} friends.'],
  'lemon.typical.choose': [
    'A typical sunny day brings {n} friends. How many cups will you make? Then tap the open sign!',
  ],
  'lemon.help.typical': ['A typical sunny day brings {n} friends. Make a batch with a cup for each of them.'],
  'lemon.sum.typical': ['Day 5 brought {came} friends, just like a typical sunny day!'],
  'lemon.sum.typical.near': [
    'Day 5 brought {came} friends, and a typical sunny day brings {n}. A typical day is a good guess, not a promise.',
  ],
} satisfies Record<string, string[]>;
