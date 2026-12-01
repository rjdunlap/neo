import { Circle, Container, Graphics } from 'pixi.js';
import type { Critter } from '../../art/critter';
import {
  BIRD_COLORS,
  birdCritter,
  closedEnvelope,
  concertInvitation,
  envelopeChoice,
  invitationsRequestArt,
  meetingPicture,
  piecesPicture,
  postcardChoice,
  songPicture,
  thoughtBubble,
} from '../../art/invitations';
import { makeHazel } from '../../art/lands';
import { cream, RAINBOW, swatch } from '../../art/palette';
import { blanketArt, checkBadge } from '../../art/picnic';
import { Backdrop } from '../../art/scenery';
import { pineArt } from '../../art/woodland';
import { music, STYLES } from '../../audio/music';
import { sfx } from '../../audio/sfx';
import { voice } from '../../audio/voice';
import {
  CONCERT_CHORUS,
  ENVELOPE_GLOW_AFTER,
  INVITATIONS_BAND,
  INVITATIONS_GAME_STEPS,
  invitationsLine,
} from '../../content/invitations';
import type { LineId } from '../../content/voice-script';
import { INVITATIONS_STEPS, type InvitationsStep } from '../../content/world';
import { makeCompanion } from '../../creatures/companion';
import { onTap } from '../../engine/input';
import { ease } from '../../engine/tween';
import type { View } from '../../engine/view';
import { gameById } from '../../games/registry';
import { playBand } from '../../progress/bands';
import { store } from '../../progress/store';
import { RoundButton } from '../../ui/buttons';
import { questionIcon } from '../../ui/howto-card';
import { againIcon, arrowIcon, crossIcon } from '../../ui/icons';
import type { App } from '../App';
import { Scene } from '../Scene';

export interface InvitationsRequest {
  step: InvitationsStep;
  button: RoundButton;
  glow: Graphics;
  badge: Graphics;
  /** The card's picture of what the job delivered, shown in place of the request once it is done. */
  done: Container;
  ask: Container;
  node: Container;
}

/** The envelope job's choice: the song picture as an open postcard or tucked in an envelope. */
export interface EnvelopeView {
  root: Container;
  veil: Graphics;
  back: RoundButton;
  help: RoundButton;
  postcard: RoundButton;
  envelope: RoundButton;
  envelopeGlow: Graphics;
  carrier: Critter;
  /** What the carrier can see during a send, shown in a thought bubble. */
  bubble: Container | null;
  /** Postcard tries this visit; two light the envelope. Local to the scene: no round, history or sticker. */
  postcardTries: number;
}

/** The kept invitation, opened large, with a way to tell the story again. */
export interface CardView {
  root: Container;
  veil: Graphics;
  card: Container;
  retell: RoundButton | null;
  close: RoundButton;
}

/** Each job's bird and what it brings to the blanket. */
const BRINGS: Record<InvitationsStep, (w: number) => Container> = {
  route: meetingPicture,
  pieces: piecesPicture,
  envelope: closedEnvelope,
};

/**
 * The Mixed-Up Invitations (docs/definitions/mixed-up-invitations.md): Hazel sits by an empty concert blanket with
 * three job cards. `route` and `pieces` are Relay Woods rounds at levels 4 and 5; `envelope` is a choice in the scene
 * between an open postcard (the carrier can see the surprise song) and a closed envelope. Each finished job brings a
 * bird to the blanket with what it carried. With all three, Hazel opens the envelope, the song plays, and the concert
 * invitation is kept. Opened from the Library; Back returns there. Laid out on the upright area on a phone held upright.
 */
