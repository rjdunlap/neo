export const VOICE = {
  'game.tide-tables': ['Tide Tables!'],
  'tides.start.1': ['Read the Height column. Pick a time at or below two metres for the rock-pool sketch.'],
  'tides.start.2': ['Fit one job in each time you use. Read the heights and the order on the picnic card.'],
  'tides.sketch': ['Rock-pool sketch. At most {height} metres.'],
  'tides.boat': ['Toy-boat float. At least three metres.'],
  'tides.picnic.any': ['Picnic on the upper terrace. Any free time works.'],
  'tides.picnic.before': ['Picnic on the upper terrace. Set up before the rock-pool sketch.'],
  'tides.picnic.after': ['Picnic on the upper terrace. Set up after the toy-boat float.'],
  'tides.row': ['At {time}, the water is {height} metres high.'],
  'tides.row.assigned': ['At {time}, the water is {height} metres. {job}. {rule}.'],
  'tides.place': ['{job} at {time}.'],
  'tides.displace': ['{job} at {time}. {lifted} goes back to the tray.'],
  'tides.undo': ['The previous plan is back.'],
  'tides.no-undo': ['Your plan has no earlier edits.'],
  'tides.missing': ['Choose a time for {job} first.'],
  'tides.miss.sketch': ['At {time} the water is {height} metres. The sketch needs {limit} metres or lower.'],
  'tides.miss.boat': ['At {time} the water is {height} metres. The boat needs three metres or higher.'],
  'tides.miss.before': ['The sketch is at {time}. Give the picnic an earlier time.'],
  'tides.miss.after': ['The boat is at {time}. Give the picnic a later time.'],
  'tides.hint.sketch': ['Try the sketch at {time}. The water is low enough, at {height} metres.'],
  'tides.hint.boat': ['Try the boat at {time}. The water is high enough, at {height} metres.'],
  'tides.hint.picnic.any': ['Try the terrace at {time}. The picnic fits at any tide.'],
  'tides.hint.picnic.before': ['Try the terrace at {time}. This leaves room to sketch later.'],
  'tides.hint.picnic.after': ['Try the terrace at {time}. This leaves room to float the boat earlier.'],
  'tides.auto.assist': ['{error} {move}'],
  'tides.hint.done': ['Every job fits. Tap Check to run your plan.'],
  'tides.replay': ['{time}. Time for {job}.'],
  'tides.done': ['Every job had a time that worked!'],
  // Level 3 (the shell walk): its own prefix, device speech until the clips are rendered.
  'tideshells.start': [
    'Six times, four jobs. The shell walk needs a falling tide: lower water than at the time before. The picnic goes after the boat and before the shell walk.',
  ],
  'tideshells.job': ['Shell walk. The water must be lower than at the time before.'],
  'tideshells.picnic': [
    'Picnic on the upper terrace. Set up after the toy-boat float and before the shell walk.',
  ],
  'tideshells.miss.shells': [
    'At {time} the water is {height} metres. It was {before} metres before, so the tide is not falling.',
  ],
  'tideshells.miss.first': [
    '{time} is the first time, with no earlier height. The shell walk needs a falling tide.',
  ],
  'tideshells.miss.until': ['The shell walk is at {time}. Give the picnic an earlier time.'],
  'tideshells.hint.shells': [
    'Try the shell walk at {time}. The water drops from {before} to {height} metres.',
  ],
  'tideshells.hint.picnic': ['Try the terrace at {time}. It sits after the boat and before the shell walk.'],
  // Level 4 (two harbors): its own prefix, device speech until the clips are rendered.
  'tideharbors.start': [
    'Compare {left} and {right} across the same four times. Choose a harbor, then fit every job there.',
  ],
  'tideharbors.harbor': ['{harbor}. Its heights are in the {side} column.'],
  'tideharbors.row': ['At {time}, Gull Point is {gull} metres and Reed Bay is {reed} metres.'],
  'tideharbors.row.assigned': [
    'At {time}, Gull Point is {gull} metres and Reed Bay is {reed} metres. {job}. {rule}.',
  ],
  'tideharbors.miss.sketch': [
    'At {harbor} at {time}, the water is {height} metres. The sketch needs {limit} metres or lower.',
  ],
  'tideharbors.miss.boat': [
    'At {harbor} at {time}, the water is {height} metres. The boat needs three metres or higher.',
  ],
  'tideharbors.miss.before': ['At {harbor}, the sketch is at {time}. Give the picnic an earlier time.'],
  'tideharbors.miss.after': ['At {harbor}, the boat is at {time}. Give the picnic a later time.'],
  'tideharbors.no-plan': ['{error} No plan fits at {harbor} today. Compare {other}.'],
  'tideharbors.hint.low': ["Try {harbor}. {harbor}'s low water comes later."],
  'tideharbors.hint.deep': ["Try {harbor}. {harbor}'s deep water comes earlier."],
  // Level 5 (last week's plan): its own prefix, device speech until the clips are rendered.
  'tideweek.start': [
    "Last week's plan does not fit today's tide. Fix it by moving two jobs. Compare the Last week and Today columns.",
  ],
  'tideweek.row': ['{time}. Last week {last} metres, today {today}.'],
  'tideweek.row.assigned': ['{time}. Last week {last} metres, today {today}. {job}. {rule}.'],
  'tideweek.miss.changes': [
    "This fits today's tide, but it changes all three jobs. The friends already know last week's plan. Two changes are enough.",
  ],
  'tideweek.miss.unchanged': ['At {time} the water is {height} metres now. Last week it was {before}.'],
  'tideweek.hint': ['Change as few jobs as you can. {move}'],
} satisfies Record<string, string[]>;
