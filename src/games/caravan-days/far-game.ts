import { Circle, Container, Graphics, Rectangle } from 'pixi.js';
import { swatch } from '../../art/palette';
import { sfx } from '../../audio/sfx';
import { onTap } from '../../engine/input';
import { ease } from '../../engine/tween';
import type { GameContext, TouchIntent } from '../types';
import type { LineId } from '../../content/voice-script';
import {
  cityArt,
  coatArt,
  counterArt,
  dayCardArt,
  dayStickArt,
  homeArt,
  hoofArt,
  hutArt,
  oasisArt,
  peaksArt,
  SAND,
  siteArt,
  snowArt,
  treeArt,
  wellArt,
} from './art';
import {
  checkWells,
  DAY,
  DAY_CARDS,
  days,
  ghostFor,
  goPass,
  minWells,
  nextPassMove,
  nextWellMove,
  passHint,
  passStart,
  wellHint,
  type PassMap,
  type PassPlan,
  type PassRoad,
  type PassState,
  type WellRoad,
  type WellsPlan,
  centre,
  SKIN,
  sunPoints,
  type Pt,
  type RoadLayout,
} from './logic';
import { CaravanBase, countLine } from './base';

/** Levels 6–7: choose the mountain pass or the long sand and guess the days (6); dig a well every day's walk (7). */
export class CaravanFar extends CaravanBase {
  /** Level 6: the chosen road and day card. */
  pass: PassState | null = null;
  /** Level 7: the marks with a well dug. */
  wells: number[] = [];
  bandNodes: Container[] = [];
  cardNodes: Container[] = [];
  siteNodes: Container[] = [];
  stickNode: Container | null = null;
  private counter: Container | null = null;

  constructor(ctx: GameContext) {
    super(ctx);
    if (this.plan.level === 6) this.pass = passStart();
  }

  /** Level 6's map in play. */
  get passMap(): PassMap {
    return (this.plan as PassPlan).maps[this.roadIndex];
  }

  /** Level 7's road in play. */
  get wellRoad(): WellRoad {
    return (this.plan as WellsPlan).roads[this.roadIndex];
  }

  private buildPass(l: RoadLayout) {
    const map = this.passMap;
    const [passBand, sandBand] = l.bands!;
    // Peaks behind the pass road, dunes under the sand road: scenery.
    const peaks = peaksArt(passBand.w * 0.62, 90);
    peaks.position.set(l.hut!.x, passBand.y + passBand.h - 6);
    peaks.eventMode = 'none';
    this.board.addChildAt(peaks, 0);
    // The two roads' tap bands: a road chooses itself, free and unlimited.
    this.bandNodes = [passBand, sandBand].map((r, i) => {
      const node = new Container();
      node.position.set(r.x + r.w / 2, r.y + r.h / 2);
      node.hitArea = new Rectangle(-r.w / 2, -r.h / 2, r.w, r.h);
      onTap(node, () => this.tapRoad(i === 0 ? 'pass' : 'sand'), { cooldown: 250 });
      this.board.addChildAt(node, 1);
      return node;
    });
    this.stopNodes = [
      this.stopNode(l.stops[0], homeArt(), null),
      this.stopNode(l.stops[1], cityArt(120, this.cityOpen), null),
    ];
    this.cityNode = this.stopNodes[1];
    // Inns: small huts close together on the pass (the hut at the top bigger), oases far apart round the sand.
    l.pass!.slice(1).forEach((leg) => {
      const top = leg.from === l.hut;
      const hut = hutArt(top ? 76 : 48);
      hut.position.set(leg.from.x, leg.from.y - (top ? 34 : 22));
      hut.eventMode = 'none';
      this.board.addChild(hut);
    });
    l.sand!.slice(1).forEach((leg, i) => {
      const o = oasisArt(map.landmarks[i % 2], 74);
      o.position.set(leg.from.x, leg.from.y - 18);
      o.eventMode = 'none';
      this.board.addChild(o);
    });
    if (map.snow) {
      const snow = snowArt(92);
      snow.position.set(l.hut!.x + 30, l.hut!.y - 104);
      this.board.addChild(snow);
    }
    const coat = coatArt(46);
    coat.position.set(l.hut!.x - 70, l.hut!.y - 30);
    coat.eventMode = 'none';
    this.board.addChild(coat);
    this.placeCamel({ x: l.start.x + 10, y: l.start.y + 50 }, 0.45);
    this.cardNodes = l.cards!.map((r, i) => {
      const node = new Container();
      node.position.copyFrom(centre(r));
      node.hitArea = new Rectangle(-r.w / 2, -r.h / 2, r.w, r.h);
      onTap(node, () => this.tapCard(DAY_CARDS[i]), { cooldown: 200 });
      this.board.addChild(node);
      return node;
    });
    this.placeGo(l, false);
    this.redrawPass();
  }