export class InvitationsScene extends Scene {
  upright = true;
  uprightArea = true;
  backdrop!: Backdrop;
  readonly hazel = makeHazel();
  readonly pip = makeCompanion();
  readonly back = new RoundButton(arrowIcon(-1), swatch.white, 50, () =>
    this.leave(() => (this.app.creatureWorld ? this.app.go.library() : this.app.go.hub())),
  ).means('back');
  /** The kept invitation, in the top-right corner once the story has ended once. */
  readonly cardButton = new RoundButton(concertInvitation(78), swatch.white, 50, () => this.openCard());
  readonly requests: InvitationsRequest[] = [];
  readonly blanket = blanketArt('checks', 380, 180);
  /** The birds on the blanket, one per finished job, by step. */
  readonly birds = new Map<InvitationsStep, { bird: Critter; item: Container }>();
  envelopeView: EnvelopeView | null = null;
  cardView: CardView | null = null;
  /** Speech or an animation is running; taps on the scene wait. */
  busy = true;
  leaving = false;
  /** Set during the chorus: a tap anywhere lets it finish early. */
  chorusSkip = false;

  private readonly pines = [pineArt(170), pineArt(150)];
  private readonly birdLayer = new Container();
  /** Things on their way somewhere: layout leaves them where the tween has them. */
  private readonly flying = new Set<Container>();
  private instruction: LineId | null = null;
  private clock = 0;
  private gone = false;

  constructor(
    app: App,
    /** The job whose game round she just came back from. */
    readonly from?: InvitationsStep,
  ) {
    super(app);
  }

  get done(): readonly InvitationsStep[] {
    return store.invitations.steps;
  }

  init() {
    this.backdrop = this.track(
      new Backdrop(
        {
          sky: [swatch.purple.light, cream],
          hills: [swatch.teal.light, swatch.green.light, 0xc8ecb0],
          horizon: 0.48,
          clouds: 2,
          sun: false,
          seed: 141,
        },
        this.view,
      ),
    );
    for (const d of [...this.pines, this.blanket]) d.eventMode = 'none';
    this.content.addChild(this.backdrop, ...this.pines, this.blanket, this.birdLayer, this.hazel.node);
    this.hazel.node.scale.set(0.6);
    this.hazel.node.eventMode = 'static';
    this.hazel.node.hitArea = new Circle(0, -130, 150);
    onTap(this.hazel.node, () => {
      this.hazel.critter.poke();
      sfx.giggle();
      if (this.busy) return void (this.chorusSkip = true);
      const next = this.nextStep();
      void voice.say(next ? invitationsLine[next].ask : (this.instruction ?? 'invitations.thanks'));
    });
    this.track(this.hazel.critter);

    for (const step of INVITATIONS_STEPS) {
      const node = new Container();
      const glow = new Graphics().circle(0, 0, 80).fill({ color: 0xfff3a0, alpha: 0.9 });
      glow.visible = false;
      glow.eventMode = 'none';
      // A finished card flips to the picture its bird brought.
      const icon = new Container();
      const ask = invitationsRequestArt(step);
      const done = BRINGS[step](80);
      done.visible = false;
      icon.addChild(ask, done);
      const button = new RoundButton(icon, swatch.white, 60, () => void this.ask(step));
      const badge = checkBadge(24);
      badge.position.set(44, 42);
      badge.visible = false;
      badge.eventMode = 'none';
      node.addChild(glow, button, badge);
      this.requests.push({ step, button, glow, badge, done, ask, node });
      this.ui.addChild(node);
    }
    this.pip.scale.set(0.55);
    this.pip.hitArea = new Circle(0, -120, 155);
    onTap(this.pip, () => {
      this.pip.poke();
      if (this.instruction) void voice.say(this.instruction);
    });
    this.ui.addChild(this.track(this.pip), this.back, this.cardButton);
    this.render(this.from && this.done.includes(this.from) ? this.from : undefined);
  }

  // Layout --------------------------------------------------------------------------------------

  private get groundY() {
    return this.backdrop.groundY;
  }

  /** The middle of the blanket and its width. */
  private get spot() {
    const v = this.view;
    return { x: v.w * 0.46, y: this.groundY + (v.h - this.groundY) * 0.5, w: Math.min(360, v.w * 0.42) };
  }

  /** Where step `i`'s bird sits on the blanket. */
  private seat(i: number) {
    const s = this.spot;
    return { x: s.x + (i - 1) * s.w * 0.32, y: s.y + 6 };
  }

