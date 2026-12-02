import { describe, expect, it } from 'vitest';
import { Rng } from '../../engine/random';
import { computeView, NO_INSETS } from '../../engine/view';
import { UPRIGHT_VIEWS } from '../upright-check';
import {
  CLOSINGS,
  closingText,
  favoriteBotStep,
  favoritePageText,
  favoriteText,
  FavoriteRound,
  FRIENDS,
  owlQuestion,
  PLACES,
  REASON_IDS,
  REASONS,
  TRUE_OF,
  trueOf,
  UNTRUE_FOR,
  type FavStory,
  type ThingId,
} from './favorite';
import {
  CORNER,
  FAVORITE_PAGE_PARTS,
  LEVELS,
  layout,
  overlaps,
  planFor,
  slotBoxes,
  TILE_H,
  TILE_W,
} from './logic';
import { HOW_TO } from './howto';

const THINGS: ThingId[] = [...PLACES, ...FRIENDS];
const round = (seed: number) => new FavoriteRound(4, new Rng(seed), seed);

/** A round with its favorite placed. */
function withFavorite(seed: number, thing?: ThingId) {
  const r = round(seed);
  r.place(thing ?? r.tray()[0]);
  return r;
}
const untrue = (r: FavoriteRound) => UNTRUE_FOR[r.story.favorite!][0];
const trueOne = (r: FavoriteRound) => r.tray().find((id) => trueOf(r.story.favorite!, id))!;

