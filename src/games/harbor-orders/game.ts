import { Container, Graphics, Rectangle } from 'pixi.js';
import { cream, ink, swatch, wood } from '../../art/palette';
import { sfx } from '../../audio/sfx';
import { onTap } from '../../engine/input';
import type { View } from '../../engine/view';
import { tally } from '../../progress/coach';
import { finish, spring, squash } from '../../ui/buttons';
import { label } from '../../ui/text';
import type { Game, GameContext, GameModule, TouchIntent } from '../types';
import { boat, closedDoor, dock, goodArt, workshopArt } from './art';
import { layout, type Box } from './layout';
import {
  arrangement,
  deliveries,
  emptyPlan,
  generate,
  givenMornings,
  goodsWords,
  isLineUpPlan,
  listWords,
  MAX_MORNINGS,
  nextHint,
  planCounts,
  planFills,
  RoundCredit,
  send,
  sendWorking,
  shape,
  splitRowWords,
  stepGood,
  totals,
  WORKSHOPS,
  type Hint,
  type Plan,
} from './logic';

const WORKSHOP_LINES = ['harbor-orders.oar', 'harbor-orders.anchor', 'harbor-orders.bell'] as const;
const GOOD_COLORS = [swatch.orange, swatch.blue, swatch.purple] as const;
const BUTTONS = ['− Morning', '+ Morning', 'Help', 'Send it'] as const;

type Control = { node: Container; face: Container };
const GOODS_PLURAL = ['crates', 'boats', 'lanterns'] as const;

function control(parent: Container, action: () => void): Control {
  const node = new Container();
  const face = new Container();
  face.eventMode = 'none';
  node.addChild(face);
  parent.addChild(node);
  onTap(node, () => {
    squash(face);
    spring(face);
    action();
  });
  return { node, face };
}

function position(control: Control, box: Box, ...children: Container[]) {
  control.node.position.set(box.x, box.y);
  control.node.hitArea = new Rectangle(-box.w / 2, -box.h / 2, box.w, box.h);
  replace(control.face, ...children);
}

function replace(parent: Container, ...children: Container[]) {
  for (const child of parent.removeChildren()) child.destroy({ children: true });
  if (children.length) parent.addChild(...children);
}

function slab(box: Box, color: number, edge: number): Graphics {
  return new Graphics()
    .roundRect(-box.w / 2, -box.h / 2, box.w, box.h, 15)
    .fill(color)
    .stroke({ width: 3, color: edge });
}

function ring(box: Box): Graphics {
  return new Graphics()
    .roundRect(-box.w / 2 + 3, -box.h / 2 + 3, box.w - 6, box.h - 6, 13)
    .stroke({ width: 6, color: swatch.yellow.line })
    .roundRect(-box.w / 2 + 7, -box.h / 2 + 7, box.w - 14, box.h - 14, 10)
    .stroke({ width: 3, color: cream });
}

class Round implements Game {
  private readonly root = new Container();
  private readonly headers = new Container();
  private readonly note = new Container();
  private readonly jetty = new Container();
  private readonly ship = new Container();
  private readonly orderCard: Control;
  private readonly signs: Control[];
  private readonly squares: Control[][];
  private readonly buttons: Control[];
  private readonly board;
  private readonly shape;
  /** The goods on this board, in tapping order. */
  private readonly goods: number[];
  private readonly credit;
  private L;
  private hint: Hint | null = null;
  private noteText = '';
  private revision = 0;
  private autoHint = false;
  private sailing = false;
  private finished = false;
  private voyage = 0;
  private shipment = 0;
  readonly plan: Plan;
  private readonly given: boolean;
  /** Level 6: an early boat leaves after the first morning. */
  private readonly early: boolean;

