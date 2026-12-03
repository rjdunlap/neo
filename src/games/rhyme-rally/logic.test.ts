import { describe, expect, it } from 'vitest';
import { Rng } from '../../engine/random';
import { computeView, NO_INSETS } from '../../engine/view';
import { FAMILIES, familyOf, rhymes } from '../rhyme-time/logic';
import { uprightProblems, UPRIGHT_VIEWS, thumbPx, type Target } from '../upright-check';
import {
  BEAT,
  LEADS,
  ONSET,
  PHRASE,
  SONG_FAMILIES,
  SONG_WORDS,
  Song,
  VERSES,
  makeSong,
  onBeat,
  planFor,
  rallyLayout,
  type Move,
} from './logic';

const SEEDS = Array.from({ length: 60 }, (_, i) => i * 7919 + 3);
const songs = (level: number) => SEEDS.map((s) => makeSong(level, new Rng(s)));

/** Plays a song by following the hint path; returns the song. */
function playThrough(song: Song) {
  for (let guard = 0; guard < 40 && !song.done; guard++) {
    const m = song.nextMove() as Move;
    if ('lead' in m) song.chooseLead(m.lead);
    else if ('card' in m) song.chooseCard(m.card);
    else if ('play' in m) expect(song.play().kind).toBe('sung');
    else song.next();
  }
  return song;
}

describe('Rhyme Rally songs', () => {
  it('every song word has three rhymes in its family and a first line', () => {
    for (const f of SONG_FAMILIES) expect(FAMILIES[f]).toHaveLength(3);
    for (const w of SONG_WORDS) expect(LEADS[w], w).toBeTruthy();
  });

  it('first-sound words really start alike and never rhyme across families', () => {
    for (const [a, sa] of Object.entries(ONSET))
      for (const [b, sb] of Object.entries(ONSET))
        if (a !== b && sa === sb && familyOf(a) !== familyOf(b)) expect(rhymes(a, b)).toBe(false);
  });

  it.each([1, 2, 3])('level %i: two verses on different families, with distinct cards', (level) => {
    for (const song of songs(level)) {
      expect(song).toHaveLength(VERSES);
      const plan = planFor(level);
      for (const v of song) {
        expect(v.cards).toHaveLength(plan.cards);
        expect(new Set(v.cards).size).toBe(v.cards.length);
        expect(v.leadEnds).toHaveLength(plan.chooseLead ? 2 : 1);
        for (const w of [...v.cards, ...v.leadEnds]) expect(SONG_WORDS).toContain(w);
        // The line's own ending is never offered as its rhyme.
        for (const l of v.leadEnds) expect(v.cards).not.toContain(l);
      }
      expect(familyOf(song[0].leadEnds[0])).not.toBe(familyOf(song[1].leadEnds[0]));
      expect(song[0].stem).not.toBe(song[1].stem);
    }
  });

  it('level 1: exactly one card rhymes', () => {
    for (const song of songs(1))
      for (const v of song) expect(v.cards.filter((c) => rhymes(v.leadEnds[0], c))).toHaveLength(1);
  });

  it('level 2: two cards rhyme, and a card that does not rhyme starts like the ending or a rhyme where one can', () => {
    let alike = 0;
    for (const song of songs(2))
      for (const v of song) {
        const end = v.leadEnds[0];
        expect(v.cards.filter((c) => rhymes(end, c))).toHaveLength(2);
        const sounds = new Set(
          [end, ...v.cards.filter((c) => rhymes(end, c))].map((w) => ONSET[w]).filter(Boolean),
        );
        const decoys = v.cards.filter((c) => !rhymes(end, c) && sounds.has(ONSET[c]));
        if (sounds.size) {
          expect(decoys.length, `${end}: ${v.cards}`).toBeGreaterThan(0);
          alike++;
        }
      }
    expect(alike).toBeGreaterThan(SEEDS.length / 2);
  });

  it('level 3: the two first-line endings are from different families, each with its own rhyme on a card', () => {
    for (const song of songs(3))
      for (const v of song) {
        const [a, b] = v.leadEnds;
        expect(familyOf(a)).not.toBe(familyOf(b));
        expect(v.cards.filter((c) => rhymes(a, c))).toHaveLength(1);
        expect(v.cards.filter((c) => rhymes(b, c))).toHaveLength(1);
        expect(v.cards.filter((c) => !rhymes(a, c) && !rhymes(b, c))).toHaveLength(1);
      }
  });
});

