// Keep House level 6 ("Build the hall"): choose timber or stone for the lord's purse and stay, and watch the years.
import { Container, Graphics, Rectangle } from 'pixi.js';
import { Critter, CRITTERS } from '../../art/critter';
import { swatch } from '../../art/palette';
import { sfx } from '../../audio/sfx';
import type { LineId } from '../../content/voice-script';
import { onTap } from '../../engine/input';
import { ease } from '../../engine/tween';
import type { GameContext, TouchIntent } from '../types';
import { bagArt, figureArt, hallArt, keepArt, rowArt, yearBarArt, buildButtonArt } from './art';
import { clearChildren, KeepBase } from './base';
import {
  account,
  askBuild,
  BUILDS_ORDER,
  buildTally,
  centre,
  cost,
  fits,
  keepBuild,
  placeBuild,
  startBuild,
  YEAR_STEP,
  type Build,
  type BuildBrief,
  type BuildState,
  type Figure,
  type Hall,
  type KeepLayout,
  type Situation,
} from './logic';

/** The lords of level 6, island critters. */
const LORDS: (keyof typeof CRITTERS)[] = ['bunny', 'bear', 'pig', 'cow', 'cat', 'duck'];

export class BuildGame extends KeepBase<BuildBrief> {
  builds: BuildState[];
  buildIndex = 0;
  /** The row lifted on the card (level 6), and the rows looked at this situation. */
  lifted: Build | null = null;
  rowsSeen = new Set<Build>();
  keepShown = false;
  private askedWhich = false;
  rowNodes: Container[] = [];
  buildNode: Container | null = null;
  keepNode: Container | null = null;
  private strip = new Container();
  private site = new Container();
  /** The year and purse the playback shows, or null before a build. */
  private shown: { year: number; purse: number; hall: Hall } | null = null;

  constructor(ctx: GameContext, brief: BuildBrief) {
    super(ctx, brief);
    this.builds = brief.situations.map(() => startBuild());
  }

  get buildState() {
    return this.builds[this.buildIndex];
  }

  get situation(): Situation {
    return this.brief.situations[this.buildIndex];
  }

  get tally() {
    return buildTally(this.builds);
  }

  protected override onStart() {
    void this.introduceLord();
  }

  protected override resetNodes() {
    this.rowNodes = [];
    this.buildNode = null;
    this.keepNode = null;
    this.strip.removeFromParent();
    this.site.removeFromParent();
    clearChildren(this.strip);
    clearChildren(this.site);
  }

  protected buildBoard(l: KeepLayout) {
    this.board.addChild(this.strip, this.site);
    this.rowNodes = l.rows!.map((r, i) => {
      const node = new Container();
      node.position.copyFrom(centre(r));
      node.hitArea = new Rectangle(-r.w / 2 - 6, -r.h / 2 - 6, r.w + 12, r.h + 12);
      onTap(node, () => this.lookRow(BUILDS_ORDER[i]), { cooldown: 300 });
      this.board.addChild(node);
      return node;
    });
    const b = l.build!;
    const build = new Container();
    build.position.copyFrom(centre(b));
    build.hitArea = new Rectangle(-b.w / 2 - 6, -b.h / 2 - 6, b.w + 12, b.h + 12);
    onTap(build, () => this.doBuild(), { cooldown: 500 });
    this.board.addChild(build);
    this.buildNode = build;
    const k = l.keep!;
    const keepNode = new Container();
    keepNode.position.copyFrom(centre(k));
    keepNode.addChild(keepArt(k.w, k.h));
    keepNode.hitArea = new Rectangle(-k.w / 2 - 6, -k.h / 2 - 6, k.w + 12, k.h + 12);
    onTap(keepNode, () => this.keepBuildIt(), { cooldown: 500 });
    keepNode.visible = this.keepShown;
    this.board.addChild(keepNode);
    this.keepNode = keepNode;
    this.redrawRows();
    this.redrawStrip();
    this.redrawSite();
  }

  private redrawRows() {
    const l = this.layoutNow;
    if (!l?.rows) return;
    const s = this.buildState;
    const want = fits(this.situation);
    this.rowNodes.forEach((node, i) => {
      clearChildren(node);
      const b = BUILDS_ORDER[i];
      node.addChild(
        rowArt(b, l.rows![i].w, l.rows![i].h, this.lifted === b, s.hinted && b === want && !this.busy),
      );
      node.y = centre(l.rows![i]).y - (this.lifted === b ? 6 : 0);
    });
    if (this.buildNode) {
      clearChildren(this.buildNode);
      this.buildNode.addChild(
        buildButtonArt(l.build!.w, l.build!.h, !!this.lifted && !s.done && !this.busy, s.choice !== null),
      );
    }
  }

