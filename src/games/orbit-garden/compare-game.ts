import { Container, Graphics, Rectangle } from 'pixi.js';
import { ink, swatch } from '../../art/palette';
import { sfx } from '../../audio/sfx';
import { onTap } from '../../engine/input';
import type { View } from '../../engine/view';
import { arrowIcon, checkIcon } from '../../ui/icons';
import { label } from '../../ui/text';
import type { Game, GameContext, TouchIntent } from '../types';
import {
  basketArt,
  dottedRing,
  drawFlightTrail,
  drawTossActionButton,
  drawTossButton,
  drawWorld,
  flowerArt,
  podArt,
} from './art';
import {
  COMPARE_SPEEDS,
  ComparisonProgress,
  type Height,
  HEIGHT_SPEEDS,
  HEIGHTS,
  type Pull,
  compareFlight,
  heightFlight,
  makeComparison,
  makeHeightComparison,
} from './compare-logic';
import { COMPARE_ADVANCE, COMPARE_BUTTON, comparisonLayout, toScreen } from './layout';
import { type Dir, type Ending, PLAYBACK_RATE, pointAt, WORLD_R } from './logic';

type Side = Pull | Height;
const COLORS = {
  weaker: swatch.blue,
  stronger: swatch.purple,
  higher: swatch.blue,
  lower: swatch.purple,
};
const TITLES: Record<Side, string> = {
  weaker: 'Weaker pull',
  stronger: 'Stronger pull',
  higher: 'Higher basket',
  lower: 'Lower basket',
};
const TOSS_COLORS = [swatch.orange, swatch.green, swatch.purple];
const END_WORDS: Record<Ending, string> = {
  landed: 'Landed',
  away: 'Left the garden',
  round: 'Went round',
  limit: 'Stopped',
};

function makeWorld(side: Side) {
  const panel = new Container({ label: side, eventMode: 'none' });
  const color = COLORS[side];
  const start = side === 'lower' ? { x: 0, y: HEIGHTS.lower } : { x: 0, y: 1 };
  const ground = new Graphics();
  const trail = new Graphics();
  const basket = basketArt(23);
  const pod = podArt(11);
  const title = label(TITLES[side], 28, color.line);
  const marks = new Graphics().circle(-10, 0, 5).fill(color.line);
  if (side === 'stronger') marks.circle(6, 0, 5).fill(color.line);
  marks.visible = side === 'weaker' || side === 'stronger';
  const heading = new Container();
  heading.addChild(title, marks);
  const ending = new Container({ visible: false });
  const result = label('', 25);
  const flower = flowerArt(color, 8);
  const arrow = arrowIcon(1, color.line);
  arrow.scale.set(0.42);
  const ring = new Graphics().circle(0, 0, 8).stroke({ width: 4, color: color.line });
  ending.addChild(flower, arrow, ring, result);
  panel.addChild(ground, trail, basket, pod, heading, ending);
  return {
    side,
    pull: side === 'weaker' || side === 'stronger' ? side : undefined,
    height: side === 'higher' || side === 'lower' ? side : undefined,
    start,
    color,
    panel,
    ground,
    trail,
    basket,
    pod,
    heading,
    title,
    marks,
    ending,
    result,
    flower,
    arrow,
    ring,
  };
}

type PairedFlight = ReturnType<typeof compareFlight>;

export class OrbitComparison implements Game {
  readonly hintLabel = 'Show a hint';
  private readonly root = new Container();
  private readonly mode: 'pull' | 'height';
  private readonly speeds: readonly (readonly number[])[];
  private readonly progress: ComparisonProgress;
  private readonly experiment: { dir: Dir; sides: readonly [Side, Side] };
  private readonly worlds;
  private readonly tosses;
  private readonly advanceButton = new Container({ label: 'advance' });
  private readonly advanceFace = new Graphics();
  private readonly advanceGlow = new Graphics();
  private readonly advanceText = label('Next garden', 23);
  private readonly advanceArrow = arrowIcon(1);
  private readonly finishCheck = checkIcon(ink);
  private layout;
  private flights: PairedFlight[] = [];
  private clock = 0;
  private selected: number | null = null;
  /** Undefined means no cue; null points to the advance action. */
  private glow: number | null | undefined;

