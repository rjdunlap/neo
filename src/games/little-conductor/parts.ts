import { Container, Graphics, Rectangle } from 'pixi.js';
import { Critter, CRITTERS } from '../../art/critter';
import { ink, swatch, wood } from '../../art/palette';
import { onTap } from '../../engine/input';
import { label } from '../../ui/text';
import {
  BEATS,
  CELL_H,
  CELL_W,
  COMBO_IDS,
  comboOf,
  PAD,
  REV_H,
  REV_W,
  SIGN,
  SPOT,
  STRENGTH_OF,
  type Ask,
  type PaceId,
  type PartId,
  type Plan,
  type Score,
  type StrengthId,
} from './logic';
import { paceArt, prop, type Voice } from './common';

// The bandstand's view pieces: the friends, pace pads, level 6's spotlights, level 5's hearing marks, the listener's
// sign and level 8's version buttons. Imported only by `game.ts`, so they stay in the gameplay's lazy chunk.

/** Level 4's pictures: the same drum, small for gentle and big for strong, so the size says the strength. */
function drumArt(pace: PaceId): Container {
  return drumPicture(STRENGTH_OF[pace] === 'strong');
}
function drumPicture(big: boolean): Container {
  const c = new Container();
  const g = prop('drum');
  g.scale.set(big ? 1.5 : 0.75);
  g.y = big ? -22 : 4;
  c.addChild(g);
  return c;
}

/** A pad's picture and word: the turtle or rabbit with the paces, a small or big drum at level 4. */
const padArt = (pace: PaceId, mode: Plan['mode']): Container =>
  mode === 'strength' ? drumArt(pace) : paceArt(pace);
const padWord = (pace: PaceId, mode: Plan['mode']): string =>
  mode === 'strength' ? (pace === 'turtle' ? 'soft' : 'loud') : pace === 'turtle' ? 'slow' : 'fast';

/** A friend on the bandstand, with its instrument and a glow that flashes when it plays. */
export class Player extends Container {
  readonly critter: Critter;
  readonly flash = new Graphics();
  readonly instrument: Graphics;
  glow = 0;
  constructor(
    name: keyof typeof CRITTERS,
    readonly voice: Voice,
  ) {
    super();
    this.critter = new Critter(CRITTERS[name]);
    this.critter.scale.set(0.62);
    this.flash.circle(0, 0, 90).fill({ color: 0xfff3a0, alpha: 1 });
    this.flash.position.set(0, -70);
    this.flash.alpha = 0;
    this.instrument = prop(voice);
    this.instrument.position.set(0, -40);
    this.addChild(this.flash, this.critter, this.instrument);
    this.eventMode = 'none';
  }
}

/** A pace pad: the animal, its word, the marks beneath it and the ring that counts down a change. */
export class Pad extends Container {
  readonly glow = new Graphics();
  /** Level 3's hint: the pad the sign asks for glows until that half is matched. */
  readonly hintGlow = new Graphics();
  readonly frame = new Graphics();
  readonly ring = new Graphics();
  readonly marks = new Graphics();
  readonly picture: Container;
  readonly lift = new Container();
  /** Level 5's strength pads: the pad's slot (`pace`) says which drum, and its colours and word follow the strength. */
  readonly strength: boolean;
  /** The four beat marks under the pad; level 5 turns them off. */
  marksOn = true;
  constructor(
    readonly pace: PaceId,
    mode: Plan['mode'],
    onPress: () => void,
    strength = false,
  ) {
    super();
    this.strength = strength;
    this.glow
      .roundRect(-PAD / 2 - 18, -PAD / 2 - 18, PAD + 36, PAD + 36, 40)
      .fill({ color: 0xfff3a0, alpha: 0.9 });
    this.glow.visible = false;
    this.hintGlow
      .roundRect(-PAD / 2 - 22, -PAD / 2 - 22, PAD + 44, PAD + 44, 44)
      .fill({ color: 0xffe066, alpha: 0.95 });
    this.hintGlow.visible = false;
    this.picture = strength ? drumArt(pace) : padArt(pace, mode);
    const word = label(strength ? padWord(pace, 'strength') : padWord(pace, mode), 24, ink, '500');
    word.y = PAD / 2 - 24;
    this.lift.addChild(this.frame, this.picture, word, this.ring);
    this.addChild(this.hintGlow, this.glow, this.lift, this.marks);
    onTap(this, onPress, { cooldown: 150 });
    this.hitArea = new Rectangle(-PAD / 2, -PAD / 2, PAD, PAD);
  }

