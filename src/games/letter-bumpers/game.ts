import { Container, Graphics, Rectangle } from 'pixi.js';
import { swatch } from '../../art/palette';
import { Backdrop } from '../../art/scenery';
import { sfx } from '../../audio/sfx';
import { onTap } from '../../engine/input';
import { ease } from '../../engine/tween';
import type { View } from '../../engine/view';
import type { Game, GameContext, GameModule, TouchIntent } from '../types';
import { bumperArt, guideArt, marbleArt, padArt, padCentre, shootArt, tableArt, tiltArt } from './art';
import {
  BumperRound,
  LAUNCH_Y,
  PADS,
  PAD,
  TABLE,
  TILTS,
  bumperLayout,
  planRound,
  type Box,
  type BumperLayout,
  type Move,
  type ShotOutcome,
} from './logic';

/** A pentatonic step per bump, so a shot plays a little rising tune. */
const STEPS = [4, 7, 9, 12];
/** How fast the marble rolls, in table units a second. */
const SPEED = 1100;

const lower = (w: string) => w.toLowerCase();
const spell = (letters: readonly string[]) => letters.join(', ');

class LetterBumpers implements Game {
  readonly round: BumperRound;
  private readonly backdrop: Backdrop;
  private layoutNow: BumperLayout;
  /** The table, drawn in its own units and scaled into the layout; rebuilt on any change. */
  private table = new Container();
  private readonly glowRing = new Graphics();
  private readonly marble = marbleArt();
  private pads: Container[] = [];
  private leftBtn: Container | null = null;
  private rightBtn: Container | null = null;
  private shootBtn: Container | null = null;
  private busy = false;
  private finished = false;
  private gone = false;
  private clock = 0;
  private hintGlow: Move | null = null;
  /** The bumper lit for a moment after a bump. */
  private flash = -1;

  constructor(private readonly ctx: GameContext) {
    this.round = new BumperRound(planRound(ctx.level, () => ctx.rng.next()));
    this.layoutNow = bumperLayout(ctx.view)!;
    this.backdrop = new Backdrop(
      { sky: [0xc9e4f7, 0xf3efe2], hills: [0xb7d99a], horizon: 0.96, clouds: 2, sun: true, seed: 731 },
      ctx.view,
    );
    this.marble.eventMode = 'none';
    this.glowRing.eventMode = 'none';
    ctx.stage.addChild(this.backdrop, this.table, this.glowRing);
    this.resize(ctx.view);
  }

  private get dead() {
    return this.gone || this.finished;
  }

  /** What a scripted play reads. */
  get state() {
    const r = this.round;
    return {
      level: r.plan.level,
      target: r.target,
      tray: [...r.tray],
      second: [...r.second],
      winner: r.winner,
      made: [...r.made],
      pad: r.pad,
      tilt: r.tilt,
      shots: r.shots,
      misses: r.misses,
      hints: r.hints,
      busy: this.busy,
      finished: this.finished,
      next: r.nextMove(),
      /** A shot that catches nothing new (a scripted play's wrong shot). */
      wrong: r.wrongShot(),
    };
  }

  start() {
    const r = this.round;
    const g = r.goal;
    if (g.kind === 'family') void this.ctx.instruct('letter-bumpers.start.3', { ending: g.ending });
    else if (g.kind === 'pair')
      void this.ctx.instruct(r.plan.level === 4 ? 'letter-bumpers.start.4' : 'letter-bumpers.start.5', {
        first: lower(g.words[0]),
        second: lower(g.words[1]),
      });
    else
      void this.ctx.instruct(r.plan.level === 1 ? 'letter-bumpers.start' : 'letter-bumpers.start.2', {
        word: lower(g.word),
      });
  }

  destroy() {
    this.gone = true;
  }

  // ---- taps ----

  private press(n: Container | null | undefined) {
    if (!n) return;
    this.ctx.tw.kill(n.scale);
    n.scale.set(0.92);
    void this.ctx.tw.to(n.scale, { x: 1, y: 1 }, { duration: 0.2, ease: ease.outBack });
  }

  private tapPad(i: number) {
    if (this.dead || this.busy) return;
    const moved = this.round.choosePad(i);
    if (moved && this.hintGlow && 'pad' in this.hintGlow) this.hintGlow = null;
    sfx.pop(STEPS[i]);
    this.build();
    this.press(this.pads[i]);
    if (!moved) void this.ctx.say('letter-bumpers.pad');
  }

