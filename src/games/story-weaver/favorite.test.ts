import { describe, expect, it } from 'vitest';
import { Rng } from '../../engine/random';
import {
  FAV_PAGE_OF,
  favBotStep,
  favClause,
  favPageText,
  favText,
  FavoriteRound,
  isTrueOf,
  LEVELS,
  owlQuestion,
  planFor,
  REASONS,
  THING_REASONS,
  TOPIC_THINGS,
  type ClosingId,
  type Favorite,
  type ReasonId,
  type ThingId,
} from './logic';
import { VOICE } from './voice';

const SEEDS = Array.from({ length: 40 }, (_, i) => i);
const THINGS = [...TOPIC_THINGS.place, ...TOPIC_THINGS.friend];
const REASON_IDS = Object.keys(REASONS) as ReasonId[];
const fresh = (seed = 0) => new FavoriteRound(seed, new Rng(seed + 7));

/** A round whose favorite is `thing` (its topic's seed parity), placed. */
function withFavorite(thing: ThingId, seed = TOPIC_THINGS.place.includes(thing) ? 0 : 1) {
  const r = fresh(seed);
  r.place(thing);
  return r;
}
const yes = (t: ThingId) => THING_REASONS[t].yes;
const no = (t: ThingId) => THING_REASONS[t].no;

describe('Story Weaver level 4: the plan', () => {
  it('appends level 4 above 3 for school, three pages, favorite mode', () => {
    expect(LEVELS.school).toEqual({ min: 1, max: 4 });
    const p = planFor(4);
    expect([p.level, p.pages, p.mode]).toEqual([4, 3, 'favorite']);
    expect(p.parts).toEqual({ 1: ['favorite'], 2: ['reason', 'also'], 3: ['closing'] });
    for (const l of [1, 2, 3]) expect(planFor(l).mode).toBe('story');
  });

  it('alternates topics by seed: even a place, odd a friend', () => {
    for (const s of SEEDS) {
      const r = fresh(s);
      expect(r.topic).toBe(s % 2 ? 'friend' : 'place');
      expect([...r.tray()].sort()).toEqual([...TOPIC_THINGS[r.topic]].sort());
    }
  });
});

