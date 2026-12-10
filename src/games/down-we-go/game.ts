import { Container, Graphics, Rectangle, type Text } from 'pixi.js';
import { swatch } from '../../art/palette';
import { fishArt, turtleArt } from '../../art/animals';
import { sfx } from '../../audio/sfx';
import { draggable, type DragHandle } from '../../engine/drag';
import { onTap } from '../../engine/input';
import { ease } from '../../engine/tween';
import type { View } from '../../engine/view';
import type { Game, GameContext, GameModule, TouchIntent } from '../types';
import {
  colourDialArt,
  dialArt,
  dialHintArt,
  friendArt,
  glowFishArt,
  hoodArt,
  ledgeArt,
  lanternArt,
  markArt,
  paperFishArt,
  plateArt,
  shellArt,
  sproutArt,
} from './art';
import {
  allFound,
  findsFriend,
  glowHint,
  glowRound,
  glowTap,
  targets,
  testable,
  type GlowDive,
} from './glow';
import { colourHint, colourRound, fishOf, type Colour, type ColourDive, type Middle } from './colour';
import { bounds, dip, dipsRound, freshCopy, halvingKnot, isLit, parOf, proven, type DipDive } from './dips';
import { downLayout, type DownLayout } from './layout';
import { label } from '../../ui/text';
import {
  PETALS,
  aboveKnot,
  canGrow,
  compare,
  deepest,
  fadeFrom,
  halfOf,
  hintKnot,
  isFreeDialQuestion,
  lightKind,
  quarterOf,
  questionsFor,
  roundFor,
  shareOf,
  sixteenQuestions,
  type DialQ,
  type Dive,
  type Water,
} from './logic';

/** Spoken once a session: the first finish's reason, and the glowing fish. */
let whySaid = false;
let cloudySaid = false;
let limitsSaid = false;
let blueSaid = false;
let why5Said = false;
let share16Said = false;
/** Level 7, once a session: the guess before the blue fish, the blue line after it, the real-sea line; and the last middle colour. */
let colourGuessed = false;
let colourBlueSaid = false;
let colourShareSaid = false;
let lastMiddle: Middle | null = null;
/** Level 8, once a session: the logbook line on the first dive that opens with one. */
let logbookSaid = false;

const lerp = (a: number, b: number, t: number) => a + (b - a) * t;
function water(t: number, cloudy = false): number {
  const mix = (s: number, e: number, shift: number) =>
    Math.round(lerp((s >> shift) & 255, (e >> shift) & 255, t));
  const [a, b] = cloudy ? [0xa9c9c0, 0x55657a] : [0x79d0f2, 0x2f3f8f];
  return (mix(a, b, 16) << 16) | (mix(a, b, 8) << 8) | mix(a, b, 0);
}

class DownWeGo implements Game {
  private readonly dives: Dive[];
  private readonly qs: (DialQ & { water?: Water })[] = [];
  private qi = 0;
  private predicted = false;
  private predicting = false;
  private revealed = false;
  private peek = false;
  private hintSplit = false;
  private glowCard: number | null = null;
  private cards: Container[] = [];
  private plates: Container[] = [];
  private idx = 0;
  private d!: Dive;
  private measured: boolean[] = [];
  private at = 0;
  private ride = false;
  private busy = false;
  private moving = 0;
  private finished = false;
  private misses = 0;
  private hints = 0;
  private wrongs = 0;
  private glowKnot: number | null = null;
  private glowed = false;
  private view: View;
  private L!: DownLayout;
  private readonly kinds = new Set<string>();
  private t = 0;

  private readonly root = new Container();
  private dials: Graphics[] = [];
  private ledges: Container[] = [];
  private knotHits: Container[] = [];
  private lantern!: Container;
  private drag: DragHandle | null = null;
  private sprout: Container | null = null;
  // Level 7, Colours fade too (colour.ts): which fish hangs on each knot's ledge for the rest of the round.
  private hung: (Colour | null)[] = [];
  private hungNodes: Container[] = [];
  private sproutAt = -1;
  private friends: { node: Container; y: number; phase: number }[] = [];
  private glow = new Graphics();
  // Level 5, Who glows (glow.ts): the round's dives, the hood, and which knots she has seen hooded and which friends are found.
  private readonly glowDives: GlowDive[] = [];
  private g5!: GlowDive;
  private hooded = false;
  private hoodSaid = false;
  private seen: boolean[] = [];
  private found: boolean[] = [];
  private swimming = new Set<number>();
  /** Found friends in the order they swam up, which is their order beside the boat. */
  private foundOrder: number[] = [];
  private glowFriend: number | null = null;
  private hood: Container | null = null;
  private shade = new Graphics();
  private friendNodes: Container[] = [];
  // Level 8, Fewest dips (dips.ts): the round's three dives, the one in play, and its tally line.
  private dipDives: DipDive[] = [];
  private dd!: DipDive;
  private ended = false;
  private halveSaid = false;
  private bracket = false;
  private tally: Text | null = null;

  constructor(private readonly ctx: GameContext) {
    this.view = ctx.view;
    if (ctx.level === 7) {
      const pair = colourRound(ctx.rng, lastMiddle, !!ctx.demo);
      lastMiddle = pair.middle;
      this.dives = fishOf(pair);
    } else this.dives = ctx.level >= 4 ? [] : roundFor(ctx.level, ctx.rng, !!ctx.demo);
    if (ctx.level === 8) this.dipDives = dipsRound(ctx.rng);
    if (ctx.level === 4) this.qs = questionsFor(ctx.rng);
    if (ctx.level === 6) this.qs = sixteenQuestions(ctx.rng);
    if (ctx.level === 5) this.glowDives = glowRound(ctx.band === 'prek' ? 'prek' : 'school', ctx.rng);
    ctx.stage.addChild(this.root);
  }

  private isDialMode(): boolean {
    return this.ctx.level === 4 || this.ctx.level === 6;
  }

  /** Levels 1–3, 7 and 8 measure and place on the ledges. */
  private usesLedges(): boolean {
    return this.ctx.level < 4 || this.ctx.level === 7 || this.ctx.level === 8;
  }

  private get dips(): boolean {
    return this.ctx.level === 8;
  }

  private isFreeQuestion(): boolean {
    return isFreeDialQuestion(this.ctx.level, this.qi);
  }

  private currentQ(): DialQ & { water?: Water } {
    return this.qs[Math.min(this.qi, this.qs.length - 1)];
  }

  start() {
    this.begin();
  }

  private begin() {
    if (this.isDialMode()) return this.beginQuestion();
    if (this.ctx.level === 5) return this.beginGlow();
    if (this.ctx.level === 7) return this.beginFish();
    if (this.dips) return this.beginDips();
    this.d = this.dives[this.idx];
    this.predicting = this.ctx.level === 3 && this.idx === 1 && !this.predicted;
    this.measured = this.d.light.map((_, k) => k === 0);
    this.at = 0;
    this.wrongs = 0;
    this.glowKnot = null;
    this.glowed = false;
    this.sprout = null;
    this.sproutAt = -1;
    this.ride = this.ctx.level === 1;
    this.busy = false;
    this.build();
    if (this.predicting) {
      const w = this.d.water;
      void this.ctx.instruct('down.instruct.3b', { water: w });
      return;
    }
    if (this.ctx.level === 3) {
      if (this.idx === 0) void this.ctx.instruct('down.instruct.3a');
    } else if (this.ctx.level === 1) {
      if (this.idx === 0) void this.ctx.instruct('down.instruct.1');
    } else void this.ctx.instruct('down.instruct.2', { need: this.d.need });
  }

