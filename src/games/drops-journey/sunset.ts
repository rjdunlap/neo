import { Container, Graphics, Rectangle } from 'pixi.js';
import { swatch } from '../../art/palette';
import { Backdrop } from '../../art/scenery';
import { sfx } from '../../audio/sfx';
import { onTap } from '../../engine/input';
import type { View } from '../../engine/view';
import { label } from '../../ui/text';
import { tile } from '../shared';
import type { Game, GameContext, TouchIntent } from '../types';
import { bookArt, leafArt } from './art';
import type { Box } from './layout';
import { SHELF_COLOR, SHELF_NAME, SunsetPicture, shelfMark, sunsetClock } from './sunset-art';
import { sunsetLayout } from './sunset-layout';
import {
  SUNSET_CARDS,
  assignSunset,
  canCheckSunset,
  checkSunset,
  dealSunset,
  finishSunset,
  finishSunsetReveal,
  hintSunset,
  newSunsetRound,
  replaySunset,
  restartSunset,
  sunsetMismatch,
  type CardId,
  type Shelf,
  type SunsetDealState,
} from './sunset-logic';

const SHELVES = ['moves', 'stays'] as const;
const SUNSET_TIME = 1.05;
let deck: SunsetDealState = {};

class SunsetCardView extends Container {
  readonly picture: SunsetPicture;
  private readonly background = new Graphics();
  private readonly outline = new Graphics();
  private readonly caption;
  private readonly marks = SHELVES.map(shelfMark);
  private box: Box = { x: 0, y: 0, w: 0, h: 0 };

  constructor(
    readonly id: CardId,
    tap: () => void,
  ) {
    super();
    this.label = `picture-${id}`;
    this.interactiveChildren = false;
    this.picture = new SunsetPicture(id);
    this.caption = label(SUNSET_CARDS[id].label, 23);
    this.picture.position.set(0, -17);
    this.caption.y = 35;
    this.marks.forEach((mark, i) => {
      mark.scale.set(0.76);
      mark.label = SHELVES[i];
    });
    this.addChild(this.background, this.picture, this.caption, ...this.marks, this.outline);
    onTap(this, tap);
  }

  place(box: Box) {
    this.box = box;
    this.position.set(box.x, box.y);
    this.hitArea = new Rectangle(-box.w / 2, -box.h / 2, box.w, box.h);
    this.background
      .clear()
      .roundRect(-box.w / 2, -box.h / 2 + 4, box.w, box.h, 19)
      .fill(swatch.blue.line)
      .roundRect(-box.w / 2, -box.h / 2, box.w, box.h, 19)
      .fill(swatch.white.fill)
      .stroke({ width: 4, color: swatch.blue.line });
    this.marks.forEach((mark) => mark.position.set(box.w / 2 - 27, -box.h / 2 + 23));
  }

  show(shelf: Shelf | null, selected: boolean, glowing: boolean) {
    this.marks.forEach((mark, i) => (mark.visible = SHELVES[i] === shelf));
    const { w, h } = this.box;
    this.outline.clear();
    if (selected || glowing)
      this.outline.roundRect(-w / 2 + 4, -h / 2 + 4, w - 8, h - 8, 16).stroke({
        width: glowing ? 9 : 6,
        color: glowing ? swatch.yellow.line : swatch.blue.line,
      });
  }
}

class SunsetShelfView extends Container {
  private readonly background = new Graphics();
  private readonly slots = new Graphics();
  private readonly copies = new Container();
  private readonly caption;
  private readonly mark;
  private box: Box = { x: 0, y: 0, w: 0, h: 0 };

  constructor(
    readonly shelf: Shelf,
    tap: () => void,
  ) {
    super();
    this.label = `shelf-${shelf}`;
    this.interactiveChildren = false;
    this.caption = label(SHELF_NAME[shelf], 26);
    this.mark = shelfMark(shelf);
    this.addChild(this.background, this.slots, this.copies, this.caption, this.mark);
    onTap(this, tap);
  }

  place(box: Box) {
    this.box = box;
    this.position.set(box.x, box.y);
    this.hitArea = new Rectangle(-box.w / 2, -box.h / 2, box.w, box.h);
    this.caption.position.set(15, -43);
    this.mark.position.set(-70, -43);
    this.slots.clear();
    for (let i = 0; i < 4; i++) {
      const { x, y } = this.slot(i);
      this.slots.roundRect(x - 44, y - 18, 88, 36, 8).fill(swatch.white.fill);
    }
  }

  private slot(i: number) {
    return { x: (i % 2 ? 1 : -1) * 49, y: i < 2 ? -2 : 38 };
  }