  constructor(private readonly ctx: GameContext) {
    this.mode = ctx.level >= 6 ? 'height' : 'pull';
    if (this.mode === 'height') {
      const pair = makeHeightComparison(ctx.rng);
      this.experiment = { dir: pair.dir, sides: pair.heights };
      this.speeds = HEIGHT_SPEEDS;
    } else {
      const pair = makeComparison(ctx.rng);
      this.experiment = { dir: pair.dir, sides: pair.pulls };
      this.speeds = COMPARE_SPEEDS;
    }
    this.progress = new ComparisonProgress(this.speeds);
    this.worlds = this.experiment.sides.map(makeWorld);
    this.layout = comparisonLayout(ctx.view);
    for (const world of this.worlds) this.root.addChild(world.panel);

    this.tosses = TOSS_COLORS.map((color, i) => {
      const node = new Container({ label: `toss ${i + 1}` });
      const face = new Graphics();
      const glow = new Graphics()
        .roundRect(
          -COMPARE_BUTTON / 2 - 7,
          -COMPARE_BUTTON / 2 - 7,
          COMPARE_BUTTON + 14,
          COMPARE_BUTTON + 14,
          32,
        )
        .fill(swatch.yellow.light)
        .stroke({ width: 4, color: swatch.yellow.line });
      const tried = checkIcon(ink);
      tried.scale.set(0.45);
      tried.position.set(39, -39);
      node.addChild(glow, face, tried);
      node.interactiveChildren = false;
      node.hitArea = new Rectangle(-COMPARE_BUTTON / 2, -COMPARE_BUTTON / 2, COMPARE_BUTTON, COMPARE_BUTTON);
      onTap(node, () => this.launch(i));
      this.root.addChild(node);
      return { node, face, glow, tried, color };
    });

    this.advanceGlow
      .roundRect(
        -COMPARE_ADVANCE / 2 - 7,
        -COMPARE_BUTTON / 2 - 7,
        COMPARE_ADVANCE + 14,
        COMPARE_BUTTON + 14,
        32,
      )
      .fill(swatch.yellow.light)
      .stroke({ width: 4, color: swatch.yellow.line });
    drawTossActionButton(this.advanceFace, COMPARE_ADVANCE, COMPARE_BUTTON, false);
    this.advanceText.y = 16;
    for (const icon of [this.advanceArrow, this.finishCheck]) {
      icon.y = -16;
      icon.scale.set(0.72);
    }
    this.advanceButton.addChild(
      this.advanceGlow,
      this.advanceFace,
      this.advanceText,
      this.advanceArrow,
      this.finishCheck,
    );
    this.advanceButton.interactiveChildren = false;
    this.advanceButton.hitArea = new Rectangle(
      -COMPARE_ADVANCE / 2,
      -COMPARE_BUTTON / 2,
      COMPARE_ADVANCE,
      COMPARE_BUTTON,
    );
    onTap(this.advanceButton, () => this.advance());
    this.root.addChild(this.advanceButton);
    ctx.stage.addChild(this.root);
    this.resize(ctx.view);
    this.drawControls();
  }

  start() {
    if (this.mode === 'height') {
      void this.ctx.instruct(
        this.experiment.sides[0] === 'lower'
          ? 'orbit-garden.height.lower-left'
          : 'orbit-garden.height.lower-right',
      );
      return;
    }
    void this.ctx.instruct(
      this.experiment.sides[0] === 'weaker'
        ? 'orbit-garden.compare.weak-left'
        : 'orbit-garden.compare.weak-right',
    );
  }

  private launch(toss: number) {
    if (!this.progress.launch(toss)) return;
    this.clock = 0;
    this.selected = toss;
    this.glow = undefined;
    const speed = this.speeds[this.progress.board][toss];
    this.flights = this.experiment.sides.map((side) =>
      side === 'higher' || side === 'lower'
        ? heightFlight(speed, side, this.experiment.dir)
        : compareFlight(speed, side, this.experiment.dir),
    );
    this.ctx.pet.poke(true);
    sfx.whoosh();
    this.drawFlights();
    this.drawControls();
  }

  update(dt: number) {
    if (this.progress.active === null) return;
    this.clock += dt * PLAYBACK_RATE;
    this.drawFlights();
    if (this.flights.some((flight) => this.clock < flight.duration)) return;

    this.progress.settle();
    this.drawControls();
    if (this.mode === 'height') {
      const higher = this.flights[this.experiment.sides.indexOf('higher')].path.ending;
      const lower = this.flights[this.experiment.sides.indexOf('lower')].path.ending;
      if (higher === lower) {
        if (higher === 'landed') void this.ctx.say('orbit-garden.compare.both-landed');
        else if (higher === 'round') void this.ctx.say('orbit-garden.compare.both-round');
        else this.sayHeightSplit(higher, lower);
      } else if (higher === 'round' && lower === 'landed') {
        void this.ctx.say('orbit-garden.height.round-landed');
      } else if (higher === 'away' && lower === 'round') {
        void this.ctx.say('orbit-garden.height.away-round');
      } else {
        this.sayHeightSplit(higher, lower);
      }
      return;
    }
    const weaker = this.flights[this.experiment.sides.indexOf('weaker')].path.ending;
    const stronger = this.flights[this.experiment.sides.indexOf('stronger')].path.ending;
    if (weaker === stronger) {
      if (weaker === 'landed') void this.ctx.say('orbit-garden.compare.both-landed');
      else if (weaker === 'round') void this.ctx.say('orbit-garden.compare.both-round');
      else this.saySplit(weaker, stronger);
    } else if (weaker === 'round' && stronger === 'landed') {
      void this.ctx.say('orbit-garden.compare.round-landed');
    } else if (weaker === 'away' && stronger === 'round') {
      void this.ctx.say('orbit-garden.compare.away-round');
    } else {
      this.saySplit(weaker, stronger);
    }
  }

