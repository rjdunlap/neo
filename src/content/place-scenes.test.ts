import { Container, Graphics } from 'pixi.js';
import { describe, expect, it } from 'vitest';
import { SCENE_ART, sceneThing } from '../art/place-scenes';
import { GAMES } from '../games/registry';
import { landFor, type LandId } from './lands';
import { PEEK } from './path-layout';
import { isTall, PLACE_SCENES, scenePages, scenePeekScale, spotIn } from './place-scenes';

/** The bounds of a drawing's shapes (its text cannot be measured without a canvas). */
function shapes(c: Container) {
  let [y0, y1] = [Infinity, -Infinity];
  const walk = (n: Container) => {
    if (n instanceof Graphics) {
      const b = n.getBounds();
      [y0, y1] = [Math.min(y0, b.y), Math.max(y1, b.y + b.height)];
    }
    n.children.forEach((k) => walk(k as Container));
  };
  walk(c);
  return { y: y0, height: y1 - y0 };
}

const places = Object.entries(PLACE_SCENES) as [LandId, NonNullable<(typeof PLACE_SCENES)[LandId]>][];
const views = [
  { w: 768, h: 1662 }, // a phone held upright
  { w: 1024, h: 1475 }, // an iPad held upright
  { w: 1229, h: 768 }, // a laptop
  { w: 1024, h: 768 }, // the design area
];

describe('places made of scenes', () => {
  it.each(places)('%s puts every game of its land in exactly one scene', (land, scenes) => {
    const ids = scenes.flatMap((s) => s.games.map((g) => g.id));
    expect(new Set(ids).size).toBe(ids.length);
    expect([...ids].sort()).toEqual([...landFor(land).games].sort());
    for (const id of ids) expect(GAMES.some((g) => g.id === id)).toBe(true);
  });

  it.each(places)('%s has a drawing for every scene, and its pokes', (land, scenes) => {
    for (const scene of scenes) {
      const art = SCENE_ART[land]?.[scene.key];
      expect(art, scene.key).toBeDefined();
      expect(art!.pokes?.length ?? 0).toBe(scene.pokes?.length ?? 0);
      for (const v of views) {
        const g = new Graphics();
        expect(() => art!.draw(g, v, scene.horizon.wide * v.h, 1, isTall(v))).not.toThrow();
        g.destroy();
      }
    }
  });

  it.each(places)(
    '%s keeps each game, host and sign on screen, below the corner buttons',
    (_land, scenes) => {
      for (const scene of scenes)
        for (const v of views)
          for (const spot of [...scene.games, scene.host, scene.sign, ...(scene.pokes ?? [])]) {
            const at = spotIn(spot, v);
            expect(at.x).toBeGreaterThan(0.03 * v.w);
            expect(at.x).toBeLessThan(0.97 * v.w);
            expect(at.y).toBeGreaterThan(130);
            expect(at.y).toBeLessThanOrEqual(v.h);
            expect(at.s).toBeGreaterThan(0.5);
          }
    },
  );

  it.each(places)('%s keeps the bottom corners clear for the ways out', (_land, scenes) => {
    for (const scene of scenes)
      for (const v of views) {
        const k = scenePeekScale(v);
        const top = v.h - PEEK.h * k;
        const side = PEEK.w * k + 40;
        for (const spot of [...scene.games, scene.host, scene.sign]) {
          const at = spotIn(spot, v);
          const inCorner = at.y > top && (at.x < side || at.x > v.w - side);
          expect(inCorner, `${scene.key} ${'id' in spot ? spot.id : 'host or sign'} ${v.w}x${v.h}`).toBe(
            false,
          );
        }
      }
  });

  it.each(places)('%s keeps its games far enough apart to tell them apart by touch', (_land, scenes) => {
    for (const scene of scenes)
      for (const v of views) {
        const spots = scene.games.map((g) => spotIn(g, v));
        for (let i = 0; i < spots.length; i++)
          for (let j = i + 1; j < spots.length; j++) {
            const d = Math.hypot(spots[i].x - spots[j].x, spots[i].y - spots[j].y);
            expect(d, `${scene.key} ${scene.games[i].id} ${scene.games[j].id}`).toBeGreaterThan(110);
          }
      }
  });

  it('draws the games that are part of a scene standing on their feet', () => {
    for (const [land, scenes] of places)
      for (const scene of scenes)
        for (const { id } of scene.games) {
          const thing = sceneThing(land, id);
          if (!thing) continue;
          const b = shapes(thing);
          expect(b.y + b.height, id).toBeLessThan(20);
          // Lanterns floating in the sky hang a little above their spot.
          expect(b.y + b.height, id).toBeGreaterThan(-30);
          thing.destroy({ children: true });
        }
  });
});

describe('scenePages', () => {
  const scenes = PLACE_SCENES['lantern-lake']!;
  const id = (s: string) => s;

  it('leaves out a scene with none of the side', () => {
    const pages = scenePages(scenes, ['pond-conga', 'market-days'], id);
    expect(pages.map((p) => p.scene.key)).toEqual(['lake', 'market']);
  });

  it("orders each scene's games as the scene lists them", () => {
    const pages = scenePages(scenes, ['harbor-orders', 'lantern-lights'], id);
    expect(pages[0].games).toEqual(['lantern-lights', 'harbor-orders']);
  });

  it('puts a game that is in no scene in the last one', () => {
    const pages = scenePages(scenes, ['pond-conga', 'somewhere-new'], id);
    expect(pages.at(-1)!.games).toContain('somewhere-new');
  });
});
