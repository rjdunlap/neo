import { Container, Graphics, Rectangle } from 'pixi.js';
import { swatch } from '../../art/palette';
import { star } from '../../art/shore';
import { sfx } from '../../audio/sfx';
import { draggable, type DragHandle } from '../../engine/drag';
import { onTap } from '../../engine/input';
import { Rng } from '../../engine/random';
import type { View } from '../../engine/view';
import { hinted, missOnRequest, newRequestTally, nextRequest, tally } from '../../progress/coach';
import type { Game, GameContext, GameModule, TouchIntent } from '../types';
import { paintBackdrop, thingArt, zoneArt } from './art';
import { layout, TARGET, ZONE_TARGET } from './layout';
import { dropResult, glowFor, makeScene, zonesFor, type PlaceZone, type Thing } from './logic';

const authoredShown = new Set<number>();
const repairTime = 0.65;

interface Prop {
  thing: Thing;
  node: Container;
  art: Container;
  ring: Graphics;
  fix?: Container;
  lift: number;
  /** Level 4: the drag handle, and where the fixed thing was let go (its repair glides from there). */
  drag?: DragHandle;
  from?: { x: number; y: number };
}

interface Zone {
  zone: PlaceZone;
  node: Container;
  ring: Graphics;
}

/** A dashed rounded square: the shape (not only a colour) says "this is a place to drop". */
function dashedSquare(g: Graphics, half: number, width: number, color: number) {
  const corners = [
    [-half, -half],
    [half, -half],
    [half, half],
    [-half, half],
  ];
  for (let side = 0; side < 4; side++) {
    const [x1, y1] = corners[side];
    const [x2, y2] = corners[(side + 1) % 4];
    for (let t = 0; t < 1; t += 0.2) {
      g.moveTo(x1 + (x2 - x1) * (t + 0.03), y1 + (y2 - y1) * (t + 0.03)).lineTo(
        x1 + (x2 - x1) * (t + 0.14),
        y1 + (y2 - y1) * (t + 0.14),
      );
    }
  }
  return g.stroke({ width, color, cap: 'round' });
}

class SillyScene implements Game {
  readonly hintLabel = 'Show me';
  private readonly root = new Container();
  private readonly backdrop = new Graphics();
  private readonly progress = new Graphics();
  private readonly repairs = new Container();
  private readonly props: Prop[];
  private readonly scene;
  private readonly count;
  private readonly found = new Set<Thing>();
  private readonly tried = new Set<Thing>();
  private readonly triedMoves = new Set<string>();
  /** Level 4 (Fix it): drag each wrong-place thing to its home zone. */
  private readonly fixing: boolean;
  private readonly zones: Zone[] = [];
  private holding = false;
  private readonly score = newRequestTally();
  private readonly artRng: Rng;
  private view: View;
  private geometry;
  private glowing: Thing | undefined;
  private repairing: Prop | undefined;
  private elapsed = 0;
  private clock = 0;
  private waitingForReason = false;
  private finished = false;

  constructor(private readonly ctx: GameContext) {
    this.view = ctx.view;
    this.scene = makeScene(ctx.level, ctx.rng, !!ctx.demo || !authoredShown.has(ctx.level));
    if (!ctx.demo) authoredShown.add(ctx.level);
    this.artRng = ctx.rng.clone();
    this.count = this.scene.things.filter((thing) => thing.kind === 'impossible').length;
    this.geometry = layout(this.view, this.scene.backdrop);
    this.backdrop.eventMode = this.repairs.eventMode = this.progress.eventMode = 'none';
    this.root.addChild(this.backdrop);
    this.fixing = ctx.level >= 4;
    if (this.fixing) {
      for (const zone of zonesFor(this.scene.backdrop)) {
        const node = new Container();
        const ring = new Graphics();
        node.addChild(zoneArt(zone, this.artRng), ring);
        node.eventMode = 'none';
        this.zones.push({ zone, node, ring });
        this.root.addChild(node);
      }
    }
    this.props = this.scene.things.map((thing) => {
      const node = new Container();
      const art = thingArt(thing.art, this.artRng);
      const ring = new Graphics();
      ring.eventMode = 'none';
      node.addChild(art, ring);
      node.hitArea = new Rectangle(-TARGET / 2, -TARGET / 2, TARGET, TARGET);
      const prop: Prop = { thing, node, art, ring, lift: 0 };
      if (this.fixing) {
        prop.drag = draggable(node, ctx.tw, {
          tapToPlace: true,
          onPick: () => this.pick(prop),
          onCancel: () => this.letGo(),
          onDrop: (x, y) => this.drop(prop, x, y),
        });
      } else onTap(node, () => this.tap(prop));
      this.root.addChild(node);
      return prop;
    });
    this.root.addChild(this.repairs, this.progress);
    ctx.stage.addChild(this.root);
    this.resize(ctx.view);
  }

