import { describe, expect, it } from 'vitest';
import { SCRIPT } from '../../content/voice-script';
import { swatch } from '../../art/palette';
import { PET_COLORS } from '../../content/world';
import { Rng } from '../../engine/random';
import {
  allowedParts,
  CARD_STEPS,
  dealCard,
  tooSoon,
  CLUES,
  askedParts,
  askedPhrase,
  cleanPhrase,
  GLOW_AFTER,
  IdleNudge,
  MISSES_FOR_HINT,
  MUD_BOX,
  QuestionHelp,
  NAME_GAP,
  Namer,
  NUDGE_AFTER,
  PHRASES,
  nearMud,
  nearestIndex,
  nextToScrub,
  PATS_PER_PATCH,
  PLANS,
  planFor,
  SCRUB_R,
  scrubPath,
  wrongTouches,
  brushOn,
  crowded,
  planOn,
  spotsOn,
  STAR,
  colorDistance,
  messReadsOn,
  paintMess,
  paintsFor,
  pickRoom,
  readsOn,
  PAINT_COLORS,
  PAINTS,
  READS_AT,
  ROOM_MESS,
  ROOMS,
  DUCK_HIT,
  FOAM_GAP,
  FOAM_MAX,
  FoamTrail,
  MUD_H,
  MUD_W,
  reach,
  TOY_HIT,
  TOYS,
  TUMMY_Y,
  FRIEND,
  FRIENDS,
  FRIEND_FROM,
  phraseOf,
  pickBather,
  countsMisses,
  ENTRY_LEVELS,
  LEVELS,
  act,
  JOBS,
  nextJobs,
  SHOWER_HIT,
  SOAP_HIT,
  tubTopFor,
  type JobState,
  below,
  dripsFor,
  dripsOnto,
  dripSize,
  DRIP_SPOTS,
  DRIPS_FOR_HINT,
  LEVEL_WITHIN,
  partHeights,
  topFirst,
  SHOW_FOR,
  showAlpha,
  friendPoints,
  roomsFor,
  type Part,
  type Friend,
  type Plan,
  type Spot,
} from './logic';
import { restPoints } from '../../creatures/companion';
import { PARTS } from '../../creatures/parts';
import { CRITTERS, type CritterSpec } from '../../art/critter';
import { SPECIES_IDS, type SpeciesId } from '../../creatures/species';

/** A level's splotches on a species, in its own units, as the game lays them (one on each point of each part asked for). */
const spotsFor = (species: SpeciesId, plan: Plan): Spot[] =>
  spotsOn(planOn(plan, STAR[species].parts).parts, (q) => restPoints(species, q), STAR[species]);
const ALL: readonly Part[] = ['tummy', 'head', 'cheeks', 'ears', 'nose'];