describe('Story Weaver level 4 content', () => {
  it('gives every thing exactly two true and two untrue reasons, none both', () => {
    for (const t of THINGS) {
      expect(new Set(TRUE_OF[t]).size).toBe(2);
      expect(new Set(UNTRUE_FOR[t]).size).toBe(2);
      for (const r of UNTRUE_FOR[t]) expect(trueOf(t, r)).toBe(false);
    }
  });

  it('offers each thing its own four reasons, and accepts exactly the true ones', () => {
    for (const t of THINGS) {
      const r = round((PLACES as readonly string[]).includes(t) ? 2 : 3);
      r.place(t);
      r.setActive('because');
      expect(r.tray().sort()).toEqual([...TRUE_OF[t], ...UNTRUE_FOR[t]].sort());
    }
  });

  it('uses every reason somewhere and keeps the tray at four tiles at most', () => {
    const used = new Set(THINGS.flatMap((t) => [...TRUE_OF[t], ...UNTRUE_FOR[t]]));
    expect([...used].sort()).toEqual([...REASON_IDS].sort());
    expect(PLACES).toHaveLength(4);
    expect(FRIENDS).toHaveLength(4);
  });

  it('composes every reachable page with the right agreement and no pronoun', () => {
    for (const t of THINGS)
      for (const because of TRUE_OF[t])
        for (const also of [undefined, ...TRUE_OF[t].filter((x) => x !== because)])
          for (const closing of CLOSINGS) {
            const s: FavStory = { favorite: t, because, also, closing };
            const text = favoriteText(s);
            expect(text).not.toMatch(/\b(he|she|his|her|him|they|them|their|it's)\b/i);
            expect(text).not.toMatch(/ {2}|\.\./);
            if (t === 'woods') {
              expect(text).toMatch(/the woods have /);
              expect(text).not.toMatch(/the woods has /);
              if (closing === 'why') expect(text).toContain('the woods are my favorite');
            } else expect(text).not.toMatch(/ have | are my /);
          }
    expect(favoritePageText({ favorite: 'pond', because: 'lilypad', also: 'fish' }, 2)).toBe(
      'I like the pond because the pond has lily pads. The pond also has fish swimming in it.',
    );
    expect(favoritePageText({ favorite: 'frog' }, 1)).toBe('My favorite friend is Frog.');
    expect(favoritePageText({ favorite: 'woods', because: 'trees', also: 'mushrooms' }, 2)).toBe(
      'I like the woods because the woods have tall trees. The woods also have mushrooms to find.',
    );
    expect(closingText('frog', 'come')).toBe('Come and meet Frog!');
    expect(closingText('pond', 'come')).toBe('Come and see the pond!');
    expect(owlQuestion('barn', 'lilypad')).toBe('Does the barn have lily pads?');
    expect(owlQuestion('woods', 'hay')).toBe('Do the woods have hay to jump in?');
  });

  it('names no food and judges nothing as good or bad', () => {
    const words = /\b(food|meal|eat|eating|snack|lunch|dinner|good|bad|better|worse|healthy|yucky|yummy)\b/i;
    for (const id of REASON_IDS) {
      expect(REASONS[id].one).not.toMatch(words);
      expect(REASONS[id].base).not.toMatch(words);
    }
    for (const t of THINGS) for (const c of CLOSINGS) expect(closingText(t, c)).not.toMatch(words);
  });
});

describe('Story Weaver level 4 round', () => {
  it('alternates the topic with the seed', () => {
    expect(round(2).topic).toBe('place');
    expect(round(3).topic).toBe('friend');
    expect(round(2).tray().sort()).toEqual([...PLACES].sort());
    expect(round(3).tray().sort()).toEqual([...FRIENDS].sort());
  });

  it('never counts the favorite, the closing or a left-out also', () => {
    const r = withFavorite(4);
    r.setActive('favorite');
    r.place(r.tray().find((t) => t !== r.story.favorite)!);
    r.setActive('because');
    r.place(trueOne(r));
    r.setActive('closing');
    r.place('come');
    r.setActive('closing');
    expect(r.read()).toBeNull();
    expect(r.phase).toBe('done');
    expect([r.misses, r.hints]).toEqual([0, 0]);
  });

  it('has the owl ask for the reason, then the closing, never the also', () => {
    const r = withFavorite(6);
    expect(r.read()).toBe('because');
    expect(r.active).toBe('because');
    expect(r.glowing()).toEqual(r.tray());
    const res = r.place(trueOne(r));
    expect(res).toMatchObject({ kind: 'placed', answered: true });
    expect(r.read()).toBe('closing');
    r.place('why');
    expect(r.story.also).toBeUndefined();
    expect(r.read()).toBeNull();
    expect([r.misses, r.hints]).toEqual([0, 0]);
  });

  it("needs a reason for That's my page, which then always completes", () => {
    const r = withFavorite(8);
    expect(r.canDecline()).toBe(false);
    expect(r.decline()).toBe(false);
    r.place(trueOne(r));
    expect(r.canDecline()).toBe(true);
    expect(r.decline()).toBe(true);
    expect(r.phase).toBe('done');
  });

  it('makes the first untrue reason free, counts later ones, glows only true reasons once', () => {
    const r = withFavorite(10);
    const bad = untrue(r);
    expect(r.place(bad)).toEqual({ kind: 'untrue', free: true, glow: false });
    expect(r.story.because).toBeUndefined();
    expect(r.misses).toBe(0);
    expect(r.place(bad)).toEqual({ kind: 'untrue', free: false, glow: false });
    expect(r.place(UNTRUE_FOR[r.story.favorite!][1])).toEqual({ kind: 'untrue', free: false, glow: true });
    expect([r.misses, r.hints]).toEqual([2, 1]);
    expect(r.glowing().sort()).toEqual([...TRUE_OF[r.story.favorite!]].sort());
    expect(r.place(bad)).toEqual({ kind: 'untrue', free: false, glow: false });
    expect(r.hints).toBe(1);
    expect(r.showHint()).toBe(false);
  });

  it('checks the also slot too, and the star button counts one hint', () => {
    const r = withFavorite(12);
    r.place(trueOne(r));
    expect(r.active).toBe('also');
    expect(r.tray()).toHaveLength(3);
    expect(r.tray()).not.toContain(r.story.because);
    expect(r.canHint()).toBe(true);
    expect(r.showHint()).toBe(true);
    expect(r.canHint()).toBe(false);
    expect(r.hints).toBe(1);
    expect(r.place(untrue(r)).kind).toBe('untrue');
    expect(r.place(trueOne(r)).kind).toBe('placed');
    expect(r.story.also).toBeDefined();
  });

  it('clears reasons and closing when the favorite changes', () => {
    const r = withFavorite(14);
    r.place(trueOne(r));
    r.setActive('closing');
    r.place('why');
    r.setActive('favorite');
    const other = r.tray().find((t) => t !== r.story.favorite)!;
    const res = r.place(other);
    expect(res).toMatchObject({ kind: 'placed', cleared: ['because', 'closing'] });
    expect(r.story).toEqual({ favorite: other });
    expect(r.active).toBe('because');
  });

  it('moves the also up when the reason is taken back', () => {
    const r = withFavorite(16);
    r.place(trueOne(r));
    const second = trueOne(r);
    r.place(second);
    expect(r.remove('because')).toEqual(['because', 'also']);
    expect(r.story.because).toBe(second);
    expect(r.story.also).toBeUndefined();
    expect(r.remove('favorite')).toEqual(['favorite', 'because']);
    expect(r.story).toEqual({});
  });

  it('asks for a favorite before a reason or a closing', () => {
    const r = round(18);
    r.setActive('closing');
    expect(r.active).toBe('favorite');
    r.place(r.tray()[0]);
    r.setActive('also');
    expect(r.active).toBe('because');
  });

  it('lets the ghost finger finish every seed with no misses or hints, never placing an untrue reason', () => {
    for (let seed = 0; seed < 60; seed++) {
      const r = round(seed);
      let steps = 0;
      for (let step = favoriteBotStep(r, seed); step; step = favoriteBotStep(r, seed)) {
        expect(++steps).toBeLessThan(20);
        if ('tile' in step) {
          if (r.active === 'because' || r.active === 'also')
            expect(trueOf(r.story.favorite!, step.tile)).toBe(true);
          expect(r.place(step.tile).kind).toBe('placed');
        } else if ('slot' in step) r.setActive(step.slot);
        else if ('read' in step) r.read();
        else r.decline();
      }
      expect(r.phase).toBe('done');
      expect([r.misses, r.hints]).toEqual([0, 0]);
      expect(r.story.because).toBeDefined();
      if (seed % 2 === 0) expect(r.story.also).toBeDefined();
    }
  });
});

describe('Story Weaver level 4 plan and layout', () => {
  it('is appended above level 3 without renumbering', () => {
    expect(LEVELS.school).toEqual({ min: 1, max: 4 });
    expect(planFor(3).mode).toBe('story');
    expect(planFor(4)).toMatchObject({ level: 4, pages: 3, mode: 'favorite' });
    expect(planFor(4).name).not.toMatch(/\b(grade|years?|ages?|aged|reading level)\b/i);
    expect(HOW_TO.steps.some((s) => typeof s !== 'string' && s.from === 4)).toBe(true);
  });

  const views = {
    ...UPRIGHT_VIEWS,
    sideways: computeView(1024, 768, NO_INSETS),
    tall: computeView(1024, 1366, NO_INSETS),
  };
  it.each(Object.entries(views))('keeps pages, slots, tray, owl and controls apart on %s', (_, v) => {
    const L = layout(v, 3, FAVORITE_PAGE_PARTS);
    const boxes: { what: string; b: { x: number; y: number; w: number; h: number } }[] = [];
    L.pages.forEach((p, i) => {
      boxes.push({ what: `page ${i + 1}`, b: p });
      for (const s of slotBoxes(p, i + 1, FAVORITE_PAGE_PARTS)) expect(s.w).toBeGreaterThanOrEqual(100);
    });
    L.tiles(4).forEach((p, i) =>
      boxes.push({
        what: `tile ${i}`,
        b: { x: p.x - TILE_W / 2, y: p.y - TILE_H / 2, w: TILE_W, h: TILE_H },
      }),
    );
    boxes.push({ what: 'owl', b: L.owl }, { what: 'corner', b: CORNER }, { what: 'pet', b: L.pet });
    for (let i = 0; i < boxes.length; i++)
      for (let j = i + 1; j < boxes.length; j++) {
        if (boxes[i].what.startsWith('tile') && boxes[j].what.startsWith('tile')) continue;
        expect(overlaps(boxes[i].b, boxes[j].b), `${boxes[i].what} × ${boxes[j].what}`).toBe(false);
      }
  });
});