  /** Level 7: the next paper fish on the same rope. Dials she opened and fish already hung stay for the whole round. */
  private beginFish() {
    this.d = this.dives[this.idx];
    if (this.idx === 0) {
      this.measured = this.d.light.map((_, k) => k === 0);
      this.hung = this.d.light.map(() => null);
      this.at = 0;
    }
    this.predicting = this.idx === 2 && !colourGuessed;
    this.wrongs = 0;
    this.glowKnot = null;
    this.glowed = false;
    this.sprout = null;
    this.sproutAt = -1;
    this.ride = false;
    this.busy = false;
    this.build();
    if (this.predicting) return void this.ctx.instruct('downcolour.guess');
    const colour = (this.d as ColourDive).fish;
    if (this.idx === 0)
      void this.ctx.instruct('downcolour.instruct').then(() => {
        if (this.ctx.alive && !this.finished && this.idx === 0)
          return this.ctx.say('down.colour.fish', { colour });
      });
    else void this.ctx.say('down.colour.fish', { colour });
  }

  /** Level 8: a dive on the nine-knot rope, with the top, the floor and any logbook dial already open. */
  private beginDips() {
    this.dd = this.dipDives[this.idx];
    this.syncDips();
    this.at = 0;
    this.wrongs = 0;
    this.glowKnot = null;
    this.glowed = false;
    this.bracket = false;
    this.ended = false;
    this.sprout = null;
    this.sproutAt = -1;
    this.ride = false;
    this.busy = false;
    this.build();
    if (this.idx === 0) void this.ctx.instruct('downdips.instruct');
    else if (this.dd.logbook !== null && !logbookSaid) {
      logbookSaid = true;
      void this.ctx.say('downdips.logbook');
    }
  }

  /** The shared dive state the drawing reads (`d.light`, `measured`) follows the dive's open readings. */
  private syncDips() {
    const r = this.dd.readings;
    this.d = { light: r.map((v) => v ?? 0), need: this.dd.need, water: 'clear' };
    this.measured = r.map((v) => v !== null);
  }

  private tallyText(): string {
    const par = parOf(this.dd);
    const base = `Dips ${this.dd.dips} · fewest sure ${par}`;
    if (!this.ended) return base;
    return `${base} · ${this.dd.dips <= par ? 'on par' : 'over par'}`;
  }

  /** Level 5: a dive with friends. Pre-K rides the lantern past every knot first, as level 1; school opens dials only where it goes. */
  private beginGlow() {
    const g = (this.g5 = this.glowDives[this.idx]);
    this.d = { light: g.light, need: 0, water: 'clear' };
    this.measured = g.light.map((_, k) => k === 0);
    this.seen = g.light.map(() => false);
    this.found = g.friends.map(() => false);
    this.swimming.clear();
    this.foundOrder = [];
    this.hooded = false;
    this.hoodSaid = false;
    this.at = 0;
    this.wrongs = 0;
    this.glowed = false;
    this.glowFriend = null;
    this.ride = this.ctx.band === 'prek';
    this.busy = false;
    this.build();
    if (this.idx === 0) void this.ctx.instruct('down.instruct.5');
  }

  private beginQuestion() {
    const q = this.qs[this.qi];
    const w = q.water ?? 'clear';
    const top = this.ctx.level === 6 ? 16 : PETALS;
    this.d = { light: fadeFrom(top, w), need: 1, water: w };
    this.measured = this.d.light.map(() => true);
    this.at = 0;
    this.wrongs = 0;
    this.glowed = false;
    this.glowCard = null;
    this.hintSplit = false;
    this.revealed = false;
    this.peek = false;
    this.busy = false;
    this.root.position.set(0, 0);
    this.root.alpha = 1;
    this.build();
    this.lantern.y = this.L.knots[Math.max(0, aboveKnot(q))].y;
    if (this.ctx.level === 4) {
      if (this.qi === 0) void this.ctx.instruct('down.instruct.4');
      return;
    }
    if (this.qi === 0) void this.ctx.instruct('downsixteen.instruct.clear');
    else if (this.qi === 2) {
      if (!cloudySaid) {
        cloudySaid = true;
        void this.ctx.say('down.cloudy').then(() => {
          if (this.ctx.alive && !this.finished && this.qi === 2)
            return this.ctx.instruct('downsixteen.instruct.cloudy');
        });
      } else {
        void this.ctx.instruct('downsixteen.instruct.cloudy');
      }
    }
  }

  // Building -----------------------------------------------------------------------------