  private get hazelSpot() {
    const v = this.view;
    return { x: v.w * 0.85, y: this.groundY + (v.h - this.groundY) * 0.72 };
  }

  resize(v: View) {
    this.backdrop.resize(v);
    const g = this.groundY;
    this.pines[0].position.set(v.w * 0.1, g + 8);
    this.pines[1].position.set(v.w * 0.7, g + 4);
    const s = this.spot;
    this.blanket.position.set(s.x, s.y);
    this.blanket.scale.set(s.w / 380, (s.w / 380) * 0.42);
    for (const [step, b] of this.birds) this.placeBird(step, b);
    this.hazel.node.position.copyFrom(this.hazelSpot);
    // Cards at least 150 apart (120-unit buttons); the view is never narrower than 768.
    const gap = Math.max(150, Math.min(180, v.w * 0.2));
    this.requests.forEach((r, i) => r.node.position.set(v.w / 2 + (i - 1) * gap, 160));
    this.pip.position.set(92, v.h - 12);
    this.back.position.set(65, 65);
    this.cardButton.position.set(v.w - 65, 65);
    if (this.envelopeView) this.layoutEnvelope();
    if (this.cardView) this.layoutCard();
  }

  private placeBird(step: InvitationsStep, b: { bird: Critter; item: Container }) {
    if (this.flying.has(b.bird)) return;
    const i = INVITATIONS_STEPS.indexOf(step);
    const at = this.seat(i);
    b.bird.position.set(at.x, at.y);
    // The envelope waits by Hazel until the ending opens it; the other two sit by their birds.
    if (step === 'envelope' && !store.invitations.ended) {
      const h = this.hazelSpot;
      b.item.position.set(h.x - 110, h.y - 30);
    } else b.item.position.set(at.x, at.y - 118);
  }

  // What the blanket looks like now ---------------------------------------------------------------

  /** Builds the blanket for the saved steps. `skip` is left out, to be shown arriving. */
  private render(skip?: InvitationsStep) {
    for (const { bird, item } of this.birds.values()) {
      this.untrack(bird);
      bird.destroy({ children: true });
      item.destroy({ children: true });
    }
    this.birds.clear();
    for (const step of INVITATIONS_STEPS)
      if (this.done.includes(step) && skip !== step) this.addBird(step, store.invitations.ended);
    this.cardButton.visible = store.invitations.keepsake;
    this.updateRequests();
  }

  private addBird(step: InvitationsStep, opened = false) {
    const i = INVITATIONS_STEPS.indexOf(step);
    const bird = this.track(birdCritter(BIRD_COLORS[i]));
    bird.eventMode = 'static';
    bird.hitArea = new Circle(0, -120, 160);
    onTap(bird, () => {
      bird.hop(0.8);
      sfx.chirp(9 + i);
      if (this.busy) this.chorusSkip = true;
    });
    // After the ending, the envelope is open: the song picture sits on the blanket.
    const item = step === 'envelope' && opened ? songPicture(60) : BRINGS[step](60);
    item.eventMode = 'none';
    const b = { bird, item };
    this.birds.set(step, b);
    this.birdLayer.addChild(bird, item);
    this.placeBird(step, b);
    return b;
  }

  private updateRequests() {
    const next = this.nextStep();
    const covered = !!this.envelopeView || !!this.cardView;
    for (const r of this.requests) {
      r.badge.visible = this.done.includes(r.step);
      r.done.visible = r.badge.visible;
      r.ask.visible = !r.badge.visible;
      r.glow.visible = !this.busy && r.step === next && !covered;
    }
  }

  /** The first job still to do, in story order. */
  nextStep(): InvitationsStep | undefined {
    return INVITATIONS_STEPS.find((s) => !this.done.includes(s));
  }

  // Arriving ------------------------------------------------------------------------------------

  enter() {
    music.play(STYLES.hub);
    void this.arrive();
  }

