// Keep House level 3 ("Walk it"): put the kitchen and stable near enough for hot plates and fed horses.
import { Container, Rectangle } from 'pixi.js';
import { swatch } from '../../art/palette';
import { sfx } from '../../audio/sfx';
import { draggable, type DragHandle } from '../../engine/drag';
import { onTap } from '../../engine/input';
import { ease } from '../../engine/tween';
import type { GameContext, TouchIntent } from '../types';
import { figureArt, fixedArt, keepArt, spotArt, steamArt, tileArt } from './art';
import { AT_WORK_SOUND, clearChildren, contains, KeepBase } from './base';
import {
  askPlacement,
  centre,
  fixedRect,
  keep,
  place,
  SPOT,
  spotRects,
  startPlacement,
  stepsTo,
  TILE,
  walkTally,
  type KeepLayout,
  type PlacementState,
  type Spot,
  type WalkBrief,
} from './logic';

export class WalkGame extends KeepBase<WalkBrief> {
  placements: PlacementState[];
  placementIndex = 0;
  tileHeld = false;
  /** Keep it is shown (a cold arrival is waiting on her). */
  keepShown = false;
  tileNode: Container | null = null;
  private tileDrag: DragHandle | null = null;
  spotNodes: { near: Container; far: Container } | null = null;
  keepNode: Container | null = null;

  constructor(ctx: GameContext, brief: WalkBrief) {
    super(ctx, brief);
    this.placements = brief.placements.map(() => startPlacement());
  }

  get placement() {
    return this.placements[this.placementIndex];
  }

  get placementBrief() {
    return this.brief.placements[this.placementIndex];
  }

  get tally() {
    return walkTally(this.placements);
  }

  protected override isHolding() {
    return this.tileHeld;
  }

  protected override releaseDrags() {
    this.tileDrag?.destroy();
    this.tileDrag = null;
    this.tileHeld = false;
  }

  protected override resetNodes() {
    this.tileNode = null;
    this.keepNode = null;
    this.spotNodes = null;
  }

  protected buildBoard(l: KeepLayout) {
    const p = this.placementBrief;
    const f = fixedRect(p, l.yard!);
    const fixed = fixedArt(p.fixed, f.w, f.h);
    fixed.position.set(f.x, f.y);
    this.board.addChild(fixed);
    const spots = spotRects(p, l.yard!);
    const spotNode = (r: { x: number; y: number; w: number; h: number }) => {
      const node = new Container();
      node.position.copyFrom(centre(r));
      node.eventMode = 'none';
      this.board.addChild(node);
      return node;
    };
    this.spotNodes = { near: spotNode(spots.near), far: spotNode(spots.far) };
    this.redrawSpots();
    // The tile: in its tray slot, or on the spot it stands on.
    const tile = new Container();
    tile.addChild(tileArt(p.room, TILE.w));
    tile.hitArea = new Rectangle(-TILE.w / 2 - 8, -TILE.h / 2 - 8, TILE.w + 16, TILE.h + 16);
    const s = this.placement.spot;
    const home = s && this.placement.done ? centre(spots[s]) : centre(l.tile!);
    tile.position.set(home.x, home.y);
    this.board.addChild(tile);
    this.tileNode = tile;
    this.tileDrag = draggable(tile, this.ctx.tw, {
      onPick: () => {
        this.tileHeld = true;
        this.redrawSpots();
      },
      onMove: () => this.redrawSpots(),
      onDrop: (x, y) => this.dropTile(x, y),
    });
    this.tileDrag.enabled = !this.placement.done;
    const k = l.keep!;
    const keepNode = new Container();
    keepNode.position.copyFrom(centre(k));
    keepNode.addChild(keepArt(k.w, k.h));
    keepNode.hitArea = new Rectangle(-k.w / 2 - 8, -k.h / 2 - 8, k.w + 16, k.h + 16);
    onTap(keepNode, () => this.keepIt(), { cooldown: 400 });
    keepNode.visible = this.keepShown;
    this.board.addChild(keepNode);
    this.keepNode = keepNode;
  }

  private redrawSpots() {
    const l = this.layoutNow;
    if (!l?.yard || !this.spotNodes) return;
    const p = this.placementBrief;
    const spots = spotRects(p, l.yard);
    const t = this.tileNode;
    for (const s of ['near', 'far'] as const) {
      const node = this.spotNodes[s];
      clearChildren(node);
      const lit = this.tileHeld && !!t && contains(spots[s], t.x, t.y, 30);
      node.addChild(spotArt(SPOT.w, lit, s === 'near' && this.placement.hinted && !this.placement.done));
    }
  }

  private dropTile(x: number, y: number): boolean {
    this.tileHeld = false;
    const l = this.layoutNow;
    if (!l?.yard || this.finished || this.placement.done) {
      this.redrawSpots();
      return false;
    }
    const spots = spotRects(this.placementBrief, l.yard);
    const spot = (['near', 'far'] as const).find((s) => contains(spots[s], x, y, 30));
    this.redrawSpots();
    if (!spot) return false;
    this.placements[this.placementIndex] = place(this.placementBrief, this.placement, spot);
    void this.walkTo(spot);
    return true;
  }