  private build() {
    this.drag?.destroy();
    this.drag = null;
    this.root.removeChildren().forEach((c) => c.destroy({ children: true }));
    const L = (this.L = downLayout(this.view, this.d.light.length, { grownup: this.dips })!);
    const v = this.view;
    const n = this.d.light.length;
    const cloudy = this.d.water === 'cloudy';
    const sea = new Graphics();
    sea.rect(0, 0, v.w, L.seaTop).fill(0xcdeeff);
    for (let k = 0; k < n; k++)
      sea.rect(0, L.seaTop + k * L.band, v.w, L.band + 1).fill(water(n === 1 ? 0 : k / (n - 1), cloudy));
    sea.rect(0, L.seaTop + n * L.band, v.w, v.h).fill(water(1, cloudy));
    const lvl5 = this.ctx.level === 5;
    const wallX = lvl5 ? v.w - 36 : L.wallX;
    sea.rect(wallX, L.seaTop, v.w - wallX, v.h).fill(0x6e5a66);
    sea
      .moveTo(L.ropeX, L.boat.y + 30)
      .lineTo(L.ropeX, L.knots[n - 1].y + 40)
      .stroke({ width: 6, color: 0xf3e6c8 });
    L.knots.forEach((p) => sea.circle(p.x, p.y, 12).fill(0xf3e6c8).stroke({ width: 3, color: 0xb59a6a }));
    // The boat on the calm top, and the need card beside it.
    sea
      .poly([
        L.boat.x - 80,
        L.boat.y,
        L.boat.x + 80,
        L.boat.y,
        L.boat.x + 56,
        L.boat.y + 34,
        L.boat.x - 56,
        L.boat.y + 34,
      ])
      .fill(swatch.red.fill)
      .stroke({ width: 4, color: swatch.red.line })
      .poly([L.boat.x - 6, L.boat.y - 8, L.boat.x - 6, L.boat.y - 70, L.boat.x + 44, L.boat.y - 8])
      .fill(0xffffff)
      .stroke({ width: 3, color: swatch.blue.line });
    if (cloudy)
      for (let i = 0; i < 40; i++)
        sea
          .circle(((i * 197) % v.w) | 0, L.seaTop + ((i * 83) % (n * L.band)), 3 + (i % 3))
          .fill({ color: 0xe8e0c8, alpha: 0.5 });
    this.root.addChild(sea);
    this.shade = new Graphics();
    this.shade.eventMode = 'none';
    this.root.addChild(this.shade);
    const card = new Container();
    card.addChild(
      new Graphics()
        .roundRect(-110, -56, 220, 112, 22)
        .fill(0xffffff)
        .stroke({ width: 4, color: swatch.teal.line }),
    );
    if (this.ctx.level === 7) {
      // The fish card: the fish in its colour beside a colour dial with only its petal ringed.
      const colour = (this.d as ColourDive).fish;
      const cf = paperFishArt(colour);
      cf.position.set(-50, 4);
      const cd = colourDialArt(5, 44, colour);
      cd.position.set(52, 0);
      card.addChild(cf, cd);
    } else {
      const cs = sproutArt();
      cs.position.set(-60, 34);
      cs.scale.set(0.8);
      const cd = dialArt(this.d.need, 44);
      cd.position.set(40, 0);
      for (const c of cd.children) if (c.alpha !== undefined) c.alpha = 1;
      card.addChild(cs, cd);
    }
    card.position.set(L.needCard.x, L.needCard.y);
    card.scale.set(L.needScale);
    card.eventMode = 'none';
    if (this.usesLedges()) this.root.addChild(card);
    else card.destroy({ children: true });

    // Friends: a fish near the top, a turtle in the middle, a small fish that glows by itself at the darkest knot.
    this.friends = [];
    const mk = (node: Container, k: number, dx: number) => {
      node.position.set(L.ropeX + dx, L.knots[k].y);
      node.eventMode = 'none';
      this.root.addChild(node);
      this.friends.push({ node, y: L.knots[k].y, phase: k * 1.7 });
    };
    if (!lvl5) {
      // Level 7 leaves out the orange friend, so the only coloured fish are her paper fish.
      if (this.ctx.level !== 7) {
        const fish = fishArt(swatch.orange);
        fish.scale.set(0.8);
        mk(fish, 0, 130);
      }
      if (n >= 4) mk(turtleArt(60), 1, 140);
      mk(glowFishArt(), n - 1, 120);
    }

    // Dials, then ledges, knot hit areas and the lantern.
    this.dials = L.dials.map((p) => {
      const g = new Graphics();
      g.position.set(p.x, p.y);
      g.eventMode = 'none';
      this.root.addChild(g);
      return g;
    });
    this.ledges = (this.usesLedges() ? L.ledges : []).map((p, k) => {
      const c = new Container();
      c.position.set(p.x, p.y);
      c.hitArea = new Rectangle(-L.ledge.w / 2, -L.ledge.h / 2, L.ledge.w, L.ledge.h);
      onTap(c, () => void (this.ctx.level === 7 ? this.onColourLedge(k) : this.onLedge(k)), {
        cooldown: 250,
      });
      this.root.addChild(c);
      return c;
    });
    this.knotHits = (this.isDialMode() ? [] : L.knots).map((p, k) => {
      const c = new Container();
      c.position.set(p.x, p.y);
      c.addChild(new Graphics().rect(-60, -L.band / 2, 120, L.band).fill({ color: 0xffffff, alpha: 0.001 }));
      c.hitArea = new Rectangle(-60, -L.band / 2, 120, L.band);
      onTap(
        c,
        () => {
          if (this.dips && this.busy) return;
          void this.moveTo(k);
        },
        { cooldown: 200 },
      );
      this.root.addChild(c);
      return c;
    });
    this.lantern = lanternArt();
    const cap = new Graphics()
      .moveTo(-26, -10)
      .quadraticCurveTo(0, -52, 26, -10)
      .lineTo(24, 22)
      .lineTo(-24, 22)
      .closePath()
      .fill(swatch.purple.fill)
      .stroke({ width: 4, color: swatch.purple.line });
    cap.visible = false;
    this.lantern.addChild(cap);
    this.lantern.position.set(L.ropeX, L.knots[this.at].y);
    this.lantern.scale.set(L.lantern / 110);
    this.glow = new Graphics();
    this.root.addChild(this.glow, this.lantern);
    if (!this.isDialMode())
      this.drag = draggable(this.lantern, this.ctx.tw, {
        lift: 0,
        keepGrab: true,
        onMove: (_x, y) => {
          this.lantern.x = L.ropeX;
          this.lantern.y = Math.max(L.knots[0].y, Math.min(L.knots[n - 1].y, y));
          // Level 8 opens a dial only where the lantern comes to rest.
          if (!this.dips) this.reach(this.nearest(this.lantern.y), false);
        },
        onDrop: (_x, y) => {
          if (this.dips && this.busy) return false;
          void this.moveTo(this.nearest(y));
          return true;
        },
      });
    if (this.drag) this.drag.home = { x: L.ropeX, y: L.knots[this.at].y };
    this.hungNodes = [];
    this.hung.forEach((c, k) => {
      if (c && this.ctx.level === 7) this.hungNodes.push(this.fishOn(k, c, false));
    });
    if (this.sproutAt >= 0) this.plant(this.sproutAt, false);
    this.drawDials();
    this.drawLedges();
    this.buildExtras();
    if (lvl5) this.buildGlow();
    if (this.dips) this.buildDips();
  }

  private drawTally() {
    const t = this.tally;
    if (!t || t.destroyed) return;
    t.scale.set(1);
    t.text = this.tallyText();
    if (t.width > this.L.tallyBox.w) t.scale.set(this.L.tallyBox.w / t.width);
  }

  /** Level 8's tally line and the logbook's flag left of its dial. */
  private buildDips() {
    const L = this.L;
    const t = (this.tally = label('', 36));
    t.position.set(L.tally.x, L.tally.y);
    t.eventMode = 'none';
    this.root.addChild(t);
    this.drawTally();
    const k = this.dd.logbook;
    if (k === null) return;
    const p = L.dials[k];
    const x = p.x - L.dialR - 14;
    const flag = new Graphics()
      .moveTo(x, p.y + 18)
      .lineTo(x, p.y - 20)
      .stroke({ width: 4, color: 0x5a4632 })
      .poly([x, p.y - 20, x - 22, p.y - 12, x, p.y - 4])
      .fill(swatch.red.fill)
      .stroke({ width: 2, color: swatch.red.line });
    flag.eventMode = 'none';
    this.root.addChild(flag);
  }

  /** Level 5's hood and friends; their looks are redrawn by `drawFriends`, so hooding never rebuilds the lantern's drag. */
  private buildGlow() {
    const L = this.L;
    this.hood = new Container();
    this.hood.position.set(L.hood.x, L.hood.y);
    this.hood.hitArea = new Rectangle(-L.hoodSize / 2, -L.hoodSize / 2, L.hoodSize, L.hoodSize);
    onTap(this.hood, () => void this.onHood(), { cooldown: 250 });
    this.root.addChild(this.hood);
    this.friendNodes = this.g5.friends.map((_, i) => {
      const c = new Container();
      c.hitArea = new Rectangle(-L.friend / 2, -L.friend / 2, L.friend, L.friend);
      onTap(c, () => void this.onFriend(i), { cooldown: 250 });
      this.root.addChild(c);
      return c;
    });
    this.drawFriends();
  }

