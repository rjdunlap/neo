import type { GameModule } from '../types';
import { BouncyLaunch } from './base';
import { BetweenLaunch } from './between-game';
import { LineLaunch } from './line-game';
import { planFor } from './logic';
import { MeadowLaunch } from './meadow-game';
import { PlanetLaunch } from './planet-game';
import { SpringLaunch } from './spring-game';

/** The game itself, loaded when a round opens (`lazyCreate` in `index.ts`); levels 9–13 play in their own classes. */
export const create: GameModule['create'] = (ctx) => {
  if (ctx.couch?.course?.id === 'clouds') return new BouncyLaunch(ctx);
  switch (planFor(ctx.level).mode) {
    case 'between':
      return new BetweenLaunch(ctx);
    case 'line':
      return new LineLaunch(ctx);
    case 'spring':
      return new SpringLaunch(ctx);
    case 'planet':
      return new PlanetLaunch(ctx);
    case 'meadow':
      return new MeadowLaunch(ctx);
    default:
      return new BouncyLaunch(ctx);
  }
};
