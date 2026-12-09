// What this game says, keyed by line id; src/content/voice-script.ts gathers every game's lines into SCRIPT.
export const VOICE = {
  'game.forecast-detective': ['Forecast detective!'],
  'forecast.instruct.1': ['What will the sky bring tomorrow? Open the clues, then pick the weather.'],
  'forecast.instruct.2': [
    "One clue didn't come. Pick the weather, or Can't tell yet if the clues can't decide.",
  ],
  'forecast.instruct.3': [
    'Your friend can send only {count} clues. Pick them one at a time, then pick the weather.',
  ],
  'forecast.rules': [
    "In our pretend valley, tomorrow's sky comes on the wind from the island it blows from. And if it's freezing, rain comes down as snow.",
  ],
  'forecast.wind': ['The wind is blowing from {island}.'],
  'forecast.postcard': ['{island} has {sky} today.'],
  'forecast.freezing': ["It's freezing."],
  'forecast.warm': ["It's warm."],
  'forecast.missing': ["This postcard didn't come."],
  'forecast.notyet': ['It could be. Could it be something else too? Open another clue.'],
  'forecast.notyet.cant': ['Open the other clues first. One of them might tell.'],
  'forecast.ruledout.wind': ["The wind is from {island}, and {island} has {sky}, so it can't be {weather}."],
  'forecast.ruledout.islands': ["{a} has {skyA} and {b} has {skyB}, so it can't be {weather}."],
  'forecast.ruledout.warm': ["It's warm, so it can't snow."],
  'forecast.ruledout.freezing': ["It's freezing, so rain would come as snow, not rain."],
  'forecast.overclaim': ["It could be {weather}, but it could be {others} too. These clues can't tell."],
  'forecast.overclaim.cant': ['Look again: these clues do tell.'],
  'forecast.glow': ['I crossed out the ones these clues rule out.'],
  'forecast.hint.wind': ["The wind vane could help. The wind tells us which island's sky is coming."],
  'forecast.hint.postcard': ["The {island} postcard could help. Its sky might be the one that's coming."],
  'forecast.hint.temp': ['The thermometer could help. It tells us if rain would be snow.'],
  'forecast.hint.cross': ['These clues rule some out. I crossed them out.'],
  'forecast.right': ['Yes! Only {weather} fits every clue.'],
  'forecast.right.cant': ["Yes! It could be {list}. Saying the clues can't tell is good detective work."],
  'forecast.reveal': ['Here comes tomorrow!'],
  'forecast.reveal.cant': [
    'It was {weather} this time. With that clue missing, it could have been something else.',
  ],
  'forecast.notyet.3': ['Your friend can send {left} more. Which clue would tell?'],
  'forecast.deadend': ["These {count} can't decide. Your friend will send {count} more."],
  'forecast.deadend.snow': [
    "Rain is coming, but rain or snow? These {count} can't tell. Your friend will send {count} more.",
  ],
  'forecast.locked': ['Your friend could only send {count}. Pick the weather from these.'],
  'forecast.hint.pair': ['The {island} postcard: the wind says its sky is coming.'],
  'forecast.hint.restart': ["The {clue} can't decide with any other clue. Let's start with the wind."],
  'forecast.right.3': ['Yes! Just two clues, and only {weather} fits.'],
  'forecast.hint.restart.4': ["The {island} postcard won't help this time, so I put it back."],
  'forecast.glow.budget': [
    'Your friend can send {count}: follow the glow, one flap at a time, then pick the weather.',
  ],
  'forecast.right.4': ['Yes! Rain was coming, and the thermometer told rain from snow: {weather}.'],
  'forecast.north': ['A third island! {island} is to the north, so the wind can blow from three ways now.'],
  'forecast.ruledout.islands3': [
    "{a} has {skyA}, {b} has {skyB} and {c} has {skyC}, so it can't be {weather}.",
  ],
  'forecast.hint.restart.5': ["Those {count} postcards won't help this time, so I put them back."],
  'forecast.right.5': ['Yes! The wind came from {island}, so its sky was the one to read: {weather}.'],
  'forecast.lake': [
    'Welcome to Lantern Lake! Here you forecast {count} days, and the rule card has three rules.',
  ],
  'forecast.rules.lake': [
    "Same wind for {count} days. The near island's sky comes tomorrow. The far island's crosses the lake the day after. Sun turns to cloud, cloud to rain. Freezing turns rain to snow.",
  ],
  'forecast.instruct.6': [
    'Your friend can send {count} clues. Pick a weather for tomorrow and one for the day after, then press Check.',
  ],
  'forecast.wind.lake': ['The wind is blowing from the {side}, past {near}, from {far}.'],
  'forecast.pick.both': ['Pick a weather for {when} too.'],
  'forecast.notyet.day': ['The clues settle {when}. The other day could still have more than one weather.'],
  'forecast.ruledout.near': [
    "Tomorrow brings {island}'s sky, and {island} has {sky}, so tomorrow can't be {weather}.",
  ],
  'forecast.ruledout.far': [
    "The day after brings {island}'s {sky} across the lake, one step wetter, so it can't be {weather}.",
  ],
  'forecast.ruledout.postcards': [
    "Whichever way the wind blows, these postcards say {when} can't be {weather}.",
  ],
  'forecast.ruledout.lake': [
    "The day after can't be {weather}. Its sky crosses the open lake and gets one step wetter.",
  ],
  'forecast.ruledout.both': [
    "Both days share one wind and one thermometer, so it can't be {first} and then {second}.",
  ],
  'forecast.right.6': [
    "Yes! {near}'s sky arrives tomorrow, and {far}'s crosses the lake the day after. {first}, then {second}.",
  ],
  'forecast.reveal.6': ['Here come {count} days!'],
  'forecast.lake3': [
    'Welcome back to Lantern Lake! Now you forecast {count} days, with the same three rules.',
  ],
  'forecast.rules.lake3': [
    'The outer islands are one more day away. Their skies walk the sandbar, then cross the lake one step wetter, {count} days from now.',
  ],
  'forecast.instruct.7': [
    'Your friend can send {count} clues. Pick a weather for each day, then press Check.',
  ],
  'forecast.wind.lake3': ['The wind is blowing from the {side}, past {near}, from {far} and {outer}.'],
  'forecast.notyet.days': ['The clues settle {when}. Another day could still be more than one weather.'],
  'forecast.ruledout.far3': [
    "The {when} brings {island}'s {sky} across the lake, one step wetter, so it can't be {weather}.",
  ],
  'forecast.ruledout.lake3': [
    "The {when} can't be {weather}. Its sky crosses the open lake and gets one step wetter.",
  ],
  'forecast.ruledout.all3': [
    "All {count} days share one wind and one thermometer, so it can't be {first}, {second}, then {third}.",
  ],
  'forecast.right.7': ['Yes! {near}, then {far}, then {outer}: {first}, {second}, {third}.'],
  'forecast.lake.turn': ['Back at Lantern Lake, the wind can turn in the night. Forecast {count} days.'],
  'forecast.rules.turn': [
    "The wind can turn in the night, so there are {count} wind vanes. Tonight's wind brings its near island's sky tomorrow. Tomorrow night's wind brings its far island's sky across the lake, one step wetter: sun to cloud, cloud to rain. Freezing turns rain to snow.",
  ],
  'forecast.wind.tonight': ['Tonight the wind blows from the {side}, past {near}.'],
  'forecast.wind.turns': ['Tomorrow night the wind turns. It blows from the {side}, from {far}.'],
  'forecast.wind.holds': ['Tomorrow night the wind blows from the {side}, from {far}.'],
  'forecast.ruledout.thermo': ["Both days share one thermometer, so it can't be {first} and then {second}."],
  'forecast.right.8': [
    "Yes! Tonight's wind brings {near}'s sky, and tomorrow night's brings {far}'s across the lake. {first}, then {second}.",
  ],
  'forecast.lake.turn3': ['Back at Lantern Lake, the wind can turn every night. Forecast {count} days.'],
  'forecast.rules.turn3': [
    "The wind can turn every night, so there are {count} wind vanes. Tonight's wind brings its near island's sky tomorrow. Tomorrow night's wind brings its far island's sky across the lake the day after. The third night's wind brings its outer island's sky along the sandbar and across the lake on the third day. Crossing the lake makes a sky one step wetter: sun to cloud, cloud to rain. Freezing turns rain to snow.",
  ],
  'forecast.wind.third.turns': ['On the third night the wind turns. It blows from the {side}, from {outer}.'],
  'forecast.wind.third.holds': ['On the third night the wind blows from the {side}, from {outer}.'],
  'forecast.ruledout.thermo3': [
    "All {count} days share one thermometer, so it can't be {first}, {second}, then {third}.",
  ],
  'forecast.right.9': [
    "Yes! Each night's wind brought its own island's sky: {near}, then {far}, then {outer}. {first}, {second}, {third}.",
  ],
  'forecast.real': [
    'Real weather is trickier. Forecasters use lots of measurements and computer models, and forecasts are still sometimes wrong.',
  ],
} satisfies Record<string, string[]>;
