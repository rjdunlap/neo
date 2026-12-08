import { Container, Graphics, Rectangle } from 'pixi.js';
import { cream, swatch, wood } from '../../art/palette';
import { sfx } from '../../audio/sfx';
import { entryId } from '../../content/journal';
import { onTap } from '../../engine/input';
import { ease } from '../../engine/tween';
import type { View } from '../../engine/view';
import { numeralArt } from '../number-trails/common';
import { tile } from '../shared';
import type { Game, GameContext, TouchIntent } from '../types';
import { amountArt, COLORS, CupView, heapArt, scoopMarks, spoonArt } from './art';
import {
  AMOUNTS,
  cupLayout,
  heapSpoons,
  POWDERS,
  SPOON_CAP,
  SpoonsRound,
  spoonsIn,
  spoonsRound,
  type Box,
  type CupLayout,
  type Powder,
} from './logic';

/**
 * Stir and See level 6, *How many spoons?* (docs/definitions/stir-and-see-spoons.md): two cups of the same water, salt a
 * spoon at a time until some stays on the bottom, an unscored guess, ten sugar spoons that all vanish, then a scored count
 * of the salt spoons. The rules live in `SpoonsRound` (`logic.ts`); this scene draws them.
 */

/** Seconds of rest before the instruction is asked again. Nothing is tapped for her: every step is hers. */
const REST = 14;
const TILE = 150;

let authoredShown = false;

/** A number card's numeral, centred on the card, in the stroke table Number Trails traces. */
function numberPic(n: number): Graphics {
  const g = numeralArt(n, 64, swatch.blue.line);
  g.position.set(-32, -45);
  return g;
}

export class SpoonsScene implements Game {
  readonly round: SpoonsRound;
  misses = 0;
  hints = 0;
  busy = false;
  finished = false;
  stillThere = false;
  askForHint?: () => void;
  hintLabel?: string;

  private layout: CupLayout;
  private view: View;
  private readonly background = new Graphics();
  private readonly glow = new Graphics();
  /** The salt cup and the sugar cup, in `POWDERS` order. */
  private readonly cups: Record<Powder, CupView>;
  private readonly marks: Record<Powder, Graphics>;
  private readonly frames: Record<Powder, Graphics> = { salt: new Graphics(), sugar: new Graphics() };
  private readonly spoons: Record<Powder, Container> = { salt: new Container(), sugar: new Container() };
  private readonly spoonPics: Record<Powder, Container>;
  /** The three cards: the guess pictures, then the numbers. */
  private readonly cards = [new Container(), new Container(), new Container()];
  private cardPics: Container[] = [];
  private row: 'spoons' | 'guess' | 'count' = 'spoons';
  private glowCard: number | null = null;
  /** During a counting hint, how many of the salt cup's bright beads are lit so far. */
  private lit = 0;
  private clock = 0;
  private rest = 0;
  private spoonK = 1;
  private cardK = 1;
  private readonly pulse: Record<Powder, number> = { salt: 0, sugar: 0 };

  constructor(private readonly ctx: GameContext) {
    this.view = ctx.view;
    this.layout = cupLayout(ctx.view, 'spoons');
    const authored = !!ctx.demo || !authoredShown;
    // A demonstration must not use up the child's authored first round.
    if (!ctx.demo) authoredShown = true;
    this.round = new SpoonsRound(spoonsRound(ctx.rng, authored), ctx.rng);
    ctx.stage.addChild(this.background);
    const b = this.layout.cups[0];
    this.cups = { salt: new CupView(b.w, b.h), sugar: new CupView(b.w, b.h) };
    this.marks = { salt: new Graphics(), sugar: new Graphics() };
    this.spoonPics = { salt: spoonArt('salt'), sugar: spoonArt('sugar') };
    for (const m of POWDERS) {
      const cv = this.cups[m];
      cv.show(this.round.cups[m]);
      cv.addChild(this.marks[m]);
      onTap(cv, () => this.look(m));
      ctx.stage.addChild(cv, this.frames[m]);
      const s = this.spoons[m];
      s.addChild(tile(TILE, TILE), this.spoonPics[m]);
      this.spoonPics[m].scale.set(0.95);
      this.spoonPics[m].x = -12;
      s.hitArea = new Rectangle(-TILE / 2 - 5, -TILE / 2 - 5, TILE + 10, TILE + 10);
      onTap(s, () => void this.spoonTap(m));
      ctx.stage.addChild(s);
    }
    this.cards.forEach((c, i) => {
      c.addChild(tile(TILE, TILE));
      c.hitArea = new Rectangle(-TILE / 2 - 5, -TILE / 2 - 5, TILE + 10, TILE + 10);
      c.visible = false;
      onTap(c, () => void this.cardTap(i));
      ctx.stage.addChild(c);
    });
    this.askForHint = () => void this.hint();
    this.hintLabel = 'Show a hint';
    this.glow.eventMode = 'none';
    ctx.stage.addChild(this.glow);
    this.place();
  }