  draw(
    active: boolean,
    pending: boolean,
    waitLeft: number,
    lit: number,
    blink: boolean,
    heardEver: boolean,
    showEver: boolean,
  ) {
    const sw = this.strength
      ? this.pace === 'turtle'
        ? swatch.blue
        : swatch.red
      : this.pace === 'turtle'
        ? swatch.green
        : swatch.orange;
    // The playing pad has a thick dark frame and the other dims, so the difference never rests on colour alone.
    this.frame
      .clear()
      .roundRect(-PAD / 2, -PAD / 2, PAD, PAD, 32)
      .fill(active ? sw.light : 0xffffff)
      .stroke({ width: active ? 12 : 5, color: active ? ink : sw.line });
    this.lift.alpha = active || pending ? 1 : 0.82;
    this.ring.clear();
    if (pending) {
      // A ring that empties as the next beat comes, and a little clock face.
      const a0 = -Math.PI / 2;
      this.ring
        .moveTo(PAD / 2 - 28 + 20 * Math.cos(a0), -PAD / 2 + 28 + 20 * Math.sin(a0))
        .arc(PAD / 2 - 28, -PAD / 2 + 28, 20, a0, a0 + Math.PI * 2 * Math.max(0.02, waitLeft))
        .stroke({ width: 7, color: ink, cap: 'round' });
      this.ring
        .circle(PAD / 2 - 28, -PAD / 2 + 28, 9)
        .fill(0xffffff)
        .stroke({ width: 3, color: ink })
        .moveTo(PAD / 2 - 28, -PAD / 2 + 28)
        .lineTo(PAD / 2 - 28, -PAD / 2 + 22)
        .stroke({ width: 2, color: ink });
    }
    this.marks.clear();
    // Level 5 shows its hearing in the four-cell mark instead, one cell for each way to play.
    for (let i = 0; i < (this.marksOn ? BEATS : 0); i++) {
      const on = i < lit;
      const x = -54 + i * 36;
      if (on)
        this.marks
          .circle(x, PAD / 2 + 32, 13)
          .fill(sw.fill)
          .stroke({ width: 4, color: ink });
      else
        this.marks
          .circle(x, PAD / 2 + 32, 11)
          .fill(blink && active ? 0xfff3a0 : 0xffffff)
          .stroke({ width: 3, color: blink && active ? ink : 0xb9c6d1 });
    }
    if (showEver && heardEver)
      this.marks
        .moveTo(PAD / 2 + 10, PAD / 2 + 28)
        .lineTo(PAD / 2 + 20, PAD / 2 + 40)
        .lineTo(PAD / 2 + 38, PAD / 2 + 16)
        .stroke({ width: 7, color: swatch.green.line, cap: 'round', join: 'round' });
  }
}

/** What each friend's spotlight shows and says at level 6: the instrument they hold and the part it plays. */
const SPOT_VOICE: Record<PartId, { voice: Voice; word: string }> = {
  tune: { voice: 'marimba', word: 'tune' },
  bass: { voice: 'pluck', word: 'bass' },
  beat: { voice: 'drum', word: 'beat' },
};

/**
 * Level 6's spotlight under a friend: tap it to ask that friend in or out. It shows the friend's instrument and part,
 * a thick frame and a check while they are in, the clock ring while the change waits for the beat, and four dots for the beats heard.
 */
export class Spot extends Container {
  readonly glow = new Graphics();
  readonly frame = new Graphics();
  readonly ring = new Graphics();
  readonly marks = new Graphics();
  readonly picture: Container;
  readonly lift = new Container();
  constructor(
    readonly part: PartId,
    onPress: () => void,
  ) {
    super();
    this.glow
      .roundRect(-SPOT / 2 - 16, -SPOT / 2 - 16, SPOT + 32, SPOT + 32, 38)
      .fill({ color: 0xfff3a0, alpha: 0.9 });
    this.glow.visible = false;
    this.picture = new Container();
    const held = prop(SPOT_VOICE[part].voice);
    held.scale.set(0.8);
    held.y = -6;
    this.picture.addChild(held);
    const word = label(SPOT_VOICE[part].word, 24, ink, '500');
    word.y = SPOT / 2 - 24;
    this.lift.addChild(this.frame, this.picture, word, this.ring);
    this.addChild(this.glow, this.lift, this.marks);
    onTap(this, onPress, { cooldown: 150 });
    this.hitArea = new Rectangle(-SPOT / 2, -SPOT / 2, SPOT, SPOT);
  }

