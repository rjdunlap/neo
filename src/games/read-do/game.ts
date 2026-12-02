import type { GameModule } from '../types';
import { stepFor } from './logic';
import { MakeDo } from './make-game';
import { ReadDo } from './read-game';
import { SignDo } from './sign-game';

/** The game itself, loaded when a round opens (`lazyCreate` in `index.ts`). */
export const create: GameModule['create'] = (ctx) =>
  ctx.level >= 7 ? new MakeDo(ctx) : stepFor(ctx.level) ? new SignDo(ctx) : new ReadDo(ctx);