  start() {
    this.ask();
  }

  /** The instruction for the step in play. */
  private ask() {
    const r = this.round;
    switch (r.phase) {
      case 'first':
        return void this.ctx.instruct(`stirsee.spoons.instruct.${r.plan.first}`);
      case 'guess':
        return void this.ctx.instruct(`stirsee.spoons.guess.${r.second}`);
      case 'second':
        return void this.ctx.instruct(`stirsee.spoons.instruct.${r.second}`);
      case 'count':
        return void this.ctx.instruct('stirsee.spoons.count');
    }
  }

  /** The ghost finger: the first spoon until it is done, the right guess picture, the second spoon, the right number. */
  autotouch(): TouchIntent | null {
    if (this.finished || this.busy) return null;
    const r = this.round;
    switch (r.phase) {
      case 'first':
        return { tap: { on: this.spoons[r.plan.first] } };
      case 'guess':
        return { tap: { on: this.cards[AMOUNTS.indexOf(r.expected)] } };
      case 'second':
        return { tap: { on: this.spoons[r.second] } };
      case 'count':
        return { tap: { on: this.cards[r.cards.indexOf(r.answer)] } };
      default:
        return null;
    }
  }

  // The spoons -----------------------------------------------------------------------------------------

  private async spoonTap(m: Powder) {
    if (this.finished || this.row !== 'spoons') return;
    this.pulse[m] = 1;
    this.rest = 0;
    if (this.busy) return;
    const r = this.round;
    if (!r.canStir(m)) {
      // The other spoon waits its turn: a soft tick and the instruction again. Never counted.
      sfx.tick();
      return this.ask();
    }
    const before = spoonsIn(r.cups[m], m);
    const out = r.stir(m);
    if (!out.stirred) return void sfx.tick();
    sfx.pluck(m === 'salt' ? 4 : 7);
    this.busy = true;
    await this.stirIn(m, before === 0);
    this.drawFrame(m);
    if (out.firstHeap) await this.ctx.say('stirsee.spoons.stays');
    else if (out.ten) await this.ctx.say('stirsee.spoons.ten');
    else if (out.vanished && before === 0) void this.ctx.say('stirsee.spoons.dissolve');
    if (out.guessNow) await this.showRow('guess');
    else if (out.bothDone) {
      if (r.guessLine) {
        if (r.guessLine === 'stirsee.match') this.ctx.pet.cheer();
        await this.ctx.say(r.guessLine);
      }
      await this.ctx.say('stirsee.spoons.compare');
      await this.showRow('count');
    }
    this.busy = false;
    this.poseSpoons();
    if (out.guessNow || out.bothDone) this.ask();
  }