  private redrawPass() {
    const s = this.pass;
    const l = this.layoutNow;
    if (!s || !l?.bands || this.plan.level !== 6) return;
    this.bandNodes.forEach((node, i) => {
      for (const c of node.removeChildren()) c.destroy({ children: true });
      const chosen = s.road === (i === 0 ? 'pass' : 'sand');
      const r = l.bands![i];
      const g = new Graphics();
      g.roundRect(-r.w / 2, -r.h / 2, r.w, r.h, 40).fill({
        color: chosen ? swatch.yellow.fill : 0xffffff,
        alpha: chosen ? 0.4 : 0.12,
      });
      if (chosen)
        g.roundRect(-r.w / 2, -r.h / 2, r.w, r.h, 40).stroke({
          width: 5,
          color: swatch.orange.fill,
          alpha: 0.8,
        });
      node.addChild(g);
    });
    this.cardNodes.forEach((node, i) => {
      for (const c of node.removeChildren()) c.destroy({ children: true });
      node.addChild(dayCardArt(DAY_CARDS[i], 110, s.guess === DAY_CARDS[i]));
    });
    this.redrawGo(!!s.road && s.guess !== null);
  }

  /** Choose a road: free, unlimited; the pet names it (and the snow day, which is drawn). */
  tapRoad(road: PassRoad) {
    const s = this.pass;
    if (!s || this.finished || this.plan.level !== 6) return;
    const node = this.bandNodes[road === 'pass' ? 0 : 1];
    if (node) this.bob(node);
    if (this.busy) return;
    this.pass = { ...s, road };
    sfx.pop(road === 'pass' ? 8 : 5);
    void this.sayAll(
      road === 'pass'
        ? this.passMap.snow
          ? ['cd.pass', 'cd.snow-day']
          : ['cd.pass', 'cd.coat']
        : ['cd.sand'],
    );
    this.redrawPass();
  }

  /** Set the day card: free, and tapping another moves it. */
  tapCard(n: number) {
    const s = this.pass;
    if (!s || this.finished || this.plan.level !== 6) return;
    const node = this.cardNodes[DAY_CARDS.indexOf(n)];
    if (node) this.bob(node);
    if (this.busy) return;
    this.pass = { ...s, guess: n };
    sfx.marimba(n, 0.3);
    void this.ctx.say(countLine('cd.days', n, 7));
    this.redrawPass();
  }

  /** The help at level 6: the chosen road's suns counted aloud (the snow day too), with the right card glowing. */
  private async passCount() {
    const h = passHint(this.passMap, this.pass?.road ?? null);
    const map = this.passMap;
    const suns = h.road === 'pass' ? map.passLegs : days(map, 'sand');
    const ids: LineId[] = [
      'cd.help.pass',
      h.road === 'pass' ? 'cd.pass' : 'cd.sand',
      countLine('cd.suns', suns, 6),
    ];
    if (h.road === 'pass' && map.snow) ids.push('cd.snow-day');
    ids.push(countLine('cd.days', h.days, 7));
    await this.sayAll(ids);
  }

  private showCounter(n: number) {
    this.counter?.destroy({ children: true });
    const camel = this.camel;
    if (!camel) return;
    const c = counterArt(n, 'sun');
    c.position.set(camel.x, camel.y - 120);
    this.board.addChild(c);
    this.counter = c;
  }

