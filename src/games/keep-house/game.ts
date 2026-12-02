// Keep House's lazy scene dispatch: each mode lives in its own file beside this one (codebase item 9).
import type { GameModule } from '../types';
import { BuildGame } from './build-game';
import { DoorsGame } from './doors-game';
import { briefFor } from './logic';
import { PlanGame } from './plan-game';
import { RuinGame } from './ruin-game';
import { WalkGame } from './walk-game';
import { YardGame } from './yard-game';

/** The game itself, loaded when a round opens (`lazyCreate` in `index.ts`). */
export const create: GameModule['create'] = (ctx) => {
  const brief = briefFor(ctx.level, ctx.band, ctx.rng);
  if (brief.id === 'doors') return new DoorsGame(ctx, brief);
  if (brief.id === 'workplaces') return new YardGame(ctx, brief);
  if (brief.id === 'walk') return new WalkGame(ctx, brief);
  if (brief.id === 'plan') return new PlanGame(ctx, brief);
  if (brief.id === 'ruin') return new RuinGame(ctx, brief);
  return new BuildGame(ctx, brief);
};
