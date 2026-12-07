import { Container, Graphics, Rectangle } from 'pixi.js';
import { ink } from '../../art/palette';
import { sfx } from '../../audio/sfx';
import { onTap } from '../../engine/input';
import { ease } from '../../engine/tween';
import type { View } from '../../engine/view';
import { idle, type CouchControls } from '../../engine/controller';
import { label } from '../../ui/text';
import type { GameContext, TouchIntent } from '../types';
import { drawPennant, drawSpringCard, SPRING_STYLE, springButtonArt } from './art';
import { BouncyLaunch } from './base';
import {
  canSpringReach,
  idealSpringFor,
  MAX_PULL,
  reach,
  SPRING_KINDS,
  springFactor,
  type SpringKind,
} from './logic';

/** Level 11, Pick a spring: predict which spring flies farthest, then choose a spring and pull to hit the star. */
export class SpringLaunch extends BouncyLaunch {
  /** Pick a spring (level 11): predict farthest in round 1, then pick a spring and pull in round 2. */
  springPhase: 'predict' | 'demo' | 'pick' | 'pull' = 'predict';
  selectedSpring: SpringKind | null = null;
  springPrediction: SpringKind | undefined;
  private springDemoIndex = 0;
  private readonly springDemoMarkers: { kind: SpringKind; f: number }[] = [];
  private readonly springMarkersArt = new Graphics();
  private readonly springMarkerLabels = new Container();
  readonly springButtons: Container[] = [];
  private readonly springBar = new Container();

  constructor(ctx: GameContext) {
    super(ctx);
    this.springMarkersArt.eventMode = this.springMarkerLabels.eventMode = 'none';
    const cmpIdx = ctx.stage.getChildIndex(this.compareRing);
    ctx.stage.addChildAt(this.springMarkersArt, cmpIdx);
    ctx.stage.addChildAt(this.springMarkerLabels, cmpIdx + 1);
    const padIdx = ctx.stage.getChildIndex(this.pads[0] ?? this.star);
    ctx.stage.addChildAt(this.springBar, padIdx);
    for (const kind of SPRING_KINDS) {
      const s = SPRING_STYLE[kind];
      const btn = new Container();
      btn.hitArea = new Rectangle(-70, -56, 140, 112);
      const [card, icon] = springButtonArt(s);
      const txt = label(s.label, 22, ink);
      txt.anchor.set(0.5);
      txt.position.set(0, 36);
      btn.addChild(card, icon, txt);
      onTap(btn, () => void this.tapSpring(kind), { cooldown: 350 });
      this.springButtons.push(btn);
      this.springBar.addChild(btn);
    }
  }

  protected override get showsPreviewOnResize() {
    return this.springPhase === 'predict' || this.springPhase === 'demo';
  }

  protected override get recordObservedPulls() {
    return false;
  }

  // Level 11 hints by glowing the right spring button rather than revealing the pull distance.
  protected override get showsPreview() {
    return false;
  }

  // Spring-choice levels wait on the ghost finger's tap, not a key.
  override autoplay(): CouchControls {
    return idle();
  }

  override control(_input: CouchControls, _dt: number) {}

  override autotouch(): TouchIntent | null {
    if (this.flying || this.finished || this.unasked) return null;
    if (this.springPhase === 'demo') return null;
    if (this.springPhase === 'predict') return { tap: { on: this.springButtons[2] } };
    const target = this.targets[this.shot - 1];
    if (target === undefined) return null;
    if (!this.selectedSpring || !canSpringReach(this.selectedSpring, target))
      return { tap: { on: this.springButtons[SPRING_KINDS.indexOf(idealSpringFor(target))] } };
    return super.autotouch();
  }

  protected override canStartPull() {
    if (this.springPhase === 'predict' || this.springPhase === 'demo') return false;
    if (!this.selectedSpring) {
      this.wobblePet();
      void this.ctx.say('launch.spring-first');
      return false;
    }
    return true;
  }

  protected override pullSpringKind(): SpringKind | undefined {
    return this.selectedSpring ?? undefined;
  }

  protected override springFactorForLaunch() {
    return this.selectedSpring ? springFactor(this.selectedSpring) : 1;
  }

  protected override springStyleForDraw() {
    return {
      style: this.selectedSpring ? SPRING_STYLE[this.selectedSpring] : null,
      bare: !this.selectedSpring && this.springPhase !== 'predict',
    };
  }

  protected override activeTarget(): number | undefined {
    return this.shot > 0 ? this.targets[this.shot - 1] : undefined;
  }

  protected override predictionBase(): number {
    return 1;
  }

  override resize(v: View) {
    super.resize(v);
    const y = Math.max(175, this.seat.y - 310);
    const spacing = 156;
    const startX = v.w / 2 - spacing;
    this.springButtons.forEach((btn, i) => btn.position.set(startX + i * spacing, y));
    this.drawSpringButtons();
    this.drawSpringMarkers();
  }

  protected override askModeShot(said?: Promise<unknown>) {
    return this.springShot(said);
  }