  show(cards: readonly CardId[], glowing: boolean) {
    const { w, h } = this.box;
    const color = swatch[SHELF_COLOR[this.shelf]];
    this.background
      .clear()
      .roundRect(-w / 2, -h / 2, w, h, 22)
      .fill(color.light)
      .stroke({ width: glowing ? 9 : 5, color: glowing ? swatch.yellow.line : color.line });
    this.copies.removeChildren().forEach((copy) => copy.destroy({ children: true }));
    cards.forEach((id, i) => {
      const copy = new SunsetPicture(id);
      const { x, y } = this.slot(i);
      copy.position.set(x, y + 2);
      copy.scale.set(0.4);
      this.copies.addChild(copy);
    });
  }
}

export class SunsetSort implements Game {
  readonly hintLabel = 'Show a hint';
  readonly restartLabel = 'Start again';
  readonly board;
  private round;
  readonly cardNodes;
  readonly shelfNodes;
  readonly check = new Container();
  readonly replay = bookArt(104);
  readonly leaf = leafArt(104);
  private readonly scenery;
  private readonly clock = sunsetClock();
  private selected: number | null = null;
  private narrating: number | null = null;
  private narrationDone = false;
  private elapsed = 0;
  private restartAfterReveal = false;

  constructor(private readonly ctx: GameContext) {
    const deal = dealSunset(ctx.rng, deck, ctx.demo);
    deck = deal.next;
    this.board = deal.board;
    const cards = ctx.demo ? deal.cards.slice(0, 1) : deal.cards;
    this.round = newSunsetRound(cards);
    this.cardNodes = cards.map((id, i) => new SunsetCardView(id, () => this.select(i)));
    this.shelfNodes = SHELVES.map((shelf) => new SunsetShelfView(shelf, () => this.place(shelf)));
    this.scenery = new Backdrop(
      {
        sky: [swatch.blue.light, swatch.yellow.light],
        hills: [swatch.green.light, swatch.green.fill],
        horizon: 0.78,
        clouds: 0,
        sun: false,
        seed: 151,
      },
      ctx.view,
    );
    this.scenery.eventMode = 'none';

    const checkText = label('Check', 22);
    checkText.y = 28;
    const checkMark = new Graphics()
      .moveTo(-23, -11)
      .lineTo(-7, 3)
      .lineTo(24, -27)
      .stroke({ width: 9, color: swatch.green.line, cap: 'round', join: 'round' });
    this.check.addChild(tile(104, 104, 'green'), checkMark, checkText);
    this.check.label = 'sunset-check';
    this.replay.label = 'sunset-replay';
    this.leaf.label = 'sunset-finish';
    onTap(this.check, () => this.checkSort());
    onTap(this.replay, () => this.replaySort());
    onTap(this.leaf, () => this.finish());
    ctx.stage.addChild(
      this.scenery,
      this.clock.clock,
      ...this.cardNodes,
      ...this.shelfNodes,
      this.check,
      this.replay,
      this.leaf,
    );
    this.resize(ctx.view);
  }

  get state() {
    return {
      level: 5,
      board: this.board,
      ...this.round,
      selected: this.selected,
      canCheck: canCheckSunset(this.round),
    };
  }

  start() {
    void this.ctx.instruct('drop.sunset.ask');
  }

  private select(i: number) {
    if (this.round.phase !== 'sort') return;
    this.selected = i;
    this.refresh();
    void this.ctx.say(`drop.sunset.clue.${this.round.cards[i]}`);
  }

  private place(shelf: Shelf) {
    if (this.selected === null || this.round.phase !== 'sort') return;
    this.round = assignSunset(this.round, this.selected, shelf);
    this.refresh();
    if (this.ctx.demo && sunsetMismatch(this.round) === -1) {
      this.ctx.finish({ misses: 0, hints: 0 });
      return;
    }
    void this.ctx.say(`drop.sunset.${shelf}`);
  }

  private checkSort() {
    const checked = checkSunset(this.round);
    if (checked === this.round) return;
    this.round = checked;
    this.selected = null;
    this.beginReveal();
  }

  private replaySort() {
    const replay = replaySunset(this.round);
    if (replay === this.round) return;
    this.round = replay;
    this.beginReveal();
  }

  private beginReveal() {
    this.elapsed = 0;
    this.clock.day.y = 0;
    this.cardNodes.forEach((node) => node.picture.progress(0));
    this.refresh();
    const firstWrong = sunsetMismatch(this.round);
    if (firstWrong !== -1) sfx.boing();
    void this.tellOutcomes(firstWrong);
  }