  private async arrive() {
    const p = store.invitations;
    if (this.from && this.done.includes(this.from)) {
      await this.tw.wait(0.4);
      await this.showChange(this.from);
      return this.afterStep();
    }
    if (p.steps.length === INVITATIONS_STEPS.length && !p.ended) return this.finale();
    this.busy = false;
    this.updateRequests();
    if (p.ended) return void this.say('invitations.thanks');
    await this.instruct(p.steps.length ? 'invitations.back' : 'invitations.hello');
  }

  /** A job just finished: its bird flies in to the blanket with what it carried. */
  private async showChange(step: InvitationsStep) {
    this.busy = true;
    this.updateRequests();
    if (!this.birds.has(step)) {
      const { bird, item } = this.addBird(step);
      const to = { x: bird.x, y: bird.y };
      this.flying.add(bird);
      bird.position.set(-80, this.groundY - 120);
      item.visible = false;
      sfx.whoosh();
      await this.tw.to(bird, { x: to.x, y: to.y }, { duration: 0.9, ease: ease.outQuad });
      this.flying.delete(bird);
      this.placeBird(step, { bird, item });
      item.visible = true;
      item.scale.set(0);
      sfx.pop(8);
      await this.tw.to(item.scale, { x: 1, y: 1 }, { duration: 0.35, ease: ease.outBack });
      bird.cheer();
    }
    this.hazel.critter.cheer();
    await this.say(invitationsLine[step].done);
  }

  /** After any job: the concert, or a pointer to the next thing to do. */
  private async afterStep() {
    if (this.done.length === INVITATIONS_STEPS.length && !store.invitations.ended) return this.finale();
    this.busy = false;
    this.updateRequests();
    await this.instruct('invitations.next');
  }

  // The jobs --------------------------------------------------------------------------------------

  private async ask(step: InvitationsStep) {
    if (this.busy || this.leaving || this.envelopeView || this.cardView) return;
    if (this.done.includes(step)) return void this.say(invitationsLine[step].recap);
    this.busy = true;
    this.updateRequests();
    this.hazel.critter.cheer();
    if (step === 'envelope') {
      this.openEnvelope();
      this.busy = false;
      this.updateRequests();
      return void this.instruct(invitationsLine.envelope.ask);
    }
    await this.instruct(invitationsLine[step].ask);
    this.launch(step);
  }

  /** Off to Relay Woods at the job's level; the round brings her back here. */
  private launch(step: Exclude<InvitationsStep, 'envelope'>) {
    const def = INVITATIONS_GAME_STEPS.find((s) => s.id === step);
    const mod = def && gameById(def.game);
    if (!def || !mod || this.leaving) return;
    this.leave(() =>
      this.app.go.game(def.game, playBand(mod.bands, INVITATIONS_BAND), {
        story: 'invitations',
        step,
        level: def.level,
      }),
    );
  }

  // The envelope choice ----------------------------------------------------------------------------

  openEnvelope() {
    if (this.envelopeView) return;
    const root = new Container();
    const veil = new Graphics();
    veil.eventMode = 'static'; // the blanket underneath waits
    const back = new RoundButton(arrowIcon(-1), swatch.white, 50, () => this.closeEnvelope()).means('back');
    const help = new RoundButton(questionIcon(), swatch.blue, 50, () => this.envelopeHelp());
    const postcard = new RoundButton(
      postcardChoice(170),
      swatch.white,
      110,
      () => void this.choose('postcard'),
    );
    const envelopeGlow = new Graphics().circle(0, 0, 132).fill({ color: 0xfff3a0, alpha: 0.9 });
    envelopeGlow.visible = false;
    envelopeGlow.eventMode = 'none';
    const envelope = new RoundButton(
      envelopeChoice(170),
      swatch.white,
      110,
      () => void this.choose('envelope'),
    );
    const carrier = this.track(birdCritter(BIRD_COLORS[2]));
    carrier.scale.set(0.5);
    carrier.eventMode = 'none';
    root.addChild(veil, carrier, postcard, envelopeGlow, envelope, back, help);
    this.envelopeView = {
      root,
      veil,
      back,
      help,
      postcard,
      envelope,
      envelopeGlow,
      carrier,
      bubble: null,
      postcardTries: 0,
    };
    this.ui.addChild(root);
    this.layoutEnvelope();
    this.updateRequests();
    sfx.whoosh();
  }

