import { Container, Graphics, Rectangle } from 'pixi.js';
import { ink, swatch } from '../../art/palette';
import { Backdrop } from '../../art/scenery';
import { sfx } from '../../audio/sfx';
import { onTap } from '../../engine/input';
import { ease } from '../../engine/tween';
import type { View } from '../../engine/view';
import type { CouchControls } from '../../engine/controller';
import type { GameContext, TouchIntent } from '../types';
import { drawPlanetScenery } from './art';
import { BouncyLaunch } from './base';
import { airtimeFor, gravityFor, planetBotLanding, planetPairs, planetSide, type PlanetPair } from './logic';

/** Level 12, Planet Hop: watch a home flight, then predict before or past its flag on a light or heavy planet. */
export class PlanetLaunch extends BouncyLaunch {
  readonly pairs: PlanetPair[];
  planetPhase: 'home' | 'choose' | 'flight' = 'home';
  private planetRingSide: 'before' | 'past' | undefined;
  private readonly planetInput = new Container();
  private readonly planetArt = new Graphics();
  private readonly planetBackdrops: Backdrop[] = [];

  constructor(ctx: GameContext) {
    const pairs = planetPairs(ctx.rng);
    super(ctx, []);
    this.pairs = pairs;
    const baseIdx = ctx.stage.getChildIndex(this.backdrop) + 1;
    for (const light of [true, false]) {
      const backdrop = new Backdrop(
        {
          sky: light ? [swatch.purple.light, swatch.blue.light] : [swatch.orange.light, swatch.yellow.light],
          hills: light ? [swatch.purple.fill, swatch.purple.light] : [swatch.orange.line, swatch.orange.fill],
          horizon: 0.78,
          clouds: 0,
          seed: 88,
        },
        ctx.view,
      );
      backdrop.visible = false;
      this.planetBackdrops.push(backdrop);
      ctx.stage.addChildAt(backdrop, baseIdx + this.planetBackdrops.length - 1);
    }
    this.planetArt.eventMode = 'none';
    ctx.stage.addChildAt(this.planetArt, ctx.stage.getChildIndex(this.lastArc));
  }

  protected override get handlesOwnInput() {
    return true;
  }

  protected override get hasPads() {
    return false;
  }

  protected override get showsPreviewOnResize() {
    return true;
  }

  protected override get recordObservedPulls() {
    return false;
  }

  protected override get playsLandingMarimba() {
    return !this.course && this.planetPhase === 'home';
  }

  protected override flightDurationScale() {
    return this.planetPhase !== 'home' ? airtimeFor(this.pairs[this.shot].planet) : 1;
  }

  protected override landingPopStep() {
    if (this.planetPhase === 'home') return 4;
    return this.pairs[this.shot].planet === 'light' ? 5 : 3;
  }

  protected override landingParticleGravity() {
    return 300 * (this.planetPhase !== 'home' ? gravityFor(this.pairs[this.shot].planet) : 1);
  }

  override control(_input: CouchControls, _dt: number) {}

  override autotouch(): TouchIntent | null {
    if (this.flying || this.finished || this.unasked) return null;
    const pair = this.pairs[this.shot];
    return this.planetPhase === 'choose' && pair
      ? { tap: { on: this.planetInput, x: this.landX(planetBotLanding(pair)), y: this.strip.y - 160 } }
      : null;
  }

  override start() {
    this.askForHint = () => this.showPlanetHint();
    this.hintLabel = 'Show a hint';
    this.ctx.stage.addChildAt(this.planetInput, this.ctx.stage.getChildIndex(this.replay));
    onTap(this.pet, () => this.repeatInstruction(), { cooldown: 500 });
    onTap(this.planetInput, (e) => void this.predictPlanet(this.ctx.stage.toLocal(e.global).x), {
      cooldown: 500,
    });
    void this.homePlanet();
  }

  override resize(v: View) {
    super.resize(v);
    this.drawPlanet(v);
  }

  protected override predictionBase(): number | undefined {
    return this.pairs[this.shot]?.base;
  }