describe('Story Weaver level 4: things and reasons', () => {
  it('every tray has exactly two true and two untrue reasons, none both', () => {
    for (const t of THINGS) {
      expect(yes(t)).toHaveLength(2);
      expect(no(t)).toHaveLength(2);
      for (const n of no(t)) expect(yes(t)).not.toContain(n);
      const r = withFavorite(t);
      r.setActive('reason');
      expect([...r.tray()].sort()).toEqual([...yes(t), ...no(t)].sort());
    }
  });

  it('every true reason is accepted wherever it is true, and only there', () => {
    for (const t of THINGS)
      for (const id of REASON_IDS) {
        expect(isTrueOf(t, id)).toBe(yes(t).includes(id));
        if (!yes(t).includes(id) && !no(t).includes(id)) continue;
        const r = withFavorite(t);
        r.setActive('reason');
        const res = r.place(id);
        expect(res.untrue === undefined, `${t} ${id}`).toBe(yes(t).includes(id));
        expect(r.story.reason === id).toBe(yes(t).includes(id));
      }
  });

  it('composes every reachable page with the right agreement and no pronoun', () => {
    const pages: string[] = [];
    for (const t of THINGS)
      for (const reason of yes(t))
        for (const also of [undefined, ...yes(t).filter((x) => x !== reason)])
          for (const closing of [undefined, 'why', 'come'] as (ClosingId | undefined)[]) {
            const f: Favorite = { favorite: t, reason, also, closing };
            const text = favText(f);
            pages.push(text);
            expect(text).not.toMatch(/\b(he|she|his|her|him|they|them|their)\b/i);
            expect(text).toMatch(/^My favorite (place|friend) is /);
            if (t === 'woods') {
              expect(text).toContain('because the woods have');
              if (also) expect(text).toContain('The woods also have');
              if (closing === 'why') expect(text).toContain("That's why the woods are my favorite!");
            } else expect(text).not.toMatch(/\b(have|are)\b/);
          }
    expect(favText({ favorite: 'pond', reason: 'lilypad', also: 'fish', closing: 'come' })).toBe(
      'My favorite place is the pond. I like the pond because the pond has lily pads. The pond also has fish swimming in it. Come and see the pond!',
    );
    expect(favText({ favorite: 'frog', reason: 'jump', closing: 'come' })).toBe(
      'My favorite friend is Frog. I like Frog because Frog jumps far. Come and meet Frog!',
    );
    expect(favPageText({ favorite: 'woods', reason: 'trees', also: 'mushrooms' }, 2)).toBe(
      'I like the woods because the woods have tall trees. The woods also have mushrooms to find.',
    );
    expect(pages.length).toBeGreaterThan(50);
  });

  it('maps every part to the page that holds it, so a placed reason reads its because page', () => {
    for (const [page, parts] of Object.entries(planFor(4).parts))
      for (const p of parts) expect(FAV_PAGE_OF[p], p).toBe(Number(page));
    expect(favPageText({ favorite: 'pond', reason: 'fish', closing: 'why' }, FAV_PAGE_OF.reason!)).toContain(
      'because',
    );
  });

  it("the owl's question uses the base clause: Does …? / Do the woods …?", () => {
    expect(owlQuestion('barn', 'lilypad')).toBe('Does the barn have lily pads?');
    expect(owlQuestion('woods', 'lilypad')).toBe('Do the woods have lily pads?');
    expect(owlQuestion('bunny', 'shell')).toBe('Does Bunny carry a shell?');
    expect(owlQuestion('frog', 'feathers')).toBe('Does Frog have soft feathers?');
  });

  it('names no food and no judging word', () => {
    const words =
      /\b(food|meal|eat|eating|snack|lunch|dinner|breakfast|good|bad|better|worse|healthy|yucky|yummy|best)\b/i;
    const texts = [
      ...Object.values(REASONS).flatMap((r) => [r.one, r.base]),
      ...THINGS.flatMap((t) => (['why', 'come'] as const).map((c) => favClause('closing', c, t))),
      ...Object.entries(VOICE)
        .filter(([k]) =>
          /^weaver\.(four\.|needfavorite|owl\.(reason|closing|favorite)|untrue|fav|thatsmypage)/.test(k),
        )
        .flatMap(([, v]) => v),
    ];
    for (const t of texts) expect(t, t).not.toMatch(words);
  });
});

