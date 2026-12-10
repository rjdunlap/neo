/** What Drop's Journey says for each place, process and hint, keyed to its voice lines (`voice.ts`). */
import type { LineId } from '../../content/voice-script';
import type { Place, Process } from './logic';

/** Spoken names, for "{place}". */
export const SPOKEN: Record<Place, string> = {
  sea: 'sea',
  cloud: 'cloud',
  river: 'river',
  snow: 'snowy mountain top',
  ground: 'ground under the hill',
  tree: 'tree',
  leaves: 'leaves',
};
export const SHORT: Record<Process, LineId> = {
  evaporate: 'drop.evaporate',
  rain: 'drop.rain',
  rainsoak: 'drop.rainsoak',
  snowfall: 'drop.snowfall',
  melt: 'drop.melt',
  sublimate: 'drop.sublimate',
  flow: 'drop.flow',
  seep: 'drop.seep',
  uptake: 'drop.tree.uptake',
  transpire: 'drop.tree.transpire',
  catch: 'drop.leaves.catch',
  dryoff: 'drop.leaves.dryoff',
  drip: 'drop.leaves.drip',
};
export const LONG: Record<Process, LineId> = {
  evaporate: 'drop.evaporate.why',
  rain: 'drop.rain.why',
  rainsoak: 'drop.rainsoak.why',
  snowfall: 'drop.snowfall.why',
  melt: 'drop.melt.why',
  sublimate: 'drop.sublimate.why',
  flow: 'drop.flow.why',
  seep: 'drop.seep.why',
  uptake: 'drop.tree.uptake.why',
  transpire: 'drop.tree.transpire.why',
  catch: 'drop.leaves.catch.why',
  dryoff: 'drop.leaves.dryoff.why',
  drip: 'drop.leaves.drip.why',
};
export const HINT: Record<Process | 'stay', LineId> = {
  evaporate: 'drop.hint.up',
  sublimate: 'drop.hint.up',
  melt: 'drop.hint.melt',
  snowfall: 'drop.hint.cold',
  rain: 'drop.hint.down',
  rainsoak: 'drop.hint.down',
  flow: 'drop.hint.down',
  seep: 'drop.hint.down',
  uptake: 'drop.tree.hint.roots',
  transpire: 'drop.tree.hint.leaves',
  catch: 'drop.leaves.hint.catch',
  dryoff: 'drop.leaves.hint.dry',
  drip: 'drop.leaves.hint.drip',
  stay: 'drop.hint.stay',
};
export const stayLine = (p: Place): LineId =>
  p === 'leaves'
    ? 'drop.leaves.stay'
    : p === 'tree'
      ? 'drop.tree.stay'
      : p === 'cloud' || p === 'river'
        ? 'drop.stay.while'
        : 'drop.stay.long';
