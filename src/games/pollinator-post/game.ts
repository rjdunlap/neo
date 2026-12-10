import { Container, Graphics, Rectangle } from 'pixi.js';
import { cream, grass, swatch } from '../../art/palette';
import { sfx } from '../../audio/sfx';
import { onTap } from '../../engine/input';
import { ease } from '../../engine/tween';
import type { View } from '../../engine/view';
import type { Game, GameContext, GameModule, TouchIntent } from '../types';
import { BEE_COLORS, beePicture, head, hive, plant, pod, pollen, thought } from './art';
import { BEE_TAP, CHOOSE, HIVE, KEY, RESTART, TAG, patchLayout } from './layout';
import { ALL_KINDS, FLOWER_KINDS, KINDS_PATCH_START, PollinatorRound, type FlowerKind } from './logic';

function centered(w: number, h: number) {
  return new Rectangle(-w / 2, -h / 2, w, h);
}

function panel(g: Graphics, w: number, h: number, color: number, edge: number, selected = false) {
  g.roundRect(-w / 2, -h / 2 + 6, w, h, 24).fill({ color: edge, alpha: 0.19 });
  g.roundRect(-w / 2, -h / 2, w, h, 24)
    .fill(color)
    .stroke({ color: selected ? swatch.yellow.line : edge, width: selected ? 7 : 3 });
}

type Point = { x: number; y: number };

class Round implements Game {
  readonly round: PollinatorRound;
  readonly hintLabel = 'Show a hint';
  private readonly root = new Container();
  private readonly ground = new Graphics();
  private readonly key = new Graphics();
  private readonly hive = new Graphics();
  private readonly again = new Graphics();
  private readonly flyOn = new Container();
  private readonly flyOnArt = new Graphics();
  private readonly tag = new Graphics();
  private readonly flowers: Graphics[];
  private readonly cards: Graphics[];
  private readonly runs: Graphics[];
  private readonly choices: Container[];
  private readonly bee = new Container();
  private readonly body = beePicture(3.65);
  private readonly beeMarks = new Graphics();
  private readonly dust = new Graphics();
  private readonly season = new Graphics();
  private readonly skip = new Container();
  private layout: ReturnType<typeof patchLayout>;
  private view: View;
  private started = false;
  private busy = false;
  private queuedFlower?: number;
  private pendingHints = 0;
  private pendingRestart = false;
  private rested?: number;
  private beePlan?: number;
  private flowerHint?: number;
  private planHint?: number;
  private chooseHint?: number;
  /** Level 5: both bee badges glow during the guess step. */
  private guessHint = false;
  /** Level 5: the bee the ghost finger guesses, seeded once. */
  private readonly demoGuess: 0 | 1;
  private hiveHint = false;
  private flyOnHint = false;
  private away?: { t: number };
  /** The key rows that glow (one at levels 2 and 4, the bee's three at level 6). */
  private keyHints: readonly FlowerKind[] = [];
  private flight?: { from?: number; to: number; t: number };
  private sip?: { id: number; t: number; kind: FlowerKind; pickup: boolean; transfer: boolean };
  private later?: { t: number };