  /** Where friend `i` waits on the rope: its knot's left or right slot, in table order. */
  private slotOf(i: number) {
    const k = this.g5.friends[i].knot;
    const before = this.g5.friends.slice(0, i).filter((x) => x.knot === k).length;
    return this.L.friendSlots[k][before];
  }

  /** The hood, the lantern's cap and glow, the deep shade, and each friend's look and kept mark. */
  private drawFriends() {
    if (this.ctx.level !== 5 || !this.hood) return;
    const L = this.L;
    const g = this.g5;
    this.hood.removeChildren().forEach((c) => c.destroy({ children: true }));
    this.hood.addChild(hoodArt(L.hoodSize, this.hooded));
    this.lantern.children[0].visible = !this.hooded;
    this.lantern.children[2].visible = this.hooded;
    const sh = this.shade.clear();
    if (this.hooded)
      g.light.forEach((v, k) => {
        if (v === 0 && this.measured[k])
          sh.rect(0, L.seaTop + k * L.band, this.view.w, L.band + 1).fill({ color: 0x1c1d5e, alpha: 0.55 });
      });
    this.friendNodes.forEach((node, i) => {
      const x = g.friends[i];
      node.removeChildren().forEach((c) => c.destroy({ children: true }));
      if (this.found[i]) {
        node.addChild(friendArt(x.kind, 'glow'));
        node.scale.set(0.6);
        node.eventMode = 'none';
        const spot = L.waiting[this.foundOrder.indexOf(i)] ?? L.waiting[0];
        if (!this.swimming.has(i)) node.position.set(spot.x, spot.y);
        return;
      }
      const dark = this.hooded && this.measured[x.knot] && testable(g, x.knot);
      const look = dark ? (x.glows ? 'glow' : 'outline') : 'lit';
      node.addChild(friendArt(x.kind, look));
      if (this.seen[x.knot] && !dark) {
        const m = markArt(!!x.glows);
        m.position.set(40, -38);
        node.addChild(m);
      }
      const p = this.slotOf(i);
      node.position.set(p.x, p.y);
      node.scale.set(1);
    });
  }

  /** Level 3's logbook, answer plates; level 4's dial cards. */
  private buildExtras() {
    const L = this.L;
    const lvl = this.ctx.level;
    this.plates = [];
    this.cards = [];
    if (lvl === 3 && this.idx === 1) {
      L.logbook.forEach((p, k) => {
        const g = dialArt(this.dives[0].light[k], L.logR);
        g.position.set(p.x, p.y);
        g.eventMode = 'none';
        this.root.addChild(g);
      });
    }
    if (this.predicting) {
      for (const k of this.ledges) k.visible = false;
      for (const k of this.knotHits) k.visible = false;
      this.lantern.visible = false;
      if (lvl !== 7) for (const g of this.dials) g.visible = false;
      ([true, false] as const).forEach((deeper, i) => {
        const c = plateArt(deeper, L.plate.w, L.plate.h, lvl === 7);
        c.position.set(L.plates[i].x, L.plates[i].y);
        c.hitArea = new Rectangle(-L.plate.w / 2, -L.plate.h / 2, L.plate.w, L.plate.h);
        onTap(c, () => void this.onPlate(deeper), { cooldown: 250 });
        this.root.addChild(c);
        this.plates.push(c);
      });
    }
    if (this.isDialMode()) {
      const q = this.currentQ();
      const six = lvl === 6;
      this.cards = q.options.map((opt, i) => {
        const c = new Container();
        c.addChild(
          new Graphics()
            .roundRect(-L.card.w / 2, -L.card.h / 2, L.card.w, L.card.h, 22)
            .fill(0x35508f)
            .stroke({ width: 4, color: swatch.teal.line }),
          dialArt(opt, six ? 62 : 52, false, six ? 16 : PETALS),
        );
        c.position.set(L.cards[i].x, L.cards[i].y);
        c.hitArea = new Rectangle(-L.card.w / 2, -L.card.h / 2, L.card.w, L.card.h);
        onTap(c, () => void this.onCard(i), { cooldown: 250 });
        this.root.addChild(c);
        return c;
      });
    }
  }

  private nearest(y: number): number {
    let best = 0;
    this.L.knots.forEach((p, k) => {
      if (Math.abs(p.y - y) < Math.abs(this.L.knots[best].y - y)) best = k;
    });
    return best;
  }

  private drawDials() {
    const six = this.ctx.level === 6;
    const dialR = six ? this.L.dialR6 : this.L.dialR;
    const petals = six ? 16 : PETALS;
    this.dials.forEach((g, k) => {
      g.removeChildren().forEach((c) => c.destroy());
      if (this.isDialMode()) {
        const q = this.currentQ();
        const val = q.shown[k];
        if (val === undefined) return;
        if (val === null && !this.revealed) {
          if (this.peek) {
            g.addChild(dialArt(q.answer, dialR, false, petals));
            const sh = shellArt(dialR);
            sh.position.set(dialR * 0.45, -dialR * 0.45);
            sh.alpha = 0.85;
            g.addChild(sh);
            return;
          }
          return void g.addChild(shellArt(dialR));
        }
        if (this.hintSplit && k === aboveKnot(q)) {
          if (six)
            return void g.addChild(dialHintArt(val ?? q.answer, dialR, shareOf(q.water ?? 'clear') as 2 | 4));
          g.addChild(dialArt(val ?? q.answer, dialR, false, petals));
          g.addChild(
            new Graphics().moveTo(0, -dialR).lineTo(0, dialR).stroke({ width: 5, color: swatch.blue.line }),
          );
          return;
        }
        g.addChild(dialArt(val ?? q.answer, dialR, false, petals));
        return;
      }
      if (this.ctx.level === 7)
        return void g.addChild(colourDialArt(this.d.light[k], this.L.dialR, undefined, !this.measured[k]));
      g.addChild(dialArt(this.measured[k] ? this.d.light[k] : 0, this.L.dialR, !this.measured[k]));
    });
  }

  private drawLedges() {
    this.ledges.forEach((c, k) => {
      c.removeChildren().forEach((x) => x.destroy());
      const lit = !this.ride || this.measured[k];
      const g = ledgeArt(this.L.ledge.w, this.L.ledge.h, lit);
      c.addChild(g);
      c.alpha = this.ride ? 0.7 : 1;
    });
  }

  private plant(k: number, droop: boolean): Container {
    this.sprout?.destroy({ children: true });
    const s =
      this.ctx.level === 7 ? this.fishOn(k, (this.d as ColourDive).fish, droop) : this.sproutOn(k, droop);
    this.sprout = s;
    this.sproutAt = k;
    return s;
  }