  /**
   * The spoon flies to the cup and stirs, and what it carried vanishes or joins the heap. The first spoon of a powder plays
   * the full stir of levels 1–5; later ones a short one, so ten sugar spoons stay brisk.
   */
  private async stirIn(m: Powder, full: boolean) {
    const tw = this.ctx.tw;
    const cv = this.cups[m];
    const from = this.spoons[m];
    const spoon = spoonArt(m);
    spoon.position.copyFrom(from.position);
    spoon.scale.set(this.spoonK * 0.9);
    this.spoonPics[m].visible = false;
    this.ctx.stage.addChild(spoon);
    const top = { x: cv.x + 10, y: cv.y + cv.surface - 50 };
    await tw.to(spoon, top, { duration: full ? 0.35 : 0.16, ease: ease.inOutSine });
    sfx.splash();
    await tw.to(spoon, { y: top.y + 60, rotation: 0.4 }, { duration: full ? 0.2 : 0.1, ease: ease.outQuad });
    for (const dx of full ? [-34, 30, -26, 0] : [-24, 0]) {
      sfx.trickle(1);
      await tw.to(spoon, { x: cv.x + dx }, { duration: full ? 0.22 : 0.1, ease: ease.inOutSine });
    }
    const carried = spoon.children[1];
    if (carried) carried.visible = false;
    void tw
      .to(spoon, { x: from.x, y: from.y, rotation: -0.35, alpha: 0 }, { duration: full ? 0.35 : 0.18 })
      .then(() => {
        spoon.destroy({ children: true });
        this.spoonPics[m].visible = true;
      });
    const cup = this.round.cups[m];
    const heaped = heapSpoons(cup) > 0 && cup.heap[0].spoons !== this.shownHeap[m];
    this.shownHeap[m] = heapSpoons(cup);
    const firstShimmer = !cv.shimmer.children.length;
    cv.show(cup);
    this.drawMarks(m);
    this.brighten(m);
    if (heaped) {
      const c = COLORS[m];
      this.ctx.particles.burst(cv.x, cv.y + cv.surface + 20, {
        colors: [c.fill, c.line],
        count: 12,
        speed: [20, 70],
        gravity: 700,
        angle: Math.PI / 2,
        spread: 0.5,
        size: [0.2, 0.35],
      });
      cv.heap.y = -24;
      cv.heap.alpha = 0.3;
      void tw.to(cv.heap, { alpha: 1 }, { duration: 0.3 });
      await tw.to(cv.heap, { y: 0 }, { duration: full ? 0.6 : 0.35, ease: ease.outBack });
      sfx.clunk();
      return;
    }
    // A lump fades into the water and the shimmer comes up (or brightens a step).
    const lump = heapArt(m, 44 * (cv.cw / 240));
    lump.position.set(0, (cv.surface + cv.bottom) / 2);
    cv.addChild(lump);
    sfx.pop(2);
    void tw
      .to(lump, { alpha: 0, y: lump.y + 20 }, { duration: full ? 0.8 : 0.4, ease: ease.inQuad })
      .then(() => lump.destroy());
    void tw.to(lump.scale, { x: 1.6, y: 0.3 }, { duration: full ? 0.8 : 0.4 });
    if (firstShimmer) {
      const a = cv.shimmer.alpha;
      cv.shimmer.alpha = 0;
      await tw.to(cv.shimmer, { alpha: a }, { duration: 0.5 });
    } else await tw.wait(full ? 0.5 : 0.25);
    cv.pulse = 0.6;
    sfx.bell(5, 0.2);
  }

  private readonly shownHeap: Record<Powder, number> = { salt: 0, sugar: 0 };

  /** The shimmer brightens one step a vanished spoon, never to white. */
  private brighten(m: Powder) {
    const n = this.round.cups[m].dissolved?.[m] ?? 0;
    this.cups[m].shimmer.alpha = Math.min(1, 0.55 + 0.045 * n);
  }

  /** Dims the spoon that cannot stir now. */
  private poseSpoons() {
    const r = this.round;
    for (const m of POWDERS) {
      const usable = r.canStir(m) && spoonsIn(r.cups[m], m) < SPOON_CAP;
      const done = r.doneWith(m);
      this.spoons[m].alpha = usable && !done ? 1 : usable ? 0.75 : 0.45;
    }
  }

  /** A tap on a cup: a free look, and a shimmer says "still in there". */
  private look(m: Powder) {
    if (this.finished) return;
    this.rest = 0;
    const cv = this.cups[m];
    cv.pulse = 1;
    sfx.sparkle();
    if (this.round.cups[m].shimmer.length && !this.busy) {
      this.stillThere = true;
      void this.ctx.say('stirsee.still');
    }
  }

  // The cards ---------------------------------------------------------------------------------------------

  /** The row swaps between the spoons and the three cards (the guess pictures, or the numbers). */
  private async showRow(row: 'spoons' | 'guess' | 'count') {
    this.row = row;
    for (const p of this.cardPics) p.destroy({ children: true });
    this.cardPics = [];
    const cards = row !== 'spoons';
    for (const m of POWDERS) this.spoons[m].visible = !cards;
    this.cards.forEach((c, i) => {
      c.visible = cards;
      if (!cards) return;
      const pic = row === 'guess' ? amountArt(AMOUNTS[i]) : numberPic(this.round.cards[i]);
      c.addChild(pic);
      this.cardPics.push(pic);
      c.scale.set(0);
      void this.ctx.tw.to(c.scale, { x: this.cardK, y: this.cardK }, { duration: 0.3, ease: ease.outBack });
    });
    this.place();
    if (cards) await this.ctx.tw.wait(0.3);
  }