  constructor(private readonly ctx: GameContext) {
    this.round = new PollinatorRound(ctx.level, ctx.rng);
    this.view = ctx.view;
    this.layout = patchLayout(this.view, this.round.level);
    this.demoGuess = this.round.level === 5 && ctx.rng.chance(0.5) ? 1 : 0;
    this.flowers = this.round.flowers.map(({ id }) => {
      const flower = new Graphics();
      if (!this.round.comparing) onTap(flower, () => this.tapFlower(id));
      return flower;
    });
    this.runs = this.round.plans.map((_, index) => {
      const run = new Graphics();
      onTap(run, () => {
        if (this.busy) return;
        this.press(run);
        if (this.round.awaitingGuess) {
          void this.ctx.say('pollen.guess.hint');
          return;
        }
        void this.work(() => this.playPlan(index, true));
      });
      return run;
    });
    this.cards = this.round.plans.map(() => new Graphics());
    this.choices = this.round.plans.map((_, index) => {
      const choice = new Container();
      const cloud = new Graphics();
      cloud.eventMode = 'none';
      choice.addChild(new Graphics(), beePicture(2.15), cloud);
      choice.hitArea = centered(CHOOSE, CHOOSE);
      onTap(choice, () => this.pick(index));
      return choice;
    });
    this.key.hitArea = centered(KEY.w, KEY.h);
    onTap(this.key, () => {
      this.press(this.key);
      if (!this.busy) void ctx.say(this.round.patchLevel ? 'pollen.none.key' : 'pollen.key');
    });
    this.flyOn.addChild(this.flyOnArt, Object.assign(beePicture(1.5), { x: -22, y: -36 }));
    onTap(this.flyOn, () => this.tapFlyOn(), { radius: HIVE / 2 });
    onTap(
      this.tag,
      () => {
        this.press(this.tag);
        const kind = this.round.beeKind;
        if (kind && !this.busy) void ctx.say('pollen.none.came', { kind });
      },
      { radius: TAG / 2 },
    );
    onTap(
      this.hive,
      () => {
        if (!this.busy && this.round.readyToFinish) void this.work(() => this.showLater());
      },
      { radius: HIVE / 2 },
    );
    onTap(
      this.bee,
      () => {
        this.press(this.body);
        sfx.hum(5, 0.14);
        // Level 6: the perched bee says its three kinds (free).
        const [a, b, c] = this.round.beeKinds;
        if (c && !this.busy) void ctx.say('pollen.three.bee', { a, b, c });
      },
      { radius: this.round.level === 6 ? BEE_TAP / 2 : 52 },
    );
    onTap(
      this.again,
      () => {
        this.press(this.again);
        this.restart();
      },
      { radius: RESTART / 2 },
    );
    panel(this.again, 82, 82, cream, swatch.green.line);
    this.again
      .moveTo(21, 0)
      .arc(0, 0, 21, 0, 5.35)
      .stroke({ color: swatch.green.line, width: 5, cap: 'round' });
    this.again.poly([8, -25, 25, -21, 19, -6]).fill(swatch.green.line);
    this.bee.addChild(this.body, this.beeMarks);
    onTap(this.skip, () => this.finish());
    for (const g of [this.ground, this.dust, this.season, ...this.cards]) g.eventMode = 'none';
    this.root.addChild(
      this.ground,
      ...this.flowers,
      this.bee,
      this.dust,
      this.key,
      this.hive,
      this.flyOn,
      this.tag,
      this.again,
      ...this.cards,
      ...this.runs,
      ...this.choices,
      this.season,
      this.skip,
    );
    ctx.stage.addChild(this.root);
    this.reset();
  }

  start() {
    this.started = true;
    const source = this.round.source;
    if (source === undefined || this.round.patchLevel) {
      this.ask();
      return;
    }
    void this.work(async () => {
      await this.nectar(source, true, false);
      if (this.ctx.alive) this.ask();
    });
  }

  update() {
    if (this.flight || this.sip || this.later || this.away) this.drawMotion();
  }

  resize(view: View) {
    this.view = view;
    this.layout = patchLayout(view, this.round.level);
    this.draw();
  }

  private ask() {
    const { level, source, flowers, trip, readyToFinish, readyToCompare, planHelped } = this.round;
    if (level === 1) {
      const line = readyToFinish ? 'pollen.hive' : trip.load.length ? 'pollen.ask.other' : 'pollen.ask.visit';
      void this.ctx.instruct(line);
    } else if (level === 2 && source !== undefined) {
      void this.ctx.instruct('pollen.ask.choose', { kind: flowers[source].kind });
    } else if (level === 4) {
      const kind = this.round.beeKind;
      if (kind && !this.round.patchEnded) void this.ctx.instruct('pollen.none.ask', { kind });
    } else if (level === 6) {
      if (!this.round.patchEnded && !readyToFinish) void this.ctx.instruct('pollen.three.ask');
    } else if (this.round.awaitingGuess) {
      void this.ctx.instruct('pollen.guess.ask');
    } else if (this.round.comparing) {
      void this.ctx.instruct(
        readyToCompare
          ? 'pollen.ask.which'
          : planHelped.some(Boolean)
            ? 'pollen.ask.second'
            : 'pollen.ask.plans',
      );
    }
  }