  protected override onLanded(f: number) {
    if (this.springPhase === 'demo') return this.springDemoLanded(f);
    return super.onLanded(f);
  }

  protected override async sayMiss(verdict: 'short' | 'long', shotTarget: number) {
    if (verdict === 'short' && this.selectedSpring && !canSpringReach(this.selectedSpring, shotTarget)) {
      await this.ctx.say('launch.spring-too-soft');
      return;
    }
    await super.sayMiss(verdict, shotTarget);
  }

  protected override onHintActivated() {
    this.drawSpringButtons();
  }

  protected override recordRightLanding(f: number) {
    super.recordRightLanding(f);
    this.selectedSpring = null;
    this.lastFlight = undefined;
  }

  /** Level 11: round 1 predicts the farthest spring at full pull; shots 1..3 pick a spring and pull for the star. */
  private async springShot(said?: Promise<unknown>) {
    if (this.shot === 0) {
      this.springPhase = 'predict';
      this.selectedSpring = null;
      this.springPrediction = undefined;
      this.springDemoMarkers.length = 0;
      this.star.visible = false;
      this.showPredictionPull();
      this.drawSpring();
      this.drawSpringButtons();
      this.drawSpringMarkers();
      return this.instruct('launch.spring-predict');
    }
    this.springPhase = 'pick';
    this.selectedSpring = null;
    this.star.visible = true;
    this.placeStar();
    this.pet.position.set(this.seat.x, this.restingY());
    this.drawSpring();
    this.drawSpringButtons();
    this.drawSpringMarkers();
    return this.instruct('launch.spring-pick', undefined, said);
  }

  private async tapSpring(kind: SpringKind) {
    if (this.flying || this.finished || this.springPhase === 'demo') return;
    if (this.springPhase === 'predict') {
      this.dropAsk();
      this.springPrediction = kind;
      this.springPhase = 'demo';
      this.springDemoIndex = 0;
      this.springDemoMarkers.length = 0;
      this.drawSpringButtons();
      sfx.pop(5);
      await this.ctx.say('launch.lets-see');
      if (this.finished) return;
      const first = SPRING_KINDS[0];
      this.selectedSpring = first;
      this.showPredictionPull();
      this.drawSpring();
      void this.launch(reach(MAX_PULL, 1, springFactor(first)));
      return;
    }
    this.askNow();
    this.selectedSpring = kind;
    this.springPhase = 'pull';
    sfx.pop(5);
    this.drawSpring();
    this.drawSpringButtons();
  }

  private async springDemoLanded(f: number) {
    const kind = SPRING_KINDS[this.springDemoIndex];
    this.springDemoMarkers.push({ kind, f });
    this.drawSpringMarkers();
    await this.ctx.tw.to(
      this.pet,
      { x: this.seat.x, y: this.seat.y },
      { duration: 0.55, ease: ease.outBack },
    );
    this.springDemoIndex++;
    if (this.finished) return;
    if (this.springDemoIndex < SPRING_KINDS.length) {
      this.flying = false;
      const nextKind = SPRING_KINDS[this.springDemoIndex];
      this.selectedSpring = nextKind;
      this.showPredictionPull();
      this.drawSpring();
      this.drawSpringButtons();
      await this.ctx.tw.wait(0.35);
      if (!this.finished && !this.flying) void this.launch(reach(MAX_PULL, 1, springFactor(nextKind)));
      return;
    }
    await this.ctx.say(this.springPrediction === 'stiff' ? 'launch.spring-why-right' : 'launch.spring-why');
    this.flying = false;
    this.shot = 1;
    this.springDemoMarkers.length = 0;
    this.lastFlight = undefined;
    this.drawHistory();
    if (!this.finished) await this.askShot();
  }

  /** Draw the three spring selector cards, highlighting the chosen spring or (after two misses) glowing the right one. */
  private drawSpringButtons() {
    const target = this.shot > 0 ? this.targets[this.shot - 1] : undefined;
    const hintKind = this.hinting && target !== undefined ? idealSpringFor(target) : undefined;
    this.springButtons.forEach((btn, i) => {
      const kind = SPRING_KINDS[i];
      const s = SPRING_STYLE[kind];
      const card = btn.getChildAt(0) as Graphics;
      const active =
        this.springPhase === 'predict' || this.springPhase === 'demo'
          ? this.springPrediction === kind
          : this.selectedSpring === kind;
      drawSpringCard(card, s, active, hintKind === kind);
    });
  }

  /** Round 1 comparison flags on the grass showing where Soft, Medium and Stiff landed for the same pull. */
  private drawSpringMarkers() {
    const g = this.springMarkersArt.clear();
    this.springMarkerLabels.removeChildren().forEach((c) => c.destroy());
    for (const { kind, f } of this.springDemoMarkers) {
      const s = SPRING_STYLE[kind];
      const x = this.landX(f);
      const y = this.strip.y + 10;
      drawPennant(g, x, y, 92, 64, s);
      const tag = label(s.label, 16, ink);
      tag.position.set(x + 8, y - 84);
      this.springMarkerLabels.addChild(tag);
    }
  }
}