  constructor(private readonly ctx: GameContext) {
    this.board = generate(ctx.level, ctx.rng);
    this.shape = shape(ctx.level);
    this.goods = Array.from({ length: this.shape.goods }, (_, good) => good);
    this.early = !!this.board.order.early;
    this.credit = new RoundCredit(this.shape.goods, this.early);
    this.given = givenMornings(ctx.level);
    this.plan = emptyPlan(this.shape.workshops, this.given ? this.board.solution.mornings : 1);
    this.L = this.place(ctx.view);
    ctx.stage.addChild(this.root);
    this.root.addChild(this.jetty, this.headers, this.note);
    const hull = boat();
    hull.scale.set(1.7);
    this.ship.addChild(hull);
    this.root.addChild(this.ship);
    this.orderCard = control(this.root, () => this.readOrder());
    const workshops = WORKSHOPS.slice(0, this.shape.workshops);
    this.signs = workshops.map((_, i) => control(this.root, () => this.readSign(i)));
    this.squares = workshops.map((_, i) =>
      Array.from({ length: this.L.rows[0].squares.length }, (_, j) =>
        control(this.root, () => this.choose(i, j)),
      ),
    );
    this.buttons = [
      control(this.root, () => this.changeMornings(-1)),
      control(this.root, () => this.changeMornings(1)),
      control(this.root, () => this.askForHint()),
      control(this.root, () => this.sendOrder()),
    ];
    this.noteText = this.idleNote();
    this.resize(ctx.view);
  }

  /** The school form (level 5) lays out only its given columns, at 100-unit targets. */
  private place(view: View) {
    const big = this.ctx.level === 5;
    const columns = big ? this.board.solution.mornings : MAX_MORNINGS;
    // A split order card has two more lines.
    const lines = this.shape.goods + (this.early ? 2 : 0);
    return layout(view, this.shape.workshops, lines, columns, big);
  }

  start() {
    void this.ctx.instruct('harbor-orders.start');
  }

  private get mornings() {
    return this.plan[0].length;
  }

  private get counts() {
    return planCounts(this.board.order, this.plan);
  }

  private get made() {
    return totals(this.board.order, this.counts);
  }

  private get full() {
    return planFills(this.board.order, this.counts);
  }

  private idleNote() {
    const n = this.board.solution.mornings;
    if (this.early)
      return 'Two boats today. The early boat leaves after the first morning and takes what that morning makes.';
    return this.given
      ? `The order needs ${n} mornings. Choose what each workshop makes.`
      : `Find the fewest mornings that can fill ${this.shape.goods === 2 ? 'both' : 'all three'} lines of the order.`;
  }

  private readOrder() {
    if (this.finished) return;
    const words = (counts: number[]) => listWords(counts.map((n, good) => goodsWords(n, good)));
    const { wanted, early } = this.board.order;
    this.noteText = early
      ? `The early boat asks for ${words(early.wanted)}. The last boat asks for ${words(wanted)}.`
      : `The order asks for ${words(wanted)}.`;
    this.drawNote();
    void this.ctx.say('harbor-orders.order');
  }

  private readSign(i: number) {
    if (this.finished) return;
    const rates = this.board.order.rates[i].map((n, good) => goodsWords(n, good));
    this.noteText = `The ${WORKSHOPS[i]} can make ${listWords(rates, 'or')} each morning.`;
    this.drawNote();
    const line = WORKSHOP_LINES[i];
    if (line) void this.ctx.say(line);
    else sfx.tick();
  }

  private changed(square = false) {
    this.revision++;
    this.autoHint = false;
    const row = square && this.hint?.kind === 'row' ? this.hint : null;
    if (row && this.counts[row.row].some((n, i) => n !== row.counts[i])) {
      this.noteText = this.rowWorking(row);
    } else {
      this.hint = null;
      this.noteText = this.idleNote();
    }
    this.draw();
  }

  private choose(i: number, j: number) {
    if (this.finished || j >= this.mornings) return;
    const good = stepGood(this.plan[i][j], this.shape.goods);
    this.plan[i][j] = good;
    sfx.pluck(2 + good * 2, 0.13);
    this.changed(true);
  }