  start() {
    if (this.fixing) void this.ctx.instruct('sillyfix.instruct.4');
    else void this.ctx.instruct(`sillyscene.instruct.${this.ctx.level as 1 | 2 | 3}`);
  }

  private nextThing() {
    return glowFor(this.scene, this.found, (slot) => this.geometry.slots[slot].x);
  }

  askForHint() {
    if (this.repairing || this.waitingForReason || this.finished) return;
    if (!this.nextThing()) return;
    this.showHint();
    void this.ctx.say(this.fixing ? 'sillyfix.hint' : 'sillyscene.hint');
  }

  private showHint() {
    const thing = this.nextThing();
    if (!thing || this.glowing === thing) return;
    this.glowing = thing;
    this.score.helped = true;
    hinted(this.score);
    this.drawProgress();
  }

  private busy() {
    return !!this.repairing || this.waitingForReason || this.finished;
  }

  /** Level 4: every prop lifts the same way, and all three home zones light while one is held. */
  private pick(prop: Prop) {
    if (this.busy() || this.found.has(prop.thing)) return;
    this.holding = true;
    this.drawProgress();
  }

  private letGo() {
    this.holding = false;
    this.drawProgress();
  }

  private zoneAt(x: number, y: number): PlaceZone | undefined {
    const half = ZONE_TARGET / 2;
    return this.zones.find(({ node }) => Math.abs(node.x - x) <= half && Math.abs(node.y - y) <= half)?.zone;
  }

  private drop(prop: Prop, x: number, y: number): boolean {
    this.letGo();
    const { thing } = prop;
    if (this.busy() || this.found.has(thing)) return false;
    const { result, counted } = dropResult(thing, this.zoneAt(x, y), this.tried, this.triedMoves);
    if (result === 'free') return false;
    if (result !== 'fixed') {
      if (!counted) return false;
      sfx.boing();
      if (missOnRequest(this.score)) this.showHint();
      void this.ctx.say(result === 'miss' ? thing.why : 'sillyfix.wrongZone');
      return false;
    }
    prop.from = { x, y };
    const home = prop.drag!.home;
    prop.node.position.set(home.x, home.y);
    prop.art.alpha = 0;
    this.triedMoves.clear();
    this.repair(prop);
    return true;
  }

  private tap(prop: Prop) {
    if (this.repairing || this.waitingForReason || this.finished) return;
    const { thing, art } = prop;
    if (this.found.has(thing)) return;
    prop.lift = 0.28;
    art.y = -11;
    if (thing.kind !== 'impossible') {
      if (this.tried.has(thing)) return;
      this.tried.add(thing);
      sfx.boing();
      if (missOnRequest(this.score)) this.showHint();
      void this.ctx.say(thing.why);
      return;
    }

    this.repair(prop);
  }

  /** A find: the star goes on its slot, and the right picture glides to where it belongs. */
  private repair(prop: Prop) {
    const { thing } = prop;
    if (thing.kind !== 'impossible') return;
    this.found.add(thing);
    this.tried.clear();
    this.glowing = undefined;
    nextRequest(this.score);
    this.repairing = prop;
    this.elapsed = 0;
    prop.fix = thingArt(thing.fix.art, this.artRng, thing.fix.to ? 88 : 108);
    prop.fix.alpha = 0;
    this.repairs.addChild(prop.fix);
    this.placeRepair(prop, 0);
    this.drawProgress();
    sfx.marimba(6 + this.found.size);
    this.ctx.pet.poke();
    this.waitingForReason = true;
    void this.ctx.say(thing.why).then(() => {
      if (!this.ctx.alive) return;
      this.waitingForReason = false;
      this.finishIfReady();
    });
  }

  private finishIfReady() {
    if (this.finished || this.repairing || this.waitingForReason || this.found.size !== this.count) return;
    this.finished = true;
    this.ctx.pet.cheer();
    this.ctx.finish(tally(this.score));
  }

  private placeRepair(prop: Prop, fraction: number) {
    const { thing, fix, art, node } = prop;
    if (!fix || thing.kind !== 'impossible') return;
    const start = prop.from ?? node;
    const zone = this.zones.find((item) => item.zone === thing.fix.to)?.node;
    const to = zone
      ? zone
      : thing.fix.to === 'water' || thing.fix.to === 'rock' || thing.fix.to === 'sand'
        ? this.geometry[thing.fix.to]
        : {
            x: node.x,
            y: node.y + (thing.art === 'risingApple' ? 78 : 0),
          };
    art.alpha = 1 - Math.min(1, fraction * 2.4);
    fix.alpha = Math.min(1, fraction * 4);
    fix.position.set(
      start.x + (to.x - start.x) * fraction,
      start.y + (to.y - start.y) * fraction - Math.sin(Math.PI * fraction) * 23,
    );
    fix.rotation = Math.sin(fraction * Math.PI) * (thing.fix.to ? 0.38 : 0.14);
  }

