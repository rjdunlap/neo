import { describe, expect, it } from 'vitest';
import { GAMES } from '../games/registry';
import { BANDS, type Band } from '../progress/bands';
import { visibleGames } from './lands';
import { NO_NAME } from './offscreen';
import { DEFERRED_CLASSES, EVERY_BAND, UNDER_3, wordPattern } from './offscreen-rules';
import { ribbonDiagramSvg, TALK_CARDS, talkCards } from './talk';

const NAME = 'Mira';
const NOW = Date.UTC(2026, 10, 18);
const YEAR = 365 * 24 * 60 * 60 * 1000;
const CLAIMS = [
  'protect',
  'safe',
  'learn',
  'teach',
  'improve',
  'boost',
  'develop',
  'skill',
  'brain',
  'attention',
  'smarter',
  'benefit',
  'helps',
].map(wordPattern);
const MEASURING = ["can't", 'able', 'yet', 'should', 'ready', 'by now', 'behind', 'ahead'].map(wordPattern);

const cards = (band: Band, played: Record<string, number> = {}, childName = NAME) =>
  talkCards({
    games: visibleGames(band, GAMES),
    band,
    childName,
    lastPlayed: (g) => played[g.id],
  });
const ids = (result: ReturnType<typeof cards>) => result.map(({ game }) => game.id);

function checkCopy(id: string, text: string, young: boolean, allowReady = false) {
  const forbidden = [
    ...EVERY_BAND,
    ...DEFERRED_CLASSES.map(wordPattern),
    ...(young ? UNDER_3.map(wordPattern) : []),
    ...CLAIMS,
    ...MEASURING,
  ];
  const wording = text.replaceAll('{name}', NAME);
  const checked = allowReady
    ? wording.replace('With a reader who is ready for it', 'With a reader')
    : wording;
  for (const pattern of forbidden) expect(checked, id).not.toMatch(pattern);
}

