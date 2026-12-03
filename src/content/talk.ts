import type { GameModule } from '../games/types';
import type { Band } from '../progress/bands';
import { NO_NAME } from './offscreen';

export type RibbonStrip = { parts: number; shaded: number };

type TalkCard = {
  title: string;
  lines: string[];
  diagrams?: readonly RibbonStrip[];
  under2?: string;
  source?: string;
};

export const TALK_CARDS: Record<string, TalkCard> = {
  'not-always': {
    title: 'A question with no right answer',
    lines: [
      'Pick one thing you both saw today and ask one open question about it: "Is it always true that big things are heavy?" or "What if it never stopped raining?"',
      'Whatever {name} says, two follow-ups: "Why do you think that?" and "Can you think of a time when it isn\'t so?"',
      'A what-if or an is-it-fair question has no right answer, so there is nothing to correct. Say what you think too; disagreeing kindly is part of it.',
    ],
    source:
      'The shape, one thing to look at, one question and two follow-ups, is borrowed from Philosophy for Children classroom practice.',
  },
  'notice-board': {
    title: 'Who made this?',
    lines: [
      'When a poster, a toy box or a video is in front of you both, wonder aloud about three things: "Who made this?", "Why did they make it?" and "What did they leave out?"',
      'Any answer is a start: "the shop", "so we come in". Say your own guess too.',
      'A thing made to sell is ordinary, not bad. The questions are about who and why.',
    ],
    source:
      'The three questions follow the key questions of the National Association for Media Literacy Education.',
  },
  'shell-rows': {
    title: 'Two table games',
    lines: [
      'Noughts and crosses on paper: before each move, each of you says out loud which square you are watching.',
      'Last one wins: lay seven spoons in a row and take turns taking one or two. Whoever takes the last spoon wins. Play again with {name} going second.',
      'Change a rule together, ten spoons or up to three at a time, and see what happens.',
    ],
    source: 'Both are old table games with no single author; the second is usually called Nim.',
  },
  'maker-lane': {
    title: 'Where did it begin?',
    lines: [
      'Find three things at home that began as a plant, an animal and a tree: a cotton sock, a wool hat, a cardboard box.',
      'Read a clothing label together ("100% cotton") and ask: what did it look like before?',
      'Tear the edge of a cardboard box and look at the little fibres.',
    ],
    under2: 'Touch a wool hat and a cardboard box together and name them: soft hat, bumpy box.',
  },
  'thought-bubbles': {
    title: 'Story talk',
    lines: [
      'At any picture book, stop on one page and ask instead of telling: "What does the bear want?" "Does the fox know that?"',
      'Then: "How do you know? Show me in the picture."',
      'With a reader who is ready for it: "Who is telling this story?"',
    ],
    source: 'Asking instead of telling is borrowed from dialogic reading (Whitehurst and colleagues, 1988).',
  },
  'puppet-stage': {
    title: 'A sofa puppet show',
    lines: [
      'A sock over your hand is a puppet. Give it a voice and let it say hello to {name} over the back of the sofa.',
      'Then a show in three scenes, one of the island\'s own. Bunny looks for a hat: "Where is my hat?" Duck finds one: "Quack! I found a hat!" Bunny says thank you.',
      'Swap places: {name} holds the puppets, and you sit in the front row and clap.',
    ],
    under2:
      'A sock over your hand is a puppet. Let it peek over the sofa, say hello to {name} and hide again.',
  },
  'ribbon-workshop': {
    title: 'One whole, many ways',
    lines: [
      'Look at the two ribbons together with {name}. Ask: "Do both shaded parts reach the same spot? What makes two quarters match one half?"',
      'Then point to one small piece on the bottom ribbon and ask: "If that piece were one whole, how many wholes would the whole ribbon be?"',
      'Let {name} explain it their way first, then share how you see it. Different cuts and different wholes change the name, not the ribbon.',
    ],
    diagrams: [
      { parts: 2, shaded: 1 },
      { parts: 4, shaded: 2 },
    ],
    source:
      'Asking what counts as the whole and inviting different explanations follows Fraction Talks classroom practice.',
  },
  'rainbow-fingers': {
    title: 'Picture talk',
    lines: [
      'Pick a picture you can both see: a painting on a wall, a postcard, a drawing on the fridge. Look at it quietly together, then ask: "What\'s going on in this picture?"',
      'Whatever {name} says, ask: "What do you see that makes you say that?" Then: "What more can we find?" Any answer that points at something in the picture counts.',
      'Try it on a picture {name} painted, and add one more: "How did you make this part?" Say what you notice too.',
    ],
    under2: 'Hold up a picture where {name} can see it, point at one thing and name it: a dog, a blue boat.',
    source:
      'The three questions are borrowed from Visual Thinking Strategies, a way of talking about pictures in museums (Housen and Yenawine).',
  },
  'sprout-shuffle': {
    title: 'Paper sprouts',
    lines: [
      'On a big sheet of paper, draw two of the game\'s plants, each with two copy tiles under it, each a spot or a plain circle. Ask {name}: "Which copy could each plant give?"',
      'Draw a sprout between them with one copy from each plant, then ask: "Could it grow another way?" Draw that one too, and trace with a finger the path each copy took.',
      'Line the sprouts up and ask: "Is spotted a could-be or an always?" A spotted sprout and a plain one are just different; neither is the better plant.',
      "The plants and their copies are the game's own made-up ones, so keep the drawings to plants on paper, not to people in the family.",
    ],
    source:
      'Showing which parent each copy came from is borrowed from Build-a-Bird, a paper activity from the Genetic Science Learning Center at the University of Utah.',
  },
  'orchard-rows': {
    title: 'Two ways to count',
    lines: [
      'Put twelve spoons on the table and ask {name}: "How many equal shapes can we make with all twelve?" Try three rows of four, then two rows of six, and count the same spoons down a column as well as across a row.',
      'Next, try making five equal rows with the same twelve spoons: "Are any left over?" Then add one more spoon for thirteen and see if any shape besides one long row comes out even.',
      'With a bigger shape, lay a pencil across to split the rows into two smaller groups, count each part, and add them back together. Share how you grouped them too.',
    ],
  },
  'example-express': {
    title: 'Paper sorter',
    lines: [
      "On paper, draw eight parcels like the game's: each a circle or a square, coloured blue or yellow, with a leaf or a star on it. Draw a tree at one end of the table and a house at the other.",
      'Let {name} choose first: put two or three parcels by the tree or by the house as examples. You are the sorter: look only at those examples, pick one thing they share and say your rule out loud.',
      'Then {name} slides in a new parcel and asks: "Where does it go?" If it lands somewhere surprising, ask "Which example made you think that?" and add one more. Swap, so {name} is the sorter.',
      'Afterwards, wonder together: "Who chose where each parcel goes? Which parcel did nobody show? When would you want a person to check before trusting a sorter?"',
    ],
    source:
      'Following a rule on paper is borrowed from The Intelligent Piece of Paper, an activity by Paul Curzon and Peter McOwan of Queen Mary University of London.',
  },
};