  private saySplit(weaker: Ending, stronger: Ending) {
    void this.ctx.say('orbit-garden.compare.split', {
      weaker: END_WORDS[weaker].toLowerCase(),
      stronger: END_WORDS[stronger].toLowerCase(),
    });
  }

  private sayHeightSplit(higher: Ending, lower: Ending) {
    void this.ctx.say('orbit-garden.height.split', {
      higher: END_WORDS[higher].toLowerCase(),
      lower: END_WORDS[lower].toLowerCase(),
    });
  }

  private drawFlights() {
    this.worlds.forEach((world, i) => {
      const flight = this.flights[i];
      const layout = this.layout.worlds[i];
      let at = world.start;
      const ending = flight && this.clock >= flight.duration ? flight.path.ending : undefined;
      if (flight) {
        const time = Math.min(flight.path.duration, this.clock * flight.clockScale);
        at = pointAt(flight.path, time);
        drawFlightTrail(world.trail, layout, flight.path, time, world.color);
      } else {
        world.trail.clear();
      }

      const p = toScreen(layout, at);
      world.pod.position.set(p.x, p.y);
      world.pod.rotation = flight ? Math.min(this.clock, flight.duration) * 3 : 0;
      world.ending.visible = ending !== undefined;
      if (ending && world.result.text !== END_WORDS[ending]) {
        world.result.text = END_WORDS[ending];
        const width = world.result.width;
        world.result.x = 12;
        for (const icon of [world.flower, world.arrow, world.ring]) icon.x = -width / 2 - 5;
        world.flower.visible = ending === 'landed';
        world.arrow.visible = ending === 'away';
        world.ring.visible = ending === 'round';
      }
    });
  }

  private drawControls() {
    const flying = this.progress.active !== null;
    this.tosses.forEach((toss, i) => {
      const selected = this.selected === i;
      drawTossButton(toss.face, COMPARE_BUTTON, toss.color, i + 1, selected);
      toss.glow.visible = this.glow === i;
      toss.tried.visible = this.progress.tried.has(i);
      toss.node.alpha = flying && !selected ? 0.65 : 1;
      toss.node.eventMode = flying || this.progress.done ? 'none' : 'static';
    });
    const last = this.progress.board === this.speeds.length - 1;
    this.advanceText.text = last ? 'Finish' : 'Next garden';
    this.advanceArrow.visible = !last;
    this.finishCheck.visible = last;
    this.advanceButton.visible = this.progress.canAdvance;
    this.advanceGlow.visible = this.glow === null;
  }

  askForHint() {
    if (!this.progress.hint()) return;
    this.glow = this.progress.suggest();
    this.drawControls();
    const line =
      this.glow !== null
        ? 'orbit-garden.compare.hint'
        : this.progress.board < this.speeds.length - 1
          ? 'orbit-garden.compare.hint-next'
          : 'orbit-garden.compare.hint-finish';
    void this.ctx.say(line);
  }

  private advance() {
    const next = this.progress.advance();
    if (!next) return;
    this.glow = undefined;
    if (next === 'finish') {
      this.drawControls();
      this.ctx.finish(this.progress.result);
      return;
    }
    this.flights = [];
    this.selected = null;
    sfx.tick();
    this.drawFlights();
    this.drawControls();
    this.start();
  }

  resize(view: View) {
    this.layout = comparisonLayout(view);
    const { radius } = this.layout;
    this.worlds.forEach((world, i) => {
      const layout = this.layout.worlds[i];
      const { cx, cy, scale } = layout;
      world.ground.position.set(cx, cy);
      world.ground.clear();
      dottedRing(world.ground, radius, world.color.line, 0.66);
      drawWorld(world.ground, WORLD_R * scale);
      const start = toScreen(layout, world.start);
      world.basket.position.set(start.x, start.y + 8);
      world.heading.position.set(cx, cy - radius - 29);
      if (world.marks.visible) {
        world.title.x = 10;
        world.marks.x = -world.title.width / 2 - 6;
      } else {
        world.title.x = 0;
      }
      world.ending.position.set(cx, cy + radius + 22);
    });
    this.tosses.forEach((toss, i) => toss.node.position.copyFrom(this.layout.tosses[i]));
    this.advanceButton.position.copyFrom(this.layout.advance);
    this.drawFlights();
  }

  showMove(): TouchIntent | null {
    if (this.progress.active !== null || this.progress.done) return null;
    const next = this.progress.suggest();
    return { tap: { on: next === null ? this.advanceButton : this.tosses[next].node }, pause: 0.5 };
  }

  autotouch() {
    return this.showMove();
  }

  destroy() {
    this.root.destroy({ children: true });
  }
}
