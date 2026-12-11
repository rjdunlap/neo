// Writes src/games/fence-the-field/pools.json: Fence the Field's start positions for levels 1–7, one per symmetry
// class (docs/definitions/fence-the-field.md; levels 5–6 on the little field, fence-the-field-school.md; level 7,
// fence-the-field-count-the-runs.md, samples as level 2 does). Each try lays random rails on an empty field without completing a plot
// until the open-rail count is one the level allows, solves the result and keeps it when `fits` says it passes the
// level's test. Levels 2 and 3 start with no plot ready, which rails laid that freely almost never leave (68 of 35,542
// classes measured), so level 2's tries also never lay a plot's third rail, and level 3, whose every plot has exactly
// two rails open, is counted in full instead of sampled (2,604 positions in 342 classes). The first PER_POOL classes
// found for each level are written, as 24-bit numbers in the order found. Levels 5–6 play the little field (3 × 2, 17
// rails): every rail set in the level's open range is counted in full, under the field's four symmetries, and a seeded
// sample of PER_POOL passing classes is kept.
// Prints how many classes were tried, how many passed and how many are kept. Reproducible:
//   node scripts/fence-the-field-pool.mjs
import { writeFileSync } from 'node:fs';
import { Rng } from '../src/engine/random.ts';
import {
  FULL,
  PLANS,
  fieldFor,
  PLOTS,
  RAILS,
  RAIL_PLOTS,
  canonical,
  clearSolver,
  completes,
  countOpen,
  fits,
  plotOpen,
} from '../src/games/fence-the-field/logic.ts';

const PER_POOL = 60;
const TRIES = 40000;

/**
 * Random rails on an empty field, never completing a plot (`noneReady`: never laying a plot's third rail either), down
 * to `open` open rails; null when it gets stuck.
 */
function fenced(rng, open, noneReady) {
  let mask = 0;
  const allowed = (e) =>
    noneReady ? RAIL_PLOTS[e].every((p) => plotOpen(mask, p) > 2) : !completes(mask, e).length;
  while (countOpen(mask) > open) {
    const rails = [];
    for (let e = 0; e < RAILS; e++) if (!(mask & (1 << e)) && allowed(e)) rails.push(e);
    if (!rails.length) return null;
    mask |= 1 << rng.pick(rails);
  }
  return mask;
}

const pools = {};
// Level 8 (Play it out) starts on the empty field and has no pool.
for (const plan of PLANS.filter((p) => !p.whole)) {
  const rng = new Rng(2300 + plan.level);
  const classes = [];
  const seen = new Set();
  let passed = 0;
  const tryOne = (mask) => {
    const klass = canonical(mask);
    if (seen.has(klass)) return;
    seen.add(klass);
    if (seen.size % 500 === 0) clearSolver();
    if (!fits(plan.level, klass)) return;
    passed++;
    classes.push(klass);
  };
  if (plan.field === 'little') {
    const F = fieldFor(plan.level);
    const tryLittle = (mask) => {
      const klass = F.canonical(mask);
      if (seen.has(klass)) return;
      seen.add(klass);
      if (F.fits(plan.level, klass)) {
        passed++;
        classes.push(klass);
      }
    };
    for (let mask = 0; mask <= F.FULL; mask++) {
      const open = F.countOpen(mask);
      if (open >= plan.open[0] && open <= plan.open[1] && F.openPlots(mask) === F.PLOTS) tryLittle(mask);
    }
    rng.shuffle(classes);
  } else if (plan.level === 3) {
    for (let mask = 0; mask <= FULL; mask++)
      if ([...Array(PLOTS).keys()].every((p) => plotOpen(mask, p) === 2)) tryOne(mask);
    // Counted in full, so the kept ones are a seeded sample rather than the lowest numbers.
    rng.shuffle(classes);
  } else
    for (let t = 0; t < TRIES; t++) {
      const mask = fenced(rng, rng.int(plan.open[0], plan.open[1]), plan.level === 2 || plan.level === 7);
      if (mask !== null) tryOne(mask);
    }
  classes.length = Math.min(classes.length, PER_POOL);
  pools[plan.level] = classes;
  console.log(
    `level ${plan.level} ${plan.name}: ${seen.size} classes tried, ${passed} pass, ${classes.length} kept`,
  );
}
writeFileSync(
  new URL('../src/games/fence-the-field/pools.json', import.meta.url),
  `${JSON.stringify(pools)}\n`,
);