  /** Go at level 6: the camel walks the chosen road a day at a time, the counter ticking; the snow day waits at the hut. */
  private async walkPass(road: PassRoad, guess: number) {
    const epoch = this.epoch;
    const l = this.layoutNow;
    const camel = this.camel;
    if (!l || !camel) return;
    this.busy = true;
    const map = this.passMap;
    const total = days(map, road);
    const result = goPass(map, road, guess);
    const stopAt = !result.right && result.short ? guess : total;
    const legs = road === 'pass' ? l.pass! : l.sand!;
    const foot = (p: Pt) => ({ x: p.x, y: p.y + 30 });
    if (road === 'pass') {
      const coat = coatArt(70);
      coat.position.set(-10, -40);
      camel.load.addChild(coat);
    }
    let day = 0;
    this.showCounter(0);
    walk: for (const leg of legs) {
      for (const p of sunPoints(leg)) {
        if (day >= stopAt) break walk;
        await this.walkTo(foot(p), this.stepSeconds);
        if (!this.live(epoch)) return;
        day++;
        sfx.marimba(3 + day, 0.35);
        this.showCounter(day);
      }
      if (day >= stopAt && leg !== legs[legs.length - 1]) break;
      await this.walkTo(foot(leg.to), this.stepSeconds * 0.6);
      if (!this.live(epoch)) return;
      if (road === 'pass' && map.snow && leg.to === l.hut && day < stopAt) {
        this.ctx.particles.burst(camel.x, camel.y - 80, {
          colors: [0xffffff, 0xd6dde4],
          count: 10,
          speed: [10, 50],
        });
        void this.ctx.say('cd.snow-day');
        await this.ctx.tw.wait(this.stepSeconds * 1.6);
        if (!this.live(epoch)) return;
        day++;
        sfx.marimba(3 + day, 0.35);
        this.showCounter(day);
      }
    }
    camel.scale.x = Math.abs(camel.scale.x);
    if (result.right) {
      this.cityOpen = true;
      this.redrawCity();
      sfx.bell(5, 0.25);
      sfx.bell(9, 0.25);
      this.ctx.particles.burst(camel.x, camel.y - 60, {
        colors: [swatch.yellow.fill, 0x9fd3f2, 0xffffff],
        count: 12,
      });
      const other: PassRoad = road === 'pass' ? 'sand' : 'pass';
      await this.sayAll([
        'cd.took-days',
        countLine('cd.days', total, 7),
        other === 'sand' ? 'cd.round-the-sand-was' : 'cd.over-the-pass-was',
        countLine('cd.days', days(map, other), 7),
      ]);
      if (!this.live(epoch)) return;
      await this.drink(epoch);
      if (!this.live(epoch)) return;
      this.nextRoad();
      return;
    }
    // Short: the city still ahead on the guessed day; long: here before then. Either way the camel walks home.
    if (result.short) await this.sayAll([countLine('cd.days', guess, 7), 'cd.still-ahead']);
    else await this.sayAll(['cd.got-here-before', countLine('cd.days', total, 7)]);
    if (!this.live(epoch)) return;
    await this.emptySkin(epoch);
    if (!this.live(epoch)) return;
    this.counter?.destroy({ children: true });
    this.counter = null;
    await this.walkTo({ x: l.start.x + 10, y: l.start.y + 50 }, this.stepSeconds * 2.5);
    if (!this.live(epoch)) return;
    camel.scale.x = Math.abs(camel.scale.x);
    for (const c of camel.load.removeChildren()) c.destroy({ children: true });
    this.tallies.miss();
    this.busy = false;
    if (this.tallies.glowing) void this.passCount();
    if (this.relayout) this.build();
    else this.redrawPass();
  }

  private buildWells(l: RoadLayout) {
    const road = this.wellRoad;
    const marks = l.marks!;
    const g = new Graphics();
    g.moveTo(marks[0].x, marks[0].y);
    for (let t = 1; t < marks.length; t++) g.lineTo(marks[t].x, marks[t].y);
    g.stroke({ width: 34, color: SAND.line, cap: 'round', join: 'round' });
    g.moveTo(marks[0].x, marks[0].y);
    for (let t = 1; t < marks.length; t++) g.lineTo(marks[t].x, marks[t].y);
    g.stroke({ width: 24, color: SAND.fill, cap: 'round', join: 'round' });
    this.roadLayer.addChild(g);
    marks.slice(1, -1).forEach((p) => {
      const h = hoofArt();
      h.position.copyFrom(p);
      this.roadLayer.addChild(h);
    });
    this.stopNodes = [
      this.stopNode(l.stops[0], homeArt(100), null),
      this.stopNode(l.stops[1], cityArt(110, this.cityOpen), null),
    ];
    this.cityNode = this.stopNodes[1];
    this.stickNode = this.stopNode(l.stick!, dayStickArt(l.stick!.w, l.stick!.h, DAY), () => {
      void this.ctx.say('cd.day-stick');
    });
    this.siteNodes = road.sites.map((_, i) => {
      const node = new Container();
      node.position.copyFrom(centre(l.sites![i]));
      node.hitArea = new Circle(0, 0, 55);
      onTap(node, () => this.tapSite(i), { cooldown: 200 });
      this.board.addChild(node);
      return node;
    });
    this.placeCamel({ x: marks[0].x, y: marks[0].y + 20 }, 0.45);
    this.placeGo(l, true);
    this.redrawWells();
  }