  private async tellOutcomes(firstWrong: number) {
    this.narrationDone = false;
    if (firstWrong !== -1) {
      this.narrating = firstWrong;
      this.showCards();
      await this.ctx.say(`drop.sunset.clue.${this.round.cards[firstWrong]}`);
      if (!this.ctx.alive) return;
    }
    for (const [i, id] of this.round.cards.entries()) {
      if (firstWrong !== -1 && i !== firstWrong) continue;
      this.narrating = i;
      this.showCards();
      await Promise.all([this.ctx.say(`drop.sunset.outcome.${id}`), this.ctx.tw.wait(1.1)]);
      if (!this.ctx.alive) return;
    }
    this.narrationDone = true;
  }

  private endReveal() {
    this.narrating = null;
    const wasCheck = this.round.phase === 'reveal';
    this.round = finishSunsetReveal(this.round);
    if (this.restartAfterReveal) {
      this.restartAfterReveal = false;
      this.restart();
      return;
    }
    this.refresh();
    if (this.round.phase === 'done' && wasCheck) void this.ctx.instruct('drop.sunset.done');
  }

  private finish() {
    const done = finishSunset(this.round);
    if (done === this.round) return;
    this.round = done;
    this.ctx.finish({ misses: done.misses, hints: done.hints });
  }

  askForHint() {
    if (this.round.phase !== 'sort') return;
    this.round = hintSunset(this.round);
    this.refresh();
    const { cards, glow } = this.round;
    if (glow === null) void this.ctx.say('drop.sunset.check');
    else void this.ctx.say(`drop.sunset.clue.${cards[glow]}`);
  }

  restart() {
    if (this.round.phase === 'reveal' || this.round.phase === 'replay') {
      this.restartAfterReveal = true;
      return;
    }
    this.round = restartSunset(this.round);
    this.selected = null;
    this.refresh();
    this.start();
  }

  private showCards() {
    const { phase, assignments, glow } = this.round;
    const sorting = phase === 'sort';
    this.cardNodes.forEach((node, i) => {
      node.eventMode = sorting ? 'static' : 'none';
      node.show(assignments[i], i === this.selected || i === this.narrating, i === glow);
      if (sorting) node.picture.progress(0);
    });
  }

  private refresh() {
    const { phase, cards, assignments, glow } = this.round;
    const glowShelf = glow === null ? null : SUNSET_CARDS[cards[glow]].shelf;
    const sorting = phase === 'sort';
    const done = phase === 'done';
    this.showCards();
    this.shelfNodes.forEach((node) => {
      node.eventMode = sorting ? 'static' : 'none';
      node.show(
        cards.filter((_, i) => assignments[i] === node.shelf),
        node.shelf === glowShelf,
      );
    });
    this.check.visible = !this.ctx.demo && sorting;
    this.check.alpha = canCheckSunset(this.round) ? 1 : 0.47;
    this.check.eventMode = canCheckSunset(this.round) ? 'static' : 'none';
    this.replay.visible = this.leaf.visible = done;
    if (sorting || done) this.clock.day.y = done ? 10 : 0;
  }

  update(dt: number) {
    const phase = this.round.phase;
    if (phase !== 'reveal' && phase !== 'replay') return;
    if (this.elapsed < SUNSET_TIME) {
      this.elapsed = Math.min(SUNSET_TIME, this.elapsed + dt);
      const t = this.elapsed / SUNSET_TIME;
      this.clock.day.y = 10 * t;
      this.cardNodes.forEach((node) => node.picture.progress(t));
    }
    if (this.elapsed === SUNSET_TIME && this.narrationDone) this.endReveal();
  }

  resize(view: View) {
    const layout = sunsetLayout(view);
    this.scenery.resize(view);
    this.clock.clock.position.set(layout.sun.x, layout.sun.y);
    this.cardNodes.forEach((node, i) => node.place(layout.cards[i]));
    this.shelfNodes.forEach((node, i) => node.place(layout.shelves[i]));
    for (const [node, box] of [
      [this.check, layout.action],
      [this.leaf, layout.action],
      [this.replay, layout.replay],
    ] as const) {
      node.position.set(box.x, box.y);
      node.hitArea = new Rectangle(-box.w / 2, -box.h / 2, box.w, box.h);
    }
    this.refresh();
  }

  showMove(): TouchIntent | null {
    return this.autotouch();
  }

  autotouch(): TouchIntent | null {
    if (this.round.phase === 'done') return { tap: { on: this.leaf } };
    if (this.round.phase !== 'sort') return null;
    const i = sunsetMismatch(this.round);
    if (i === -1) return this.ctx.demo ? null : { tap: { on: this.check } };
    if (i !== this.selected) return { tap: { on: this.cardNodes[i] } };
    const target = SUNSET_CARDS[this.round.cards[i]].shelf;
    return { tap: { on: this.shelfNodes[target === 'moves' ? 0 : 1] } };
  }

  destroy() {
    this.restartAfterReveal = false;
  }
}