  private press(g: Container) {
    const scale = g === this.body ? 3.65 : 1;
    this.ctx.tw.kill(g.scale);
    g.scale.set(scale * 0.94);
    void this.ctx.tw.to(g.scale, { x: scale, y: scale }, { duration: 0.18, ease: ease.outBack });
  }

  private clearHints() {
    this.flowerHint = this.planHint = this.chooseHint = undefined;
    this.keyHints = [];
    this.hiveHint = this.flyOnHint = this.guessHint = false;
  }

  private reset() {
    this.round.reset();
    this.clearHints();
    // At levels 4 and 6 the sources are next door, so the bee waits on its perch.
    this.rested = this.round.patchLevel ? undefined : this.round.source;
    this.away = undefined;
    this.beePlan = this.queuedFlower = undefined;
    this.draw();
    if (this.started) this.ask();
  }

  restart() {
    if (this.later || this.round.finished) return;
    if (this.busy) this.pendingRestart = true;
    else this.reset();
  }

  askForHint() {
    if (this.later || this.round.finished) return;
    if (this.busy) this.pendingHints++;
    else void this.work(() => this.help());
  }

  private async work(action: () => Promise<void>) {
    this.busy = true;
    await action();
    if (!this.ctx.alive || this.round.finished) return;
    this.busy = false;
    if (this.pendingRestart) {
      this.pendingRestart = false;
      this.reset();
    }
    if (this.pendingHints) {
      this.pendingHints--;
      void this.work(() => this.help());
    } else if (this.queuedFlower !== undefined) {
      const next = this.queuedFlower;
      this.queuedFlower = undefined;
      this.tapFlower(next);
    }
  }

  private tapFlower(id: number) {
    if (this.round.finished || this.later) return;
    this.press(this.flowers[id]);
    if (this.busy) {
      this.queuedFlower ??= id;
      return;
    }
    void this.work(async () => {
      const result = await this.flyTo(id);
      if (!result || !this.ctx.alive) return;
      const { level, source, flowers, readyToFinish } = this.round;
      if (level === 1) {
        if (result.newlyHelped) {
          await this.ctx.say('pollen.helped', { kind: result.flower.kind });
          if (!this.ctx.alive || this.round.finished) return;
          this.ask();
        } else if (result.newPollen && !readyToFinish) this.ask();
        else void this.ctx.say('pollen.sip');
      } else if (level === 2 && source !== undefined) {
        const kind = flowers[source].kind;
        if (readyToFinish) {
          await this.ctx.say('pollen.helped', { kind });
          if (this.ctx.alive) await this.showLater();
        } else if (result.missed) {
          sfx.boing();
          void this.ctx.say('pollen.miss.kind', { kind });
        } else if (id === source) void this.ctx.say('pollen.own', { kind });
        else void this.ctx.say('pollen.sip');
      } else if (level === 4) {
        const kind = this.round.beeKind!;
        if (result.endsPatch) {
          await this.ctx.say('pollen.helped', { kind });
          if (this.ctx.alive) await this.flyAway();
        } else if (result.missed) {
          sfx.boing();
          void this.ctx.say('pollen.miss.kind', { kind });
        } else void this.ctx.say('pollen.sip');
      } else if (level === 6) {
        const kind = result.flower.kind;
        if (result.newlyHelped) void this.ctx.say('pollen.helped', { kind });
        else if (result.missed) {
          sfx.boing();
          void this.ctx.say('pollen.three.miss-kind', { kind });
        } else void this.ctx.say('pollen.sip');
      }
    });
  }

  /** Level 6's glow: the bee's three key rows, then the next fitting flower or, with all helped, the leaf arrow. */
  private kindsGlow() {
    this.keyHints = this.round.beeKinds;
    this.flowerHint = this.round.nextFitting;
    this.flyOnHint = this.flowerHint === undefined;
  }

  /** The leaf arrow (levels 4 and 6): fly on once nothing left here can be helped. */
  private tapFlyOn() {
    if (this.busy || this.later || this.round.finished) return;
    const three = this.round.level === 6;
    const kind = this.round.beeKind;
    const result = this.round.flyOn();
    if (!result || (!kind && !three)) return;
    this.press(this.flyOn);
    if (result.ended) {
      this.clearHints();
      void this.work(async () => {
        await (three
          ? this.ctx.say('pollen.three.flyon')
          : this.ctx.say('pollen.none.flyon', { kind: kind! }));
        if (this.ctx.alive) await this.flyAway();
      });
      return;
    }
    if (result.missed) sfx.boing();
    void this.ctx.say(three ? 'pollen.three.miss-flyon' : 'pollen.none.miss-flyon');
    if (result.showHint) {
      if (three) this.kindsGlow();
      else {
        this.keyHints = kind ? [kind] : [];
        this.flowerHint = this.round.partner;
      }
    }
    this.draw();
  }