  /** The lord, the purse and the year bar; during playback the purse empties and the bar fills; a lifted row lays its life under the bar. */
  private redrawStrip() {
    const l = this.layoutNow;
    if (!l?.lord) return;
    clearChildren(this.strip);
    const sit = this.situation;
    const lord = new Critter(CRITTERS[LORDS[sit.lord % LORDS.length]]);
    lord.alive = false;
    lord.scale.set(0.45);
    lord.position.set(l.lord.x + 50, l.lord.y + l.lord.h - 6);
    this.strip.addChild(lord);
    const purse = this.shown ? this.shown.purse : sit.bags;
    const bx = l.lord.x + 120;
    for (let i = 0; i < sit.bags; i++) {
      const b = bagArt(54, i >= purse);
      b.position.set(bx + 24 + i * 50, l.lord.y + 56);
      this.strip.addChild(b);
    }
    const barW = Math.min(l.lord.w - 130, (sit.years / YEAR_STEP) * 48);
    const bar = yearBarArt(sit.years, this.shown ? this.shown.year + YEAR_STEP : 0, barW);
    bar.position.set(bx, l.lord.y + 80);
    this.strip.addChild(bar);
    if (this.lifted && !this.busy) {
      // The lifted row's life along the stay: timber's 15-year halls side by side, or stone's 8 building years then one hall to the end.
      const g = new Graphics();
      const per = barW / sit.years;
      const y = l.lord.y + 110;
      if (this.lifted === 'timber') {
        for (let t = 0; t < sit.years; t += 15)
          g.roundRect(bx + t * per + 2, y, Math.min(15, sit.years - t) * per - 4, 16, 6)
            .fill(0xc8935a)
            .stroke({ width: 2, color: 0x7a5530 });
      } else {
        g.roundRect(bx + 2, y, 8 * per - 4, 16, 6)
          .fill(0xd9b36a)
          .stroke({ width: 2, color: 0x9c7a35 });
        g.roundRect(bx + 8 * per + 2, y, (sit.years - 8) * per - 4, 16, 6)
          .fill(0xc9c3b8)
          .stroke({ width: 2, color: 0x8a837a });
      }
      this.strip.addChild(g);
    }
  }

  private redrawSite() {
    const l = this.layoutNow;
    if (!l?.site) return;
    clearChildren(this.site);
    const g = new Graphics();
    g.roundRect(l.site.x, l.site.y + l.site.h - 40, l.site.w, 40, 16).fill({ color: 0x8fc277, alpha: 0.8 });
    this.site.addChild(g);
    if (!this.shown) return;
    const hall = hallArt(this.shown.hall, Math.min(l.site.w - 150, 280));
    hall.position.set(l.site.x + l.site.w / 2 - 40, l.site.y + l.site.h - 24);
    this.site.addChild(hall);
  }

  /** A new situation: the lord says what the purse holds and how long the stay is. */
  private async introduceLord() {
    const epoch = this.epoch;
    const sit = this.situation;
    await this.ctx.say('kh.lord');
    if (!this.live(epoch)) return;
    await this.ctx.say(`kh.bags.${sit.bags}` as LineId);
    if (!this.live(epoch)) return;
    await this.ctx.say('kh.stay');
    if (!this.live(epoch)) return;
    await this.ctx.say(`kh.years.${sit.years}` as LineId);
    if (!this.live(epoch) || !this.askedWhich) return;
    // The last lord's "Which would you build?" was the instruction: this lord starts from the level's again,
    // unless she has already built while the lord was talking.
    this.askedWhich = false;
    if (!this.busy && !this.buildState.done) void this.ctx.instruct('kh.instruct.6');
  }

  /** The free look: the row lifts and its life is laid along the year bar; no total is spoken. */
  lookRow(b: Build) {
    if (this.finished || this.busy || this.buildState.done) return;
    this.lifted = b;
    this.rowsSeen.add(b);
    sfx.pop(b === 'timber' ? 6 : 8);
    void this.ctx.say(`kh.build.${b}` as LineId);
    this.redrawRows();
    this.redrawStrip();
  }

  doBuild() {
    if (this.finished || this.busy || this.buildState.done) return;
    const node = this.buildNode;
    if (node) {
      node.scale.set(0.94);
      void this.ctx.tw.to(node.scale, { x: 1, y: 1 }, { duration: 0.2, ease: ease.outBack });
    }
    if (!this.lifted) {
      sfx.shake();
      void this.ctx.say('kh.pick-build');
      for (const r of this.rowNodes)
        void this.ctx.tw
          .to(r, { rotation: 0.05 }, { duration: 0.08 })
          .then(() => this.ctx.tw.to(r, { rotation: 0 }, { duration: 0.3, ease: ease.outElastic }));
      return;
    }
    this.builds[this.buildIndex] = placeBuild(this.situation, this.buildState, this.lifted);
    void this.playYears(this.lifted);
  }

  keepBuildIt() {
    if (this.finished || this.busy || !this.keepShown || this.buildState.done || !this.buildState.choice)
      return;
    const k = this.keepNode;
    if (k) {
      k.scale.set(0.94);
      void this.ctx.tw.to(k.scale, { x: 1, y: 1 }, { duration: 0.2, ease: ease.outBack });
    }
    this.builds[this.buildIndex] = keepBuild(this.situation, this.buildState);
    this.lifted = this.buildState.choice;
    void this.playYears(this.buildState.choice!);
  }