  private drawProgress() {
    for (const { thing, ring } of this.props) {
      ring.clear();
      if (this.found.has(thing)) {
        ring.circle(0, 0, 57).stroke({ width: 5, color: swatch.white.fill, alpha: 0.8 });
        star(ring, 45, -45, 1.1, swatch.yellow);
      } else if (thing === this.glowing) {
        ring.circle(0, 0, 58).stroke({ width: 9, color: swatch.yellow.light });
        ring.circle(0, 0, 62).stroke({ width: 3, color: swatch.yellow.line });
      }
    }
    const hintZone = this.glowing?.kind === 'impossible' ? this.glowing.fix.to : undefined;
    for (const { zone, ring } of this.zones) {
      ring.clear();
      if (zone === hintZone) {
        ring
          .roundRect(-ZONE_TARGET / 2, -ZONE_TARGET / 2, ZONE_TARGET, ZONE_TARGET, 22)
          .stroke({ width: 9, color: swatch.yellow.light });
        dashedSquare(ring, ZONE_TARGET / 2 + 5, 4, swatch.yellow.line);
      } else if (this.holding) dashedSquare(ring, ZONE_TARGET / 2, 4, swatch.blue.line);
    }
    this.progress.clear();
    if (this.count === 1) return;
    for (let i = 0; i < this.count; i++) {
      const x = this.view.w - 46 - i * 49;
      this.progress.circle(x, 54, 19).fill(swatch.white.light).stroke({ width: 4, color: swatch.blue.line });
      if (i < this.found.size) star(this.progress, x, 54, 0.9, swatch.yellow);
    }
  }

  update(dt: number) {
    this.clock += dt;
    for (const zone of this.zones) {
      zone.ring.alpha = this.glowing ? 0.82 + 0.18 * Math.sin(this.clock * 7) : 1;
    }
    for (const prop of this.props) {
      if (prop.drag) prop.drag.enabled = !this.busy() && !this.found.has(prop.thing);
      prop.lift = Math.max(0, prop.lift - dt);
      prop.art.y = -11 * (prop.lift / 0.28);
      prop.ring.alpha = prop.thing === this.glowing ? 0.82 + 0.18 * Math.sin(this.clock * 7) : 1;
    }
    if (!this.repairing) return;
    this.elapsed += dt;
    this.placeRepair(this.repairing, Math.min(1, this.elapsed / repairTime));
    if (this.elapsed >= repairTime) {
      this.repairing = undefined;
      this.finishIfReady();
    }
  }

  resize(view: View) {
    this.view = view;
    this.geometry = layout(view, this.scene.backdrop);
    paintBackdrop(this.backdrop, this.scene.backdrop, view, this.geometry);
    for (const { zone, node } of this.zones) {
      const at = this.geometry.zones[zone]!;
      node.position.set(at.x, at.y);
    }
    for (const prop of this.props) {
      const place = this.geometry.slots[prop.thing.slot];
      if (prop.drag) {
        prop.drag.cancel();
        prop.drag.home = { x: place.x, y: place.y };
        // A fix keeps gliding from where it was let go; after a turn, it starts from the slot.
        prop.from = undefined;
      }
      prop.node.position.set(place.x, place.y);
      this.placeRepair(prop, this.repairing === prop ? Math.min(1, this.elapsed / repairTime) : 1);
    }
    this.drawProgress();
  }

  /** Guided first play points at the bot's next move: `autotouch` here only reads the board. */
  showMove(): TouchIntent | null {
    return this.autotouch();
  }

  autotouch(): TouchIntent | null {
    if (this.repairing || this.waitingForReason || this.finished) return null;
    const prop = this.props.find((item) => item.thing === this.nextThing());
    if (!prop) return null;
    const thing = prop.thing;
    const zone = thing.kind === 'impossible' && this.zones.find((item) => item.zone === thing.fix.to);
    return zone ? { drag: { on: prop.node }, to: { on: zone.node } } : { tap: { on: prop.node } };
  }

  destroy() {
    for (const prop of this.props) prop.drag?.destroy();
    this.root.destroy({ children: true });
  }
}

/** The game itself, loaded when a round opens (`lazyCreate` in `index.ts`). */
export const create: GameModule['create'] = (ctx) => new SillyScene(ctx);