  private layoutEnvelope() {
    const e = this.envelopeView;
    if (!e) return;
    const v = this.view;
    e.veil.clear().rect(0, 0, v.w, v.h).fill({ color: cream, alpha: 0.88 });
    e.back.position.set(65, 65);
    e.help.position.set(v.w - 65, 65);
    // Two 220-unit choices side by side: the view is never narrower than 768.
    const gap = Math.min(300, v.w * 0.3);
    const y = v.h * 0.64;
    e.postcard.position.set(v.w / 2 - gap / 2 - 10, y);
    e.envelope.position.set(v.w / 2 + gap / 2 + 10, y);
    e.envelopeGlow.position.copyFrom(e.envelope.position);
    if (!this.flying.has(e.carrier)) e.carrier.position.set(v.w / 2, v.h * 0.36);
    e.bubble?.position.set(e.carrier.x + 150, e.carrier.y - 150);
  }

  /** The question mark: the request again, and the envelope lit. */
  private envelopeHelp() {
    const e = this.envelopeView;
    if (!e || this.busy) return;
    e.envelopeGlow.visible = true;
    void this.say(invitationsLine.envelope.ask);
  }

  private async choose(kind: 'postcard' | 'envelope') {
    const e = this.envelopeView;
    if (!e || this.busy || this.leaving) return;
    this.busy = true;
    void voice.say(kind === 'postcard' ? 'invitations.postcard' : 'invitations.envelope-choice');
    if (kind === 'postcard') return this.sendPostcard(e);
    return this.sendEnvelope(e);
  }

  /** The postcard flies past the carrier, who can see the song on it; the choices come back with neither done. */
  private async sendPostcard(e: EnvelopeView) {
    const card = postcardChoice(110);
    card.position.copyFrom(e.postcard.position);
    e.root.addChild(card);
    sfx.whoosh();
    await this.tw.to(
      card,
      { x: e.carrier.x - 70, y: e.carrier.y + 10 },
      { duration: 0.6, ease: ease.inOutSine },
    );
    if (this.envelopeView !== e) return;
    e.bubble = thoughtBubble(songPicture(100), 70);
    e.root.addChild(e.bubble);
    this.layoutEnvelope();
    e.carrier.hop(0.6);
    sfx.boing();
    e.postcardTries++;
    await this.say('invitations.postcard-seen');
    if (this.envelopeView !== e) return;
    card.destroy({ children: true });
    e.bubble.destroy({ children: true });
    e.bubble = null;
    if (e.postcardTries >= ENVELOPE_GLOW_AFTER) e.envelopeGlow.visible = true;
    this.busy = false;
  }

  /** The picture tucks in, the closed envelope passes the carrier (who sees only paper), and Hazel gets it. */
  private async sendEnvelope(e: EnvelopeView) {
    e.envelopeGlow.visible = false;
    const sealed = closedEnvelope(120);
    sealed.position.copyFrom(e.envelope.position);
    sealed.scale.set(0);
    e.root.addChild(sealed);
    sfx.brush();
    await this.tw.to(sealed.scale, { x: 1, y: 1 }, { duration: 0.35, ease: ease.outBack });
    if (this.envelopeView !== e) return;
    sfx.whoosh();
    await this.tw.to(
      sealed,
      { x: e.carrier.x - 60, y: e.carrier.y + 10 },
      { duration: 0.6, ease: ease.inOutSine },
    );
    if (this.envelopeView !== e) return;
    e.bubble = thoughtBubble(closedEnvelope(90), 70);
    e.root.addChild(e.bubble);
    this.layoutEnvelope();
    e.carrier.cheer();
    sfx.chirp(11);
    await this.tw.wait(0.8);
    if (this.envelopeView !== e) return;
    this.closeEnvelope();
    await this.handOff();
  }