  private async cardTap(i: number) {
    if (this.finished || this.busy || this.row === 'spoons') return;
    this.rest = 0;
    const r = this.round;
    sfx.pluck(4 + i * 2);
    if (this.row === 'guess') {
      if (!r.choose(AMOUNTS[i])) return;
      this.busy = true;
      this.glowCard = i;
      this.drawGlow();
      await this.ctx.tw.wait(0.5);
      this.glowCard = null;
      await this.showRow('spoons');
      this.busy = false;
      this.poseSpoons();
      return this.ask();
    }
    const out = r.pick(i);
    this.misses = r.misses;
    this.hints = r.hints;
    if (!out.done) {
      sfx.boing();
      this.wiggle(this.cards[i]);
      if (out.glow) {
        this.busy = true;
        await this.countBeads();
        this.busy = false;
      } else if (out.hint) void this.ctx.say(out.hint);
      return;
    }
    this.busy = true;
    const right = r.cards.indexOf(r.answer);
    if (out.supported) {
      sfx.boing();
      if (out.hint) await this.ctx.say(out.hint);
      this.setGlow(right);
      await this.ctx.tw.wait(0.4);
      sfx.tick();
    } else {
      this.ctx.pet.cheer();
      sfx.bell(9, 0.3);
    }
    void this.ctx.tw.to(
      this.cards[right].scale,
      { x: this.cardK * 1.12, y: this.cardK * 1.12 },
      { duration: 0.2 },
    );
    await this.ctx.tw.wait(0.4);
    return this.end();
  }

  /** The counting help: the right card glows and the salt cup's bright beads light one by one as the voice counts. */
  private async countBeads() {
    const r = this.round;
    this.setGlow(r.cards.indexOf(r.answer));
    await this.ctx.say('stirsee.spoons.hint');
    for (let n = 1; n <= r.answer; n++) {
      this.lit = n;
      this.drawFrame('salt');
      sfx.pluck(3 + n * 2);
      await this.ctx.say('stirsee.spoons.counting', { n });
    }
    await this.ctx.tw.wait(0.4);
    this.lit = 0;
    this.drawFrame('salt');
  }

  private async hint() {
    if (this.finished || this.busy) return;
    const out = this.round.ask();
    this.hints = this.round.hints;
    if (out.glow === null) return void this.ctx.say(out.hint);
    this.busy = true;
    await this.countBeads();
    this.busy = false;
  }

  private setGlow(i: number | null) {
    this.glowCard = i;
    this.drawGlow();
  }

  private wiggle(node: Container) {
    if (this.ctx.tw.busy(node)) return;
    void this.ctx.tw
      .to(node, { rotation: 0.08 }, { duration: 0.1 })
      .then(() => this.ctx.tw.to(node, { rotation: 0 }, { duration: 0.35, ease: ease.outElastic }));
  }

  private async end() {
    if (this.finished) return;
    this.finished = true;
    this.glowCard = null;
    this.drawGlow();
    await this.ctx.tw.wait(0.4);
    this.ctx.pet.cheer();
    sfx.tada();
    await this.ctx.say('stirsee.spoons.done');
    const discoveries = [
      entryId('stir-see', 'vanishes'),
      ...(this.stillThere ? [entryId('stir-see', 'still-there')] : []),
      ...(this.round.sawHeap ? [entryId('stir-see', 'only-so-much')] : []),
    ];
    this.ctx.finish({ misses: this.misses, hints: this.hints, discoveries });
  }

  /** Start again: the cups keep what is in them; the step in play is asked again. */
  restart() {
    if (this.finished || this.busy) return;
    this.ask();
  }

  // Drawing ------------------------------------------------------------------------------------------------

  /** The scoop marks on the cup's side: one tick at each scoop of water, so both cups show the same water. */
  private drawMarks(m: Powder) {
    scoopMarks(this.marks[m], this.cups[m], this.round.plan.scoops);
  }