  private redrawWells() {
    if (this.plan.level !== 7) return;
    const road = this.wellRoad;
    this.siteNodes.forEach((node, i) => {
      for (const c of node.removeChildren()) c.destroy({ children: true });
      node.addChild(siteArt(110));
      if (this.wells.includes(road.sites[i])) {
        const w = wellArt(84);
        w.y = -6;
        node.addChild(w);
      }
    });
    this.counter?.destroy({ children: true });
    const go = this.layoutNow?.go;
    if (!go) return;
    const c = counterArt(this.wells.length, 'well');
    c.position.set(go.x - 80, go.y + go.h / 2);
    this.board.addChild(c);
    this.counter = c;
  }

  /** Dig a well on a site, or take it off: free and unlimited. */
  tapSite(i: number) {
    const node = this.siteNodes[i];
    if (!node || this.finished || this.plan.level !== 7) return;
    const site = this.wellRoad.sites[i];
    if (this.busy) {
      this.bob(node);
      return;
    }
    if (this.wells.includes(site)) {
      this.wobble(node);
      this.wells = this.wells.filter((w) => w !== site);
      sfx.pop(4);
    } else {
      this.bob(node);
      this.wells = [...this.wells, site].sort((a, b) => a - b);
      sfx.marimba(2 + i, 0.35);
    }
    this.redrawWells();
  }

  /** Done at level 7: the camel walks mark by mark, drinking at each well; a stretch longer than a day empties the skin. */
  private async walkWells() {
    const epoch = this.epoch;
    const l = this.layoutNow;
    const camel = this.camel;
    if (!l?.marks || !camel) return;
    this.busy = true;
    const road = this.wellRoad;
    const wells = this.wells.slice();
    const check = checkWells(road, wells);
    const end = check.ok ? road.length : check.from + DAY;
    const foot = (m: number) => ({ x: l.marks![m].x, y: l.marks![m].y + 20 });
    for (let m = 1; m <= end; m++) {
      await this.walkTo(foot(m), this.stepSeconds * 0.5);
      if (!this.live(epoch)) return;
      if (wells.includes(m)) {
        sfx.splash();
        if (check.ok) {
          const tree = treeArt(70);
          const p = centre(l.sites![road.sites.indexOf(m)]);
          tree.position.set(p.x + 46, p.y - 36);
          tree.scale.set(0.1);
          tree.eventMode = 'none';
          this.board.addChildAt(tree, this.board.getChildIndex(this.roadLayer) + 1);
          void this.ctx.tw.to(tree.scale, { x: 1, y: 1 }, { duration: 0.4, ease: ease.outBack });
        }
      }
    }
    camel.scale.x = Math.abs(camel.scale.x);
    if (check.ok) {
      this.cityOpen = true;
      this.redrawCity();
      sfx.bell(5, 0.25);
      sfx.bell(9, 0.25);
      this.ctx.particles.burst(camel.x, camel.y - 60, {
        colors: [swatch.yellow.fill, 0x9fd3f2, 0xffffff],
        count: 12,
      });
      await this.drink(epoch);
      if (!this.live(epoch)) return;
      if (check.extra > 0) {
        // Valid with extra wells: not a miss; a fewest placement shows faintly for a moment.
        const ghosts = ghostFor(road, wells)
          .filter((s) => !wells.includes(s))
          .map((s) => {
            const w = wellArt(84, true);
            const p = centre(l.sites![road.sites.indexOf(s)]);
            w.position.set(p.x, p.y - 6);
            w.eventMode = 'none';
            this.board.addChild(w);
            return w;
          });
        await this.sayAll(['cd.it-works', 'cd.planners-could', countLine('cd.wells', minWells(road), 7)]);
        if (!this.live(epoch)) return;
        await this.ctx.tw.wait(this.stepSeconds * 2);
        if (!this.live(epoch)) return;
        for (const w of ghosts) w.destroy();
      } else {
        await this.ctx.say('cd.it-works');
        if (!this.live(epoch)) return;
      }
      this.nextRoad();
      return;
    }
    // The long stretch: the skin runs dry a day past the last water; the stretch glows red-gold and the camel walks home.
    await this.emptySkin(epoch);
    if (!this.live(epoch)) return;
    const red = new Graphics();
    red.eventMode = 'none';
    red.moveTo(l.marks[check.from].x, l.marks[check.from].y);
    for (let m = check.from + 1; m <= check.to; m++) red.lineTo(l.marks[m].x, l.marks[m].y);
    red.stroke({ width: 18, color: 0xe0703a, alpha: 0.75, cap: 'round', join: 'round' });
    this.board.addChildAt(red, this.board.getChildIndex(this.roadLayer) + 1);
    await this.sayAll(['cd.too-long-stretch', countLine('cd.marks', check.to - check.from, 16)]);
    if (!this.live(epoch)) return;
    for (let m = end - 1; m >= 0; m--) {
      await this.walkTo(foot(m), this.stepSeconds * 0.22);
      if (!this.live(epoch)) return;
    }
    red.destroy();
    camel.scale.x = Math.abs(camel.scale.x);
    this.skinFull = SKIN;
    this.tallies.miss();
    if (this.tallies.glowing) void this.ctx.say('cd.help.wells');
    this.busy = false;
    if (this.relayout) this.build();
    else this.redrawWells();
  }