  private changeMornings(delta: -1 | 1) {
    if (this.finished || this.given) return;
    if (this.mornings + delta < 1 || this.mornings + delta > MAX_MORNINGS) {
      sfx.tick();
      return;
    }
    this.plan.forEach((row) => {
      if (delta === -1) row.pop();
      else row.push(null);
    });
    sfx.tick();
    this.changed();
  }

  private sendOrder() {
    if (this.finished) return;
    const result = send(this.board.order, this.board.solution, this.plan);
    if (result.kind === 'ready') {
      void this.shipOrder();
      return;
    }
    const revision = ++this.revision;
    this.hint = null;
    const outcome = this.credit.miss(this.plan, result);
    this.noteText = sendWorking(result, outcome.ask);
    this.draw();
    this.autoHint = outcome.hint || this.autoHint;
    if (result.kind === 'spare') {
      if (outcome.ask) {
        sfx.bell(5, 0.22);
        void this.ctx.tw.wait(0.16).then(() => {
          if (this.ctx.alive) sfx.bell(7, 0.22);
        });
      } else {
        sfx.boing();
      }
    }
    const line = outcome.ask ? 'harbor-orders.fewer' : (`harbor-orders.${result.kind}` as const);
    void this.ctx.say(line).then(() => {
      if (this.autoHint && this.ctx.alive && revision === this.revision) {
        this.autoHint = false;
        this.showHint();
      }
    });
  }

  readonly hintLabel = 'Help';

  askForHint() {
    if (this.finished) return;
    this.revision++;
    this.autoHint = false;
    sfx.tick();
    this.showHint();
  }

  private showHint() {
    const { order, solution } = this.board;
    const hint = nextHint(order, solution, this.plan);
    this.hint = hint;
    this.credit.help(this.plan, hint);
    if (hint.kind === 'row') {
      this.noteText = this.rowWorking(hint);
      const revision = this.revision;
      const line = WORKSHOP_LINES[hint.row];
      if (line) {
        void this.ctx.say(line).then(() => {
          if (this.ctx.alive && revision === this.revision) void this.ctx.say('harbor-orders.row');
        });
      } else {
        void this.ctx.say('harbor-orders.row');
      }
    } else {
      const n = solution.mornings;
      this.noteText = {
        add: `The order needs at least ${n} mornings. Add a morning.`,
        remove: `${n} mornings are enough. Take a morning away.`,
        send: this.early ? 'This plan fills both boats. Send it.' : 'This plan fills the order. Send it.',
      }[hint.kind];
      void this.ctx.say(`harbor-orders.${hint.kind}`);
    }
    this.draw();
  }

  private rowWorking(hint: Extract<Hint, { kind: 'row' }>) {
    if (this.early) return splitRowWords(hint.row, hint.counts);
    const empty = this.board.solution.mornings - hint.counts.reduce((a, b) => a + b, 0);
    const jobs = [
      ...hint.counts.flatMap((n, good) => (n ? [`${n} for ${GOODS_PLURAL[good]}`] : [])),
      ...(empty ? [`${empty} left empty`] : []),
    ];
    return `The ${WORKSHOPS[hint.row]}: ${jobs.join(', ')}.`;
  }

  private async shipOrder() {
    this.finished = true;
    this.hint = null;
    const n = this.board.solution.mornings;
    this.noteText = this.early
      ? `Both boats are on their way. No plan fills them in ${n - 1} mornings.`
      : `${n} mornings. No plan fills this order in ${n - 1}.`;
    this.draw();
    const spoken = this.ctx.say('harbor-orders.done');
    // With two boats, the early one is loaded and leaves first.
    for (let trip = this.early ? 2 : 1; trip > 0; trip--) {
      this.voyage = 0;
      this.shipment = 0;
      this.sailing = false;
      this.drawShip();
      for (const good of this.goods) {
        await this.ctx.tw.wait(0.22);
        if (!this.ctx.alive) return;
        this.shipment++;
        sfx.bell(2 + good * 2 + (trip - 1) * 2, 0.24);
        this.drawShip();
      }
      this.sailing = true;
      if (trip > 1) {
        await this.ctx.tw.wait(1.2);
        if (!this.ctx.alive) return;
      }
    }
    await spoken;
    if (!this.ctx.alive) return;
    await this.ctx.say('harbor-orders.shortest');
    if (!this.ctx.alive) return;
    this.ctx.pet.cheer();
    this.ctx.finish(tally(this.credit.score));
  }