  /**
   * The ten-frame under a cup: a bead for every spoon stirred, bright for one that vanished and with a small heap mark for
   * one that stayed. During a counting hint the lit beads ring yellow.
   */
  private drawFrame(m: Powder) {
    const g = this.frames[m].clear();
    const b = this.layout.frames[POWDERS.indexOf(m)];
    if (!b) return;
    const cup = this.round.cups[m];
    const gone = cup.dissolved?.[m] ?? 0;
    const all = spoonsIn(cup, m);
    const cell = Math.min(b.w / 5, b.h / 2);
    const r = cell * 0.36;
    const c = COLORS[m];
    g.roundRect(b.x + b.w / 2 - cell * 2.5 - 6, b.y - 4, cell * 5 + 12, cell * 2 + 8, 12)
      .fill({ color: 0xffffff, alpha: 0.55 })
      .stroke({ width: 3, color: wood.line, alpha: 0.5 });
    for (let i = 0; i < SPOON_CAP; i++) {
      const x = b.x + b.w / 2 + ((i % 5) - 2) * cell;
      const y = b.y + cell / 2 + Math.floor(i / 5) * cell;
      if (i >= all) {
        g.circle(x, y, r).stroke({ width: 3, color: wood.line, alpha: 0.35 });
        continue;
      }
      const bright = i < gone;
      g.circle(x, y, r)
        .fill(bright ? c.light : c.fill)
        .stroke({ width: 4, color: m === 'salt' && bright && i < this.lit ? swatch.yellow.line : c.line });
      if (bright) g.circle(x - r * 0.3, y - r * 0.3, r * 0.25).fill(0xffffff);
      else
        g.moveTo(x - r * 0.6, y + r * 0.45)
          .quadraticCurveTo(x, y - r * 0.5, x + r * 0.6, y + r * 0.45)
          .closePath()
          .fill(c.line);
    }
  }

  private drawGlow() {
    const g = this.glow.clear();
    if (this.finished || this.glowCard === null) return;
    const c = this.cards[this.glowCard];
    const s = TILE * this.cardK + 30;
    g.roundRect(c.x - s / 2, c.y - s / 2, s, s, 26).stroke({ width: 8, color: swatch.yellow.line });
  }

  resize(v: View) {
    this.view = v;
    this.layout = cupLayout(v, 'spoons');
    this.place();
  }

  private place() {
    const L = this.layout;
    const v = this.view;
    const centre = (b: Box) => ({ x: b.x + b.w / 2, y: b.y + b.h / 2 });
    const tableY = L.cups[0].y + L.cups[0].h;
    this.background
      .clear()
      .rect(0, 0, v.w, v.h)
      .fill(cream)
      .rect(0, tableY - 6, v.w, v.h - tableY + 6)
      .fill(wood.light)
      .rect(0, tableY - 6, v.w, 14)
      .fill(wood.fill);
    POWDERS.forEach((m, i) => {
      const b = L.cups[i];
      const cv = this.cups[m];
      if (cv.cw !== b.w || cv.ch !== b.h) {
        cv.resizeTo(b.w, b.h);
        cv.show(this.round.cups[m]);
        this.brighten(m);
      }
      if (!this.ctx.tw.busy(cv)) cv.position.copyFrom(centre(b));
      this.drawMarks(m);
      this.drawFrame(m);
      const s = L.spoons[i];
      this.spoonK = s.w / TILE;
      this.spoons[m].position.copyFrom(centre(s));
      this.spoons[m].scale.set(this.spoonK);
    });
    L.choices.forEach((b, i) => {
      this.cardK = b.w / TILE;
      this.cards[i].position.copyFrom(centre(b));
      if (!this.ctx.tw.busy(this.cards[i].scale)) this.cards[i].scale.set(this.cardK);
    });
    this.poseSpoons();
    this.drawGlow();
  }

  update(dt: number) {
    this.clock += dt;
    this.glow.alpha = 0.6 + 0.4 * Math.sin(this.clock * 4);
    for (const m of POWDERS) {
      this.cups[m].update(dt);
      if (this.pulse[m] > 0) {
        this.pulse[m] = Math.max(0, this.pulse[m] - dt * 2.4);
        this.spoons[m].scale.set(this.spoonK * (1 + 0.14 * Math.sin(this.pulse[m] * Math.PI)));
      }
    }
    if (this.busy || this.finished || this.ctx.demo) return;
    this.rest += dt;
    if (this.rest < REST) return;
    this.rest = 0;
    this.ask();
  }

  destroy() {
    for (const p of this.cardPics) p.destroy({ children: true });
    this.cardPics = [];
  }
}