  protected clearMode() {
    this.bandNodes = [];
    this.cardNodes = [];
    this.siteNodes = [];
    this.stickNode = this.counter = null;
  }

  protected buildMode(l: RoadLayout) {
    if (this.plan.level === 6) this.buildPass(l);
    else this.buildWells(l);
  }

  protected roadCount() {
    const p = this.plan;
    return p.level === 6 ? p.maps.length : p.level === 7 ? p.roads.length : 1;
  }

  protected resetRoad(): LineId {
    if (this.plan.level === 6) {
      this.pass = passStart();
      return 'cd.next-pass';
    }
    this.wells = [];
    return 'cd.next-wells';
  }

  protected goOn() {
    if (this.plan.level === 6) {
      const s = this.pass!;
      if (!s.road || s.guess === null) {
        void this.ctx.say('cd.choose-first');
        return;
      }
      void this.walkPass(s.road, s.guess);
      return;
    }
    if (this.wells.length === 0) {
      void this.ctx.say('cd.dig-first');
      return;
    }
    void this.walkWells();
  }

  protected glowMode(ring: (node: Container, w: number, h: number) => void) {
    if (!this.tallies.glowing) return;
    if (this.plan.level === 6 && this.pass) {
      const node = this.cardNodes[DAY_CARDS.indexOf(passHint(this.passMap, this.pass.road).days)];
      if (node) ring(node, 110, 110);
    } else if (this.plan.level === 7) {
      const h = wellHint(this.wellRoad, this.wells);
      if ('done' in h) {
        if (this.goNode) ring(this.goNode, 140, 110);
      } else {
        const node = this.siteNodes[this.wellRoad.sites.indexOf(h.site)];
        if (node) ring(node, 110, 110);
      }
    }
  }

  /** The pet's Help: the road's one glow if not yet spent; at level 6 the chosen road's days counted aloud. */
  askForHint() {
    if (this.finished) return;
    const line: LineId = this.plan.level === 6 ? 'cd.help.pass' : 'cd.help.wells';
    // During a walk the answer is spoken but the glow (and its one hint) waits for the road to be hers again.
    if (this.busy) {
      void this.ctx.say(line);
      return;
    }
    this.tallies.help();
    if (this.plan.level === 6) {
      void this.passCount();
      return;
    }
    void this.ctx.say(line);
  }

  /** The ghost finger: a road, its day card, then Go; the fewest wells, then Done. */
  autotouch(): TouchIntent | null {
    if (this.finished || this.busy || !this.layoutNow) return null;
    if (this.plan.level === 6) {
      const move = nextPassMove(this.passMap, this.pass!);
      if ('go' in move) return this.goNode ? { tap: { on: this.goNode }, pause: 0.8 } : null;
      if ('road' in move) return { tap: { on: this.bandNodes[move.road === 'pass' ? 0 : 1] }, pause: 0.9 };
      return { tap: { on: this.cardNodes[DAY_CARDS.indexOf(move.card)] }, pause: 0.7 };
    }
    const move = nextWellMove(this.wellRoad, this.wells);
    if ('done' in move) return this.goNode ? { tap: { on: this.goNode }, pause: 0.8 } : null;
    return { tap: { on: this.siteNodes[this.wellRoad.sites.indexOf(move.site)] }, pause: 0.5 };
  }
}
