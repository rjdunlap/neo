import type { GameModule } from '../types';
import { DuckPond } from './base';
import { DuckCompare } from './compare-game';
import { DuckEvery } from './every-game';
import { planFor } from './logic';

/** The game itself, loaded when a round opens (`lazyCreate` in `index.ts`); levels 16 and 18 play in their own classes. */
export const create: GameModule['create'] = (ctx) => {
  const { mode } = planFor(ctx.level);
  if (mode === 'every') return new DuckEvery(ctx);
  if (mode === 'compare') return new DuckCompare(ctx);
  return new DuckPond(ctx);
};