  /** `playing`: the friend is in now. `waiting`: a change is queued, with `waitLeft` of a beat to go. */
  draw(playing: boolean, waiting: boolean, waitLeft: number, lit: number) {
    const sw = swatch.green;
    this.frame
      .clear()
      .roundRect(-SPOT / 2, -SPOT / 2, SPOT, SPOT, 32)
      .fill(playing ? sw.light : 0xffffff)
      .stroke({ width: playing ? 12 : 5, color: playing ? ink : sw.line });
    this.lift.alpha = playing || waiting ? 1 : 0.82;
    this.ring.clear();
    const cx = SPOT / 2 - 28;
    const cy = -SPOT / 2 + 28;
    if (waiting) {
      const a0 = -Math.PI / 2;
      this.ring
        .moveTo(cx + 20 * Math.cos(a0), cy + 20 * Math.sin(a0))
        .arc(cx, cy, 20, a0, a0 + Math.PI * 2 * Math.max(0.02, waitLeft))
        .stroke({ width: 7, color: ink, cap: 'round' });
      this.ring
        .circle(cx, cy, 9)
        .fill(0xffffff)
        .stroke({ width: 3, color: ink })
        .moveTo(cx, cy)
        .lineTo(cx, cy - 6)
        .stroke({ width: 2, color: ink });
    } else if (playing) {
      this.ring
        .moveTo(cx - 14, cy)
        .lineTo(cx - 4, cy + 11)
        .lineTo(cx + 14, cy - 12)
        .stroke({ width: 8, color: swatch.green.line, cap: 'round', join: 'round' });
    }
    this.marks.clear();
    for (let i = 0; i < BEATS; i++) {
      const on = playing && i < lit;
      this.marks
        .circle(-54 + i * 36, SPOT / 2 + 32, on ? 13 : 11)
        .fill(on ? sw.fill : 0xffffff)
        .stroke({ width: on ? 4 : 3, color: on ? ink : 0xb9c6d1 });
    }
  }
}

/** Level 5's four-cell hearing mark: a cell for each way to play, named by its animal and drum. */
export class HearingMarks extends Container {
  private readonly cells: Graphics[] = [];
  constructor() {
    super();
    this.eventMode = 'none';
    for (const combo of COMBO_IDS) {
      const [pace, strength] = combo.split('-') as [PaceId, StrengthId];
      const cell = new Container();
      const frame = new Graphics();
      const animal = paceArt(pace);
      animal.scale.set(0.3);
      animal.position.set(-24, 2);
      const drum = drumPicture(strength === 'strong');
      drum.scale.set(0.42);
      drum.position.set(26, 4);
      cell.addChild(frame, animal, drum);
      this.cells.push(frame);
      this.addChild(cell);
    }
  }

  /** Puts each cell where the layout says (its centre). */
  place(rects: { x: number; y: number; w: number; h: number }[]) {
    rects.forEach((r, i) => this.children[i].position.set(r.x + r.w / 2, r.y + r.h / 2));
  }

  /** A check on each way heard whole; a thick frame and four dots on the way playing now. */
  draw(s: Score) {
    COMBO_IDS.forEach((combo, i) => {
      const g = this.cells[i];
      const current = s.pace !== null && comboOf(s.pace, s.strength) === combo;
      const ever = s.comboEver[combo];
      g.clear()
        .roundRect(-CELL_W / 2, -CELL_H / 2, CELL_W, CELL_H, 16)
        .fill(ever ? swatch.green.light : 0xffffff)
        .stroke({ width: current ? 8 : 3, color: current ? ink : 0xb9c6d1 });
      if (ever)
        g.moveTo(CELL_W / 2 - 30, -CELL_H / 2 + 14)
          .lineTo(CELL_W / 2 - 22, -CELL_H / 2 + 22)
          .lineTo(CELL_W / 2 - 8, -CELL_H / 2 + 6)
          .stroke({ width: 5, color: swatch.green.line, cap: 'round', join: 'round' });
      if (current)
        for (let b = 0; b < BEATS; b++)
          g.circle(-27 + b * 18, CELL_H / 2 - 14, 5.5)
            .fill(b < s.comboHeard[combo] ? swatch.green.fill : 0xffffff)
            .stroke({ width: 2, color: ink });
    });
  }
}

/** The listener's sign: a card with the same picture and word as the pad it asks for. */
export class Sign extends Container {
  private readonly card = new Graphics();
  private picture?: Container;
  private word?: Container;
  private badge?: Container;
  constructor() {
    super();
    this.card
      .roundRect(-SIGN / 2, -SIGN / 2, SIGN, SIGN, 28)
      .fill(0xfffdf6)
      .stroke({ width: 8, color: ink });
    // The listener holds it up on two sticks.
    this.card
      .rect(-50, SIGN / 2, 10, 60)
      .fill(wood.fill)
      .rect(40, SIGN / 2, 10, 60)
      .fill(wood.fill);
    this.addChild(this.card);
    this.eventMode = 'none';
  }