  /** Levels 4 and 6: the bee buzzes off over the far hedge and the next patch comes in (or, after the third, the later picture). */
  private async flyAway() {
    this.clearHints();
    const away = { t: 0 };
    this.away = away;
    sfx.hum(5, 0.3);
    await this.ctx.tw.to(away, { t: 1 }, { duration: this.ctx.demo ? 0.5 : 0.85, ease: ease.linear });
    if (!this.ctx.alive) return;
    this.away = undefined;
    this.queuedFlower = undefined;
    this.round.nextPatch();
    this.rested = undefined;
    this.draw();
    if (!this.round.readyToFinish) {
      this.ask();
      return;
    }
    await this.ctx.say(this.round.level === 6 ? 'pollen.three.done' : 'pollen.none.done');
    if (this.ctx.alive) await this.showLater();
  }

  private async flyTo(id: number) {
    const flight = { from: this.rested, to: id, t: 0 };
    if (flight.from !== id) {
      this.flight = flight;
      await this.ctx.tw.to(flight, { t: 1 }, { duration: 0.66, ease: ease.inOutSine });
      if (!this.ctx.alive) return;
    }
    this.flight = undefined;
    this.rested = id;
    const result = this.round.visit(id);
    if (!result) return;
    if (this.flowerHint === id) this.clearHints();
    if (result.showHint && this.round.level === 6) this.kindsGlow();
    else if (result.showHint) {
      this.flowerHint = this.round.partner;
      this.flyOnHint = this.round.level === 4 && this.round.partner === undefined;
      const source = this.round.source;
      if (source !== undefined) this.keyHints = [this.round.flowers[source].kind];
    }
    await this.nectar(id, result.newPollen, result.newlyHelped);
    if (this.ctx.alive) return result;
  }

  private async nectar(id: number, pickup: boolean, transfer: boolean) {
    const sip = { id, t: 0, kind: this.round.flowers[id].kind, pickup, transfer };
    this.sip = sip;
    this.draw();
    sfx.pluck(7, 0.17);
    if (transfer) sfx.sparkle();
    await this.ctx.tw.to(sip, { t: 1 }, { duration: 0.36, ease: ease.linear });
    if (!this.ctx.alive) return;
    this.sip = undefined;
    this.drawMotion();
  }

  private async playPlan(index: number, prompt: boolean) {
    if (!this.round.startPlan(index)) return;
    this.planHint = undefined;
    this.beePlan = index;
    this.rested = undefined;
    this.draw();
    for (const id of this.round.plans[index]) {
      await this.flyTo(id);
      if (!this.ctx.alive) return;
    }
    this.round.finishPlan();
    this.draw();
    if (prompt) this.ask();
  }

  private pick(index: number) {
    if (this.busy || this.later) return;
    if (this.round.canGuess) {
      if (!this.round.guess(index)) return;
      this.press(this.choices[index]);
      sfx.pluck(9, 0.14);
      this.guessHint = false;
      this.draw();
      void this.ctx.instruct('pollen.guess.set');
      return;
    }
    const result = this.round.choose(index);
    if (!result) return;
    this.press(this.choices[index]);
    if (!result.correct) {
      sfx.boing();
      void this.ctx.say('pollen.miss.count');
      if (result.showHint) this.chooseHint = this.round.winningPlan;
      this.draw();
      return;
    }
    this.beePlan = index;
    this.rested = this.round.plans[index].at(-1);
    this.draw();
    void this.work(async () => {
      if (this.round.guessed !== undefined) {
        await this.ctx.say(this.round.guessAgreed ? 'pollen.guess.same' : 'pollen.guess.other');
        if (!this.ctx.alive) return;
      }
      await this.ctx.say('pollen.done.steady');
      if (this.ctx.alive) await this.showLater();
    });
  }