  private drawShip() {
    const { x, y, w } = this.L.jetty;
    this.ship.position.set(x - w * 0.16 + this.voyage * w * 0.65, y + 5);
    this.ship.alpha = 1 - this.voyage ** 3;
    for (const child of this.ship.children.slice(1)) child.destroy();
    for (const good of this.goods.slice(0, this.shipment)) {
      const cargo = goodArt(good);
      cargo.scale.set(0.56);
      cargo.position.set((good - (this.shape.goods - 1) / 2) * 22, -11);
      this.ship.addChild(cargo);
    }
  }

  update(dt: number) {
    if (!this.sailing || this.voyage >= 1) return;
    this.voyage = Math.min(1, this.voyage + dt / 1.1);
    const { x, y, w } = this.L.jetty;
    this.ship.position.set(x - w * 0.16 + this.voyage * w * 0.65, y + 5);
    this.ship.alpha = 1 - this.voyage ** 3;
  }

  resize(view: View) {
    this.L = this.place(view);
    const { jetty } = this.L;
    this.jetty.position.set(jetty.x, jetty.y);
    replace(this.jetty, dock(jetty.w, jetty.h));
    this.drawShip();
    this.draw();
  }

  private draw() {
    this.drawOrder();
    this.drawNote();
    const headers = this.L.rows[0].squares.slice(0, this.mornings).map((b, j) => {
      const t = label(`Morning ${j + 1}`, 19);
      t.position.set(b.x, this.L.headersY);
      return t;
    });
    replace(this.headers, ...headers, ...(this.early ? [this.deadline()] : []));
    this.L.rows.forEach((row, i) => {
      this.drawSign(i, row.sign);
      row.squares.forEach((box, j) => {
        this.squares[i][j].node.visible = j < this.mornings;
        if (j < this.mornings) this.drawSquare(i, j, box);
      });
    });
    this.drawButtons();
  }

  /** The early boat's deadline: a dashed line after the first morning, with a small flag above it. */
  private deadline() {
    const [a, b] = this.L.rows[0].squares;
    const x = (a.x + b.x) / 2;
    // From just below the header labels; the flag rises into the header row, clear of the note above it.
    const top = this.L.headersY + 10;
    const last = this.L.rows.at(-1)!.squares[0];
    const bottom = last.y + last.h / 2;
    const mark = new Graphics();
    for (let y = top; y < bottom; y += 14) mark.moveTo(x, y).lineTo(x, Math.min(y + 8, bottom));
    mark.stroke({ width: 4, color: swatch.red.line, cap: 'round' });
    mark
      .moveTo(x, top)
      .lineTo(x, top - 20)
      .stroke({ width: 3, color: ink, cap: 'round' })
      .poly([x, top - 20, x + 14, top - 15, x, top - 10])
      .fill(swatch.red.light)
      .stroke({ width: 2, color: swatch.red.line });
    return mark;
  }