  show(pace: PaceId) {
    this.picture?.destroy({ children: true });
    this.word?.destroy();
    this.badge?.destroy();
    this.badge = undefined;
    this.picture = paceArt(pace);
    this.picture.scale.set(1.05);
    this.picture.y = -10;
    this.word = label(pace === 'turtle' ? 'slow' : 'fast', 26, ink, '600');
    this.word.y = SIGN / 2 - 28;
    this.addChild(this.picture, this.word);
  }

  /** Level 7 & 8: both properties of a way to play on one card, optionally tagged with the version or revision badge. */
  showAsk(ask: Ask, badgeText?: string) {
    this.picture?.destroy({ children: true });
    this.word?.destroy();
    this.badge?.destroy();
    this.badge = undefined;
    const pic = new Container();
    const animal = paceArt(ask.pace);
    animal.scale.set(0.55);
    animal.x = -50;
    const drum = drumPicture(ask.strength === 'strong');
    drum.scale.set(0.7);
    drum.x = 52;
    pic.addChild(animal, drum);
    pic.y = badgeText ? -4 : -14;
    this.picture = pic;
    this.word = label(
      `${ask.pace === 'turtle' ? 'slow' : 'fast'}, ${ask.strength === 'gentle' ? 'soft' : 'loud'}`,
      26,
      ink,
      '600',
    );
    this.word.y = SIGN / 2 - 28;
    this.addChild(this.picture, this.word);
    if (badgeText) {
      this.badge = label(badgeText, 22, swatch.blue.line, '600');
      this.badge.y = -SIGN / 2 + 20;
      this.addChild(this.badge);
    }
  }
}

/** Level 8's prepared-version buttons (1, 2) and Undo button, each 130×100 with immediate touch feedback. */
export class ReviseButton extends Container {
  readonly glow = new Graphics();
  readonly frame = new Graphics();
  readonly mark = new Graphics();
  readonly picture = new Container();
  readonly lift = new Container();
  constructor(
    private readonly ask: Ask | null,
    title: string,
    onPress: () => void,
  ) {
    super();
    this.glow
      .roundRect(-REV_W / 2 - 14, -REV_H / 2 - 14, REV_W + 28, REV_H + 28, 30)
      .fill({ color: 0xfff3a0, alpha: 0.9 });
    this.glow.visible = false;
    if (ask) {
      const num = label(title, 26, ink, '600');
      num.position.set(-REV_W / 2 + 22, -REV_H / 2 + 24);
      const animal = paceArt(ask.pace);
      animal.scale.set(0.28);
      animal.position.set(2, 4);
      const drum = drumPicture(ask.strength === 'strong');
      drum.scale.set(0.38);
      drum.position.set(38, 6);
      this.picture.addChild(num, animal, drum);
    } else {
      // Undo curved arrow icon and label.
      const arrow = new Graphics()
        .arc(0, -8, 18, Math.PI * 0.9, Math.PI * 2.15)
        .stroke({ width: 6, color: ink, cap: 'round' })
        .moveTo(-22, -2)
        .lineTo(-18, -15)
        .lineTo(-7, -7)
        .stroke({ width: 5, color: ink, cap: 'round', join: 'round' });
      const text = label(title, 22, ink, '600');
      text.y = 24;
      this.picture.addChild(arrow, text);
    }
    this.lift.addChild(this.frame, this.picture, this.mark);
    this.addChild(this.glow, this.lift);
    onTap(this, onPress, { cooldown: 150 });
    this.hitArea = new Rectangle(-REV_W / 2, -REV_H / 2, REV_W, REV_H);
  }

  draw(active: boolean, checked: boolean, enabled = true) {
    const sw = this.ask ? swatch.blue : swatch.orange;
    this.frame
      .clear()
      .roundRect(-REV_W / 2, -REV_H / 2, REV_W, REV_H, 24)
      .fill(active ? sw.light : 0xffffff)
      .stroke({ width: active ? 9 : 4, color: active ? ink : sw.line });
    this.lift.alpha = enabled ? (active ? 1 : 0.88) : 0.45;
    this.mark.clear();
    if (checked) {
      this.mark
        .moveTo(REV_W / 2 - 28, -REV_H / 2 + 18)
        .lineTo(REV_W / 2 - 20, -REV_H / 2 + 26)
        .lineTo(REV_W / 2 - 8, -REV_H / 2 + 10)
        .stroke({ width: 6, color: swatch.green.line, cap: 'round', join: 'round' });
    }
  }
}

export function checkArt(): Graphics {
  return new Graphics()
    .moveTo(-22, 0)
    .lineTo(-6, 18)
    .lineTo(24, -18)
    .stroke({ width: 11, color: 0xffffff, cap: 'round', join: 'round' });
}