  private async help() {
    const move = this.round.hint();
    if (!move) return;
    this.clearHints();
    switch (move.type) {
      case 'flower':
        this.flowerHint = move.id;
        this.ask();
        break;
      case 'hive':
        this.hiveHint = true;
        this.ask();
        break;
      case 'key':
        this.keyHints = [move.kind];
        this.draw();
        await this.ctx.say(this.round.level === 4 ? 'pollen.none.key' : 'pollen.key');
        if (!this.ctx.alive) return;
        this.flowerHint = move.id;
        this.ask();
        break;
      case 'kinds':
        this.keyHints = move.kinds;
        this.draw();
        await this.ctx.say('pollen.none.key');
        if (!this.ctx.alive) return;
        this.flowerHint = move.id;
        this.flyOnHint = move.id === undefined;
        this.ask();
        break;
      case 'flyon':
        this.keyHints = [move.kind];
        this.draw();
        await this.ctx.say('pollen.none.key');
        if (!this.ctx.alive) return;
        this.flyOnHint = true;
        this.ask();
        break;
      case 'guess':
        this.guessHint = true;
        this.draw();
        await this.ctx.say('pollen.guess.hint');
        break;
      case 'plan':
        await this.playPlan(move.index, true);
        if (!this.ctx.alive) return;
        this.planHint = this.round.planHelped.findIndex((helped) => !helped);
        break;
      case 'compare':
        for (const index of this.round.plans.keys()) {
          await this.playPlan(index, false);
          if (!this.ctx.alive) return;
          await this.ctx.say(
            this.round.planHelped[index]?.length === 2 ? 'pollen.count.two' : 'pollen.count.one',
          );
          if (!this.ctx.alive) return;
        }
        this.chooseHint = move.index;
        this.ask();
        break;
    }
    this.draw();
  }

  private async showLater() {
    if (this.later || !this.round.readyToFinish) return;
    this.clearHints();
    const later = { t: 0 };
    this.later = later;
    this.draw();
    void this.ctx.say('pollen.later');
    await this.ctx.tw.to(later, { t: 1 }, { duration: this.ctx.demo ? 1.5 : 4, ease: ease.linear });
    if (this.ctx.alive) this.finish();
  }

  private finish() {
    const result = this.round.finish();
    if (!result) return;
    if (this.later) this.ctx.tw.kill(this.later);
    this.later = undefined;
    this.season.clear();
    this.skip.visible = false;
    this.ctx.finish(result);
  }