  private tapTilt(by: -1 | 1) {
    if (this.dead || this.busy) return;
    const ok = this.round.turn(by);
    if (ok && this.hintGlow && 'tilt' in this.hintGlow) this.hintGlow = null;
    this.build();
    this.press(by < 0 ? this.leftBtn : this.rightBtn);
    if (!ok) return void this.ctx.say('letter-bumpers.edge');
    sfx.pluck(7 + this.round.tilt, 0.18);
  }

  private tapShoot() {
    if (this.dead || this.busy) return;
    this.press(this.shootBtn);
    const out = this.round.shoot();
    if (out.kind === 'none') return;
    this.hintGlow = null;
    void this.roll(out);
  }

  /** The marble runs the traced path, bumpers flash and chime, then the tray takes what it caught. */
  private async roll(out: Extract<ShotOutcome, { kind: 'shot' }>) {
    this.busy = true;
    this.build();
    sfx.whoosh();
    const pts = out.trace.points;
    let bumps = 0;
    for (let k = 1; k < pts.length; k++) {
      const a = pts[k - 1],
        b = pts[k];
      this.marble.position.set(a.x, a.y);
      const len = Math.hypot(b.x - a.x, b.y - a.y);
      await this.ctx.tw.to(this.marble, { x: b.x, y: b.y }, { duration: Math.max(0.05, len / SPEED) });
      if (this.gone) return;
      const hit = out.trace.hitAt.indexOf(k);
      if (hit >= 0) {
        this.flash = out.trace.hits[hit];
        sfx.bell(STEPS[Math.min(bumps++, STEPS.length - 1)], 0.3);
        this.build();
      }
    }
    this.flash = -1;
    const r = this.round;
    const g = r.goal;
    if (out.miss) {
      this.busy = false;
      this.build();
      sfx.boing();
      if (out.glow) this.hintGlow = r.nextMove();
      if (!out.bumped.length) return void this.ctx.say('letter-bumpers.empty');
      if (g.kind === 'family')
        return void this.ctx.say('letter-bumpers.nothing.family', {
          letters: spell(out.bumped),
          ending: lower(g.ending),
        });
      if (g.kind === 'pair') {
        const [a, b] = r.needs();
        return void this.ctx.say('letter-bumpers.nothing.pair', {
          letters: spell(out.bumped),
          first: lower(g.words[0]),
          needFirst: spell(a),
          second: lower(g.words[1]),
          needSecond: spell(b),
        });
      }
      const need = [...g.word].filter((_, i) => !r.tray[i]);
      return void this.ctx.say('letter-bumpers.nothing', {
        letters: spell(out.bumped),
        word: lower(g.word),
        need: spell(need),
      });
    }
    sfx.sparkle();
    if (out.done) {
      this.finished = true;
      this.busy = false;
      this.build();
      sfx.tada();
      const both = g.kind === 'pair' && r.signs.every((s) => s.tray.every(Boolean));
      await (g.kind === 'family' || both
        ? this.ctx.say('letter-bumpers.done.family', {
            first: lower(g.kind === 'pair' ? g.words[0] : r.made[0]),
            second: lower(g.kind === 'pair' ? g.words[1] : r.made[1]),
          })
        : this.ctx.say('letter-bumpers.done', {
            word: lower(g.kind === 'pair' ? g.words[r.winner ?? 0] : g.word),
          }));
      if (this.gone) return;
      this.ctx.finish({ misses: r.misses, hints: r.hints });
      return;
    }
    this.build();
    if (out.made) {
      // The sign lights for the word, then the tray's first slot empties for the next one.
      await this.ctx.say('letter-bumpers.made.next', { word: lower(out.made) });
      if (this.gone) return;
      r.nextFamilyWord();
      this.busy = false;
      this.build();
      return;
    }
    this.busy = false;
    this.build();
    void this.ctx.say('letter-bumpers.caught', { letters: spell(out.caught) });
  }

  /** The pause sheet's Show a hint: counts one and lights the next helpful touch. */
  askForHint() {
    if (this.dead || this.busy) return;
    if (this.hintGlow) return void this.ctx.say('letter-bumpers.hint');
    this.hintGlow = this.round.takeHint();
    if (this.hintGlow) void this.ctx.say('letter-bumpers.hint');
  }

  // ---- drawing ----

  private hit(n: Container, b: Box) {
    n.hitArea = new Rectangle(-b.w / 2, -b.h / 2, b.w, b.h);
    n.position.set(b.x, b.y);
  }