describe('Conversation cards', () => {
  it('uses registered games, short copy and age-appropriate wording', () => {
    for (const [id, card] of Object.entries(TALK_CARDS)) {
      const game = GAMES.find((g) => g.id === id);
      expect(game, id).toBeDefined();
      const young = game?.bands.some((band) => band === 'lap' || band === 'toddler') ?? false;
      expect(card.title.length, id).toBeLessThanOrEqual(40);
      expect(card.lines.length, id).toBeGreaterThanOrEqual(2);
      expect(card.lines.length, id).toBeLessThanOrEqual(4);
      if (young) expect(card.under2, id).toBeTruthy();
      for (const text of [card.title, card.source, card.under2]) {
        if (text !== undefined) checkCopy(id, text, young);
      }
      card.lines.forEach((line, index) => {
        expect(line.length, id).toBeLessThanOrEqual(240);
        checkCopy(id, line, young, id === 'thought-bubbles' && index === 2);
      });
    }
  });

  it('shows nothing before a saved round and keeps a card for a round a year ago', () => {
    for (const { id } of BANDS) expect(cards(id)).toEqual([]);
    expect(ids(cards('prek', { 'notice-board': NOW - YEAR }))).toEqual(['notice-board']);
  });

  it('shows at most two visible cards in recency order with catalog order on a tie', () => {
    const played = { 'notice-board': NOW, 'thought-bubbles': NOW - 1, 'not-always': NOW - 2 };
    const recent = cards('school', played);
    expect(ids(recent)).toEqual(['notice-board', 'thought-bubbles']);
    expect(cards('school', played)).toEqual(recent);
    const tied = Object.fromEntries(Object.keys(played).map((id) => [id, NOW]));
    const catalogOrder = visibleGames('school', GAMES).filter((game) => Object.hasOwn(tied, game.id));
    expect(ids(cards('school', tied))).toEqual(catalogOrder.slice(0, 2).map((game) => game.id));
    expect(cards('toddler', { 'not-always': NOW })).toEqual([]);
    expect(cards('grownup', played)).toEqual([]);
  });

  it('fills the name, including a fallback for blank names', () => {
    const played = { 'not-always': NOW };
    expect(cards('prek', played, ' Mira ')[0].lines[1]).toContain('Whatever Mira says');
    expect(cards('prek', played, ' ')[0].lines[1]).toContain(`Whatever ${NO_NAME} says`);
    expect(cards('prek', played, '$&')[0].lines[1]).toContain('Whatever $& says');
  });

  it('uses a single under-two paragraph for lap and toddler profiles', () => {
    const played = { 'puppet-stage': NOW, 'maker-lane': NOW - 1 };
    const puppet = TALK_CARDS['puppet-stage'];
    const maker = TALK_CARDS['maker-lane'];
    expect(cards('lap', played)).toMatchObject([
      { game: { id: 'puppet-stage' }, lines: [puppet.under2?.replaceAll('{name}', NAME)] },
    ]);
    expect(cards('toddler', played).map(({ lines }) => lines)).toEqual([
      [puppet.under2?.replaceAll('{name}', NAME)],
      [maker.under2],
    ]);
    const older = cards('preschool', played);
    expect(older.map(({ lines }) => lines.length)).toEqual([puppet.lines.length, maker.lines.length]);
    expect(older[0].lines[2]).toBe(
      'Swap places: Mira holds the puppets, and you sit in the front row and clap.',
    );
  });

  it('gives a card without a borrowed idea no source sentence', () => {
    const played = { 'maker-lane': NOW, 'shell-rows': NOW - 1 };
    const [maker, shells] = cards('school', played);
    expect(maker.source).toBeUndefined();
    expect(shells.source).toContain('Nim');
  });

  it('shows the Ribbon Workshop card only on school profiles and passes valid ribbon diagrams', () => {
    const played = { 'ribbon-workshop': NOW };
    for (const band of ['lap', 'toddler', 'preschool', 'prek', 'grownup'] as const) {
      expect(cards(band, played), band).toEqual([]);
    }
    const schoolCards = cards('school', played);
    expect(ids(schoolCards)).toEqual(['ribbon-workshop']);
    const [card] = schoolCards;
    expect(card.title).toBe('One whole, many ways');
    expect(card.lines).toHaveLength(3);
    expect(card.source).toContain('Fraction Talks');

    const diagrams = card.diagrams ?? [];
    expect(diagrams.length).toBe(2);
    const [first] = diagrams;
    for (const strip of diagrams) {
      expect(strip.shaded).toBeGreaterThan(0);
      expect(strip.shaded).toBeLessThan(strip.parts);
      expect(strip.shaded * first.parts).toBe(first.shaded * strip.parts);
    }

    const svg = ribbonDiagramSvg(diagrams);
    expect(svg).toContain('class="parent__diagram"');
    expect(svg).toContain('viewBox="0 0 280 72"');
    expect(svg).toContain('x="8"');
    expect(svg).toContain('width="264"');
    expect(svg).toContain('x1="140" y1="4" x2="140" y2="68"');
    expect(svg).toContain('stroke-dasharray=');
    for (const cutX of [74, 140, 206]) expect(svg).toContain(`x1="${cutX}"`);
    for (const tag of ['<input', '<button', '<a', '<details', '<select']) {
      expect(svg).not.toContain(tag);
    }
    expect(cards('school', { 'notice-board': NOW })[0].diagrams).toBeUndefined();
  });

  it('shows the Picture talk card under two and for older children', () => {
    const played = { 'rainbow-fingers': NOW };
    const card = TALK_CARDS['rainbow-fingers'];
    const lap = cards('lap', played);
    expect(ids(lap)).toEqual(['rainbow-fingers']);
    expect(lap[0].lines).toEqual([card.under2?.replaceAll('{name}', NAME)]);
    const prek = cards('prek', played);
    expect(ids(prek)).toEqual(['rainbow-fingers']);
    expect(prek[0].lines).toHaveLength(3);
    expect(prek[0].lines[2]).toContain(`picture ${NAME} painted`);
    expect(prek[0].source).toContain('Visual Thinking Strategies');
  });

  it('shows the Paper sprouts card only on school profiles, with its four paragraphs and source', () => {
    const played = { 'sprout-shuffle': NOW };
    const school = cards('school', played);
    expect(ids(school)).toEqual(['sprout-shuffle']);
    expect(school[0].title).toBe('Paper sprouts');
    expect(school[0].lines).toHaveLength(4);
    expect(school[0].lines[0]).toContain(`Ask ${NAME}:`);
    expect(school[0].lines.join(' ')).not.toContain('{name}');
    expect(school[0].source).toContain('Build-a-Bird');
    expect(cards('grownup', played)).toEqual([]);
  });

  it('shows the Orchard Rows grouping card only on school profiles, with no source sentence', () => {
    const played = { 'orchard-rows': NOW };
    for (const band of ['lap', 'toddler', 'preschool', 'prek', 'grownup'] as const) {
      expect(cards(band, played), band).toEqual([]);
    }
    const school = cards('school', played);
    expect(ids(school)).toEqual(['orchard-rows']);
    expect(school[0].title).toBe('Two ways to count');
    expect(school[0].lines).toHaveLength(3);
    expect(school[0].lines[0]).toContain(`ask ${NAME}:`);
    expect(school[0].lines.join(' ')).not.toContain('{name}');
    expect(school[0].source).toBeUndefined();
    expect(school[0].diagrams).toBeUndefined();
  });

  it('shows the Paper sorter card only on school profiles, with its four paragraphs and source', () => {
    const played = { 'example-express': NOW };
    for (const band of ['lap', 'toddler', 'preschool', 'prek', 'grownup'] as const) {
      expect(cards(band, played), band).toEqual([]);
    }
    const school = cards('school', played);
    expect(ids(school)).toEqual(['example-express']);
    expect(school[0].title).toBe('Paper sorter');
    expect(school[0].lines).toHaveLength(4);
    expect(school[0].lines[1]).toContain(`Let ${NAME} choose first:`);
    expect(school[0].lines.join(' ')).not.toContain('{name}');
    expect(school[0].source).toContain('Intelligent Piece of Paper');
    expect(school[0].diagrams).toBeUndefined();
  });

  it('holds all eleven defined cards', () => {
    expect(Object.keys(TALK_CARDS).sort()).toEqual([
      'example-express',
      'maker-lane',
      'not-always',
      'notice-board',
      'orchard-rows',
      'puppet-stage',
      'rainbow-fingers',
      'ribbon-workshop',
      'shell-rows',
      'sprout-shuffle',
      'thought-bubbles',
    ]);
  });
});