  /** The carrier brings the closed envelope to Hazel; only then is the job done. */
  private async handOff() {
    this.busy = true;
    this.updateRequests();
    const { bird, item } = this.addBird('envelope');
    const to = { x: bird.x, y: bird.y };
    this.flying.add(bird);
    item.visible = false;
    bird.position.set(-80, this.groundY - 120);
    sfx.whoosh();
    await this.tw.to(
      bird,
      { x: this.hazelSpot.x - 120, y: this.hazelSpot.y },
      { duration: 0.9, ease: ease.outQuad },
    );
    item.visible = true;
    this.hazel.critter.cheer();
    // Delivered: the job is done once, and saved before anything else can interrupt.
    store.completeStep('envelope', 'invitations');
    store.flush();
    this.updateRequests();
    await this.tw.to(bird, { x: to.x, y: to.y }, { duration: 0.6, ease: ease.inOutSine });
    this.flying.delete(bird);
    this.placeBird('envelope', { bird, item });
    await this.say(invitationsLine.envelope.done);
    await this.afterStep();
  }

  closeEnvelope() {
    const e = this.envelopeView;
    if (!e) return;
    this.untrack(e.carrier);
    this.flying.delete(e.carrier);
    e.root.destroy({ children: true });
    this.envelopeView = null;
    // Back during a preview leaves the job undone, and the blanket ready again.
    this.busy = false;
    voice.stop();
    this.updateRequests();
  }

  // The concert ----------------------------------------------------------------------------------

  private async finale() {
    this.busy = true;
    this.instruction = null;
    this.updateRequests();
    this.hazel.critter.cheer();
    await this.say('invitations.ready');
    // The birds gather close on the blanket.
    for (const b of this.birds.values()) {
      b.bird.hop(1);
      sfx.chirp(10);
      await this.tw.wait(0.25);
    }
    // Hazel opens the envelope: the song picture, the ending and the keepsake are saved together.
    const env = this.birds.get('envelope');
    const v = this.view;
    const song = songPicture(220);
    song.position.set(env?.item.x ?? v.w / 2, env?.item.y ?? v.h / 2);
    song.scale.set(0);
    this.ui.addChild(song);
    sfx.brush();
    await Promise.all([
      this.tw.to(song.scale, { x: 1, y: 1 }, { duration: 0.6, ease: ease.outBack }),
      this.tw.to(song, { x: v.w / 2, y: v.h * 0.42 }, { duration: 0.6, ease: ease.outQuad }),
    ]);
    store.endStory('invitations');
    store.flush();
    if (env) {
      env.item.destroy({ children: true });
      env.item = songPicture(60);
      env.item.eventMode = 'none';
      this.birdLayer.addChild(env.item);
      this.placeBird('envelope', env);
    }
    await this.say('invitations.reveal');
    // The chorus, on the quiet style so only the song plays; any tap lets it end.
    music.play(STYLES.quiet);
    this.chorusSkip = false;
    const birds = [...this.birds.values()].map((b) => b.bird);
    for (const [i, note] of CONCERT_CHORUS.entries()) {
      if (this.chorusSkip || this.gone) break;
      if (note !== null) {
        sfx.bell(note, 0.32);
        birds[i % birds.length]?.hop(0.6);
      }
      if (i % 4 === 0) this.hazel.critter.hop(0.5);
      await this.tw.wait(0.32);
    }
    music.play(STYLES.hub);
    this.particles.burst(v.w / 2, v.h * 0.42, {
      kind: 'confetti',
      colors: RAINBOW.map((c) => swatch[c].fill),
      count: 60,
      speed: [250, 600],
      gravity: 400,
    });
    sfx.tada();
    await this.tw.to(song.scale, { x: 0, y: 0 }, { duration: 0.3, ease: ease.inQuad });
    song.destroy({ children: true });
    // The concert invitation: the one keepsake.
    const card = concertInvitation(300);
    card.position.set(v.w / 2, v.h * 0.42);
    card.scale.set(0);
    card.rotation = -0.05;
    this.ui.addChild(card);
    await this.tw.to(card.scale, { x: 1, y: 1 }, { duration: 0.5, ease: ease.outBack });
    await this.say('invitations.keepsake');
    const to = this.cardButton.position;
    await Promise.all([
      this.tw.to(card, { x: to.x, y: to.y, rotation: 0 }, { duration: 0.7, ease: ease.inOutSine }),
      this.tw.to(card.scale, { x: 0.26, y: 0.26 }, { duration: 0.7, ease: ease.inQuad }),
    ]);
    card.destroy({ children: true });
    sfx.sparkle();
    this.cardButton.visible = true;
    this.cardButton.scale.set(1.25);
    void this.tw.to(this.cardButton.scale, { x: 1, y: 1 }, { duration: 0.4, ease: ease.outBack });
    this.busy = false;
    this.updateRequests();
    await this.say('invitations.thanks');
  }