  /** The years in 5-year steps: bags leave the purse as each hall goes up, timber greys and is rebuilt, stone stands in scaffolding, then the account. */
  private async playYears(b: Build) {
    const epoch = this.epoch;
    this.busy = true;
    this.keepShown = false;
    if (this.keepNode) this.keepNode.visible = false;
    const sit = this.situation;
    const acc = account(sit, b);
    this.redrawRows();
    const stepSeconds = this.ctx.demo ? 0.15 : 0.55;
    for (const [i, st] of acc.steps.entries()) {
      this.shown = { year: st.year, purse: st.purse, hall: st.hall };
      this.redrawStrip();
      this.redrawSite();
      if (st.event === 'built' || st.event === 'rebuilt' || st.event === 'building') sfx.knock();
      else if (st.event === 'rotted' || st.event === 'ran-out') sfx.pluck(1);
      else if (st.event === 'finished') sfx.bell(7, 0.4);
      else sfx.pluck(3 + (i % 5));
      await this.ctx.tw.wait(stepSeconds);
      if (!this.live(epoch)) return;
    }
    // The account: what it cost, and the hall at the end of the stay.
    await this.ctx.say('kh.spent');
    if (!this.live(epoch)) return;
    await this.ctx.say(`kh.bags.${acc.spent}` as LineId);
    if (!this.live(epoch)) return;
    await this.ctx.say(`kh.${acc.end}` as LineId);
    if (!this.live(epoch)) return;
    const s = this.buildState;
    const want = fits(sit);
    if (s.done && s.choice === want) {
      sfx.tada();
      const l = this.layoutNow!;
      this.ctx.particles.burst(l.site!.x + l.site!.w / 2, l.site!.y + 60, {
        colors: [swatch.yellow.fill, swatch.green.fill, 0xffffff],
        count: 14,
      });
      for (const [i, f] of (['cook', 'steward', 'ringer'] as Figure[]).entries()) {
        const a = figureArt(f, true);
        a.scale.set(0.55);
        a.position.set(l.site!.x + 40 + i * 50, l.site!.y + l.site!.h - 20);
        this.walkLayer.addChild(a);
      }
      await this.ctx.say('kh.cheer');
      if (!this.live(epoch)) return;
      void this.nextSituation();
      return;
    }
    if (s.done) {
      // Kept twice: the fitting row glows and the reason is said; the situation stands as she left it.
      this.busy = false;
      this.redrawRows();
      this.busy = true;
      await this.ctx.say(want === 'stone' ? 'kh.long-for-timber' : 'kh.short-for-stone');
      if (!this.live(epoch)) return;
      void this.nextSituation();
      return;
    }
    // The other choice: both accounts, then the question; Build again (free) or Keep it.
    await this.ctx.say(`kh.would-cost.${want}` as LineId);
    if (!this.live(epoch)) return;
    await this.ctx.say(`kh.bags.${cost(sit, want)}` as LineId);
    if (!this.live(epoch)) return;
    this.askedWhich = true;
    void this.ctx.instruct('kh.which-build');
    // The account stays on the site until she builds again.
    this.busy = false;
    this.keepShown = true;
    if (this.keepNode) this.keepNode.visible = true;
    this.redrawRows();
    this.redrawStrip();
    if (this.relayout) this.build();
  }

  private async nextSituation() {
    const epoch = this.epoch;
    if (this.buildIndex + 1 >= this.builds.length) {
      this.celebrate();
      return;
    }
    await this.ctx.tw.wait(this.ctx.demo ? 0.3 : 0.8);
    if (!this.live(epoch)) return;
    this.buildIndex++;
    this.lifted = null;
    this.rowsSeen.clear();
    this.shown = null;
    this.keepShown = false;
    this.busy = false;
    clearChildren(this.walkLayer);
    this.build();
    await this.ctx.say('kh.next-lord');
    if (this.live(this.epoch)) void this.introduceLord();
  }

  askForHint() {
    if (this.finished || this.busy || this.buildState.done) return;
    this.builds[this.buildIndex] = askBuild(this.buildState);
    this.redrawRows();
    void this.ctx.say('kh.help');
  }

  autotouch(): TouchIntent | null {
    if (this.finished || this.busy || !this.layoutNow || this.buildState.done || this.keepShown) return null;
    const want = fits(this.situation);
    const unseen = BUILDS_ORDER.find((b) => !this.rowsSeen.has(b));
    const row = (b: Build) => this.rowNodes[BUILDS_ORDER.indexOf(b)];
    if (unseen) return { tap: { on: row(unseen) }, pause: 1.0 };
    if (this.lifted !== want) return { tap: { on: row(want) }, pause: 0.8 };
    return this.buildNode ? { tap: { on: this.buildNode }, pause: 0.6 } : null;
  }
}