  private draw() {
    const { flowerRadius, flowers, key, hive: home, cards, cardWidth, cardHeight } = this.layout;
    this.ground
      .clear()
      .rect(0, 0, this.view.w, this.view.h)
      .fill(swatch.blue.light)
      .ellipse(this.view.w * 0.5, this.view.h * 0.95, this.view.w * 0.78, this.view.h * 0.66)
      .fill(grass);
    const level = this.round.level;
    if (this.round.patchLevel && !this.later) {
      // Three paper leaves, one per patch, fill in as each is done (decorative).
      const done = this.round.patch + (this.round.patchEnded ? 1 : 0);
      this.layout.leaves.forEach(({ x, y }, i) => {
        this.ground
          .ellipse(x, y, 20, 13)
          .fill(i < done ? swatch.green.fill : cream)
          .stroke({ color: swatch.green.line, width: 3 });
        this.ground
          .moveTo(x - 14, y)
          .lineTo(x + 14, y)
          .stroke({ color: swatch.green.line, width: 2 });
      });
    }
    this.flowers.forEach((flower, i) => {
      flower.position.copyFrom(flowers[i]);
      flower.hitArea = centered(flowerRadius * 2, flowerRadius * 2);
      // Level 4's flower 0 is the source next door, shown only on the tag; level 6's 0–2 are never drawn.
      const nextDoor = level === 4 ? i === 0 : level === 6 && i < KINDS_PATCH_START;
      flower.visible = !nextDoor && i < this.round.flowers.length;
      flower.eventMode = this.round.comparing || this.later || !flower.visible ? 'none' : 'static';
    });
    this.again.position.copyFrom(this.layout.again);
    this.again.visible = !this.later;
    this.key.position.copyFrom(key);
    this.key.visible = (level === 2 || this.round.patchLevel) && !this.later;
    if (this.key.visible) {
      this.key.clear();
      panel(this.key, KEY.w, KEY.h, cream, swatch.green.line);
      // Levels 4 and 6 fit a fourth entry, heart, in the same card: 115 units apart instead of 153.
      const four = this.round.patchLevel;
      const kinds = four ? ALL_KINDS : FLOWER_KINDS;
      const k = four ? 0.75 : 1;
      kinds.forEach((kind, i) => {
        const x = (i - (kinds.length - 1) / 2) * (four ? 115 : 153);
        if (this.keyHints.includes(kind)) {
          this.key
            .roundRect(x - 70 * k, -46, 140 * k, 92, 18)
            .fill(swatch.yellow.light)
            .stroke({ color: swatch.yellow.line, width: 4 });
        }
        pollen(this.key, kind, x - 40 * k, 0, 15 * k);
        this.key
          .moveTo(x - 15 * k, 0)
          .lineTo(x + 2 * k, 0)
          .stroke({ color: swatch.green.line, width: 3 });
        head(this.key, kind, x + 39 * k, 0, 32 * k);
      });
    }
    const beeKind = this.round.beeKind;
    this.flyOn.position.copyFrom(home);
    this.flyOn.visible = this.round.patchLevel && !this.later;
    this.flyOnArt.clear();
    if (this.flyOn.visible) {
      // A paper leaf arrow with a little bee on it, pointing to the far hedge.
      panel(this.flyOnArt, 128, 128, cream, swatch.green.line, this.flyOnHint);
      this.flyOnArt
        .poly([-46, -6, 8, -6, 8, -30, 50, 12, 8, 54, 8, 30, -46, 30])
        .fill(swatch.green.fill)
        .stroke({ color: swatch.green.line, width: 4, join: 'round' });
      this.flyOnArt
        .moveTo(-38, 12)
        .lineTo(34, 12)
        .stroke({ color: swatch.green.line, width: 3, cap: 'round' });
    }
    this.tag.position.copyFrom(this.layout.tag);
    this.tag.visible = level === 4 && !this.later && beeKind !== undefined;
    this.tag.clear();
    if (this.tag.visible && beeKind) {
      // The flower next door the pollen came from, behind a strip of hedge.
      panel(this.tag, TAG, TAG, swatch.white.fill, swatch.green.line);
      head(this.tag, beeKind, 0, -10, 34);
      this.tag.roundRect(-TAG / 2 + 8, 26, TAG - 16, 22, 11).fill(swatch.green.fill);
    }
    this.hive.position.copyFrom(home);
    this.hive.visible = level === 1 && this.round.readyToFinish && !this.later;
    this.hive.clear();
    if (this.hiveHint)
      this.hive.circle(0, 0, 77).fill(swatch.yellow.light).stroke({ color: swatch.yellow.line, width: 5 });
    hive(this.hive);
    this.cards.forEach((card, i) => {
      const color = BEE_COLORS[i];
      const run = this.runs[i];
      const choice = this.choices[i];
      const ready = this.round.readyToCompare;
      // Level 5: the badges are guess buttons until the first run starts; the trails wait, dimmed, for a guess.
      const guessing = this.round.canGuess;
      const marks = this.round.planHelped[i];
      card.position.copyFrom(cards[i]);
      card.visible = !this.later;
      card.clear();
      const running = this.round.activePlan === i;
      panel(card, cardWidth, cardHeight, color.light, color.line, this.planHint === i || running);
      const runWidth = cardWidth - 144;
      run.position.set(card.x - 68, card.y);
      run.hitArea = ready
        ? centered(runWidth, cardHeight - 12)
        : new Rectangle(68 - cardWidth / 2, -cardHeight / 2, cardWidth, cardHeight);
      run.visible = card.visible;
      run.alpha = this.round.awaitingGuess ? 0.5 : 1;
      run.clear();
      const step = runWidth / 4;
      // The trail is the replay target; the separate bee button is the answer.
      run
        .roundRect(-runWidth / 2 + 4, -68, runWidth - 8, 136, 18)
        .fill({ color: swatch.white.fill, alpha: 0.52 });
      if (running)
        run.roundRect(-runWidth / 2 + 4, -68, runWidth - 8, 136, 18).stroke({ color: color.line, width: 3 });
      const stops = this.round.plans[i];
      const last = running ? this.round.trip.load.at(-1) : undefined;
      const xAt = (slot: number) => (slot - 1.5) * step;
      for (let slot = 0; slot < stops.length; slot++) {
        const id = stops[slot];
        const kind = this.round.flowers[id].kind;
        const x = xAt(slot);
        if (slot)
          for (let dot = 1; dot <= 3; dot++) run.circle(x - (step * dot) / 4, -21, 2.7).fill(color.line);
        if (last === id) run.circle(x, -21, 25).fill(swatch.yellow.light);
        head(run, kind, x, -21, 19);
        if (marks?.includes(id)) pollen(run, kind, x, 39, 14);
      }
      choice.position.set(card.x + cardWidth / 2 - 67, card.y);
      // Keep the two bees visible as card identities before their answer controls appear.
      choice.visible = card.visible;
      choice.eventMode = (ready || guessing) && card.visible ? 'static' : 'none';
      const badge = choice.children[0] as Graphics;
      badge.clear();
      if (ready) panel(badge, CHOOSE, CHOOSE, swatch.white.fill, color.line, this.chooseHint === i);
      else if (guessing) panel(badge, CHOOSE, CHOOSE, swatch.white.fill, color.line, this.guessHint);
      else badge.circle(0, 0, 47).fill(color.fill);
      badge.circle(21, 24, 9).fill(color.fill).stroke({ color: color.line, width: 2 });
      // Level 5's thought cloud: decorative, on the guessed bee's corner until the round ends or Start again.
      const cloud = choice.children[2] as Graphics;
      cloud.clear();
      if (this.round.guessed === i && card.visible)
        thought(cloud, -CHOOSE / 2 + 4, -CHOOSE / 2 + 2, color.line);
    });
    this.skip.visible = Boolean(this.later);
    this.skip.hitArea = new Rectangle(0, 0, this.view.w, this.view.h);
    this.drawMotion();
  }