  private orderLine(good: number, x: number, y: number, made: number, wanted: number, scale = 1) {
    const full = made >= wanted;
    const image = goodArt(good);
    image.scale.set(scale);
    image.position.set(x - 78 * scale, y);
    const counts = label(`${made} / ${wanted}`, 34 * scale);
    counts.position.set(x + 7 * scale, y);
    const r = 15 * scale;
    const cx = x + 84 * scale;
    const status = new Graphics().circle(cx, y, r).fill(full ? swatch.green.light : swatch.white.light);
    if (full) {
      status
        .moveTo(cx - 8 * scale, y)
        .lineTo(cx - 2 * scale, y + 6 * scale)
        .lineTo(cx + 8 * scale, y - 6 * scale)
        .stroke({ width: 4, color: swatch.green.line, cap: 'round', join: 'round' });
    } else {
      status.circle(cx, y, r - 2).stroke({ width: 2, color: swatch.white.line });
    }
    return [image, counts, status];
  }

  /** Level 6: Early boat and Last boat halves, side by side upright and stacked on the narrow card. */
  private drawSplitOrder() {
    const b = this.L.order;
    const face = slab(b, cream, wood.line);
    const { early, last } = deliveries(this.board.order, this.counts);
    const halves = [
      { title: 'Early boat', made: early!, wanted: this.board.order.early!.wanted },
      { title: 'Last boat', made: last, wanted: this.board.order.wanted },
    ];
    const stacked = b.w < 400;
    const parts = halves.flatMap((half, k) => {
      const cx = stacked ? 0 : (k - 0.5) * (b.w / 2);
      const top = stacked ? -b.h / 2 + k * (b.h / 2) : -b.h / 2;
      const span = stacked ? b.h / 2 : b.h;
      const title = label(half.title, stacked ? 25 : 22);
      title.position.set(cx, top + (stacked ? 20 : 15));
      const lineY = (good: number) =>
        stacked ? top + 54 + good * 40 : top + 50 + good * ((span - 58) / 2) - 2;
      const lines = this.goods.flatMap((good) =>
        this.orderLine(good, cx, lineY(good), half.made[good], half.wanted[good], stacked ? 0.85 : 0.72),
      );
      return [title, ...lines];
    });
    const divider = new Graphics();
    if (stacked) divider.moveTo(-b.w / 2 + 14, 0).lineTo(b.w / 2 - 14, 0);
    else divider.moveTo(0, -b.h / 2 + 10).lineTo(0, b.h / 2 - 10);
    divider.stroke({ width: 2, color: wood.line, alpha: 0.6 });
    position(this.orderCard, b, face, divider, ...parts);
  }

  private drawOrder() {
    if (this.early) {
      this.drawSplitOrder();
      return;
    }
    const b = this.L.order;
    const made = this.made;
    const face = slab(b, cream, wood.line);
    const title = label('Harbor order', 31);
    title.y = -b.h / 2 + 25;
    const compact = b.w < 400;
    const n = this.shape.goods;
    const items = this.goods.flatMap((good) => {
      const wanted = this.board.order.wanted[good];
      const full = made[good] >= wanted;
      const x = compact ? 0 : (good - (n - 1) / 2) * (n === 2 ? 300 : 205);
      const y = compact ? good * 45 - 10 - (n - 2) * 22 : 18;
      const image = goodArt(good);
      image.position.set(x - 78, y);
      const counts = label(`${made[good]} / ${wanted}`, 34);
      counts.position.set(x + 7, y);
      const status = new Graphics()
        .circle(x + 84, y, 15)
        .fill(full ? swatch.green.light : swatch.white.light);
      if (full) {
        status
          .moveTo(x + 76, y)
          .lineTo(x + 82, y + 6)
          .lineTo(x + 92, y - 6)
          .stroke({ width: 4, color: swatch.green.line, cap: 'round', join: 'round' });
      } else {
        status.circle(x + 84, y, 13).stroke({ width: 2, color: swatch.white.line });
      }
      return [image, counts, status];
    });
    position(this.orderCard, b, face, title, ...items);
  }

  private drawNote() {
    const b = this.L.note;
    const t = label(this.noteText, b.w < 400 ? 22 : 27, ink, '500');
    t.style.wordWrap = true;
    t.style.wordWrapWidth = b.w - 24;
    if (t.height > b.h - 12) t.scale.set((b.h - 12) / t.height);
    this.note.position.set(b.x, b.y);
    replace(this.note, slab(b, swatch.white.light, swatch.teal.line), t);
  }