  private sproutOn(k: number, droop: boolean): Container {
    const s = sproutArt(droop);
    const p = this.L.ledges[k];
    s.position.set(p.x, p.y - this.L.ledge.h / 2 + 30);
    s.scale.set(Math.min(1, this.L.ledge.h / 110));
    s.eventMode = 'none';
    this.root.addChild(s);
    return s;
  }

  /** Level 7: a paper fish on knot `k`'s ledge, in its colour or grey. */
  private fishOn(k: number, colour: Colour, grey: boolean): Container {
    const s = paperFishArt(colour, grey);
    const p = this.L.ledges[k];
    s.position.set(p.x, p.y - 14);
    s.eventMode = 'none';
    this.root.addChild(s);
    return s;
  }

  // Play ---------------------------------------------------------------------------------

  /** The lantern reaches a knot: its dial opens and stays open for the rest of the dive. */
  private reach(k: number, tone = true) {
    if (this.dips) return this.dipAt(k);
    if (this.measured[k]) return;
    this.measured[k] = true;
    if (tone) sfx.pop(9 - k);
    this.drawDials();
    const kind = lightKind(this.d.light[k]);
    if (this.ctx.level !== 7 && !this.kinds.has(kind)) {
      this.kinds.add(kind);
      void this.ctx.say(`down.knot.${kind}` as 'down.knot.lots').then(() => {
        if (kind === 'none' && this.ctx.alive) return this.ctx.say('down.glow');
      });
    }
    if (this.ride && this.measured.every(Boolean)) {
      this.ride = false;
      this.drawLedges();
      sfx.sparkle();
    }
    if (this.ctx.level === 5) {
      this.markSeen();
      this.drawFriends();
    }
  }

  /** Level 8: the lantern rests at knot `k`; a shut dial opens (one dip) and the careful cove answers. */
  private dipAt(k: number) {
    if (this.ended || this.at !== k || !dip(this.dd, k, this.ctx.rng)) return;
    sfx.pop(9 - k);
    this.syncDips();
    this.glowKnot = null;
    this.bracket = false;
    this.drawDials();
    this.drawTally();
  }

  /** With the lantern hooded, every dark knot whose dial is open is seen: its friends' glow (or none) is evidence from now on. */
  private markSeen() {
    if (!this.hooded) return;
    this.g5.light.forEach((_, k) => {
      if (this.measured[k] && testable(this.g5, k)) this.seen[k] = true;
    });
    if (!blueSaid && this.g5.friends.some((x) => x.glows && this.seen[x.knot])) {
      blueSaid = true;
      void this.ctx.say('down.blue');
    }
  }

  private setHood(on: boolean) {
    this.hooded = on;
    this.markSeen();
    this.drawFriends();
  }

  /** The hood: always free, as often as she likes, even while the lantern moves. */
  private async onHood() {
    if (this.finished) return;
    const hood = this.hood;
    if (hood) {
      hood.scale.set(0.92);
      void this.ctx.tw.to(hood.scale, { x: 1, y: 1 }, { duration: 0.2, ease: ease.outBack });
    }
    if (this.hooded) {
      sfx.pop(7);
      return this.setHood(false);
    }
    sfx.whoosh();
    this.setHood(true);
    if (!this.hoodSaid) {
      this.hoodSaid = true;
      await this.ctx.say('down.hooded');
    }
  }

  /** A friend tapped: free unless her own hooded look already showed it does not glow (`glowTap` in glow.ts). */
  private async onFriend(i: number) {
    if (this.busy || this.finished || this.found[i]) return;
    const node = this.friendNodes[i];
    void this.ctx.tw.to(node, { rotation: 0.18 }, { duration: 0.08 }).then(() => {
      if (this.ctx.alive && !node.destroyed)
        void this.ctx.tw.to(node, { rotation: 0 }, { duration: 0.2, ease: ease.outBack });
    });
    if (this.ride) {
      sfx.boing();
      return void this.ctx.say('down.ride');
    }
    const x = this.g5.friends[i];
    const t = glowTap(this.g5, i, this.seen, this.found);
    this.busy = true;
    if (t === 'daylit') {
      sfx.pop(5);
      if (!this.measured[x.knot]) await this.moveTo(x.knot);
      if (!this.ctx.alive) return;
      await this.ctx.say('down.daylit');
      if (this.ctx.alive) this.busy = false;
      return;
    }
    if (t === 'predict-own' || t === 'predict-lit') {
      // A prediction: the lantern goes there and hoods itself for a moment, so she sees.
      if (!this.measured[x.knot] || this.at !== x.knot) await this.moveTo(x.knot);
      if (!this.ctx.alive) return;
      const was = this.hooded;
      sfx.whoosh();
      this.setHood(true);
      await this.ctx.tw.wait(0.9);
      if (!this.ctx.alive) return;
      if (t === 'predict-own') {
        await this.swimUp(i);
        if (!this.ctx.alive) return;
      } else {
        await this.ctx.say('down.lit');
        if (!this.ctx.alive) return;
      }
      this.setHood(was);
      if (t === 'predict-own') return this.afterFound();
      this.busy = false;
      return;
    }
    if (findsFriend(t)) {
      await this.swimUp(i);
      if (!this.ctx.alive) return;
      return this.afterFound();
    }
    // A friend her own hooded look showed not glowing: one miss.
    sfx.boing();
    this.misses++;
    this.wrongs++;
    await this.ctx.say('down.wrongGlow');
    if (!this.ctx.alive) return;
    if (this.wrongs >= 2 && !this.glowed) {
      this.glowed = true;
      this.hints++;
      this.glowFriend = glowHint(this.g5, this.found, this.at);
    }
    this.busy = false;
  }

  /** A found friend swims up the rope, a pentatonic step per knot, and waits beside the boat, waving. */
  private async swimUp(i: number) {
    const x = this.g5.friends[i];
    this.found[i] = true;
    this.foundOrder.push(i);
    if (this.glowFriend === i) this.glowFriend = null;
    this.swimming.add(i);
    this.drawFriends();
    const node = this.friendNodes[i];
    sfx.tada();
    void this.ctx.say('down.own');
    for (let k = x.knot; k >= 0; k--) {
      sfx.pop(5 + (x.knot - k));
      await this.ctx.tw.to(
        node,
        { x: this.L.ropeX + 90, y: this.L.knots[k].y },
        { duration: 0.22, ease: ease.inOutSine },
      );
      if (!this.ctx.alive || node.destroyed) return;
    }
    const spot = this.L.waiting[this.foundOrder.indexOf(i)] ?? this.L.waiting[0];
    await this.ctx.tw.to(node, { x: spot.x, y: spot.y }, { duration: 0.3, ease: ease.outBack });
    if (!this.ctx.alive) return;
    this.swimming.delete(i);
    await this.ctx.tw.wait(0.8);
  }

  private afterFound() {
    if (allFound(this.g5, this.found)) return void this.nextDive();
    this.busy = false;
  }