  /** The tile snaps to its spot and the walk plays: the cook from the kitchen to the hall, or the horses from the gate to the stable. */
  private async walkTo(spot: Spot) {
    const epoch = this.epoch;
    const l = this.layoutNow;
    const t = this.tileNode;
    if (!l?.yard || !t) return;
    this.busy = true;
    this.tileDrag!.enabled = false;
    if (this.keepNode) this.keepNode.visible = false;
    this.keepShown = false;
    const p = this.placementBrief;
    const spots = spotRects(p, l.yard);
    const to = centre(spots[spot]);
    this.tileDrag!.home = to;
    await this.ctx.tw.to(t.position, { x: to.x, y: to.y }, { duration: 0.25, ease: ease.outBack });
    if (!this.live(epoch)) return;
    sfx.tick();
    const steps = stepsTo(p, spot);
    const hot = this.placement.arrived === 'hot';
    const fixed = fixedRect(p, l.yard);
    const fixedAt = { x: fixed.x + fixed.w / 2, y: fixed.y + fixed.h - 14 };
    const spotAt = { x: to.x, y: to.y + SPOT.h / 2 - 8 };
    const from = p.room === 'kitchen' ? spotAt : fixedAt;
    const dest = p.room === 'kitchen' ? fixedAt : spotAt;
    const walker = figureArt(p.room === 'kitchen' ? 'cook' : 'horse', true);
    walker.position.set(from.x, from.y);
    this.walkLayer.addChild(walker);
    const steam = steamArt(true);
    steam.position.set(p.room === 'kitchen' ? 34 : 0, p.room === 'kitchen' ? -70 : -130);
    if (p.room === 'kitchen') walker.addChild(steam);
    else steam.destroy();
    const stepSeconds = this.ctx.demo ? 0.18 : 0.45;
    for (let s = 1; s <= steps; s++) {
      const k = s / steps;
      sfx.tick();
      void this.ctx.tw
        .to(walker.scale, { y: 0.94 }, { duration: stepSeconds * 0.5 })
        .then(() => this.ctx.tw.to(walker.scale, { y: 1 }, { duration: stepSeconds * 0.5 }));
      await this.ctx.tw.to(
        walker.position,
        { x: from.x + (dest.x - from.x) * k, y: from.y + (dest.y - from.y) * k },
        { duration: stepSeconds, ease: ease.linear },
      );
      if (!this.live(epoch)) return;
      // From the far spot the steam is gone by the second step.
      if (!hot && s === 2 && p.room === 'kitchen')
        void this.ctx.tw.to(steam, { alpha: 0 }, { duration: stepSeconds });
    }
    if (hot) {
      sfx.tada();
      this.ctx.particles.burst(dest.x, dest.y - 80, {
        colors: [swatch.yellow.fill, swatch.orange.fill, 0xffffff],
        count: 12,
      });
      if (p.room === 'stable') AT_WORK_SOUND.horse();
      await this.ctx.say('kh.hot');
      if (!this.live(epoch)) return;
      await this.ctx.tw.wait(0.3);
      if (!this.live(epoch)) return;
      void this.nextPlacement();
      return;
    }
    sfx.sigh();
    void this.ctx.tw.to(walker, { alpha: 0.6 }, { duration: 0.3 });
    await this.ctx.say(p.room === 'kitchen' ? 'kh.cold' : 'kh.cold-horses');
    if (!this.live(epoch)) return;
    if (this.placement.done) {
      // Kept twice: the walk replayed cold and the placement stands as she left it.
      void this.nextPlacement();
      return;
    }
    void this.ctx.instruct('kh.ask-move');
    // The tile lifts back to her hand and Keep it appears.
    const home = centre(l.tile!);
    this.tileDrag!.home = home;
    await this.ctx.tw.to(t.position, { x: home.x, y: home.y }, { duration: 0.4, ease: ease.inOutSine });
    if (!this.live(epoch)) return;
    this.tileDrag!.enabled = true;
    if (this.keepNode) this.keepNode.visible = true;
    this.keepShown = true;
    this.busy = false;
    if (this.relayout) this.build();
  }

  keepIt() {
    if (this.finished || this.busy || !this.keepShown || this.placement.done || this.placement.spot !== 'far')
      return;
    const k = this.keepNode;
    if (k) {
      k.scale.set(0.94);
      void this.ctx.tw.to(k.scale, { x: 1, y: 1 }, { duration: 0.2, ease: ease.outBack });
    }
    this.placements[this.placementIndex] = keep(this.placement);
    const now = this.placement;
    if (now.done) {
      // Kept twice: the near spot glows (the placement's one hint, unless Help already spent it), the reason is said, and the far placement stands.
      this.redrawSpots();
      void this.ctx.say('kh.keep-shown');
    }
    void this.walkTo('far');
  }

  /** Called while busy: the next placement's yard, or the finish. */
  private async nextPlacement() {
    const epoch = this.epoch;
    this.tileDrag!.enabled = false;
    if (this.placementIndex + 1 >= this.placements.length) {
      this.celebrate();
      return;
    }
    await this.ctx.tw.wait(0.6);
    if (!this.live(epoch)) return;
    this.placementIndex++;
    this.keepShown = false;
    this.busy = false;
    clearChildren(this.walkLayer);
    this.build();
    // The next yard's opening line replaces the kitchen's instruction (or the move question), which no longer fits.
    void this.ctx.instruct('kh.next-stable');
  }

  askForHint() {
    if (this.finished || this.busy) return;
    this.placements[this.placementIndex] = askPlacement(this.placement);
    this.redrawSpots();
    void this.ctx.say('kh.help-near');
  }

  autotouch(): TouchIntent | null {
    if (this.finished || this.busy || !this.layoutNow) return null;
    if (this.placement.done || this.placement.spot || !this.tileNode || !this.spotNodes) return null;
    return { drag: { on: this.tileNode }, to: { on: this.spotNodes.near }, pause: 0.8 };
  }
}
