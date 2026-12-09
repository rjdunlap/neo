import type { GameHowTo } from '../types';

/** The grown-ups' how-to card for this game; src/content/howto.ts gathers every card into HOW_TO. */
export const HOW_TO: GameHowTo = {
  goal: "Work out what the sky will bring, say when the clues can't tell, or pick the clues that will.",
  steps: [
    'Tap a flap to see a clue: the wind vane, a postcard from each island, the thermometer.',
    "Tomorrow's sky comes on the wind from one island; freezing turns rain to snow.",
    { from: 1, to: 1, text: 'Pick a weather and press Check.' },
    {
      from: 2,
      to: 2,
      text: "One clue didn't come: pick a weather if the others still decide, or Can't tell yet if they don't.",
    },
    {
      from: 3,
      to: 3,
      text: "Only two flaps come: open one, look, then choose the second. Two that can't decide close again. Pick the weather and press Check.",
    },
    {
      from: 4,
      to: 4,
      text: "Three flaps come: open one, look, then choose the next. Three that can't decide close again. Pick the weather and press Check.",
    },
    {
      from: 5,
      to: 5,
      text: 'Five flaps, three islands. The wind names one island; open its postcard. Three flaps come, but two can be enough. Pick the weather and press Check.',
    },
    {
      from: 6,
      to: 6,
      text: "Six flaps, two days. The wind names a side. Its near island's sky comes tomorrow. Its far island's sky crosses the lake the day after and gets one step wetter. Open up to four flaps, pick a weather in each row and press Check.",
    },
    {
      from: 7,
      to: 7,
      text: "Eight flaps, three days. The wind names a side: its near island's sky comes tomorrow, its far island's the day after, its outer island's the third day; the far and outer skies cross the lake one step wetter. Five flaps come.",
    },
    {
      from: 8,
      to: 8,
      text: "Seven flaps, two days, two wind vanes. Tonight's vane names the side whose near island's sky comes tomorrow; tomorrow night's names the side whose far island's sky crosses the lake the day after, one step wetter. Open up to five flaps, pick a weather in each row and press Check.",
    },
    {
      from: 9,
      to: 9,
      text: "Ten flaps, three days, three wind vanes. Each night's vane names the side its sky comes from: tonight's the near island for tomorrow, tomorrow night's the far island for the day after, the third night's the outer island for the third day. The wind can turn every night. Open up to seven flaps, pick a weather in each row and press Check.",
    },
  ],
  finish: [
    { from: 1, to: 5, text: "A right Check shows tomorrow's sky arriving." },
    { from: 6, to: 6, text: "A right Check shows both days' skies arriving." },
    { from: 7, to: 7, text: "A right Check shows all three days' skies arriving." },
    { from: 8, to: 8, text: "A right Check shows both nights' winds and the skies they bring." },
    { from: 9, to: 9, text: "A right Check shows all three nights' winds and the skies they bring." },
  ],
  note: [
    {
      from: 1,
      to: 1,
      text: "Opening clues is never wrong, and not every clue is needed. A ruled-out weather, or one when the clues can't decide, is a miss; two misses cross out the impossible ones (one hint). A pretend valley rule: real forecasts use many measurements and are still sometimes wrong. Moving up means she reasoned with the valley's rule, not that she can forecast real weather.",
    },
    {
      from: 2,
      to: 2,
      text: "About 10 and up. Opening clues is never wrong, and not every clue is needed. A ruled-out weather, or one when the clues can't decide, is a miss; two misses cross out the impossible ones (one hint). A pretend valley rule: real forecasts use many measurements and are still sometimes wrong. Moving up means she reasoned with the valley's rule, not that she can forecast real weather.",
    },
    {
      from: 3,
      to: 3,
      text: "The wind vane first always works, a postcard sometimes, the thermometer never. Two clues that can't decide, or a ruled-out weather, is a miss; two misses or Show a hint light the flaps to open (one hint). Moving up means she chose clues with the valley's pretend rule, not that she can forecast real weather.",
    },
    {
      from: 4,
      to: 4,
      text: "Rain is coming every time, so the thermometer matters: open a postcard only after the wind. Three clues that can't decide, or a ruled-out weather, is a miss; two misses or Show a hint light the flaps to open (one hint). Moving up means she chose clues with the valley's pretend rule, not that she can forecast real weather.",
    },
    {
      from: 5,
      to: 5,
      text: "The wind can blow from three islands, so most postcards don't matter. Three clues that can't decide, or a ruled-out weather, is a miss; two misses or Show a hint light the flaps to open (one hint). Moving up means she chose clues with the valley's pretend rule, not that she can forecast real weather.",
    },
    {
      from: 6,
      to: 6,
      text: "Grown-ups only. The day after is never sunny. Check the temperature if either day could bring rain. Four clues that can't decide or a ruled-out pair count as a miss. Two misses light a hint. The rules are pretend.",
    },
    {
      from: 7,
      to: 7,
      text: "Grown-ups only. The thermometer is needed whenever any day could bring rain. Moving up means she applied the card's three pretend rules, not that she can forecast real weather.",
    },
    {
      from: 8,
      to: 8,
      text: "Grown-ups only. Read each day's postcard from that day's vane. The thermometer is needed whenever either day could bring rain. The rules are pretend.",
    },
    {
      from: 9,
      to: 9,
      text: "Grown-ups only. Read each day's postcard from that day's vane. The thermometer is needed whenever any day could bring rain. The rules are pretend.",
    },
  ],
};
