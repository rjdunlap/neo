import { Container, Graphics } from 'pixi.js';
import { Critter, CRITTERS } from '../../art/critter';
import { RAINBOW, swatch } from '../../art/palette';
import { musicNote } from '../../art/shapes';
import { silenced, STYLES } from '../../audio/music';
import { Rng } from '../../engine/random';
import { rangeFor } from '../../progress/difficulty';
import type { GameModule } from '../types';
import { LEVELS, ANIMALS, planFor } from './logic';
import { lazyCreate } from '../lazy';
import { BARN_RED, BARN_DARK, line } from './common';

class BarnIcon extends Container {
  private readonly note = new Graphics();
  private readonly critter: Critter;
  private clock = 0;

  constructor() {
    super();
    const barn = new Graphics()
      .poly([-100, -120, 0, -190, 100, -120])
      .fill(BARN_DARK)
      .stroke(line(0x7a2422))
      .roundRect(-92, -126, 184, 126, 6)
      .fill(BARN_RED)
      .stroke(line(BARN_DARK))
      .roundRect(-34, -86, 68, 86, 6)
      .fill(0x6b2b2a)
      .stroke(line(0xffffff, 5));
    this.critter = new Critter(CRITTERS.cow);
    this.critter.scale.set(0.3);
    this.critter.position.set(-96, 40);
    musicNote(this.note, 40, swatch.purple.line);
    this.note.position.set(64, -150);
    this.addChild(barn, this.critter, this.note);
  }

  update(dt: number) {
    this.clock += dt;
    this.critter.update(dt);
    if (Math.sin(this.clock * 1.3) > 0.97) this.critter.hop(0.4);
    this.note.y = -150 - Math.abs(Math.sin(this.clock * 2)) * 18;
    this.note.rotation = Math.sin(this.clock * 2) * 0.2;
  }
}

function sticker(seed: number): Container {
  const rng = new Rng(seed);
  const c = new Container();
  const barn = new Graphics()
    .poly([-110, -110, 0, -190, 110, -110])
    .fill(BARN_DARK)
    .stroke(line(0x7a2422))
    .roundRect(-100, -116, 200, 116, 6)
    .fill(BARN_RED)
    .stroke(line(BARN_DARK))
    .roundRect(-36, -80, 72, 80, 6)
    .fill(0x6b2b2a)
    .stroke(line(0xffffff, 5));
  const who = new Critter(CRITTERS[rng.pick([...ANIMALS])]);
  who.alive = false;
  who.scale.set(0.42);
  who.position.set(rng.pick([-1, 1]) * 104, 24);
  const note = musicNote(new Graphics(), 54, swatch[rng.pick(RAINBOW)].line);
  note.position.set(-who.x * 0.6, -200);
  c.addChild(barn, who, note);
  return c;
}

export const singAlongBarn: GameModule = {
  id: 'sing-along-barn',
  name: 'Sing-Along Barn',
  titleLine: 'game.sing-along-barn',
  region: 'music-mountain',
  challenge: 'music',
  skills: ['song-order', 'animal-words', 'cause-effect', 'choice'],
  bands: ['lap', 'toddler', 'preschool', 'prek'],
  upright: true,
  levels: (band) => rangeFor(LEVELS, band),
  describeLevel: (level) => {
    const p = planFor(level);
    const friends = p.verses === 1 ? '1 friend' : `${p.verses} friends`;
    if (p.rhyme)
      return `Rain, Rain, Go Away, Twinkle, Twinkle, Little Star or Ring Around the Rosie; before a rhyming word, tap the picture that rhymes (${friends})`;
    if (p.gap)
      return `Hot Cross Buns, Rain, Rain, Go Away, The Itsy Bitsy Spider or Twinkle, Twinkle; the song stops before the last word of each verse and a tap sings it (${friends})`;
    if (p.full)
      return `Choose the whole Old MacDonald verse (with the moo-moo lines), Hot Cross Buns, Mary Had a Little Lamb, Au Clair de la Lune, Rain, Rain, Go Away, The Itsy Bitsy Spider (with "Down came the rain"), Bounce High, Bounce Low or Ring Around the Rosie, then choose who sings next after each verse (${friends})`;
    if (p.chooseTune)
      return `Choose Old MacDonald, Hot Cross Buns, Mary Had a Little Lamb, Au Clair de la Lune, Rain, Rain, Go Away, The Itsy Bitsy Spider, Bounce High, Bounce Low or Ring Around the Rosie, then choose who sings next after each verse (${friends})`;
    if (p.each)
      return `Old MacDonald, Hot Cross Buns, Mary Had a Little Lamb, Au Clair de la Lune, Rain, Rain, Go Away, The Itsy Bitsy Spider, Bounce High, Bounce Low or Ring Around the Rosie; after each verse, choose who sings next (${friends})`;
    return p.invite
      ? `Old MacDonald, Hot Cross Buns, Mary Had a Little Lamb, Au Clair de la Lune, Rain, Rain, Go Away, The Itsy Bitsy Spider, Bounce High, Bounce Low or Ring Around the Rosie; choose ${friends} to join the song`
      : `Old MacDonald, Hot Cross Buns, Mary Had a Little Lamb, Au Clair de la Lune, Rain, Rain, Go Away, The Itsy Bitsy Spider, Bounce High, Bounce Low or Ring Around the Rosie; tap to sing, ${friends} visit`;
  },
  music: silenced(STYLES.quiet),
  coplayHint:
    'Sing along while {name} taps the next note: one syllable for each tap, and each animal sounds on its verse. At the top level, sing the whole Old MacDonald verse, with the moo-moo lines. When the song stops before a word, wait for {name} to say it, then sing it together. When two pictures wait, say the end of the line slowly ("go away … we want to …") and let {name} choose.',
  coplayHintLap:
    'Sing along while {name} taps the next note: one syllable for each tap, and each animal sounds on its verse.',
  offScreen:
    'Sing Old MacDonald, Hot Cross Buns, Mary Had a Little Lamb, Au Clair de la Lune, Rain, Rain, Go Away, The Itsy Bitsy Spider, Bounce High, Bounce Low or Ring Around the Rosie with stuffed animals: bring out one for each verse and make its sound together.',
  hubIcon: () => new BarnIcon(),
  touchDemo: true,
  sticker,
  create: lazyCreate('sing-along-barn', () => import('./game')),
};
