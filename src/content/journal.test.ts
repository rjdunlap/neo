import { describe, expect, it } from 'vitest';
import { gameById } from '../games/registry';
import { ANIMALS, FAVORITE } from '../games/animal-snack/logic';
import { ACTIONS } from '../games/photo-safari/logic';
import { ALL_THINGS, floats, thingWord } from '../games/sink-float/logic';
import {
  cleanJournal,
  discover,
  emptyJournal,
  entriesOf,
  entryById,
  entryId,
  hasNew,
  JOURNAL,
  JOURNAL_IDS,
  markSeen,
  sourceText,
} from './journal';
import { WORDS } from '../learning/words/letter-words';
import { HELPER, HELPERS } from '../games/mail-carrier/logic';
import { SCRIPT } from './voice-script';
import { JOURNAL_MIXES, RECIPES as BOWL_RECIPES } from '../games/rainbow-fingers/logic';
import { STORIES, STORY_IDS, STORY_PLANS, type StoryId } from '../games/story-steps/logic';

describe('the entries', () => {
  it('covers every promised observation from every source game, and no others', () => {
    expect(
      entriesOf('sink-float')
        .map((e) => e.key)
        .sort(),
    ).toEqual([...ALL_THINGS].sort());
    expect(
      entriesOf('animal-snack')
        .map((e) => e.key)
        .sort(),
    ).toEqual([...ANIMALS].sort());
    expect(
      entriesOf('photo-safari')
        .map((e) => e.key)
        .sort(),
    ).toEqual([...ACTIONS].sort());
    expect(
      entriesOf('seesaw-balance')
        .map((e) => e.key)
        .sort(),
    ).toEqual(['equal-level', 'heavy-down']);
    expect(entriesOf('bouncy-launch').map((e) => e.key)).toEqual(['bigger-pull']);
    expect(
      entriesOf('habitat-helpers')
        .map((e) => e.key)
        .sort(),
    ).toEqual(['bunny', 'duck']);
    expect(entriesOf('letter-trails').map((e) => e.key)).toEqual(Object.keys(WORDS));
    expect(entriesOf('mail-carrier').map((e) => e.key)).toEqual([...HELPERS]);
    expect(entriesOf('rhythm-neighbors').map((e) => e.key)).toEqual(['frogs-answer']);
    expect(entriesOf('pet-kitchen').map((e) => e.key)).toEqual(['half', 'quarter', 'third']);
    expect(entriesOf('paint-mixer').map((e) => e.key)).toEqual([
      'peach',
      'coral',
      'blush',
      'lavender',
      'rose',
      'lilac',
    ]);
    expect(entriesOf('melt-freeze').map((e) => e.key)).toEqual([
      'ice',
      'butter',
      'chocolate',
      'lolly',
      'stays',
      'goes-back',
      'cant-go-back',
      'water-states',
      'sealed-jar',
      'one-warm-tray',
    ]);
    expect(entriesOf('far-lights').map((e) => e.key)).toEqual(['strong-far']);
    expect(entriesOf('chain-reaction').map((e) => e.key)).toEqual(['spring-skip']);
    expect(entriesOf('spinner-fair').map((e) => e.key)).toEqual(['two-dice']);
    expect(entriesOf('swing-pals').map((e) => e.key)).toEqual(['longer-slower']);
    expect(entriesOf('jelly-drums').map((e) => e.key)).toEqual(['low-high', 'scale']);
    expect(entriesOf('stir-see').map((e) => e.key)).toEqual([
      'vanishes',
      'settles',
      'floats',
      'still-there',
      'only-so-much',
    ]);
    expect(entriesOf('story-steps').map((e) => e.key)).toEqual(STORY_IDS);
    expect(entriesOf('rainbow-fingers').map((e) => e.key)).toEqual([
      'orange',
      'green',
      'purple',
      'pink',
      'brown',
    ]);
    expect(JOURNAL).toHaveLength(
      ALL_THINGS.length +
        ANIMALS.length +
        ACTIONS.length +
        5 +
        26 +
        6 +
        1 +
        10 +
        3 +
        6 +
        1 +
        1 +
        1 +
        1 +
        2 +
        5 +
        5 +
        STORY_IDS.length,
    );
  });

  it('gives each a stable, unique id from its game and key', () => {
    expect(new Set(JOURNAL_IDS).size).toBe(JOURNAL.length);
    for (const e of JOURNAL) expect(e.id).toBe(entryId(e.game, e.key));
    expect(entryById('sink-float:duck')?.name).toBe('Duck');
    expect(entryById('nope')).toBeUndefined();
  });

  it('can always be found: every entry names a real game that plays it', () => {
    for (const e of JOURNAL) {
      const mod = gameById(e.game);
      expect(mod, e.id).toBeDefined();
      expect(mod!.bands.length).toBeGreaterThan(0);
    }
  });

  it('has a spoken observation for every entry, and it is true', () => {
    for (const e of JOURNAL) {
      const lines = SCRIPT[e.line];
      expect(lines?.length, e.id).toBeGreaterThan(0);
      const said = lines.join(' ').toLowerCase();
      switch (e.game) {
        case 'sink-float': {
          const thing = e.key as (typeof ALL_THINGS)[number];
          expect(said, e.id).toContain(floats(thing) ? 'float' : 'sink');
          expect(said, e.id).not.toContain(floats(thing) ? 'sinks' : 'floats');
          expect(said, e.id).toContain(thingWord(thing));
          break;
        }
        case 'animal-snack':
          expect(said, e.id).toContain(e.key);
          expect(said, e.id).toContain(FAVORITE[e.key as keyof typeof FAVORITE]!);
          break;
        case 'photo-safari':
          expect(said, e.id).toContain(e.key.slice(0, -3));
          break;
        case 'seesaw-balance':
          expect(said, e.id).toContain(e.key === 'heavy-down' ? 'more weight' : 'same weight');
          expect(said, e.id).toContain(e.key === 'heavy-down' ? 'down' : 'level');
          break;
        case 'bouncy-launch':
          expect(said, e.id).toContain('bigger pull');
          expect(said, e.id).toContain('farther');
          break;
        case 'habitat-helpers':
          expect(said, e.id).toContain(e.key);
          expect(said, e.id).toContain('food');
          expect(said, e.id).toContain('water');
          expect(said, e.id).toContain('shelter');
          break;
        case 'melt-freeze':
          // Level 7's two rules: what the snowflake test showed, never a word about how toast is made.
          if (e.key === 'goes-back') {
            expect(said, e.id).toContain('hard again');
            expect(said, e.id).toContain('goes back');
            break;
          }
          if (e.key === 'cant-go-back') {
            expect(said, e.id).toContain('toast');
            expect(said, e.id).toContain("can't go back");
            break;
          }
          // Level 8: the same sentence as the card's observation (docs/definitions/melt-and-freeze-states.md).
          if (e.key === 'one-warm-tray') {
            expect(said, e.id).toBe(
              'the warmed chocolate melted, and the ice stayed solid in its cold tray.',
            );
            break;
          }
          if (e.key === 'sealed-jar') {
            expect(said, e.id).toBe('ice melted in the sealed jar, and the balance stayed level.');
            break;
          }
          if (e.key === 'water-states') {
            expect(said, e.id).toBe(
              'water vapor cooled into tiny liquid drops. the collected water froze into ice.',
            );
            break;
          }
          expect(said, e.id).toContain(e.key === 'stays' ? 'stay the same' : e.key);
          expect(said, e.id).toContain(e.key === 'stays' ? 'warm or cool' : 'melts');
          // Only frozen water freezes; butter and chocolate go hard again.
          if (e.key !== 'stays')
            expect(said, e.id).toContain(e.key === 'lolly' ? 'freezes again' : 'hard again');
          break;
        case 'mail-carrier':
          expect(said, e.id).toContain(e.key);
          expect(said, e.id).toContain(
            HELPER[e.key as (typeof HELPERS)[number]].toolName.replace(/^an? /, ''),
          );
          break;
        case 'rhythm-neighbors':
          expect(said, e.id).toContain('woodpecker');
          expect(said, e.id).toContain('frog');
          break;
        case 'letter-trails':
          expect(said, e.id).toContain(`${e.key.toLowerCase()} is for ${WORDS[e.key]}`);
          break;
        case 'pet-kitchen':
          expect(said, e.id).toContain(
            {
              half: 'two halves make a whole',
              quarter: 'two quarters make a half',
              third: 'three thirds make a pizza',
            }[e.key],
          );
          break;
        case 'paint-mixer':
          expect(said, e.id).toContain(e.key);
          expect(said, e.id).toContain('for every');
          break;
        case 'far-lights':
          expect(said, e.id).toContain('strong light far away');
          expect(said, e.id).toContain('gentle light close by');
          break;
        case 'chain-reaction':
          // Matches the rule in trace(): a spring skips exactly one row.
          expect(said, e.id).toContain('over one row');
          expect(said, e.id).toContain('skipped');
          break;
        case 'spinner-fair':
          // Matches ways(7) in the game's rules: six of the 36 squares.
          expect(said, e.id).toContain('seven');
          expect(said, e.id).toContain('six ways');
          break;
        case 'swing-pals':
          // Matches firstBack() in the game's rules: the shorter rope comes back first.
          expect(said, e.id).toContain('longer rope swings slower');
          expect(said, e.id).toContain('short rope comes back first');
          break;
        case 'stir-see':
          // Matches the outcome table in the game's rules, and "still in there" for the shimmer.
          if (e.key === 'still-there') expect(said, e.id).toContain('still in the water');
          // Matches holds() at level 6: past one spoon a scoop, the next salt spoon stays on the bottom.
          else if (e.key === 'only-so-much') expect(said, e.id).toContain('only so much salt');
          else
            expect(said, e.id).toContain(
              { vanishes: 'vanish into the water', settles: 'sink to the bottom', floats: 'float on top' }[
                e.key
              ]!,
            );
          break;
        case 'rainbow-fingers': {
          // Matches RECIPES in the game's rules: every pour of the recipe and the color it makes, said as paint mixing.
          const pots = BOWL_RECIPES[e.key as (typeof JOURNAL_MIXES)[number]]!;
          expect(said.toLowerCase(), e.id).toMatch(
            new RegExp(`^${pots.join(',? (and )?')} (all )?mix to make ${e.key}\\.$`),
          );
          break;
        }
        case 'story-steps': {
          // Tells the whole story back: its name, then all four steps in order, exactly as the strip says them.
          const story = STORIES[e.key as StoryId];
          expect(lines, e.id).toEqual([`${story.name}. ${story.steps.join(' ')}`]);
          break;
        }
        case 'jelly-drums':
          // Matches JELLY_NAMES in the game's rules: red is the biggest and lowest jelly, blue the littlest and highest.
          if (e.key === 'scale') {
            // Matches ScaleWatch in the game's rules: three neighbouring jellies in a row, up or down.
            expect(said, e.id).toContain('side by side');
            expect(said, e.id).toContain('up or down');
            break;
          }
          expect(said, e.id).toContain('big jellies sing low');
          expect(said, e.id).toContain('little jellies sing high');
          break;
      }
    }
  });

  it('lists the floaters before the sinkers', () => {
    const order = entriesOf('sink-float').map((e) => floats(e.key as (typeof ALL_THINGS)[number]));
    expect(order.indexOf(false)).toBeGreaterThan(order.lastIndexOf(true));
  });

  it('says exactly what to do to find an entry, and where a found one came from', () => {
    for (const e of JOURNAL) {
      const gameName = gameById(e.game)!.name;
      const find = sourceText(e, gameName, false);
      const found = sourceText(e, gameName, true);
      expect(find).toContain(gameName);
      expect(found).toContain(gameName);
      expect(find).not.toMatch(/Not found yet/);
      expect(found).toMatch(/^Found in .+ when /);
      if (e.game === 'sink-float') {
        const word = thingWord(e.key as (typeof ALL_THINGS)[number]);
        expect(find.toLowerCase()).toContain(word);
        expect(found.toLowerCase()).toContain(word);
        expect(find).toContain('water');
        expect(found).toContain('water');
      } else if (e.game === 'animal-snack') {
        expect(find.toLowerCase()).toContain(e.key);
        expect(found.toLowerCase()).toContain(e.key);
        expect(find).toContain(FAVORITE[e.key as keyof typeof FAVORITE]!);
        expect(found).toContain(FAVORITE[e.key as keyof typeof FAVORITE]!);
      } else if (e.game === 'photo-safari') {
        expect(find).toContain('photo');
        expect(find).toContain(e.key);
        expect(found).toContain(e.key);
      } else if (e.game === 'seesaw-balance') {
        expect(find).toContain('seesaw');
        expect(found).toContain('side');
      } else if (e.game === 'bouncy-launch') {
        expect(find).toContain('pulls');
        expect(found).toContain('bigger pull');
      } else if (e.game === 'mail-carrier') {
        expect(find).toContain(e.key);
        expect(find).toContain(HELPER[e.key as (typeof HELPERS)[number]].problem);
        expect(found).toContain(HELPER[e.key as (typeof HELPERS)[number]].toolName);
      } else if (e.game === 'rhythm-neighbors') {
        expect(find).toContain('woodpecker');
        expect(found).toContain('frog answered');
      } else if (e.game === 'melt-freeze' && (e.key === 'goes-back' || e.key === 'cant-go-back')) {
        expect(find).toContain('snowflake');
        expect(found).toContain(e.key === 'goes-back' ? 'went hard again' : 'stayed toast');
      } else if (e.game === 'melt-freeze' && e.key === 'one-warm-tray') {
        expect(find).toContain('chocolate’s tray alone');
        expect(found).toContain('stayed solid');
      } else if (e.game === 'melt-freeze' && e.key === 'sealed-jar') {
        expect(find).toContain('sealed jar');
        expect(found).toContain('stayed level');
      } else if (e.game === 'melt-freeze' && e.key === 'water-states') {
        expect(find).toContain('cloud');
        expect(found).toContain('froze into ice');
      } else if (e.game === 'melt-freeze') {
        expect(find.toLowerCase()).toContain('warm');
        expect(found).toContain(e.key === 'stays' ? 'stayed the same' : 'melted');
      } else if (e.game === 'pet-kitchen') {
        expect(find).toContain(e.key === 'third' ? 'thirds' : e.key === 'half' ? 'halves' : 'two quarters');
        expect(found).toContain(
          e.key === 'third' ? 'three equal slices' : e.key === 'half' ? 'two halves' : 'one half',
        );
      } else if (e.game === 'paint-mixer') {
        expect(find).toContain("Make the bucket the sample's colour with");
        expect(found).toContain(`the bucket was ${e.key}:`);
        expect(found).toMatch(/\d \w+, \d \w+ and \d white/);
      } else if (e.game === 'far-lights') {
        expect(find).toContain('strong light and a gentle light');
        expect(found).toContain('a strong light far away');
      } else if (e.game === 'chain-reaction') {
        expect(find).toContain('spring');
        expect(found).toContain('over one row');
      } else if (e.game === 'spinner-fair') {
        expect(find).toContain('two-dice grid');
        expect(found).toContain('seven has the most ways');
      } else if (e.game === 'swing-pals') {
        expect(find).toContain('short rope');
        expect(found).toContain('long rope swung slower');
      } else if (e.game === 'jelly-drums') {
        expect(find).toContain(e.key === 'scale' ? 'three jellies' : 'biggest jelly and the littlest jelly');
        expect(found).toContain(e.key === 'scale' ? 'rainbow' : 'sang low');
      } else if (e.game === 'stir-see') {
        expect(find.toLowerCase()).toContain(e.key === 'still-there' ? 'tap a cup' : 'into a cup of water');
        expect(found).toContain(
          {
            vanishes: 'vanished',
            settles: 'sank',
            floats: 'floated',
            'still-there': 'shimmer',
            'only-so-much': 'stayed on the bottom',
          }[e.key]!,
        );
      } else if (e.game === 'rainbow-fingers') {
        for (const pot of BOWL_RECIPES[e.key as (typeof JOURNAL_MIXES)[number]]!) {
          expect(find).toContain(pot);
          expect(found).toContain(pot);
        }
        expect(find).toContain('mixing bowl');
        expect(found).toContain(`made ${e.key} in the mixing bowl`);
      } else if (e.game === 'story-steps') {
        const name = STORIES[e.key as StoryId].name;
        expect(find).toBe(`In Story Steps, Put the pictures of the story \u201c${name}\u201d in order.`);
        expect(found).toBe(
          `Found in Story Steps when the pictures of the story \u201c${name}\u201d were put in order.`,
        );
      } else if (e.game === 'letter-trails') {
        expect(find).toContain(`letter ${e.key}`);
        expect(found).toContain(`letter ${e.key}`);
        expect(find).toContain('Trace');
      } else {
        expect(find.toLowerCase()).toContain(e.key);
        expect(found.toLowerCase()).toContain(e.key);
        expect(find).toContain('food');
        expect(find).toContain('water');
        expect(find).toContain('shelter');
      }
    }
  });
});