  private landing(id?: number): Point {
    if (id === undefined) return this.layout.perch;
    const p = this.layout.flowers[id];
    return { x: p.x + this.layout.flowerRadius * 0.34, y: p.y - this.layout.flowerRadius * 0.56 };
  }

  private drawMotion() {
    const { flight, sip, later, layout } = this;
    const radius = layout.flowerRadius;
    const falling = later && later.t > 0.49;
    const tFall = later ? Math.max(0, (later.t - 0.49) / 0.51) : 0;
    this.flowers.forEach((flower, id) => {
      flower.clear();
      if (!flower.visible) return;
      const kind = this.round.flowers[id].kind;
      const helped = this.round.trip.helped.includes(id);
      flower
        .ellipse(0, radius * 1.22, radius * 0.49, radius * 0.12)
        .fill({ color: swatch.green.line, alpha: 0.17 });
      plant(flower, radius);
      if (this.flowerHint === id)
        flower
          .circle(0, 0, radius * 0.95)
          .fill(swatch.yellow.light)
          .stroke({ color: swatch.yellow.line, width: 5 });
      if (falling && helped) {
        pod(flower, radius * ease.outQuad(tFall));
        if (tFall < 0.79) {
          for (const dx of [-1, 1])
            pollen(flower, kind, dx * (10 + tFall * 64), tFall * radius, 15 * (1 - tFall));
        }
      } else {
        const dip = sip?.id === id ? Math.sin(Math.PI * sip.t) : 0;
        head(flower, kind, 0, 0, radius * 0.77, dip, helped);
      }
    });
    this.bee.visible = !later;
    this.dust.clear();
    const from = this.landing(flight ? flight.from : this.rested);
    const to = flight ? this.landing(flight.to) : from;
    const f = flight?.t ?? 0;
    const dip = sip ? Math.sin(Math.PI * sip.t) * 12 : 0;
    const gone = this.away ? ease.inQuad(this.away.t) : 0;
    this.bee.position.set(
      from.x + (to.x - from.x) * f + gone * this.view.w,
      from.y + (to.y - from.y) * f - Math.sin(Math.PI * f) * 64 + dip - gone * 260,
    );
    // While perched, the bee responds to the flower tap underneath it.
    this.bee.eventMode = this.rested === undefined && !flight && !later ? 'static' : 'none';
    this.beeMarks.clear();
    const kinds = this.round.beeKinds;
    if (kinds.length && this.rested === undefined && !flight) {
      // Level 6 on its perch: the bee's three kinds as large dots above it, one of each, to read against the key.
      kinds.forEach((kind, i) => {
        const x = (i - 1) * 46;
        this.beeMarks.circle(x, -62, 21).fill(cream).stroke({ color: swatch.green.line, width: 2 });
        pollen(this.beeMarks, kind, x, -62, 15, true);
      });
    } else if (this.beePlan !== undefined) {
      const color = BEE_COLORS[this.beePlan];
      this.beeMarks.circle(-33, -13, 10).fill(color.fill).stroke({ color: color.line, width: 2 });
    }
    this.round.trip.load
      .slice()
      .reverse()
      .slice(0, 6)
      .forEach((id, i) => {
        if (id === sip?.id && sip.pickup && sip.t < 0.6) return;
        const x = -15 + (i % 3) * 16;
        const y = -16 + Math.floor(i / 3) * 18;
        this.beeMarks.circle(x, y, 8).fill(cream);
        pollen(this.beeMarks, this.round.flowers[id].kind, x, y, 7);
      });
    if (sip && (sip.pickup || sip.transfer)) {
      const p = layout.flowers[sip.id];
      for (const shift of [-1, 0, 1]) {
        const t = Math.min(1, Math.max(0, (sip.t + shift * 0.11) * 1.35));
        const d = sip.transfer ? 1 - t : t;
        pollen(
          this.dust,
          sip.kind,
          p.x + (this.bee.x - p.x) * d + shift * 12,
          p.y + (this.bee.y - p.y) * d,
          6,
        );
        if (sip.transfer && sip.pickup) {
          pollen(
            this.dust,
            sip.kind,
            p.x + (this.bee.x - p.x) * t - shift * 10 - 12,
            p.y + (this.bee.y - p.y) * t,
            5,
          );
        }
      }
    }
    this.season.clear();
    if (later) {
      const moon = later.t >= 0.5;
      const phase = (later.t * 2) % 1;
      const x = layout.sky.x + (phase - 0.5) * 370;
      const y = layout.sky.y + 45 - Math.sin(phase * Math.PI) * 70;
      if (moon) {
        this.season.circle(x, y, 32).fill(swatch.purple.line);
        this.season.circle(x + 13, y - 11, 29).fill(swatch.blue.light);
      } else {
        this.season.star(x, y, 10, 42, 29).fill(swatch.yellow.fill);
        this.season.circle(x, y, 24).fill(swatch.yellow.light);
      }
    }
  }

