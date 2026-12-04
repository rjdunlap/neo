import { describe, expect, it } from 'vitest';
import { Rng } from '../../engine/random';
import { computeView, NO_INSETS } from '../../engine/view';
import { FAMILIES, familyOf, rhymes } from '../rhyme-time/logic';
import { uprightProblems, UPRIGHT_VIEWS, thumbPx, type Target } from '../upright-check';
import {
  BEAT,
  COUPLETS,
  LEADS,
  SOUNDS,
  beatsOf,
  couplet,
  endOf,
  lineFit,
  plain,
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

describe('Rhyme Rally grown-up lines (level 4)', () => {
  it('every couplet: eight beats to match, a good line that fits, a rhyme off the beat, and a decoy on the beat', () => {
    for (const c of COUPLETS) {
      expect(beatsOf(c.lead), c.lead).toBe(8);
      for (const line of [c.lead, c.good, c.off, c.decoy]) expect(SOUNDS[endOf(line)], line).toBeTruthy();
      expect(lineFit(c.lead, c.good)).toMatchObject({ rhyme: true, fits: true });
      const off = lineFit(c.lead, c.off);
      expect(off.rhyme, c.off).toBe(true);
      expect(Math.abs(off.beats - off.target), c.off).toBeGreaterThanOrEqual(4);
      expect(lineFit(c.lead, c.decoy)).toMatchObject({ rhyme: false, beats: 8, fits: false });
    }
  });

  it('the endings that sound alike are the ones that rhyme, whatever their spelling', () => {
    // Look-alike decoys share their last two letters with the first line's ending; every other decoy does not.
    for (const c of COUPLETS) {
      const [a, d] = [endOf(c.lead), endOf(c.decoy)];
      expect(a.slice(-2) === d.slice(-2), `${a}/${d}`).toBe(!!c.look);
    }
    expect(COUPLETS.filter((c) => c.look).length).toBeGreaterThanOrEqual(3);
    // A rhyme spelled differently is still a rhyme.
    expect(lineFit('a loaf of bread', 'and jam in-stead').rhyme).toBe(true);
  });

  it('lines read without their syllable marks', () => {
    expect(plain('The ket-tle whis-tled on the stove')).toBe('The kettle whistled on the stove');
    expect(beatsOf("and did-n't care for who or what")).toBe(8);
  });

  it('a song is two different couplets, each with its three lines in a seeded order', () => {
    const orders = new Set<string>();
    for (const song of songs(4)) {
      expect(song).toHaveLength(VERSES);
      expect(song[0].lead).not.toBe(song[1].lead);
      for (const v of song) {
        const c = COUPLETS.find((k) => k.lead === v.lead)!;
        expect(v.lines).toBe(true);
        expect([...v.cards].sort()).toEqual([c.good, c.off, c.decoy].sort());
        orders.add(String(v.cards.indexOf(c.good)));
      }
    }
    expect(orders.size).toBe(3);
  });

  it('only the line that rhymes and keeps the beat sings; the others say why', () => {
    const song = new Song(4, makeSong(4, new Rng(21)));
    const v = song.current;
    const c = COUPLETS.find((k) => k.lead === v.lead)!;
    song.chooseCard(v.cards.indexOf(c.off));
    expect(song.play()).toMatchObject({ kind: 'off', miss: true, why: { rhyme: true, target: 8 } });
    song.chooseCard(v.cards.indexOf(c.decoy));
    expect(song.play()).toMatchObject({
      kind: 'off',
      miss: true,
      glow: true,
      why: { rhyme: false, look: !!c.look },
    });
    expect([song.misses, song.hints]).toEqual([2, 1]);
    expect(song.nextMove()).toEqual({ card: v.cards.indexOf(c.good) });
    song.chooseCard(v.cards.indexOf(c.good));
    expect(song.play()).toMatchObject({ kind: 'sung', end: endOf(c.good), first: true });
    expect(couplet(v, ...song.sungAs[0]!)).toBe(`${plain(c.lead)}, ${plain(c.good)}.`);
    song.chooseCard(v.cards.indexOf(c.off));
    expect(song.play()).toMatchObject({ kind: 'off', miss: false });
    expect(song.misses).toBe(2);
  });
});

describe('Rhyme Rally play', () => {
  it.each([1, 2, 3, 4])('level %i: the hint path finishes the song with no misses', (level) => {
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
  it.each([1, 2, 3, 4])('level %i: every target fits, apart, clear of Home and the guide', (level) => {
    const plan = planFor(level);
    const l = rallyLayout(v, plan.cards, plan.chooseLead ? 2 : 1, plan.lines);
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
    expect(l!.sheet.h).toBeGreaterThan(plan.lines ? 230 : 250);
    if (plan.lines && !l!.upright)
      expect(l!.sheet.x + l!.sheet.w / 2).toBeLessThanOrEqual(
        Math.min(...l!.cards.map((b) => b.x - b.w / 2)),
      );
    else
      expect(l!.sheet.y + l!.sheet.h / 2).toBeLessThanOrEqual(
        Math.min(...l!.cards.map((b) => b.y - b.h / 2)),
      );
    // A whole line needs room: wide cards, at least 380 across.
    if (plan.lines) for (const b of l!.cards) expect(b.w).toBeGreaterThanOrEqual(380);
  });
});

it('cards and buttons are comfortable to a thumb on an upright phone', () => {
  const l = rallyLayout(UPRIGHT_VIEWS.phone, 4, 1)!;
  for (const b of [...l.cards, l.drum, l.play, l.next])
    expect(thumbPx(Math.min(b.w, b.h))).toBeGreaterThanOrEqual(52);
});