  /** Draws the table and buttons from the layout and the round. */
  private build() {
    const l = this.layoutNow;
    const r = this.round;
    const old = this.table;
    this.table = new Container();
    this.ctx.stage.addChildAt(this.table, this.ctx.stage.getChildIndex(old));
    // The marble lives on across rebuilds (a roll in progress keeps tweening it).
    this.marble.parent?.removeChild(this.marble);
    old.destroy({ children: true });

    const field = new Container();
    field.position.set(l.x, l.y);
    field.scale.set(l.scale);
    this.table.addChild(field);
    const lit = this.finished || (r.goal.kind === 'family' && !!r.tray[0]);
    // A pair lights only a sign that is spelled (both, when one shot finished both).
    const pair = r.goal.kind === 'pair';
    const signs = r.signs.map((s) => ({ ...s, lit: lit && (!pair || s.tray.every(Boolean)) }));
    const board = tableArt(signs, r.made);
    board.eventMode = 'none';
    field.addChild(board);

    const word = r.goal.kind !== 'family';
    r.bumpers.forEach((b, i) => {
      const n = bumperArt(b, word && r.wants(b.letter), i === this.flash);
      n.eventMode = 'none';
      field.addChild(n);
    });

    if (!this.busy && !this.finished) {
      const guide = guideArt(r.guide());
      guide.eventMode = 'none';
      field.addChild(guide);
    }

    this.pads = PADS.map((_, i) => {
      const n = new Container();
      n.addChild(padArt(i === r.pad));
      const c = padCentre(i);
      n.position.set(c.x, c.y);
      n.hitArea = new Rectangle(
        -(PAD.w - 6) / 2,
        -(TABLE.h - TABLE.field) / 2,
        PAD.w - 6,
        TABLE.h - TABLE.field,
      );
      onTap(n, () => this.tapPad(i));
      field.addChild(n);
      return n;
    });

    field.addChild(this.marble);
    if (!this.busy) this.marble.position.set(PADS[r.pad], LAUNCH_Y);

    const btn = (art: Container, b: Box, fn: () => void) => {
      const n = new Container();
      n.addChild(art);
      this.hit(n, b);
      onTap(n, fn);
      this.table.addChild(n);
      return n;
    };
    this.leftBtn = btn(tiltArt(l.left.w, -1, r.tilt > TILTS[0]), l.left, () => this.tapTilt(-1));
    this.rightBtn = btn(tiltArt(l.right.w, 1, r.tilt < TILTS[TILTS.length - 1]), l.right, () =>
      this.tapTilt(1),
    );
    this.shootBtn = btn(shootArt(l.shoot.w), l.shoot, () => this.tapShoot());
  }

  resize(view: View) {
    this.layoutNow = bumperLayout(view) ?? this.layoutNow;
    this.backdrop.resize(view);
    this.build();
  }

  update(dt: number) {
    this.clock += dt;
    this.glowRing.clear();
    if (this.dead || this.busy) return;
    const m = this.hintGlow;
    const b = m && this.boxOf(m);
    if (!b) return;
    const pulse = 6 + 4 * Math.sin(this.clock * 5);
    this.glowRing
      .roundRect(b.x - b.w / 2 - pulse, b.y - b.h / 2 - pulse, b.w + 2 * pulse, b.h + 2 * pulse, 26)
      .stroke({ width: 7, color: swatch.yellow.fill });
  }

  private boxOf(m: Move): Box | null {
    const l = this.layoutNow;
    if ('pad' in m) return l.pads[m.pad];
    if ('tilt' in m) return m.tilt < 0 ? l.left : l.right;
    return l.shoot;
  }

  private nodeOf(m: Move): Container | null {
    if ('pad' in m) return this.pads[m.pad] ?? null;
    if ('tilt' in m) return m.tilt < 0 ? this.leftBtn : this.rightBtn;
    return this.shootBtn;
  }

  // ---- the ghost finger ----

  /** Guided first play points at the bot's next move: it only reads the board. */
  showMove(): TouchIntent | null {
    return this.autotouch();
  }

  /** Like a careful aimer: the nearest pad and tilt whose shot catches a letter the tray wants, then Shoot. */
  autotouch(): TouchIntent | null {
    if (this.dead || this.busy) return null;
    const m = this.round.nextMove();
    const n = m && this.nodeOf(m);
    if (!m || !n) return null;
    return { tap: { on: n }, pause: 'shoot' in m ? 1.4 : 0.9 };
  }
}

/** The game itself, loaded when a round opens (`lazyCreate` in `index.ts`). */
export const create: GameModule['create'] = (ctx) => new LetterBumpers(ctx);