  protected override flagEntries(): number[] {
    return this.planetPhase !== 'home' && this.pairs[this.shot] ? [this.pairs[this.shot].base] : [];
  }

  protected override flagNumber(): string {
    return String(this.shot + 1);
  }

  protected override onLanded() {
    return this.planetLanded();
  }

  /** Requested support explains the world's rule; predictions themselves never count as misses. */
  private showPlanetHint() {
    if (this.planetPhase !== 'choose' || this.flying || this.finished) return;
    this.hints++;
    const pair = this.pairs[this.shot];
    this.ringPlanet(planetSide(this.landX(planetBotLanding(pair)), this.landX(pair.base)));
    void this.ctx.say(pair.planet === 'light' ? 'launch.planet-why-light' : 'launch.planet-why-heavy');
  }

  private drawPlanet(v: View) {
    this.planetBackdrops.forEach((b) => b.resize(v));
    this.planetInput.hitArea = new Rectangle(0, 0, v.w, v.h);
    const g = this.planetArt.clear();
    const pair = this.pairs[this.shot];
    const onPlanet = this.planetPhase !== 'home' && !!pair;
    this.backdrop.visible = !onPlanet;
    this.planetBackdrops.forEach((b, i) => {
      b.visible = onPlanet && i === (pair.planet === 'light' ? 0 : 1);
    });
    if (!onPlanet) return;
    drawPlanetScenery(g, v, this.strip.y, pair.planet === 'light');
    if (this.planetRingSide) this.ringPlanet(this.planetRingSide);
    const flagX = this.landX(pair.base);
    g.moveTo(flagX, 0).lineTo(flagX, v.h).stroke({ width: 3, color: ink, alpha: 0.18 });
  }

  private ringPlanet(side: 'before' | 'past') {
    this.planetRingSide = side;
    const flagX = this.landX(this.pairs[this.shot].base);
    const x = side === 'before' ? (this.strip.x0 + flagX) / 2 : (flagX + this.strip.x1) / 2;
    this.predictionRing
      .clear()
      .ellipse(x, this.strip.y - 80, 48, 48)
      .stroke({ width: 6, color: swatch.yellow.fill });
  }

  private async predictPlanet(x: number) {
    if (this.planetPhase !== 'choose' || this.flying || this.finished) return;
    this.planetPhase = 'flight';
    const pair = this.pairs[this.shot];
    this.ringPlanet(planetSide(x, this.landX(pair.base)));
    sfx.pop(5);
    await this.ctx.say('launch.lets-see');
    void this.launch(planetBotLanding(pair));
  }

  private async homePlanet() {
    this.planetPhase = 'home';
    this.planetRingSide = undefined;
    this.lastFlight = undefined;
    this.drawHistory();
    this.drawFlag();
    this.drawPlanet(this.view);
    this.showPredictionPull();
    // Leave time to see the fixed pull before its home flight.
    this.flying = true;
    await this.ctx.tw.wait(1);
    this.flying = false;
    void this.launch(this.pairs[this.shot].base);
  }

  private async planetLanded() {
    if (this.planetPhase === 'home') {
      this.last = this.pairs[this.shot].base;
      this.planetPhase = 'choose';
      this.drawFlag();
      await this.ctx.tw.to(
        this.pet,
        { x: this.seat.x, y: this.seat.y },
        { duration: 0.7, ease: ease.outBack },
      );
      this.flying = false;
      this.drawPlanet(this.view);
      this.showPredictionPull();
      await this.instruct(
        this.pairs[this.shot].planet === 'light' ? 'launch.planet-light' : 'launch.planet-heavy',
      );
      return;
    }
    await this.ctx.say(
      this.pairs[this.shot].planet === 'light' ? 'launch.planet-why-light' : 'launch.planet-why-heavy',
    );
    this.shot++;
    this.predictionRing.clear();
    if (this.shot >= this.pairs.length) return void this.finale();
    await this.ctx.tw.to(this.pet, { x: this.seat.x, y: this.seat.y }, { duration: 0.7, ease: ease.outBack });
    this.flying = false;
    await this.homePlanet();
  }
}
