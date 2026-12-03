import type { Rng } from '../../engine/random';
import type { PastedLayout, Point } from './layout';
import { actionsAt, ANIMALS, SPOTS, type Action, type Animal, type Sighting, type Spot } from './logic';

/*
 * Photo Safari level 20, Pasted in (docs/definitions/pasted-in.md): the rules. Two friends photographed one moment from
 * opposite sides, so the three places run left to right in one photo and right to left in the other. On one photo
 * something silly was cut out and stuck on; she compares the photos and taps it. The scene is pasted-scene.ts.
 */

export type PastedKind = 'fish' | 'apple' | 'balloon' | 'friend';
export const PASTED_KINDS: readonly PastedKind[] = ['fish', 'apple', 'balloon', 'friend'];

export interface PastedThing {
  kind: PastedKind;
  spot: Spot;
  /** The extra friend, who is in neither photographer's real meadow. */
  animal?: Animal;
  action?: Action;
}

export interface PastedRound {
  /** Who took photo 0 and photo 1 (a face badge on each card). */
  photographers: [Animal, Animal];
  /** Photo 0's places, left to right; photo 1 shows them right to left. */
  spots: [Spot, Spot, Spot];
  /** The two real friends: in both photos, at the same place doing the same thing. */
  sightings: [Sighting, Sighting];
  /** Which photo has the cutout stuck on. */
  pastedPhoto: 0 | 1;
  pasted: PastedThing;
}

/** A real friend, or the cutout, in one of the two photos. */
export interface PastedHit {
  photo: 0 | 1;
  subject: 'real' | 'pasted';
  /** The real friend's index in `sightings` (0 for the cutout). */
  index: number;
}

/**
 * Four rounds: each kind of cutout once and each photo holding it twice, in a seeded order. The giant fish leaps at the
 * pond (its clue is the missing reflection); the apple and the extra friend stand on dry ground (their clue is the missing
 * shadow), and so does the balloon, so every clue the pet names is one the photo can show.
 */
export function pastedRounds(rng: Rng): PastedRound[] {
  const photos = rng.shuffle<0 | 1>([0, 0, 1, 1]);
  const kinds = rng.shuffle([...PASTED_KINDS]);
  return kinds.map((kind, i) => {
    const animals = rng.shuffle([...ANIMALS]);
    const dry = SPOTS.filter((s) => s !== 'pond');
    const spot: Spot = kind === 'fish' ? 'pond' : rng.pick(dry);
    const [a, b] = rng.shuffle(SPOTS.filter((s) => s !== spot));
    const sightings: [Sighting, Sighting] = [
      { animal: animals[2], spot: a, action: rng.pick(actionsAt(a)) },
      { animal: animals[3], spot: b, action: rng.pick(actionsAt(b)) },
    ];
    const pasted: PastedThing =
      kind === 'friend'
        ? { kind, spot, animal: animals[4], action: rng.pick(actionsAt(spot)) }
        : { kind, spot };
    return {
      photographers: [animals[0], animals[1]],
      spots: rng.shuffle([spot, a, b]) as [Spot, Spot, Spot],
      sightings,
      pastedPhoto: photos[i],
      pasted,
    };
  });
}

/** Where a place stands in a photo: photo 1 was taken from the other side, so its order is reversed. */
export function pastedSlotIndex(round: Pick<PastedRound, 'spots'>, photo: 0 | 1, spot: Spot): number {
  const i = round.spots.indexOf(spot);
  return photo === 0 ? i : 2 - i;
}

/** Every tappable subject on screen: the two real friends in each photo, and the cutout in its photo. */
export function pastedTargets(at: PastedLayout, round: PastedRound): (PastedHit & Point)[] {
  const out: (PastedHit & Point)[] = [];
  for (const photo of [0, 1] as const) {
    round.sightings.forEach((s, index) =>
      out.push({ photo, subject: 'real', index, ...at.slots[photo][pastedSlotIndex(round, photo, s.spot)] }),
    );
    if (photo === round.pastedPhoto)
      out.push({
        photo,
        subject: 'pasted',
        index: 0,
        ...at.slots[photo][pastedSlotIndex(round, photo, round.pasted.spot)],
      });
  }
  return out;
}

/** What a touch is on: the nearest subject whose square holds it, or null for sky, grass, paper or an empty place. */
export function pastedTapAt(at: PastedLayout, round: PastedRound, p: Point): PastedHit | null {
  let best: PastedHit | null = null;
  let distance = Infinity;
  for (const t of pastedTargets(at, round)) {
    if (Math.abs(p.x - t.x) > at.target / 2 || Math.abs(p.y - t.y) > at.target / 2) continue;
    const d = Math.hypot(p.x - t.x, p.y - t.y);
    if (d < distance) {
      distance = d;
      best = { photo: t.photo, subject: t.subject, index: t.index };
    }
  }
  return best;
}

/** The cutout's centre on screen, for the ghost finger and the hint ring. */
export function pastedCentre(at: PastedLayout, round: PastedRound): Point {
  return at.slots[round.pastedPhoto][pastedSlotIndex(round, round.pastedPhoto, round.pasted.spot)];
}
