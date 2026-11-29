import { describe, expect, it } from 'vitest';
import { computeView, NO_INSETS } from '../../engine/view';
import { uprightProblems, UPRIGHT_VIEWS, type Target } from '../upright-check';
import { boatPlaces, clayPlaces, raftPlaces, saltPlaces } from './experiment-layout';
import { boatRoundFor, RAFT_SLOTS, sinkPlan } from './logic';
import { Rng } from '../../engine/random';

const views = { ...UPRIGHT_VIEWS, short: computeView(375, 601, NO_INSETS, true) };
const button = (what: string, p: { x: number; y: number }): Target => ({ what, ...p, w: 170, h: 150 });

describe.each(Object.entries(views))('Sink or Float experiments upright on %s', (_, v) => {
  it('keeps the three clay choices below the material sample', () => {
    const { shelf, tiles } = clayPlaces(v);
    expect(
      uprightProblems(
        v,
        tiles.map((p) => button('shape', p)),
      ),
    ).toEqual([]);
    expect(shelf.y + 45).toBeLessThan(tiles[0].y - 75);
  });

  it('gives each of the six raft slots its own full-size touch area', () => {
    const { left, width, surface, tray, launch } = raftPlaces(v);
    const slots = Array.from({ length: RAFT_SLOTS }, (_, i) => ({
      what: 'slot',
      x: left + width * (i + 0.5),
      y: surface,
      w: width,
      h: 220,
    }));
    expect(uprightProblems(v, [...slots, button('tray', tray), button('launch', launch)])).toEqual([]);
  });

  it('keeps the two salt tanks clear of the tester and the shaker', () => {
    const { tanks, tray, shaker } = saltPlaces(v);
    const sides = tanks.map(({ l, r, top, bottom }) => ({
      what: 'tank',
      x: (l + r) / 2,
      y: (top + bottom) / 2,
      w: r - l,
      h: bottom - top,
    }));
    for (const home of [shaker.left, shaker.right])
      expect(uprightProblems(v, [...sides, button('sample', tray), button('shaker', home)])).toEqual([]);
  });

  it('keeps each seeded row of boats and the marble bowl fully on the board', () => {
    for (const seed of [1, 2]) {
      for (const { boats: cells } of boatRoundFor(sinkPlan(11), new Rng(seed))) {
        const { boats, surface, bowl } = boatPlaces(v, cells);
        const targets = boats.map(({ x, width }) => ({
          what: 'boat',
          x,
          y: surface + 55,
          w: width,
          h: 290,
        }));
        expect(uprightProblems(v, [...targets, button('bowl', bowl)])).toEqual([]);
      }
    }
  });
});