describe('Splish Splash', () => {
  describe('This one! (level 10)', () => {
    const plan = planFor(10);

    it('shows each asked part, plays between levels 2 and 3 for toddlers, and is an entry level', () => {
      expect(plan.show).toBe(true);
      expect(plan.mode).toBe('parts');
      expect(plan.pairs).toBeFalsy();
      expect(LEVELS.toddler?.order).toEqual([1, 2, 10, 3, 4]);
      expect(ENTRY_LEVELS).toContain(10);
      // No other level shows the answer.
      expect(PLANS.filter((p) => p.show)).toEqual([plan]);
    });

    it('every asked part is in the plan, on every species and every friend, and none is left with nothing to wash', () => {
      const bathers = [...SPECIES_IDS.map((sp) => STAR[sp].parts), ...FRIENDS.map((f) => FRIEND[f].parts)];
      for (const parts of bathers) {
        const on = planOn(plan, parts);
        expect(on.parts.length, parts.join()).toBeGreaterThan(0);
        for (let i = 0; i < on.parts.length; i++) expect(on.parts).toContain(askedParts(on, i)[0]);
      }
    });

    it('nothing counts as a miss there; every other naming level counts them', () => {
      expect(countsMisses(plan)).toBe(false);
      for (const p of PLANS.filter((q) => q.mode === 'parts' && !q.show)) expect(countsMisses(p)).toBe(true);
    });

    it('her own pet bathes, never a friend', () => {
      for (let seed = 1; seed <= 400; seed++) expect(pickBather(10, new Rng(seed))).toBeNull();
      expect(pickBather(10, new Rng(1), 'pig')).toBeNull();
    });

    it('the sparkle rises and falls once, then ends', () => {
      expect(showAlpha(-0.1)).toBeNull();
      expect(showAlpha(0)).toBe(0);
      expect(showAlpha(SHOW_FOR / 2)!).toBeGreaterThan(0.8);
      expect(showAlpha(SHOW_FOR)).toBeNull();
      expect(showAlpha(SHOW_FOR * 3)).toBeNull();
      for (let t = 0; t < SHOW_FOR; t += 0.05) expect(showAlpha(t)!).toBeGreaterThanOrEqual(0);
    });
  });

  it("asks for every part exactly once, one or two at a time, or a picture card's three", () => {
    for (const plan of PLANS.filter((p) => p.mode === 'parts').map(dealCard)) {
      const seen = [];
      for (let i = 0; i < plan.parts.length; i += askedParts(plan, i).length) {
        const asked = askedParts(plan, i);
        expect(asked.length).toBe(plan.card ? CARD_STEPS : plan.pairs ? 2 : 1);
        seen.push(...asked);
      }
      expect(seen).toEqual(plan.parts);
      expect(new Set(plan.parts).size).toBe(plan.parts.length);
    }
  });

  it('lets a pair be washed in any order, unless the level says first-then', () => {
    const anyOrder = PLANS.find((p) => p.pairs && !p.ordered)!;
    const [a, b] = askedParts(anyOrder, 0);
    expect(allowedParts(anyOrder, 0, () => false)).toEqual([a, b]);
    expect(allowedParts(anyOrder, 0, (p) => p === b)).toEqual([a]);

    const inOrder = PLANS.find((p) => p.ordered)!;
    const [first, then] = askedParts(inOrder, 0);
    expect(allowedParts(inOrder, 0, () => false)).toEqual([first]);
    expect(allowedParts(inOrder, 0, (p) => p === first)).toEqual([then]);
  });

  it('clamps levels to the ladder', () => {
    expect(planFor(0)).toBe(PLANS[0]);
    expect(planFor(99)).toBe(PLANS[PLANS.length - 1]);
  });

  it('scrubs the right splotch next: any muddy one when free, and only what the question allows otherwise', () => {
    const free = PLANS[0];
    expect(nextToScrub(free, 0, () => false)).toBe(free.parts[0]);
    expect(nextToScrub(free, 0, (p) => p === free.parts[0])).toBe(free.parts[1]);
    expect(nextToScrub(free, 0, () => true)).toBeNull();
    for (const plan of PLANS.filter((p) => p.mode === 'parts')) {
      // Play the whole level: each part asked for is the next to be scrubbed, in the order the level says.
      const done = new Set<Part>();
      let index = 0;
      const order: Part[] = [];
      for (let guard = 0; guard < 20 && index < plan.parts.length; guard++) {
        const part = nextToScrub(plan, index, (p) => done.has(p));
        expect(part, `${plan.parts} at ${index}`).not.toBeNull();
        expect(askedParts(plan, index)).toContain(part);
        order.push(part!);
        done.add(part!);
        if (askedParts(plan, index).every((p) => done.has(p))) index += askedParts(plan, index).length;
      }
      expect(order).toEqual(plan.parts);
      expect(nextToScrub(plan, plan.parts.length, () => true)).toBeNull();
    }
  });

  it('draws a scrub path that leaves no mud behind on any splotch, however the mud falls', () => {
    const sizes = new Set(
      SPECIES_IDS.flatMap((sp) => spotsOn(ALL, (q) => restPoints(sp, q), STAR[sp]).map((m) => m.size)),
    );
    expect(sizes.size).toBeGreaterThanOrEqual(4);
    const brushes = new Set(
      SPECIES_IDS.flatMap((sp) => PLANS.map((p) => brushOn(STAR[sp].scale, p.brush ?? 1))),
    );
    expect(brushes).toContain(1.6);
    for (const brush of brushes)
      for (const size of sizes) {
        const reach = (SCRUB_R * brush) / size;
        const path = scrubPath(size, brush);
        expect(path.length).toBeGreaterThanOrEqual(2);
        const near = (x: number, y: number) =>
          path.slice(1).some((b, i) => {
            const a = path[i];
            const dx = b.x - a.x;
            const dy = b.y - a.y;
            const t =
              dx || dy
                ? Math.max(0, Math.min(1, ((x - a.x) * dx + (y - a.y) * dy) / (dx * dx + dy * dy)))
                : 0;
            return Math.hypot(x - (a.x + t * dx), y - (a.y + t * dy)) < reach;
          });
        // Every point of the box the mud can lie in is inside the brush's reach, so the whole splotch goes and the 75% that counts as clean is always met.
        for (let x = -MUD_BOX.x; x <= MUD_BOX.x; x += 2)
          for (let y = -MUD_BOX.y; y <= MUD_BOX.y; y += 2)
            expect(near(x, y), `size ${size} brush ${brush} at ${x},${y}`).toBe(true);
        // And the path stays on the splotch's texture (120 by 96), where the game takes a touch as scrubbing it.
        for (const p of path) expect(Math.abs(p.x) <= 60 && Math.abs(p.y) <= 48).toBe(true);
      }
  });

  it('does not tell a child off for brushing a neighbor while she scrubs the part she was asked for', () => {
    expect(wrongTouches(['ears'], ['ears', 'head'])).toEqual([]);
    expect(wrongTouches(['ears'], ['head'])).toEqual(['head']);
    expect(wrongTouches(['ears'], [])).toEqual([]);
    expect(wrongTouches(['nose'], ['tummy', 'nose'])).toEqual([]);
    // A finger still within reach of what it scrubbed is not told off for rubbing on, but one that is not is.
    expect(wrongTouches(['ears'], ['head'], true)).toEqual([]);
    expect(wrongTouches(['ears'], ['head'], false)).toEqual(['head']);
    // The reaches really do overlap, so the rule matters: scrubbing the path of every splotch of every level, some point is also near another part.
    let overlaps = 0;
    for (const species of SPECIES_IDS) {
      const brush = brushOn(STAR[species].scale);
      for (const level of PLANS.filter((p) => p.mode === 'parts')) {
        const plan = planOn(level, STAR[species].parts);
        const spots = spotsFor(species, plan);
        for (let index = 0; index < plan.parts.length; index += askedParts(plan, index).length) {
          const asked = askedParts(plan, index);
          for (const m of spots.filter((q) => asked.includes(q.part))) {
            for (const step of scrubPath(m.size, brush)) {
              // The point in body units, then which splotches of the whole level it is near.
              const body = { x: m.x + step.x * m.size, y: m.y + step.y * m.size };
              const near = [
                ...new Set(
                  spots
                    .filter((q) => nearMud((body.x - q.x) / q.size, (body.y - q.y) / q.size, q.size, brush))
                    .map((q) => q.part),
                ),
              ];
              expect(near).toContain(m.part);
              if (near.some((q) => !asked.includes(q))) overlaps++;
              // Scrubbing the asked splotch is never "not that part", whatever neighbors are muddy.
              const before = asked.slice(0, asked.indexOf(m.part));
              expect(
                wrongTouches(
                  allowedParts(plan, index, (q) => before.includes(q)),
                  near,
                ),
              ).toEqual([]);
            }
          }
        }
      }
    }
    expect(overlaps).toBeGreaterThan(0);
  });

  it('forgives a stroke rubbing on past a splotch it cleaned, but not a slide on to another part', () => {
    for (const species of SPECIES_IDS) {
      const brush = brushOn(STAR[species].scale);
      const spots = spotsOn(STAR[species].parts, (q) => restPoints(species, q), STAR[species]);
      /** Whether a point on the star is within the reach of a splotch, as the game measures it: in that splotch's own texture units. */
      const within = (p: { x: number; y: number }, m: Spot) =>
        nearMud((p.x - m.x) / m.size, (p.y - m.y) / m.size, m.size, brush);
      // The whole scrub path of a splotch lies within that splotch's own reach, so a stroke that goes on after it is clean stays forgiven.
      for (const m of spots)
        for (const step of scrubPath(m.size, brush))
          expect(within({ x: m.x + step.x * m.size, y: m.y + step.y * m.size }, m)).toBe(true);
      // A finger that scrubbed one part and slides to the middle of a splotch of another part is outside the first's reach, so it is
      // still told off for it (the "first this, then that" levels keep their correction).
      let slides = 0;
      for (const a of spots) {
        for (const b of spots) {
          if (a.part === b.part) continue;
          expect(within(b, a), `${species}: ${b.part} inside ${a.part}'s reach`).toBe(false);
          slides++;
          expect(wrongTouches([a.part], [b.part], false)).toEqual([b.part]);
        }
      }
      expect(slides).toBeGreaterThanOrEqual(2);
    }
  });

  it('asks each species only for parts it has, far enough apart at stage scale for "not that part" (decided 2026-10-23)', () => {
    for (const species of SPECIES_IDS) {
      const star = STAR[species];
      for (const part of star.parts)
        expect(PARTS[species].points[part]?.length, `${species} ${part}`).toBeGreaterThan(0);
      // Every level still has at least two parts to name, and no two of a naming level's splotches sit in each other's reach.
      for (const level of PLANS) {
        const plan = planOn(level, star.parts);
        expect(plan.parts.length, `${species} ${level.mode}`).toBeGreaterThanOrEqual(2);
        if (plan.mode === 'parts')
          expect(crowded(spotsFor(species, plan), brushOn(star.scale)), species).toEqual([]);
      }
    }
    // The rule bites: the pip's old head and ear splotches, side by side at full size, are crowded.
    expect(
      crowded([
        { part: 'head', x: 6, y: -214, size: 0.9 },
        { part: 'ears', x: 74, y: -226, size: 0.7 },
      ]).length,
    ).toBeGreaterThan(0);
    // A star drawn larger gets a smaller brush in its own units, the same on screen.
    expect(brushOn(2.4)).toBeCloseTo(0.5);
  });

  it('Pat the bubbles (level 9): every touch makes progress, a round ends in few touches, and a touch anywhere reaches a patch', () => {
    const plan = planFor(9);
    expect(plan.mode).toBe('pat');
    for (const species of SPECIES_IDS) {
      const patches = spotsFor(species, plan).map((m) => [m.x, m.y] as const);
      expect(patches.length * PATS_PER_PATCH).toBeLessThanOrEqual(12);
      // Pats anywhere on the screen (a grid, off the pet too) always pick a patch, and the same pats finish every patch.
      const points = patches.map(([x, y]) => ({ x, y }));
      const pats = patches.map(() => 0);
      for (let n = 0; n < patches.length * PATS_PER_PATCH * 4; n++) {
        const open = points.filter((_, i) => pats[i] < PATS_PER_PATCH);
        if (!open.length) break;
        const i = nearestIndex(open, ((n * 97) % 1200) - 600, ((n * 61) % 900) - 700);
        expect(i).not.toBeNull();
        pats[points.indexOf(open[i!])]++;
      }
      expect(pats.every((c) => c === PATS_PER_PATCH)).toBe(true);
    }
    expect(nearestIndex([], 0, 0)).toBeNull();
  });

  it('has a spoken word for every part that reads naturally in every bath line', () => {
    const parts = ALL;
    for (const p of parts) {
      expect(PHRASES[p].word.length).toBeGreaterThan(0);
      // Pairs on the body are spoken as plurals: "Those are my ears", not "That's my ears".
      expect(PHRASES[p].plural).toBe(PARTS.sprout.points[p]!.length === 2);
    }
    expect(askedPhrase(['ears', 'nose'])).toBe('my ears and my nose');
    expect(cleanPhrase(['ears', 'nose'])).toBe('ears and nose');
    // Every bath line fills in from the phrase table: no doubled "my", no part id or brace left behind.
    const lines = (Object.keys(SCRIPT) as (keyof typeof SCRIPT)[]).filter((id) => id.startsWith('bath.'));
    for (const id of lines)
      for (const text of SCRIPT[id] as string[])
        for (const p of parts) {
          const filled = text
            .replace('{touched}', PHRASES[p].word)
            .replace(
              /\{(part|a|b|c)\}/g,
              id === 'bath.cleanpart' || id === 'bath.named' ? PHRASES[p].word : askedPhrase([p]),
            )
            .replace('{pet}', 'Pip')
            .replace('{toy}', TOYS[0])
            .replace('{messy}', ROOM_MESS.beach.messy)
            .replace('{friend}', FRIEND.pig.name)
            .replace('{clue}', CLUES[p].clue)
            .replace('{job}', CLUES[p].job);
          expect(filled, id).not.toMatch(/[{}]|my my/);
        }
  });

  it('names each part once a round, never over the opening instruction or straight after another name', () => {
    const namer = new Namer();
    const parts: Part[] = ['tummy', 'head', 'cheeks', 'ears'];
    const said: [Part, number][] = [];
    // A busy finger touches a part every tenth of a second for a minute; the opening instruction lasts the first two seconds.
    for (let t = 0; t < 60; t += 0.1) {
      const part = parts[Math.floor(t * 3) % parts.length];
      const named = namer.touch(part, t, t < 2);
      if (named) said.push([named, t]);
    }
    expect(said.map(([p]) => p).sort()).toEqual([...parts].sort());
    expect(said[0][1]).toBeGreaterThanOrEqual(2);
    for (let i = 1; i < said.length; i++)
      expect(said[i][1] - said[i - 1][1]).toBeGreaterThanOrEqual(NAME_GAP);
    // A name held back is tried again at the next touch, not lost.
    const fresh = new Namer();
    expect(fresh.touch('nose', 0, true)).toBeNull();
    expect(fresh.touch('nose', 0.1)).toBe('nose');
    expect(fresh.touch('nose', 9)).toBeNull();
    // Something else just said makes the next name wait.
    fresh.spoke(10);
    expect(fresh.touch('ears', 10 + NAME_GAP / 2)).toBeNull();
    expect(fresh.touch('ears', 10 + NAME_GAP)).toBe('ears');
  });

  it('never nudges while she scrubs, and nudges once each quiet spell', () => {
    const idle = new IdleNudge();
    // Touches every few seconds, up to just under the limit: no nudge in ten minutes.
    let fired = 0;
    for (let t = 0, sinceTouch = 0; t < 600; t += 1 / 60, sinceTouch += 1 / 60) {
      if (sinceTouch > NUDGE_AFTER - 0.5) {
        idle.touch();
        sinceTouch = 0;
      }
      if (idle.tick(1 / 60)) fired++;
    }
    expect(fired).toBe(0);
    // Left alone for thirty seconds after a touch: once every NUDGE_AFTER seconds.
    idle.touch();
    for (let t = 0; t < 30; t += 1 / 60) if (idle.tick(1 / 60)) fired++;
    expect(fired).toBe(Math.floor(30 / NUDGE_AFTER));
  });

  it('lights the asked-for glow for free after a quiet spell, and counts a hint only on the second miss', () => {
    const help = new QuestionHelp();
    help.ask();
    // A long pause on one question glows once and counts nothing.
    let glows = 0;
    for (let t = 0; t < 60; t += 1 / 60) if (help.tick(1 / 60)) glows++;
    expect(glows).toBe(1);
    // A child who scrubs a little now and then never waits long enough for the glow.
    help.ask();
    for (let t = 0, since = 0; t < 120; t += 1 / 60, since += 1 / 60) {
      if (since > GLOW_AFTER - 0.5) {
        help.progress();
        since = 0;
      }
      expect(help.tick(1 / 60)).toBe(false);
    }
    // Misses: the first is only a miss; the second lights the glow as the one hint; later ones add no hint.
    help.ask();
    const hints = [1, 2, 3, 4, 5].map(() => help.miss());
    expect(MISSES_FOR_HINT).toBe(2);
    expect(hints).toEqual([false, true, false, false, false]);
    // After that hint the quiet glow does not light again on this question.
    for (let t = 0; t < 30; t += 1 / 60) expect(help.tick(1 / 60)).toBe(false);
    // A free glow first still lets two misses count the hint; the next question starts afresh.
    help.ask();
    for (let t = 0; t <= GLOW_AFTER + 1; t += 1 / 60) help.tick(1 / 60);
    expect([help.miss(), help.miss()]).toEqual([false, true]);
    help.ask();
    expect([help.miss(), help.miss()]).toEqual([false, true]);
  });

  it('a round of four questions paused on each counts no hints; two misses on each count one hint each', () => {
    const help = new QuestionHelp();
    let hints = 0;
    for (let q = 0; q < 4; q++) {
      help.ask();
      for (let t = 0; t < 20; t += 1 / 60) help.tick(1 / 60);
    }
    expect(hints).toBe(0);
    for (let q = 0; q < 4; q++) {
      help.ask();
      if (help.miss()) hints++;
      if (help.miss()) hints++;
    }
    expect(hints).toBe(4);
  });

  it('gives the free levels a palm-sized brush and keeps the asked-for levels and the pre-K routine and drips precise', () => {
    for (const plan of PLANS)
      expect(plan.brush ?? 1, plan.mode).toBe(plan.mode === 'free' && !plan.routine && !plan.drips ? 1.6 : 1);
  });

  it('lays a foam trail where the brush goes: spaced, capped, and over every splotch a scrub covers (slice 3)', () => {
    for (const size of [0.3, 0.42, 0.62, 1])
      for (const brush of [1, 1.6]) {
        const r = reach(size, brush);
        const trail = new FoamTrail(r);
        const path = scrubPath(size, brush);
        // Walk the scrub path in 10-unit steps, as a finger does.
        for (let i = 1; i < path.length; i++) {
          const [a, b] = [path[i - 1], path[i]];
          const steps = Math.max(1, Math.ceil(Math.hypot(b.x - a.x, b.y - a.y) / 10));
          for (let k = 0; k <= steps; k++)
            trail.lay(a.x + ((b.x - a.x) * k) / steps, a.y + ((b.y - a.y) * k) / steps);
        }
        expect(trail.puffs.length).toBeGreaterThan(0);
        expect(trail.puffs.length).toBeLessThanOrEqual(FOAM_MAX);
        for (const p of trail.puffs) {
          expect(Math.abs(p.x)).toBeLessThanOrEqual(MUD_W / 2 + r);
          expect(Math.abs(p.y)).toBeLessThanOrEqual(MUD_H / 2 + r);
          for (const q of trail.puffs)
            if (p !== q) expect(Math.hypot(p.x - q.x, p.y - q.y)).toBeGreaterThanOrEqual(FOAM_GAP * r);
        }
      }
    // A finger rubbing on one spot lays one puff, not a pile.
    const still = new FoamTrail(30);
    for (let i = 0; i < 50; i++) still.lay(1, 1);
    expect(still.puffs.length).toBe(1);
    // However long she scrubs, a splotch never carries more than the cap.
    const busy = new FoamTrail(1);
    for (let x = -200; x < 200; x += 3) for (let y = -200; y < 200; y += 3) busy.lay(x, y);
    expect(busy.puffs.length).toBe(FOAM_MAX);
  });

  it('puts the second toy on the rim where a tap on it never lands on the duck or on any mud (slice 3)', () => {
    const overlap = (a: { x: number; y: number; r: number }, b: { x: number; y: number; r: number }) =>
      Math.hypot(a.x - b.x, a.y - b.y) < a.r + b.r;
    for (const hit of [TOY_HIT, DUCK_HIT]) expect(hit.r * 2).toBeGreaterThanOrEqual(100);
    expect(overlap(TOY_HIT, DUCK_HIT)).toBe(false);
    // Every splotch's scrub box, in stage units from the middle of the tub's top edge, on every species and level.
    for (const species of SPECIES_IDS)
      for (const plan of PLANS) {
        const star = STAR[species];
        const spots = spotsFor(species, plan);
        if (!spots.length) continue;
        const rise = Math.max(...spots.map((m) => m.y)) * star.scale - TUMMY_Y;
        const brush = brushOn(star.scale, plan.brush ?? 1);
        for (const m of spots) {
          const half = {
            x: (MUD_W / 2) * m.size + SCRUB_R * brush,
            y: (MUD_H / 2) * m.size + SCRUB_R * brush,
          };
          const c = { x: m.x * star.scale, y: -4 - rise + m.y * star.scale };
          const [hx, hy] = [half.x * star.scale, half.y * star.scale];
          // Nearest point of the box to the toy's centre.
          const nx = Math.max(c.x - hx, Math.min(TOY_HIT.x, c.x + hx));
          const ny = Math.max(c.y - hy, Math.min(TOY_HIT.y, c.y + hy));
          expect(Math.hypot(nx - TOY_HIT.x, ny - TOY_HIT.y), `${species} ${m.part}`).toBeGreaterThan(
            TOY_HIT.r,
          );
        }
      }
  });

  it('has a spoken line that names every bath toy', () => {
    const lines = SCRIPT['bath.toy'];
    expect(lines.length).toBeGreaterThan(0);
    for (const line of lines) expect(line).toContain('{toy}');
    expect(new Set(TOYS).size).toBe(TOYS.length);
  });

  it('gives every room a mess and an opening word that fits both opening lines', () => {
    for (const room of ROOMS) {
      const { messy } = ROOM_MESS[room];
      expect(messy.length, room).toBeGreaterThan(0);
      for (const id of ['bath.free', 'bath.pat'] as const)
        for (const line of SCRIPT[id]) {
          expect(line).toContain('{messy}');
          expect(line.replace('{pet}', 'Pip').replace('{messy}', messy)).toMatch(/^Pip is [a-z ]+! /);
        }
    }
    // Only the art room leaves its mess to the pet's colour.
    expect(ROOMS.filter((r) => ROOM_MESS[r].mess === null)).toEqual(['art']);
  });

  it('keeps every shade of every mess readable on every pet colour (the contrast rule)', () => {
    for (const room of ROOMS) {
      const fixed = ROOM_MESS[room].mess;
      for (const color of PET_COLORS)
        if (fixed) expect(messReadsOn(fixed, color), `${room} on ${color}`).toBe(true);
        else expect(paintsFor(color).length, `paints for ${color}`).toBeGreaterThanOrEqual(3);
    }
    // The rule bites: paint of the pet's own colour, and yellow paint on an orange pet, would not read.
    expect(readsOn(PAINTS.red, 'red')).toBe(false);
    expect(colorDistance(PAINTS.yellow, swatch.orange.fill)).toBeLessThan(READS_AT);
    expect(paintsFor('orange')).not.toContain('yellow');
    for (const color of PET_COLORS) {
      expect(paintsFor(color)).not.toContain(color);
      for (const paint of paintsFor(color)) expect(messReadsOn(paintMess(paint), color)).toBe(true);
    }
  });

  it("draws the room (and the paint) from the round's seed, every room and paint reachable", () => {
    for (const color of PET_COLORS) {
      const rooms = new Set<string>();
      const paints = new Set<number>();
      for (let seed = 1; seed <= 300; seed++) {
        const a = pickRoom(new Rng(seed), color);
        // The same seed draws the same room and mess.
        expect(pickRoom(new Rng(seed), color)).toEqual(a);
        rooms.add(a.room);
        if (a.room === 'art') {
          paints.add(a.mess.fill);
          expect(PAINT_COLORS.filter((p) => PAINTS[p] === a.mess.fill)[0]).not.toBe(color);
        } else expect(a.mess).toEqual(ROOM_MESS[a.room].mess);
        expect(a.messy).toBe(ROOM_MESS[a.room].messy);
      }
      expect(rooms.size, color).toBe(ROOMS.length);
      expect(paints.size, color).toBe(paintsFor(color).length);
    }
  });

  describe('friends in the tub (slice 5)', () => {
    it('a friend bathes only on naming levels from level 3, about a quarter of rounds, and every friend is reachable', () => {
      for (let level = 1; level <= PLANS.length; level++) {
        const seen = new Set<string>();
        let friends = 0;
        const n = 2000;
        for (let seed = 1; seed <= n; seed++) {
          const f = pickBather(level, new Rng(seed));
          if (f) {
            friends++;
            seen.add(f);
          }
        }
        if (level < FRIEND_FROM || planFor(level).mode !== 'parts' || planFor(level).show)
          expect(friends, `level ${level}`).toBe(0);
        else {
          expect(friends / n, `level ${level}`).toBeGreaterThan(0.18);
          expect(friends / n, `level ${level}`).toBeLessThan(0.32);
          expect(seen.size, `level ${level}`).toBe(FRIENDS.length);
        }
      }
    });

    // The drawn shapes in src/art/critter.ts, in Critter units, for the right side (mirrored for the left).
    type Pt = { x: number; y: number };
    const inEllipse = (p: Pt, cx: number, cy: number, rx: number, ry: number, rot = 0) => {
      const dx = p.x - cx;
      const dy = p.y - cy;
      const u = dx * Math.cos(rot) + dy * Math.sin(rot);
      const v = -dx * Math.sin(rot) + dy * Math.cos(rot);
      return (u / rx) ** 2 + (v / ry) ** 2 <= 1;
    };
    const inPolygon = (p: Pt, poly: number[]) => {
      let inside = false;
      for (let i = 0, j = poly.length - 2; i < poly.length; j = i, i += 2) {
        const [xi, yi, xj, yj] = [poly[i], poly[i + 1], poly[j], poly[j + 1]];
        if (yi > p.y !== yj > p.y && p.x < ((xj - xi) * (p.y - yi)) / (yj - yi) + xi) inside = !inside;
      }
      return inside;
    };
    /** The body's half-width at height y (bodyPath: its upper curve, then its lower one), sampled. */
    const halfWidth = (y: number) => {
      const bez = (a: number, b: number, c: number, d: number, t: number) =>
        (1 - t) ** 3 * a + 3 * (1 - t) ** 2 * t * b + 3 * (1 - t) * t * t * c + t ** 3 * d;
      let best = { dy: Infinity, x: 0 };
      for (let i = 0; i <= 400; i++) {
        const t = i / 400;
        for (const [x, yy] of [
          [bez(0, 100, 130, 130, t), bez(-250, -250, -160, -100, t)],
          [bez(130, 130, 80, 0, t), bez(-100, -30, 0, 0, t)],
        ])
          if (Math.abs(yy - y) < best.dy) best = { dy: Math.abs(yy - y), x };
      }
      return best.x;
    };
    const onBody = (p: Pt) => p.y > -250 && p.y < 0 && Math.abs(p.x) < halfWidth(p.y);
    /** Whether a splotch at `p` (right side) lies on `part` as `spec` draws it, and is seen there (not behind the body). */
    const drawnAt = (spec: CritterSpec, part: Part, word: string, p: Pt): boolean => {
      const r = { x: Math.abs(p.x), y: p.y };
      const eyeY = spec.snout === 'muzzle' ? -150 : -142;
      const mouthY = spec.snout === 'pig' ? -70 : spec.snout === 'muzzle' ? -22 : -88;
      switch (word) {
        case 'ears':
          if (onBody(r)) return false;
          if (spec.ears === 'pointy') return inPolygon(r, [30, -236, 88, -292, 112, -196]);
          if (spec.ears === 'round') return inEllipse(r, 72, -222, 34, 34);
          if (spec.ears === 'floppy') return inEllipse(r, 112, -190, 42, 19, 0.38);
          if (spec.ears === 'long') return inEllipse(r, 46, -292, 23, 64, 0.14);
          return false;
        case 'wings':
          return (
            !!spec.wings &&
            !onBody(r) &&
            inPolygon(r, [112, -104, 140, -100, 144, -88, 142, -70, 128, -58, 98, -64])
          );
        case 'cheeks':
          return spec.snout !== 'muzzle' && spec.snout !== 'bill' && inEllipse(r, 74, -98, 16, 10);
        case 'whiskers':
          return !!spec.whiskers && inEllipse(r, 74, -98, 16, 10);
        case 'snout':
          return spec.snout === 'pig' && inEllipse(r, 0, -100, 30, 21);
        case 'bill':
          return (
            spec.snout === 'bill' && inPolygon(r, [-46, -100, 0, -112, 46, -100, 40, -76, 0, -68, -40, -76])
          );
        case 'nose':
          if (spec.snout === 'nose') return inEllipse(r, 0, -106, 12, 9);
          if (spec.snout === 'muzzle') return inEllipse(r, 0, -68, 72, 46);
          return false;
        case 'head':
          return onBody(r) && r.y < eyeY - 40 && r.x < 52 && !(spec.tuft && r.y < -234);
        case 'tummy':
          return onBody(r) && r.y > mouthY && r.y < -10 && r.x < 40 && part === 'tummy';
        default:
          return false;
      }
    };

    it("each friend's splotches lie on the part they name, in its Critter drawing, and are seen there", () => {
      for (const friend of FRIENDS) {
        const spec = CRITTERS[friend] as CritterSpec;
        for (const part of FRIEND[friend].parts) {
          const pts = friendPoints(friend, part);
          const word = phraseOf(part, FRIEND[friend].words).word;
          for (const p of pts) expect(drawnAt(spec, part, word, p), `${friend} ${part} (${word})`).toBe(true);
          // Pairs come in twos, one each side; singles sit on the middle line.
          if (PHRASES[part].plural)
            expect(pts.map((p) => Math.sign(p.x)).sort(), `${friend} ${part}`).toEqual([-1, 1]);
          else expect(pts, `${friend} ${part}`).toEqual([{ x: 0, y: pts[0].y }]);
        }
      }
      // The pig's points still sit where slice 5 put them.
      expect(friendPoints('pig', 'nose')).toEqual([{ x: 0, y: -100 }]);
      // The cow's splotches keep off its dark spots, where the mud would not show.
      const spots: [number, number, number, number][] = [
        [-86, -172, 44, 32],
        [112, -65, 36, 50],
        [62, -214, 20, 14],
      ];
      for (const part of FRIEND.cow.parts)
        for (const p of friendPoints('cow', part))
          for (const [cx, cy, rx, ry] of spots)
            expect(inEllipse(p, cx, cy, rx, ry), `cow ${part}`).toBe(false);
      // The shapes bite: a cheek on the cow's muzzle, an ear on the duck and a whisker on the dog are not drawn.
      expect(drawnAt(CRITTERS.cow as CritterSpec, 'cheeks', 'cheeks', { x: 74, y: -98 })).toBe(false);
      expect(drawnAt(CRITTERS.duck as CritterSpec, 'ears', 'ears', { x: 136, y: -84 })).toBe(false);
      expect(drawnAt(CRITTERS.dog as CritterSpec, 'cheeks', 'whiskers', { x: 74, y: -98 })).toBe(false);
      // A floppy ear's inner end is under the body: only its flap outside counts.
      expect(drawnAt(CRITTERS.dog as CritterSpec, 'ears', 'ears', { x: 90, y: -190 })).toBe(false);
    });

    it('no word is false for its kind: each friend is asked only for parts it has, in its own words', () => {
      expect(phraseOf('nose', FRIEND.pig.words).word).toBe('snout');
      expect(askedPhrase(['nose', 'ears'], FRIEND.pig.words)).toBe('my snout and my ears');
      expect(askedPhrase(['ears', 'nose'], FRIEND.duck.words)).toBe('my wings and my bill');
      expect(cleanPhrase(['cheeks'], FRIEND.cat.words)).toBe('whiskers');
      expect(askedPhrase(['nose'])).toBe('my nose');
      // Every own word names something its drawing has.
      const has: Record<string, (s: CritterSpec) => boolean> = {
        snout: (s) => s.snout === 'pig',
        bill: (s) => s.snout === 'bill',
        wings: (s) => !!s.wings,
        whiskers: (s) => !!s.whiskers,
      };
      for (const friend of FRIENDS) {
        const spec = CRITTERS[friend] as CritterSpec;
        for (const [part, w] of Object.entries(FRIEND[friend].words)) {
          expect(has[w.word]?.(spec), `${friend} ${part}: ${w.word}`).toBe(true);
          expect(FRIEND[friend].parts, friend).toContain(part);
        }
        const parts = FRIEND[friend].parts;
        if (parts.includes('ears') && !FRIEND[friend].words.ears)
          expect(spec.ears ?? 'none', friend).not.toBe('none');
        if (parts.includes('nose')) expect(spec.snout ?? 'none', friend).not.toBe('none');
        if (parts.includes('cheeks')) expect(['muzzle', 'bill'], friend).not.toContain(spec.snout);
        expect(FRIEND[friend].color, friend).toBe(spec.color);
      }
    });

    it("on every friend, every level still names at least two parts and no two splotches sit in each other's reach", () => {
      for (const friend of FRIENDS) {
        const spec = FRIEND[friend];
        for (const level of PLANS) {
          if (level.mode !== 'parts') continue;
          const plan = planOn(level, spec.parts);
          expect(plan.parts.length, friend).toBeGreaterThanOrEqual(2);
          const spots = spotsOn(plan.parts, (q) => friendPoints(friend, q), spec);
          expect(crowded(spots, brushOn(spec.scale)), friend).toEqual([]);
          // The forgiveness rule holds: a touch on a splotch's centre is wrong for every other part asked.
          for (const a of spots)
            for (const b of spots)
              if (a.part !== b.part) expect(wrongTouches([a.part], [b.part], false)).toEqual([b.part]);
        }
      }
    });

    it("every friend's mess reads on its colour: the brown dog and bear skip the mud and the damp sand", () => {
      for (const friend of FRIENDS) {
        const color = FRIEND[friend].color;
        const rooms = roomsFor(color);
        for (const room of rooms) {
          const fixed = ROOM_MESS[room].mess;
          if (fixed) expect(messReadsOn(fixed, color), `${room} on ${friend}`).toBe(true);
          else expect(paintsFor(color).length, `paints for ${friend}`).toBeGreaterThanOrEqual(3);
        }
        const seen = new Set<string>();
        for (let seed = 1; seed <= 300; seed++) {
          const a = pickRoom(new Rng(seed), color);
          expect(rooms, friend).toContain(a.room);
          if (a.room === 'art') expect(messReadsOn(a.mess, color), friend).toBe(true);
          seen.add(a.room);
        }
        expect(seen.size, friend).toBe(rooms.length);
      }
      expect(roomsFor('brown')).toEqual(['garden', 'art', 'kitchen']);
      // Every pet colour keeps every room, so a pet's rounds draw exactly as before.
      for (const color of PET_COLORS) expect(roomsFor(color)).toEqual(ROOMS);
    });

    it('the browser hook puts the named friend in the tub on naming levels only', () => {
      for (const friend of FRIENDS)
        for (let level = 1; level <= PLANS.length; level++)
          expect(pickBather(level, new Rng(level), friend)).toBe(
            level >= FRIEND_FROM && planFor(level).mode === 'parts' && !planFor(level).show ? friend : null,
          );
    });

    it('the opening line names the friend and its mess', () => {
      expect(SCRIPT['bath.friend']?.every((l) => l.includes('{friend}') && l.includes('{messy}'))).toBe(true);
    });
  });
  describe('What do we hear with? (level 11)', () => {
    const plan = planFor(11);
    const parts = Object.keys(CLUES) as (keyof typeof CLUES)[];

    it('asks every part by what it is for, one at a time, and counts misses', () => {
      expect(plan.clues).toBe(true);
      expect(plan.mode).toBe('parts');
      expect(plan.pairs).toBeFalsy();
      expect(plan.show).toBeFalsy();
      expect(countsMisses(plan)).toBe(true);
      expect(PLANS.filter((p) => p.clues)).toEqual([plan]);
      expect([...plan.parts].sort()).toEqual([...parts].sort());
    });

    it("no clue or job says the part's own word, and no two parts share a clue", () => {
      for (const part of parts) {
        const word = new RegExp(`\\b${PHRASES[part].word}\\b`, 'i');
        expect(CLUES[part].clue, part).not.toMatch(word);
        expect(CLUES[part].job, part).not.toMatch(word);
      }
      expect(new Set(parts.map((p) => CLUES[p].clue)).size).toBe(parts.length);
    });

    it('a round never repeats a clue, on any bather', () => {
      const bathers = [...SPECIES_IDS.map((sp) => STAR[sp].parts), ...FRIENDS.map((f) => FRIEND[f].parts)];
      for (const own of bathers) {
        const on = planOn(plan, own);
        expect(on.parts.length).toBeGreaterThan(0);
        const clues = on.parts.map((p) => CLUES[p].clue);
        expect(new Set(clues).size).toBe(clues.length);
      }
    });

    it('sits between levels 6 and 7 for pre-K, which still reaches 8', () => {
      expect(LEVELS.prek?.order).toEqual([5, 6, 11, 7, 8, 12, 13, 14]);
    });

    it("its lines carry the clue and the touched part's job", () => {
      expect(SCRIPT['bath.clue'].every((l: string) => l.includes('{clue}'))).toBe(true);
      for (const key of ['bath.clueno', 'bath.cluenos'])
        expect(
          SCRIPT[key as 'bath.clueno'].every(
            (l: string) => l.includes('{touched}') && l.includes('{job}') && l.includes('{clue}'),
          ),
        ).toBe(true);
    });
  });
  describe('The picture card (level 12)', () => {
    const plan = planFor(12);
    const bathers = [
      ...SPECIES_IDS.map((sp) => ({ who: sp, parts: STAR[sp].parts })),
      ...FRIENDS.map((f) => ({ who: f, parts: FRIEND[f].parts })),
    ];
    const round = (own: readonly Part[], seed: number) => {
      const on = planOn(plan, own);
      return dealCard({ ...on, parts: new Rng(seed).shuffle([...on.parts]) });
    };

    it('is one ordered question of the whole card, counting misses', () => {
      expect(plan.card && plan.ordered && plan.shuffle).toBe(true);
      expect(plan.pairs || plan.clues || plan.show).toBeFalsy();
      expect(countsMisses(plan)).toBe(true);
      expect(PLANS.filter((p) => p.card)).toEqual([plan]);
    });

    it('the card is distinct parts, in plan order, as many as the bather allows up to three', () => {
      for (const { who, parts } of bathers)
        for (let seed = 1; seed <= 60; seed++) {
          const r = round(parts, seed);
          expect(r.parts.length, who).toBe(Math.min(CARD_STEPS, parts.length));
          expect(new Set(r.parts).size).toBe(r.parts.length);
          // The card is the round's one question, in the card's order: the asked parts are the card.
          expect(askedParts(r, 0)).toEqual(r.parts);
          let clean = new Set<Part>();
          for (const step of r.parts) {
            expect(allowedParts(r, 0, (p) => clean.has(p))).toEqual([step]);
            expect(nextToScrub(r, 0, (p) => clean.has(p))).toBe(step);
            clean = new Set([...clean, step]);
          }
        }
    });

    it('every card part has a point on every bather, so each ring sits on its part', () => {
      for (const { who, parts } of bathers)
        for (const part of round(parts, 7).parts) {
          if (FRIENDS.includes(who as Friend))
            expect(friendPoints(who as Friend, part).length, who).toBeGreaterThan(0);
          else expect(STAR[who as keyof typeof STAR].parts, who).toContain(part);
        }
    });

    it('a later step reached first names the step to wash now and the next one', () => {
      const r = { ...plan, parts: ['ears', 'nose', 'tummy'] as Part[] };
      const none = () => false;
      expect(tooSoon(r, 0, none, 'nose')).toEqual(['ears', 'nose']);
      expect(tooSoon(r, 0, none, 'tummy')).toEqual(['ears', 'nose']);
      expect(tooSoon(r, 0, none, 'ears')).toBeNull();
      expect(tooSoon(r, 0, (p) => p === 'ears', 'tummy')).toEqual(['nose', 'tummy']);
      expect(tooSoon(r, 0, none, 'head')).toBeNull();
      // Level 8 keeps its rule: the "then" part first.
      const pair = { ...planFor(8), parts: ['tummy', 'ears', 'head', 'nose'] as Part[] };
      expect(tooSoon(pair, 0, none, 'ears')).toEqual(['tummy', 'ears']);
      expect(tooSoon(pair, 0, none, 'head')).toBeNull();
    });

    it('its line says all three steps', () => {
      expect(
        SCRIPT['bath.three'].every((l: string) => ['{a}', '{b}', '{c}'].every((v) => l.includes(v))),
      ).toBe(true);
    });
  });

  describe('Soap, scrub, rinse (level 13)', () => {
    const plan = planFor(13);
    const states: JobState[] = [...JOBS, 'done'];

    it('is the routine level, after the picture card in pre-K, and no friend bathes there', () => {
      expect(plan.routine).toBe(true);
      expect(PLANS.filter((p) => p.routine)).toEqual([plan]);
      expect(LEVELS.prek?.order?.indexOf(13)).toBe((LEVELS.prek?.order?.indexOf(12) ?? -2) + 1);
      const rng = new Rng(3);
      for (let i = 0; i < 200; i++) expect(pickBather(13, rng)).toBeNull();
    });

    it('always has exactly one next job until the rinse, and none after it', () => {
      for (const now of JOBS) expect(nextJobs(now), now).toEqual([now]);
      expect(nextJobs('done')).toEqual([]);
    });

    it('a job out of order changes nothing but the voice: the state stays, a later job is a miss', () => {
      for (const now of states)
        for (const job of JOBS) {
          if (job === now) continue;
          for (const mudLeft of [true, false]) {
            const r = act(now, job, mudLeft);
            expect(r.next, `${now} ${job}`).toBe(now);
            expect(r.ok).toBe(false);
            expect(r.miss, `${now} ${job}`).toBe(now !== 'done' && JOBS.indexOf(job) > JOBS.indexOf(now));
            expect(r.remind).toBe(now === 'done' ? null : now);
          }
        }
      // Scrubbing before the soap and the shower before the scrub are the two mistakes the round names.
      expect(act('soap', 'scrub').miss).toBe(true);
      expect(act('scrub', 'rinse').miss).toBe(true);
      expect(act('soap', 'rinse').miss).toBe(true);
      // More soap, or rubbing a clean pet, is never wrong.
      expect(act('scrub', 'soap').miss).toBe(false);
      expect(act('rinse', 'scrub', false).miss).toBe(false);
    });

    it('scrubbing finishes only once no mud is left, and the round ends only after the rinse', () => {
      expect(act('soap', 'soap').next).toBe('scrub');
      expect(act('scrub', 'scrub', true).next).toBe('scrub');
      expect(act('scrub', 'scrub', false).next).toBe('rinse');
      expect(act('rinse', 'rinse').next).toBe('done');
      // Any run of jobs reaches done only by a rinse, and only after the soap and the scrub.
      const rng = new Rng(11);
      for (let run = 0; run < 500; run++) {
        let now: JobState = 'soap';
        let mud = 3;
        const done: string[] = [];
        for (let step = 0; step < 30 && now !== 'done'; step++) {
          const job = rng.pick(JOBS);
          const was: JobState = now;
          if (job === 'scrub' && now === 'scrub') mud = Math.max(0, mud - 1);
          now = act(now, job, mud > 0).next;
          if (now !== was) done.push(job);
          if (now === 'done') expect(job).toBe('rinse');
        }
        // Each change of job is the one that was due: the soap, the last scrub, the rinse.
        expect(done).toEqual(['soap', 'scrub', 'rinse'].slice(0, done.length));
      }
    });

    it('two misses on one job count its one hint', () => {
      const help = new QuestionHelp();
      help.ask();
      expect(help.miss()).toBe(false);
      expect(help.miss()).toBe(true);
      expect(help.miss()).toBe(false);
      // The next job is a fresh question.
      help.ask();
      expect(help.miss()).toBe(false);
      expect(help.miss()).toBe(true);
    });

    it('puts the soap where the toy sits and the shower over the tub, both big, on screen, off the duck and every splotch', () => {
      expect(SOAP_HIT).toEqual(TOY_HIT);
      const overlap = (a: { x: number; y: number; r: number }, b: { x: number; y: number; r: number }) =>
        Math.hypot(a.x - b.x, a.y - b.y) < a.r + b.r;
      for (const hit of [SOAP_HIT, SHOWER_HIT]) {
        expect(hit.r * 2).toBeGreaterThanOrEqual(100);
        expect(overlap(hit, DUCK_HIT)).toBe(false);
      }
      // On the sideways 1024 x 768 area and the upright 768 x 1024 one the shower's circle stays on screen.
      for (const [w, h] of [
        [1024, 768],
        [768, 1024],
      ]) {
        expect(tubTopFor(h) + SHOWER_HIT.y - SHOWER_HIT.r, `${w}x${h}`).toBeGreaterThanOrEqual(0);
        expect(w / 2 + SHOWER_HIT.x + SHOWER_HIT.r, `${w}x${h}`).toBeLessThanOrEqual(w);
      }
      for (const species of SPECIES_IDS) {
        const star = STAR[species];
        const spots = spotsFor(species, plan);
        expect(spots.length, species).toBeGreaterThan(0);
        const rise = Math.max(...spots.map((m) => m.y)) * star.scale - TUMMY_Y;
        const brush = brushOn(star.scale, plan.brush ?? 1);
        for (const m of spots) {
          const hx = ((MUD_W / 2) * m.size + SCRUB_R * brush) * star.scale;
          const hy = ((MUD_H / 2) * m.size + SCRUB_R * brush) * star.scale;
          const c = { x: m.x * star.scale, y: -4 - rise + m.y * star.scale };
          for (const hit of [SOAP_HIT, SHOWER_HIT]) {
            const nx = Math.max(c.x - hx, Math.min(hit.x, c.x + hx));
            const ny = Math.max(c.y - hy, Math.min(hit.y, c.y + hy));
            expect(Math.hypot(nx - hit.x, ny - hit.y), `${species} ${m.part}`).toBeGreaterThan(hit.r);
          }
        }
      }
    });

    it('has a line for each job and each job out of order', () => {
      for (const id of ['bath.soap', 'bath.scrub', 'bath.rinse', 'bath.soapfirst', 'bath.scrubfirst'])
        expect(SCRIPT[id as keyof typeof SCRIPT]?.length, id).toBeGreaterThan(0);
      expect(SCRIPT['bath.soap'].every((l: string) => l.includes('{messy}'))).toBe(true);
    });
  });

  describe('Top to bottom (level 14)', () => {
    const plan = planFor(14);
    /** Every order of a list, for exhaustive checks on four parts (24 orders). */
    const orders = <T>(xs: readonly T[]): T[][] =>
      xs.length <= 1
        ? [[...xs]]
        : xs.flatMap((x, i) => orders([...xs.slice(0, i), ...xs.slice(i + 1)]).map((o) => [x, ...o]));
    /** Pairs washed bottom-up in `order`: an earlier part clearly below a later one. */
    const bottomUp = (order: readonly Part[], h: Partial<Record<Part, number>>) =>
      order.reduce((n, p, i) => n + order.slice(0, i).filter((q) => below(q, p, h)).length, 0);

    it('is the drip level, last in pre-K, and no friend bathes there', () => {
      expect(plan.drips).toBe(true);
      expect(plan.mode).toBe('free');
      expect(PLANS.filter((p) => p.drips)).toEqual([plan]);
      expect(LEVELS.prek?.order?.at(-1)).toBe(14);
      expect(LEVELS.prek?.max).toBe(14);
      const rng = new Rng(4);
      for (let i = 0; i < 200; i++) expect(pickBather(14, rng)).toBeNull();
    });

    it('asks the sprout for four parts at clearly different heights, the others for two', () => {
      for (const species of SPECIES_IDS) {
        const h = partHeights(spotsFor(species, plan));
        const order = topFirst(planOn(plan, STAR[species].parts).parts, h);
        expect(order.length, species).toBe(species === 'sprout' ? 4 : 2);
        // Each part is clearly below the one above it, so the top-down order is the only one with no drips.
        for (let i = 1; i < order.length; i++)
          expect(below(order[i], order[i - 1], h), `${species} ${order}`).toBe(true);
      }
    });

    it('on every bather, every order ends; the drips are the pairs washed bottom-up; top to bottom makes none', () => {
      for (const species of SPECIES_IDS) {
        const h = partHeights(spotsFor(species, plan));
        const top = topFirst(planOn(plan, STAR[species].parts).parts, h);
        expect(dripsFor(top, h), species).toBe(0);
        expect(dripsFor([...top].reverse(), h), species).toBe((top.length * (top.length - 1)) / 2);
        for (const order of orders(top))
          expect(dripsFor(order, h), `${species} ${order}`).toBe(bottomUp(order, h));
      }
    });

    it('lands a drip only on washed parts clearly below the washed one, never on itself or a level neighbour', () => {
      const h: Partial<Record<Part, number>> = {
        ears: -240,
        head: -200,
        cheeks: -100,
        nose: -100 + LEVEL_WITHIN,
        tummy: -40,
      };
      const parts: Part[] = ['ears', 'head', 'cheeks', 'nose', 'tummy'];
      expect(dripsOnto('head', parts, () => true, h)).toEqual(['cheeks', 'nose', 'tummy']);
      expect(dripsOnto('head', parts, (p) => p === 'tummy', h)).toEqual(['tummy']);
      // Cheeks and nose are side by side: neither drips onto the other.
      expect(dripsOnto('cheeks', parts, () => true, h)).toEqual(['tummy']);
      expect(dripsOnto('nose', parts, () => true, h)).toEqual(['tummy']);
      expect(dripsOnto('tummy', parts, () => true, h)).toEqual([]);
    });

    it('a drip is one stroke of the brush on every species', () => {
      for (const species of SPECIES_IDS) {
        const brush = brushOn(STAR[species].scale, plan.brush ?? 1);
        expect(scrubPath(dripSize(brush), brush).length, species).toBe(2);
        // The same small drop on screen whatever the species' scale.
        expect(dripSize(brush) * STAR[species].scale).toBeCloseTo(dripSize(1) * 1.2, 5);
      }
    });

    it('gives every drip a part can take its own spot', () => {
      // A part takes at most one drip from each part above it.
      expect(DRIP_SPOTS.length).toBeGreaterThanOrEqual(STAR.sprout.parts.length - 1);
      for (let i = 0; i < DRIP_SPOTS.length; i++)
        for (let j = i + 1; j < DRIP_SPOTS.length; j++)
          expect(
            Math.hypot(DRIP_SPOTS[i].x - DRIP_SPOTS[j].x, DRIP_SPOTS[i].y - DRIP_SPOTS[j].y),
          ).toBeGreaterThan(dripSize(1) * MUD_W * 0.25);
    });

    it('takes two drips for the hint, so a slip on a two-part bather never counts one', () => {
      expect(DRIPS_FOR_HINT).toBe(2);
    });

    it('says a drip can fall, and what to do when one does', () => {
      expect(SCRIPT['bath.drips'].every((l: string) => l.includes('{messy}') && l.includes('drip'))).toBe(
        true,
      );
      expect(SCRIPT['bath.drip'].every((l: string) => l.includes('top'))).toBe(true);
    });
  });
});