describe('Stories I know', () => {
  it('can find every story on a strip level, so no card waits on a story no level deals', () => {
    const dealt = new Set<string>(STORY_PLANS.flatMap((p) => [...p.stories]));
    expect([...dealt].sort()).toEqual([...STORY_IDS].sort());
  });
});

describe('finding entries', () => {
  it('adds what a round showed, once, and says what is new', () => {
    const first = discover(emptyJournal(), ['sink-float:duck', 'sink-float:rock']);
    expect(first.added).toEqual(['sink-float:duck', 'sink-float:rock']);
    const again = discover(first.journal, ['sink-float:duck', 'animal-snack:cow']);
    expect(again.added).toEqual(['animal-snack:cow']);
    expect(again.journal.found).toEqual(['sink-float:duck', 'sink-float:rock', 'animal-snack:cow']);
  });

  it('ignores anything that is not an entry, and changes nothing when nothing is new', () => {
    const start = discover(emptyJournal(), ['sink-float:duck']).journal;
    for (const ids of [undefined, [], ['nope', 'sink-float:unicorn'], ['sink-float:duck']]) {
      const r = discover(start, ids);
      expect(r.added).toEqual([]);
      expect(r.journal).toBe(start);
    }
  });

  it('never changes the journal it was given', () => {
    const start = emptyJournal();
    discover(start, ['sink-float:duck']);
    expect(start).toEqual(emptyJournal());
  });

  it('twinkles only for what she has not looked at yet', () => {
    let j = emptyJournal();
    expect(hasNew(j)).toBe(false);
    j = discover(j, ['sink-float:duck']).journal;
    expect(hasNew(j)).toBe(true);
    j = markSeen(j);
    expect(hasNew(j)).toBe(false);
    j = discover(j, ['sink-float:boat']).journal;
    expect(hasNew(j)).toBe(true);
    expect(markSeen(markSeen(j))).toEqual(markSeen(j));
  });
});

describe('a damaged save', () => {
  it('is repaired to known entries, once each', () => {
    expect(cleanJournal(undefined)).toEqual(emptyJournal());
    expect(cleanJournal('x')).toEqual(emptyJournal());
    expect(cleanJournal({ found: 'duck', seen: 3 })).toEqual(emptyJournal());
    expect(
      cleanJournal({
        found: ['sink-float:duck', 'sink-float:duck', 7, 'retired:entry', 'animal-snack:cow'],
        seen: 1,
      }),
    ).toEqual({ found: ['sink-float:duck', 'animal-snack:cow'], seen: 1 });
  });

  it('never claims she has looked at more than she has found', () => {
    expect(cleanJournal({ found: ['sink-float:duck'], seen: 9 }).seen).toBe(1);
    expect(cleanJournal({ found: ['sink-float:duck'], seen: -4 }).seen).toBe(0);
    expect(cleanJournal({ found: ['sink-float:duck'], seen: NaN }).seen).toBe(0);
  });
});