const RIBBON_X = 8;
const RIBBON_W = 264;
const RIBBON_H = 22;
const RIBBON_GAP = 12;

function fmt(n: number): string {
  return String(Math.round(n * 100) / 100);
}

/** Render equal-length partitioned ribbon strips as a plain, non-interactive inline SVG. */
export function ribbonDiagramSvg(strips: readonly RibbonStrip[]): string {
  if (!strips.length) return '';
  const height = RIBBON_X + strips.length * RIBBON_H + (strips.length - 1) * RIBBON_GAP + RIBBON_X;
  const rows = strips
    .map((strip, index) => {
      const y = RIBBON_X + index * (RIBBON_H + RIBBON_GAP);
      const cellW = RIBBON_W / strip.parts;
      const shadedW = strip.shaded * cellW;
      const cuts = Array.from({ length: Math.max(0, strip.parts - 1) }, (_, c) => {
        const x = fmt(RIBBON_X + (c + 1) * cellW);
        return `<line x1="${x}" y1="${y}" x2="${x}" y2="${y + RIBBON_H}" stroke="#2b2b3a" stroke-width="1.5"/>`;
      }).join('');
      return (
        `<rect x="${RIBBON_X}" y="${y}" width="${RIBBON_W}" height="${RIBBON_H}" fill="#ffffff"/>` +
        `<rect x="${RIBBON_X}" y="${y}" width="${fmt(shadedW)}" height="${RIBBON_H}" fill="#6fcfd0"/>` +
        cuts +
        `<rect x="${RIBBON_X}" y="${y}" width="${RIBBON_W}" height="${RIBBON_H}" fill="none" stroke="#2b2b3a" stroke-width="1.75"/>`
      );
    })
    .join('');
  const guideX = fmt(RIBBON_X + (strips[0].shaded / strips[0].parts) * RIBBON_W);
  const guide = `<line x1="${guideX}" y1="4" x2="${guideX}" y2="${height - 4}" stroke="#3a9a9b" stroke-width="1.5" stroke-dasharray="4 3"/>`;
  return `<svg class="parent__diagram" viewBox="0 0 ${RIBBON_W + RIBBON_X * 2} ${height}" aria-hidden="true">${rows}${guide}</svg>`;
}

/** Pick up to two conversations from visible games with a saved round, most recent first. */
export function talkCards<T extends Pick<GameModule, 'id'>>({
  games,
  band,
  childName,
  lastPlayed,
}: {
  games: readonly T[];
  band: Band;
  childName: string;
  lastPlayed: (game: T) => number | undefined;
}): { game: T; title: string; lines: string[]; diagrams?: readonly RibbonStrip[]; source?: string }[] {
  if (band === 'grownup') return [];
  const name = childName.trim() || NO_NAME;
  const young = band === 'lap' || band === 'toddler';
  return games
    .flatMap((game) => {
      if (!Object.hasOwn(TALK_CARDS, game.id)) return [];
      const card = TALK_CARDS[game.id];
      const when = lastPlayed(game);
      return when === undefined ? [] : [{ game, card, when }];
    })
    .sort((a, b) => b.when - a.when) // Stable sort retains the input's catalog order on a tie.
    .slice(0, 2)
    .map(({ game, card }) => ({
      game,
      title: card.title,
      lines: (young && card.under2 ? [card.under2] : card.lines).map((line) =>
        line.replaceAll('{name}', () => name),
      ),
      diagrams: card.diagrams,
      source: card.source,
    }));
}