describe('Story Weaver level 4: building the page', () => {
  it('without a favorite every slot asks for it; the also needs a reason', () => {
    const r = fresh(0);
    for (const p of ['reason', 'also', 'closing'] as const) {
      r.setActive(p);
      expect(r.active).toBe('favorite');
    }
    r.place('pond');
    expect(r.active).toBe('reason');
    r.setActive('also');
    expect(r.active).toBe('reason');
  });

  it('changing the favorite clears its reasons and closing', () => {
    const r = withFavorite('pond');
    r.place('lilypad');
    r.setActive('also');
    r.place('fish');
    r.setActive('closing');
    r.place('why');
    r.setActive('favorite');
    const res = r.place('barn');
    expect(res.cleared.sort()).toEqual(['also', 'closing', 'reason']);
    expect(r.story).toEqual({ favorite: 'barn' });
    expect(r.misses + r.hints).toBe(0);
  });

  it('taking back the reason moves the also up', () => {
    const r = withFavorite('duck', 1);
    r.place('feathers');
    r.setActive('also');
    r.place('quack');
    expect(r.remove('reason')).toEqual(['reason']);
    expect(r.story.reason).toBe('quack');
    expect(r.story.also).toBeUndefined();
    expect(r.active).toBe('also');
  });

  it('the owl asks the first missing of reason then closing, never the also, and never counts it', () => {
    const r = withFavorite('meadow');
    expect(r.canRead()).toBe(true);
    expect(r.read()).toBe('reason');
    expect(r.glowing().length).toBe(4);
    expect(r.place('flowers').answered).toBe(true);
    expect(r.afterAnswer()).toBe(false);
    expect(r.read()).toBe('closing');
    expect(r.place('come').answered).toBe(true);
    expect(r.afterAnswer()).toBe(true);
    expect(r.phase).toBe('done');
    expect(r.story.also).toBeUndefined();
    expect([r.misses, r.hints]).toEqual([0, 0]);
  });

  it("That's my page needs a reason, then always completes", () => {
    const r = withFavorite('turtle', 1);
    expect(r.canDecline()).toBe(false);
    expect(r.decline()).toBe(false);
    r.place('slow');
    expect(r.canDecline()).toBe(true);
    expect(r.decline()).toBe(true);
    expect(r.phase).toBe('done');
  });

  it('the first untrue reason is free, later ones count one each, two glow only the true ones once', () => {
    const r = withFavorite('barn');
    expect(r.place('lilypad').untrue).toEqual({ kind: 'free' });
    expect(r.misses).toBe(0);
    expect(r.place('fish').untrue).toEqual({ kind: 'miss', glow: false });
    expect(r.canHint()).toBe(true);
    expect(r.place('lilypad').untrue).toEqual({ kind: 'miss', glow: true });
    expect([r.misses, r.hints]).toEqual([2, 1]);
    expect(r.glowing().sort()).toEqual([...yes('barn')].sort());
    expect(r.canHint()).toBe(false);
    expect(r.place('fish').untrue).toEqual({ kind: 'miss', glow: false });
    expect([r.misses, r.hints]).toEqual([3, 1]);
    // The also slot is checked the same way, and nothing placed is removed.
    r.place('hay');
    r.setActive('also');
    expect(r.tray()).not.toContain('hay');
    expect(r.place('fish').untrue?.kind).toBe('miss');
    expect(r.story.reason).toBe('hay');
  });

  it('the star glows the true reasons and is counted once', () => {
    const r = withFavorite('woods');
    expect(r.showHint()).toBe(true);
    expect(r.showHint()).toBe(false);
    expect(r.hints).toBe(1);
    expect(r.glowing().sort()).toEqual([...yes('woods')].sort());
  });

  it('the favorite and the closing never count a miss', () => {
    for (const s of SEEDS.slice(0, 8)) {
      const r = fresh(s);
      for (const t of r.tray()) r.place(t);
      r.place(yes(r.story.favorite!)[0]);
      for (const c of ['why', 'come']) {
        r.setActive('closing');
        r.place(c);
      }
      expect([r.misses, r.hints]).toEqual([0, 0]);
    }
  });
});

describe('Story Weaver level 4: the ghost finger', () => {
  it('finishes every seed with no misses or hints, also and closing on even seeds', () => {
    for (const seed of SEEDS) {
      const r = fresh(seed);
      for (let i = 0; i < 30 && r.phase !== 'done'; i++) {
        const step = favBotStep(r, seed);
        if (!step) break;
        if ('tile' in step) {
          const res = r.place(step.tile);
          expect(res.untrue).toBeUndefined();
          if (res.answered) r.afterAnswer();
        } else if ('slot' in step) r.setActive(step.slot);
        else if ('read' in step) r.read();
        else if ('mine' in step) r.decline();
      }
      expect(r.phase, `seed ${seed}`).toBe('done');
      expect([r.misses, r.hints]).toEqual([0, 0]);
      expect(!!r.story.also).toBe(seed % 2 === 0);
      expect(!!r.story.closing).toBe(seed % 2 === 0);
    }
  });
});