  // The kept invitation ---------------------------------------------------------------------------

  openCard() {
    if (this.busy || this.leaving || this.cardView || this.envelopeView || !store.invitations.keepsake)
      return;
    const root = new Container();
    const veil = new Graphics();
    veil.eventMode = 'static';
    const card = concertInvitation(420);
    const retell = store.invitations.ended
      ? new RoundButton(againIcon(0xffffff), swatch.green, 56, () => void this.retell())
      : null;
    const close = new RoundButton(crossIcon(), swatch.white, 50, () => this.closeCard());
    root.addChild(veil, card, close, ...(retell ? [retell] : []));
    this.cardView = { root, veil, card, retell, close };
    this.ui.addChild(root);
    this.layoutCard();
    this.updateRequests();
    sfx.whoosh();
    void this.say('invitations.card');
  }

  private layoutCard() {
    const p = this.cardView;
    if (!p) return;
    const v = this.view;
    p.veil.clear().rect(0, 0, v.w, v.h).fill({ color: cream, alpha: 0.8 });
    const scale = Math.min(1, (v.w - 80) / 420, (v.h - 300) / 350);
    p.card.scale.set((420 / 240) * scale);
    p.card.position.set(v.w / 2, v.h * 0.42);
    p.retell?.position.set(v.w / 2, v.h * 0.42 + 175 * scale + 90);
    p.close.position.set(v.w - 65, 65);
  }

  closeCard() {
    if (!this.cardView) return;
    this.cardView.root.destroy({ children: true });
    this.cardView = null;
    voice.stop();
    this.updateRequests();
  }

  /** The invitations get mixed up again: the three jobs start over; the kept invitation stays. */
  private async retell() {
    this.closeCard();
    store.retellStory('invitations');
    store.flush();
    this.busy = true;
    sfx.whoosh();
    await this.say('invitations.again');
    this.render();
    this.busy = false;
    this.updateRequests();
    await this.instruct('invitations.hello');
  }

  // Speech, leaving, the frame loop ---------------------------------------------------------------

  private instruct(id: LineId) {
    this.instruction = id;
    return this.say(id);
  }

  /** Once the scene is gone, a story beat waiting on speech stops there (as its tweens do). */
  private say(id: LineId) {
    return new Promise<void>((resolve) => void voice.say(id).then(() => !this.gone && resolve()));
  }

  private leave(go: () => void) {
    if (this.leaving) return;
    this.leaving = true;
    this.closeCard();
    go();
  }

  update(dt: number) {
    super.update(dt);
    this.clock += dt;
    const pulse = 0.55 + 0.35 * Math.sin(this.clock * 4);
    for (const r of this.requests) if (r.glow.visible) r.glow.alpha = pulse;
    const g = this.envelopeView?.envelopeGlow;
    if (g?.visible) g.alpha = pulse;
  }

  exit() {
    voice.stop();
  }

  destroy() {
    this.gone = true;
    super.destroy();
  }
}