  private async moveTo(k: number) {
    if (this.finished) return;
    this.at = k;
    this.moving++;
    this.drag && (this.drag.home = { x: this.L.ropeX, y: this.L.knots[k].y });
    await this.ctx.tw.to(
      this.lantern,
      { x: this.L.ropeX, y: this.L.knots[k].y },
      { duration: 0.35, ease: ease.outBack },
    );
    this.moving--;
    if (!this.ctx.alive || this.lantern.destroyed) return;
    this.reach(k);
  }

  private async onLedge(k: number) {
    if (this.dips) return this.onDipLedge(k);
    if (this.busy || this.finished) return;
    if (this.ride) {
      sfx.boing();
      return void this.ctx.say('down.ride');
    }
    const was = this.measured[k];
    this.busy = true;
    if (!was) await this.moveTo(k);
    if (!this.ctx.alive) return;
    const d = this.d;
    if (canGrow(d, k)) {
      const s = this.plant(k, false);
      sfx.tada();
      this.glowKnot = null;
      void this.ctx.tw.to(s.scale, { x: 1.25, y: 1.25 }, { duration: 0.15, ease: ease.outBack }).then(() => {
        if (this.ctx.alive && !s.destroyed) void this.ctx.tw.to(s.scale, { x: 1, y: 1 }, { duration: 0.2 });
      });
      if (k === deepest(d)) {
        await this.ctx.say('down.rooted');
        return void this.nextDive();
      }
      await this.ctx.say('down.deeper');
      if (this.ctx.alive) this.busy = false;
      return;
    }
    // Too dark: the sprout droops and floats back to the boat. Counted only when the ledge's open dial already showed it.
    const s = this.plant(k, true);
    this.sprout = null;
    this.sproutAt = -1;
    sfx.boing();
    if (was) {
      this.misses++;
      this.wrongs++;
    }
    void this.ctx.tw
      .to(s, { x: this.L.boat.x, y: this.L.boat.y, alpha: 0 }, { duration: 0.8, ease: ease.inOutSine })
      .then(() => s.destroy());
    await this.ctx.say(was ? 'down.wrong' : 'down.unmeasured', { n: d.light[k], need: d.need });
    if (!this.ctx.alive) return;
    if (this.wrongs >= 2 && !this.glowed) {
      this.glowed = true;
      this.hints++;
      this.glowKnot = hintKnot(d);
    }
    this.busy = false;
  }

  /**
   * Level 8: plant on a ledge. An unknown ledge is dipped first; a lit ledge with the knot below unknown dips that knot too.
   * The dive ends when the ledge below is dark, which proves this one; only a plant on an open too-dark dial is a miss.
   */
  private async onDipLedge(k: number) {
    if (this.busy || this.finished || this.ended) return;
    const dd = this.dd;
    const was = dd.readings[k] !== null;
    this.busy = true;
    if (!was) await this.moveTo(k);
    if (!this.ctx.alive) return;
    if (!isLit(dd, k)) {
      const s = this.plant(k, true);
      this.sprout = null;
      this.sproutAt = -1;
      sfx.boing();
      if (was) {
        this.misses++;
        this.wrongs++;
      }
      void this.ctx.tw
        .to(s, { x: this.L.boat.x, y: this.L.boat.y, alpha: 0 }, { duration: 0.8, ease: ease.inOutSine })
        .then(() => s.destroy());
      await this.ctx.say(was ? 'down.wrong' : 'down.unmeasured', { n: dd.readings[k] ?? 0, need: dd.need });
      if (!this.ctx.alive) return;
      if (this.wrongs >= 2 && !this.glowed) {
        this.glowed = true;
        this.hints++;
        this.glowDips();
      }
      this.busy = false;
      return;
    }
    const s = this.plant(k, false);
    const b = s.scale.x;
    sfx.tada();
    void this.ctx.tw
      .to(s.scale, { x: b * 1.2, y: b * 1.2 }, { duration: 0.15, ease: ease.outBack })
      .then(() => {
        if (this.ctx.alive && !s.destroyed) void this.ctx.tw.to(s.scale, { x: b, y: b }, { duration: 0.2 });
      });
    if (dd.readings[k + 1] === null) {
      await this.ctx.tw.wait(0.3);
      if (!this.ctx.alive) return;
      await this.moveTo(k + 1);
      if (!this.ctx.alive) return;
    }
    if (proven(dd) && bounds(dd).lo === k) return this.endDip();
    await this.ctx.say('down.deeper');
    if (this.ctx.alive) this.busy = false;
  }

  /** The ledge is proven and the sprout roots: the tally keeps its soft word, and the pet says the count. */
  private async endDip() {
    this.ended = true;
    this.glowKnot = null;
    this.bracket = false;
    this.drawTally();
    const par = parOf(this.dd);
    await this.ctx.say('down.dips.end', { dips: this.dd.dips, par });
    if (!this.ctx.alive) return;
    if (this.dd.dips > par && !this.halveSaid) {
      this.halveSaid = true;
      await this.ctx.say('downdips.halve');
      if (!this.ctx.alive) return;
    }
    void this.nextDive();
  }

  /** Level 8's hint: a bracket beside the unknown knots and a glow on their middle (or on the proven ledge). No dip. */
  private glowDips() {
    const { lo, hi } = bounds(this.dd);
    this.bracket = lo < hi;
    this.glowKnot = lo < hi ? halvingKnot(lo, hi) : lo;
  }

  /**
   * Level 7: hang the fish. Where its colour shows it keeps its colour (free unless deepest, which hangs it for the round);
   * where it is gone it turns grey and floats back, one miss only when that knot's dial was already open.
   */
  private async onColourLedge(k: number) {
    if (this.busy || this.finished || this.predicting) return;
    const held = this.hung[k];
    if (held) {
      this.busy = true;
      sfx.pop(6);
      await this.ctx.say('down.colour.right', { colour: held });
      if (this.ctx.alive) this.busy = false;
      return;
    }
    const was = this.measured[k];
    this.busy = true;
    if (!was) await this.moveTo(k);
    if (!this.ctx.alive) return;
    const d = this.d as ColourDive;
    const colour = d.fish;
    if (canGrow(d, k)) {
      const s = this.plant(k, false);
      sfx.bell(7);
      this.glowKnot = null;
      void this.ctx.tw.to(s.scale, { x: 1.25, y: 1.25 }, { duration: 0.15, ease: ease.outBack }).then(() => {
        if (this.ctx.alive && !s.destroyed) void this.ctx.tw.to(s.scale, { x: 1, y: 1 }, { duration: 0.2 });
      });
      if (k === deepest(d)) {
        this.hung[k] = colour;
        this.hungNodes.push(s);
        this.sprout = null;
        this.sproutAt = -1;
        await this.ctx.say('down.colour.right', { colour });
        if (!this.ctx.alive) return;
        if (colour === 'blue' && !colourBlueSaid) {
          colourBlueSaid = true;
          await this.ctx.say('downcolour.blue');
          if (!this.ctx.alive) return;
        }
        return void this.nextDive();
      }
      await this.ctx.say('down.colour.shallow', { colour });
      if (this.ctx.alive) this.busy = false;
      return;
    }
    const s = this.plant(k, true);
    this.sprout = null;
    this.sproutAt = -1;
    sfx.boing();
    if (was) {
      this.misses++;
      this.wrongs++;
    }
    void this.ctx.tw
      .to(s, { x: this.L.boat.x, y: this.L.boat.y, alpha: 0 }, { duration: 0.8, ease: ease.inOutSine })
      .then(() => s.destroy({ children: true }));
    await this.ctx.say(was ? 'down.colour.gone' : 'down.colour.unmeasured', { colour });
    if (!this.ctx.alive) return;
    if (this.wrongs >= 2 && !this.glowed) {
      this.glowed = true;
      this.hints++;
      this.glowKnot = hintKnot(d);
    }
    this.busy = false;
  }