  private drawSign(i: number, b: Box) {
    const face = slab(b, swatch.teal.line, ink);
    // The school board's taller signs spread their two lines apart.
    const spread = b.h / 88;
    const sign = workshopArt(i);
    sign.position.set(-52, -23 * spread);
    const title = label(WORKSHOPS[i], 24, cream);
    title.position.set(13, -23 * spread);
    const n = this.shape.goods;
    const rates = this.goods.flatMap((good) => {
      const x = (good - (n - 1) / 2) * (n === 2 ? 76 : 50);
      const image = goodArt(good);
      image.scale.set(n === 2 ? 0.67 : 0.5);
      image.position.set(x - (n === 2 ? 13 : 10), 16 * spread);
      const rate = label(String(this.board.order.rates[i][good]), n === 2 ? 25 : 22, cream);
      rate.position.set(x + (n === 2 ? 17 : 12), 16 * spread);
      return [image, rate];
    });
    const mark = this.hint?.kind === 'row' && this.hint.row === i;
    position(this.signs[i], b, face, sign, title, ...rates, ...(mark ? [ring(b)] : []));
  }

  private drawSquare(i: number, j: number, b: Box) {
    const good = this.plan[i][j];
    const color = good === null ? swatch.brown : GOOD_COLORS[good];
    const face = slab(b, color.light, color.line);
    if (good === null) {
      position(this.squares[i][j], b, face, closedDoor());
      return;
    }
    const image = goodArt(good);
    image.position.set(0, -13);
    const quantity = label(String(this.board.order.rates[i][good]), 27);
    quantity.y = 22;
    position(this.squares[i][j], b, face, image, quantity);
  }

  private drawButtons() {
    const ready = this.full;
    const colors = [swatch.brown, swatch.teal, swatch.yellow, ready ? swatch.green : swatch.white];
    const hints = ['remove', 'add', null, 'send'];
    this.buttons.forEach((button, i) => {
      const b = this.L.controls[i];
      button.node.visible = !this.given || i >= 2;
      button.node.alpha =
        (i === 0 && this.mornings === 1) || (i === 1 && this.mornings === MAX_MORNINGS) ? 0.55 : 1;
      const face = finish({ w: b.w, h: b.h, corner: 17 }, colors[i]);
      const text = label(BUTTONS[i], 25);
      const mark = this.hint && hints[i] === this.hint.kind;
      position(button, b, face, text, ...(mark ? [ring(b)] : []));
    });
  }

  /** Guided first play points at the bot's next move: `autotouch` here only reads the board. */
  showMove(): TouchIntent | null {
    return this.autotouch();
  }

  autotouch(): TouchIntent | null {
    if (this.finished) return null;
    const { mornings, plans } = this.board.solution;
    if (this.mornings < mornings) return this.tap(this.buttons[1]);
    if (this.mornings > mornings) return this.tap(this.buttons[0]);
    if (this.full) return this.tap(this.buttons[3]);
    const target = plans.find(
      (p) =>
        p.every((row) => row.reduce((a, b) => a + b, 0) === mornings) &&
        (this.ctx.level !== 7 || isLineUpPlan(this.board.order, p)),
    )!;
    for (const [i, row] of this.plan.entries()) {
      const wanted = arrangement(target[i], mornings, this.early);
      for (const [j, good] of row.entries()) {
        if (good !== wanted[j]) return this.tap(this.squares[i][j]);
      }
    }
    return null;
  }

  private tap({ node }: Control): TouchIntent {
    return { tap: { on: node, x: node.x, y: node.y }, pause: 0.19 };
  }

  destroy() {
    this.root.destroy({ children: true });
  }
}

/** The game itself, loaded when a round opens (`lazyCreate` in `index.ts`). */
export const create: GameModule['create'] = (ctx) => new Round(ctx);