describe('Rhyme Rally play', () => {
  it.each([1, 2, 3])('level %i: the hint path finishes the song with no misses', (level) => {
    for (const s of SEEDS.slice(0, 20)) {
      const song = playThrough(new Song(level, makeSong(level, new Rng(s))));
      expect(song.done).toBe(true);
      expect(song.misses).toBe(0);
      expect(song.sungAs.every(Boolean)).toBe(true);
    }
  });

  it('level 2: both rhymes are accepted, and trying another after a rhyme is free', () => {
    const song = new Song(2, makeSong(2, new Rng(11)));
    const v = song.current;
    const good = v.cards.flatMap((c, i) => (rhymes(v.leadEnds[0], c) ? [i] : []));
    song.chooseCard(good[0]);
    expect(song.play()).toMatchObject({ kind: 'sung', first: true });
    song.chooseCard(good[1]);
    expect(song.play()).toMatchObject({ kind: 'sung', first: false });
    expect(song.rhymed[0]).toHaveLength(2);
    song.chooseCard(song.wrongCard()!);
    expect(song.play()).toMatchObject({ kind: 'off', miss: false });
    expect(song.misses).toBe(0);
  });

  it('level 3: either first-line ending makes a verse with its own rhyme', () => {
    for (const lead of [0, 1]) {
      const song = new Song(3, makeSong(3, new Rng(5)));
      expect(song.nextMove()).toEqual({ lead: 0 });
      expect(song.ready).toBe(false);
      song.chooseLead(lead);
      const want = song.current.cards.findIndex((c) => rhymes(song.current.leadEnds[lead], c));
      expect(song.nextMove()).toEqual({ card: want });
      song.chooseCard(want);
      expect(song.play().kind).toBe('sung');
    }
  });

  it('listening is free; Play with a non-rhyme is a miss, and every second miss glows and counts a hint', () => {
    const song = new Song(1, makeSong(1, new Rng(3)));
    for (let i = 0; i < song.current.cards.length; i++) song.chooseCard(i);
    expect(song.misses).toBe(0);
    const wrong = song.wrongCard()!;
    song.chooseCard(wrong);
    expect(song.play()).toMatchObject({ kind: 'off', miss: true, glow: false });
    expect(song.play()).toMatchObject({ kind: 'off', miss: true, glow: true });
    expect(song.misses).toBe(2);
    expect(song.hints).toBe(1);
    expect(song.nextMove()).toMatchObject({ card: expect.any(Number) });
    playThrough(song);
    expect(song.done).toBe(true);
    expect(song.misses).toBe(2);
  });

  it('Show a hint counts one and points at the next helpful touch; Next waits for a sung verse', () => {
    const song = new Song(1, makeSong(1, new Rng(8)));
    expect(song.next()).toBe(false);
    expect(song.takeHint()).toMatchObject({ card: expect.any(Number) });
    expect(song.hints).toBe(1);
    expect(song.play().kind).toBe('none');
  });

  it('a drum tap lands on a beat only near one, and only during the phrase', () => {
    expect(onBeat(0)).toBe(true);
    expect(onBeat(BEAT * 3 + 0.05)).toBe(true);
    expect(onBeat(BEAT * 3.5)).toBe(false);
    expect(onBeat(BEAT * (PHRASE.length + 2))).toBe(false);
  });
});

const t = (what: string, b: { x: number; y: number; w: number; h: number }): Target => ({ what, ...b });
const views = {
  ...UPRIGHT_VIEWS,
  ipad: computeView(768, 1024, NO_INSETS, true),
  landscape: computeView(1024, 768),
  sideways: computeView(844, 390),
  notch: computeView(844, 390, { top: 0, right: 47, bottom: 21, left: 47 }),
  wide: computeView(1366, 768),
};

describe.each(Object.entries(views))('Rhyme Rally on %s', (name, v) => {
  it.each([1, 2, 3])('level %i: every target fits, apart, clear of Home and the guide', (level) => {
    const plan = planFor(level);
    const l = rallyLayout(v, plan.cards, plan.chooseLead ? 2 : 1);
    expect(l, name).not.toBeNull();
    expect(l!.upright).toBe(v.h > v.w);
    const targets = [
      ...l!.leads.map((b, i) => t(`lead ${i}`, b)),
      ...l!.cards.map((b, i) => t(`card ${i}`, b)),
      t('drum', l!.drum),
      t('play', l!.play),
      t('next', l!.next),
    ];
    expect(uprightProblems(v, targets)).toEqual([]);
    // The sheet sits inside the view, above the cards.
    expect(l!.sheet.h).toBeGreaterThan(250);
    expect(l!.sheet.y + l!.sheet.h / 2).toBeLessThanOrEqual(Math.min(...l!.cards.map((b) => b.y - b.h / 2)));
  });
});

it('cards and buttons are comfortable to a thumb on an upright phone', () => {
  const l = rallyLayout(UPRIGHT_VIEWS.phone, 4, 1)!;
  for (const b of [...l.cards, l.drum, l.play, l.next])
    expect(thumbPx(Math.min(b.w, b.h))).toBeGreaterThanOrEqual(52);
});