  /** Level 3: the free guess about the second cove, then the answer. */
  private async onPlate(deeper: boolean) {
    if (this.busy || !this.predicting) return;
    this.busy = true;
    sfx.pop(5);
    if (this.ctx.level === 7) {
      // Free either way: the blue fish's ledge answers it.
      colourGuessed = true;
      this.predicting = false;
      await this.ctx.tw.wait(0.3);
      if (this.ctx.alive) this.begin();
      return;
    }
    const truth = compare(this.dives[0], this.dives[1]) === 'deeper';
    const cl = this.d.water === 'cloudy';
    await this.ctx.say(
      deeper === truth
        ? cl
          ? 'down.predict.rightCloudy'
          : 'down.predict.rightClear'
        : cl
          ? 'down.predict.otherCloudy'
          : 'down.predict.otherClear',
    );
    if (!this.ctx.alive) return;
    if (cl && !cloudySaid) {
      cloudySaid = true;
      await this.ctx.say('down.cloudy');
      if (!this.ctx.alive) return;
    }
    this.predicted = true;
    this.begin();
  }

  private sayHintFor(w: Water, above: number) {
    return w === 'cloudy'
      ? this.ctx.say('down.hint.6', { n: above, quarter: quarterOf(above) })
      : this.ctx.say('down.hint.4', { n: above, half: halfOf(above) });
  }

  /** Levels 4 and 6: a dial card. The first question in each cove never counts; later questions count 1 miss per wrong card. */
  private async onCard(i: number) {
    if (this.busy || this.finished) return;
    const q = this.qs[this.qi];
    const w = q.water ?? 'clear';
    const opt = q.options[i];
    const free = this.isFreeQuestion();
    this.busy = true;
    if (opt !== q.answer) {
      const above = q.shown[aboveKnot(q)] as number;
      if (this.ctx.level === 6 && free) {
        sfx.pop(5);
        this.revealed = true;
        this.drawDials();
        await this.sayHintFor(w, above);
        if (!this.ctx.alive) return;
        this.busy = false;
        return;
      }
      sfx.boing();
      if (!free) {
        this.misses++;
        this.wrongs++;
      }
      this.hintSplit = true;
      if (this.ctx.level === 6) this.peek = true;
      this.drawDials();
      await this.sayHintFor(w, above);
      if (!this.ctx.alive) return;
      if (this.wrongs >= 2 && !this.glowed) {
        this.glowed = true;
        this.hints++;
        this.glowCard = q.options.indexOf(q.answer);
      }
      this.busy = false;
      return;
    }
    sfx.tada();
    this.glowCard = null;
    this.peek = false;
    this.revealed = true;
    this.drawDials();
    await this.ctx.tw.to(this.lantern, { y: this.L.knots[q.at].y }, { duration: 0.5, ease: ease.outBack });
    if (!this.ctx.alive) return;
    await this.ctx.say(
      this.ctx.level === 6 && w === 'cloudy' ? 'downsixteen.right.cloudy' : 'down.dial.right',
    );
    if (!this.ctx.alive) return;
    await this.ctx.tw.wait(0.4);
    if (!this.ctx.alive) return;
    this.qi++;
    if (this.qi < this.qs.length) {
      if (this.ctx.level === 6 && this.qi === 2) {
        await this.ctx.tw.to(this.root, { x: -120, alpha: 0.2 }, { duration: 0.3, ease: ease.inOutSine });
        if (!this.ctx.alive) return;
      }
      return void this.beginQuestion();
    }
    this.finished = true;
    if (this.ctx.level === 6) {
      await this.ctx.tw.to(this.lantern, { y: this.L.knots[0].y }, { duration: 0.7 });
      if (!this.ctx.alive) return;
      if (!share16Said) {
        share16Said = true;
        await this.ctx.say('downsixteen.share');
        if (!this.ctx.alive) return;
      }
    }
    if (!limitsSaid) {
      limitsSaid = true;
      await this.ctx.say('down.limits');
      if (!this.ctx.alive) return;
    }
    this.ctx.finish({ misses: this.misses, hints: this.hints });
  }

  private async nextDive() {
    await this.ctx.tw.wait(0.5);
    if (!this.ctx.alive) return;
    this.idx++;
    const dives =
      this.ctx.level === 5 ? this.glowDives.length : this.dips ? this.dipDives.length : this.dives.length;
    if (this.idx < dives) return void this.begin();
    this.finished = true;
    await this.ctx.tw.to(this.lantern, { y: this.L.knots[0].y }, { duration: 0.7 });
    if (!this.ctx.alive) return;
    if (this.dips) {
      if (!limitsSaid) {
        limitsSaid = true;
        await this.ctx.say('down.limits');
        if (!this.ctx.alive) return;
      }
    } else if (this.ctx.level === 7) {
      if (!colourShareSaid) {
        colourShareSaid = true;
        await this.ctx.say('downcolour.share');
        if (!this.ctx.alive) return;
      }
      if (!limitsSaid) {
        limitsSaid = true;
        await this.ctx.say('down.limits');
        if (!this.ctx.alive) return;
      }
    } else if (this.ctx.level === 5 ? !why5Said : !whySaid) {
      if (this.ctx.level === 5) why5Said = true;
      else whySaid = true;
      await this.ctx.say(this.ctx.level === 5 ? 'down.why.5' : 'down.why');
      if (!this.ctx.alive) return;
    }
    this.ctx.finish({ misses: this.misses, hints: this.hints });
  }

  /** The pause sheet's "show a hint": the lantern goes to the deepest ledge's knot and its ledge glows. Counted once a press. */
  askForHint() {
    if (this.finished || this.busy || this.predicting) return;
    if (this.isDialMode()) {
      const q = this.currentQ();
      const above = q.shown[aboveKnot(q)] as number;
      this.hints++;
      this.hintSplit = true;
      this.drawDials();
      void this.sayHintFor(q.water ?? 'clear', above);
      return;
    }
    if (this.ctx.level === 5) {
      const i = glowHint(this.g5, this.found, this.at);
      if (i === null) return;
      this.hints++;
      this.glowFriend = i;
      if (this.ride) {
        this.ride = false;
        this.measured = this.measured.map(() => true);
        this.drawDials();
      }
      const k = this.g5.friends[i].knot;
      void this.moveTo(k).then(() => {
        if (this.ctx.alive && !this.finished) this.setHood(true);
      });
      void this.ctx.say('down.hint.5');
      return;
    }
    if (this.dips) {
      if (this.ended) return;
      this.hints++;
      this.glowDips();
      void this.ctx.say('downdips.hint');
      return;
    }
    if (this.ctx.level === 7) {
      const d = this.d as ColourDive;
      const h = colourHint(d);
      this.hints++;
      this.glowKnot = h.knot;
      if (this.measured[h.knot] && h.below !== null) this.reach(h.below, false);
      void this.moveTo(h.knot);
      void this.ctx.say('down.colour.hint', { colour: d.fish });
      return;
    }
    this.hints++;
    this.glowKnot = hintKnot(this.d);
    this.ride = false;
    this.drawLedges();
    void this.moveTo(this.glowKnot);
    void this.ctx.say('down.hint');
  }

