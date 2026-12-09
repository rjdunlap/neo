import { expect, it } from 'vitest';
import {
  cleanCreations,
  cleanPicture,
  emptyCreations,
  keepCreation,
  takeDownCreation,
  undoCreation,
  type TangramCreation,
} from './creations';

const house: TangramCreation = {
  kind: 'picture',
  medium: 'tangram',
  version: 1,
  pieces: [
    { shape: 'square', color: 'pink', x: 0.5, y: 0.71, turns: 0 },
    { shape: 'roof', color: 'teal', x: 0.5, y: 0.38, turns: 0, flip: true },
  ],
};

it('keeps a valid tangram picture exactly', () => {
  expect(cleanPicture(house)).toEqual(house);
});

it('clamps places, normalizes turns, keeps only a true flip and drops damaged pieces', () => {
  const raw = {
    ...house,
    pieces: [
      { shape: 'square', color: 'pink', x: -2, y: 9, turns: 7.2, flip: 'yes' },
      { shape: 'hull', color: 'yellow', x: 0.2, y: 0.3 },
      { shape: 'star', color: 'pink', x: 0.5, y: 0.5, turns: 0 },
      { shape: 'square', color: 'orange', x: 0.5, y: 0.5, turns: 0 },
      { shape: 'square', color: 'pink', x: Number.NaN, y: 0.5, turns: 0 },
      'square',
      null,
    ],
  };
  expect(cleanPicture(raw)).toEqual({
    kind: 'picture',
    medium: 'tangram',
    version: 1,
    pieces: [
      { shape: 'square', color: 'pink', x: 0, y: 1, turns: 3 },
      { shape: 'hull', color: 'yellow', x: 0.2, y: 0.3, turns: 0 },
    ],
  });
});

it('caps a picture at twelve shapes and rejects one with fewer than two', () => {
  const many = { ...house, pieces: Array.from({ length: 20 }, () => house.pieces[0]) };
  expect((cleanPicture(many) as TangramCreation).pieces).toHaveLength(12);
  expect(cleanPicture({ ...house, pieces: [house.pieces[0]] })).toBeNull();
  expect(cleanPicture({ ...house, pieces: [house.pieces[0], { shape: 'blob' }] })).toBeNull();
});

it('rejects a malformed tangram without falling through to another picture kind', () => {
  for (const bad of [
    { ...house, version: 2 },
    { ...house, kind: 'tune' },
    { ...house, pieces: 'many' },
    { ...house, stamps: [{ kind: 'star', color: 'pink', x: 0.5, y: 0.5 }], pieces: undefined },
    { ...house, medium: 'clay' },
  ])
    expect(cleanPicture(bad)).toBeNull();
});

it('keeps, brings back and takes down a tangram like any picture, and survives a save round trip', () => {
  let save = keepCreation(emptyCreations(), house);
  expect(save.picture.current).toEqual(house);
  const other = {
    ...house,
    pieces: [...house.pieces, { shape: 'triangle', color: 'yellow', x: 0.1, y: 0.9, turns: 2 }],
  };
  save = keepCreation(save, other as TangramCreation);
  expect(save.picture.previous).toEqual(house);
  save = undoCreation(save, 'picture');
  expect(save.picture.current).toEqual(house);
  save = takeDownCreation(save, 'picture');
  expect(save.picture).toEqual({ current: null, previous: house });
  expect(cleanCreations(JSON.parse(JSON.stringify(save)))).toEqual(save);
});