  autotouch(): TouchIntent | null {
    if (!this.started || this.busy || this.later || this.round.finished) return null;
    const { level, flowers, trip, readyToFinish, partner, winningPlan, readyToCompare, planHelped } =
      this.round;
    if (level === 1) {
      if (readyToFinish) return { tap: { on: this.hive } };
      const next = flowers.find(({ id }) => !trip.load.includes(id));
      return next ? { tap: { on: this.flowers[next.id] } } : null;
    }
    if (level === 2 && partner !== undefined) return { tap: { on: this.flowers[partner] } };
    if (level === 4) {
      if (this.round.patchEnded) return null;
      return { tap: { on: partner === undefined ? this.flyOn : this.flowers[partner] } };
    }
    if (level === 6) {
      if (this.round.patchEnded) return null;
      const next = this.round.nextFitting;
      return { tap: { on: next === undefined ? this.flyOn : this.flowers[next] } };
    }
    if (this.round.canGuess && this.round.guessed === undefined) {
      return { tap: { on: this.choices[this.demoGuess] } };
    }
    if (this.round.comparing && winningPlan !== undefined) {
      return {
        tap: { on: readyToCompare ? this.choices[winningPlan] : this.runs[planHelped.findIndex((r) => !r)] },
      };
    }
    return null;
  }

  showMove(): TouchIntent | null {
    return this.autotouch();
  }

  destroy() {
    this.root.destroy({ children: true });
  }
}

export const create: GameModule['create'] = (ctx) => new Round(ctx);