  /** The pause sheet's "start again": the same dive, lantern at the top, dials shut; misses and hints keep counting. */
  restart() {
    if (this.finished) return;
    const go = () => {
      if (this.finished || !this.ctx.alive) return;
      // Finish the move or line in flight first: a plant's walk to the next knot would land on the fresh dive and open a dial.
      if (this.busy) {
        void this.ctx.tw.wait(0.2).then(go);
        return;
      }
      // Level 7's fish share one rope, so starting again starts the round's first fish with every dial shut.
      if (this.ctx.level === 7) this.idx = 0;
      // Level 8: the same dive from its start (the logbook dial keeps its reading), the tally back to 0.
      if (this.dips) this.dipDives[this.idx] = freshCopy(this.dipDives[this.idx]);
      this.begin();
    };
    go();
  }

  update(dt: number) {
    this.t += dt;
    if (this.sprout && !this.sprout.destroyed) this.sprout.rotation = Math.sin(this.t * 2) * 0.06;
    this.hungNodes.forEach((n, i) => {
      if (!n.destroyed) n.rotation = Math.sin(this.t * 3 + i * 1.3) * 0.12;
    });
    for (const f of this.friends) f.node.y = f.y + Math.sin(this.t * 1.5 + f.phase) * 8;
    const g = this.glow.clear();
    if (this.glowCard !== null && !this.finished) {
      const p = this.L.cards[this.glowCard];
      g.roundRect(p.x - 80, p.y - 80, 160, 160, 24).stroke({
        width: 7 + Math.sin(this.t * 5) * 2,
        color: swatch.yellow.line,
      });
    }
    if (this.ctx.level === 5) {
      this.friendNodes.forEach((n, i) => {
        if (this.found[i] && !this.swimming.has(i) && !n.destroyed)
          n.rotation = Math.sin(this.t * 4 + i) * 0.15;
      });
      if (this.glowFriend !== null && !this.finished && !this.found[this.glowFriend]) {
        const p = this.slotOf(this.glowFriend);
        const r = this.L.friend / 2 + 6;
        g.roundRect(p.x - r, p.y - r, r * 2, r * 2, 24).stroke({
          width: 7 + Math.sin(this.t * 5) * 2,
          color: swatch.yellow.line,
        });
      }
    }
    if (this.dips && this.bracket && this.glowKnot !== null && !this.ended) {
      // The unknown knots' bracket down the rope, and a ring on the middle knot.
      const { lo, hi } = bounds(this.dd);
      const L = this.L;
      const x = L.ropeX + 46;
      const top = L.knots[lo + 1].y - L.band / 2 + 6;
      const bot = L.knots[hi].y + L.band / 2 - 6;
      g.moveTo(x - 10, top)
        .lineTo(x, top)
        .lineTo(x, bot)
        .lineTo(x - 10, bot)
        .stroke({
          width: 5,
          color: swatch.yellow.line,
        });
      const p = L.knots[this.glowKnot];
      const r = Math.min(40, L.band / 2 - 2);
      g.circle(p.x, p.y, r).stroke({ width: 6 + Math.sin(this.t * 5) * 2, color: swatch.yellow.line });
    } else if (this.glowKnot !== null && !this.finished && this.usesLedges()) {
      const p = this.L.ledges[this.glowKnot];
      const { w, h } = this.L.ledge;
      g.roundRect(p.x - w / 2 - 10, p.y - h / 2 - 5, w + 20, h + 10, 24).stroke({
        width: 7 + Math.sin(this.t * 5) * 2,
        color: swatch.yellow.line,
      });
    }
  }

  resize(v: View) {
    this.view = v;
    if (this.d) this.build();
  }

  destroy() {
    this.drag?.destroy();
  }

  /** Guided first play points at the bot's next move: `autotouch` here only reads the board. */
  showMove(): TouchIntent | null {
    return this.autotouch();
  }

  autotouch(): TouchIntent | null {
    if (this.busy || this.finished || this.moving) return null;
    if (this.predicting) {
      const deeper = this.ctx.level === 7 || compare(this.dives[0], this.dives[1]) === 'deeper';
      return { tap: { on: this.plates[deeper ? 0 : 1] }, pause: 0.8 };
    }
    if (this.isDialMode()) {
      const q = this.currentQ();
      const above = q.shown[aboveKnot(q)] as number;
      const target = Math.floor(above / shareOf(q.water ?? 'clear'));
      return { tap: { on: this.cards[q.options.indexOf(target)] }, pause: 0.8 };
    }
    if (this.ctx.level === 5) return this.glowMove();
    if (this.dips) {
      if (this.ended) return null;
      const { lo, hi } = bounds(this.dd);
      if (lo === hi) return { tap: { on: this.ledges[lo] }, pause: 0.8 };
      return { tap: { on: this.knotHits[halvingKnot(lo, hi)] }, pause: 0.6 };
    }
    const d = this.d;
    for (let k = 0; k < d.light.length; k++) {
      if (!this.measured[k]) return { tap: { on: this.knotHits[k] }, pause: 0.5 };
      if (!this.ride && !canGrow(d, k)) break;
    }
    return { tap: { on: this.ledges[deepest(d)] }, pause: 0.8 };
  }

  /** Level 5's ghost finger: down to the first knot whose dial is shut (opening dials on the way), hood, then each glowing friend. */
  private glowMove(): TouchIntent | null {
    const g = this.g5;
    const next = this.measured.findIndex((m) => !m);
    if (this.ride && next >= 0) return { tap: { on: this.knotHits[next] }, pause: 0.5 };
    const dark = g.light.findIndex((v, k) => v === 0 && this.measured[k]);
    if (dark < 0) return next >= 0 ? { tap: { on: this.knotHits[next] }, pause: 0.5 } : null;
    if (!this.hooded) return { tap: { on: this.hood! }, pause: 0.9 };
    const i = targets(g).find((t) => !this.found[t]);
    if (i === undefined) return null;
    const k = g.friends[i].knot;
    if (!this.measured[k]) return { tap: { on: this.knotHits[k] }, pause: 0.5 };
    return { tap: { on: this.friendNodes[i] }, pause: 0.8 };
  }
}

/** The game itself, loaded when a round opens (`lazyCreate` in `index.ts`). */
export const create: GameModule['create'] = (ctx) => new DownWeGo(ctx);
