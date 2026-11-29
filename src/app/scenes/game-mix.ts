import { Container, Graphics } from 'pixi.js';
import { swatch } from '../../art/palette';
import { voice } from '../../audio/voice';
import { RESULT_NAMES } from '../../content/button-names';
import { introKey, type IntroInput } from '../../content/howto';
import { keepMoving, type KeepMovingCase } from '../../content/keep-moving';
import { dailyStop, mixReturn, mixStop, nextUp } from '../../content/mix';
import type { LineId } from '../../content/voice-script';
import { GAMES } from '../../games/registry';
import type { GameModule } from '../../games/types';
import { playBand } from '../../progress/bands';
import { store } from '../../progress/store';
import { RoundButton } from '../../ui/buttons';
import { DiscoveryTile } from '../../ui/discovery';
import type { HowToIntro } from '../../ui/howto-card';
import { allDoneArt, hopIcon, nextStopArt, StopTile } from '../../ui/mix';
import type { App } from '../App';
import { introMemory, launchStop, leaveMix, mixMemory, type MixRound } from '../discovery';
import { titleOf } from '../mix';
import { RESULT_NAME_W } from '../result-layout';

/** Live round, card and result state shared with GameScene. */
export interface GameMixHost {
  round(): MixRound | undefined;
  app(): App;
  layer(): Container | null;
  ready(): boolean;
  live(): boolean;
  navigating(): boolean;
  canDiscover(): boolean;
  playing(): boolean;
  finished(): boolean;
  usingTouch(): boolean;
  fingersDown(): boolean;
  keepPending(): boolean;
  introInput(): IntroInput | null;
  introToken(): ReturnType<typeof introMemory.token>;
  introKeyFor(input: IntroInput): string;
  navigate(run: () => void): void;
  nextSerial(): number;
  serial(): number;
  speech(): Promise<void>;
  resultVoice(line: LineId): Promise<void>;
  pauseSpot(): { x: number; y: number };
}

/** A round's Little Surprises controls and Keep Moving handoff. */
export class GameMix {
  /** Keep moving (D6): Pause on a mix's result, shown while the grown-up's switch is on and this mix is not paused. */
  mixPause: RoundButton | null = null;
  /** Keep moving (D6): the speech serial when the result's queue ended; any press since moves it on, and the result waits. */
  handoffSerial = -1;
  /** Keep moving (D6): a finger was down when the queue ended; the rule is asked again once every finger has lifted. */
  handoffPending = false;
  /** Next stop (or All done) and Skip on a mix's result, in D1b's rectangles. */
  mixControls: { tile: DiscoveryTile; skip: DiscoveryTile | null; next: number | null } | null = null;
  /** Whether a stop card's row was last laid out (null: this intro has no row). */
  private stopRow: boolean | null = null;

  constructor(private readonly host: GameMixHost) {}

  cancel() {
    this.mixControls?.tile.cancel();
    this.mixControls?.skip?.cancel();
  }

  updateResult() {
    this.syncMix();
    // After this frame's events, so a lift that pressed a result button has already moved the serial on.
    if (this.handoffPending && !this.host.fingersDown()) this.askKeepMoving();
  }

  /** A key or pad takes the row off; a touch puts it back. */
  stopRowChanged(): boolean {
    const touch = this.host.usingTouch();
    if (this.stopRow === null || this.stopRow === touch) return false;
    this.stopRow = touch;
    return true;
  }

  /** Back on a stop card ends the mix before returning to the home spot. */
  exploreAction(): (() => void) | undefined {
    const session = this.mixSession();
    if (!session) return undefined;
    return () => {
      mixMemory.end();
      leaveMix(this.host.app().go, session.live);
    };
  }

  goHome(): boolean {
    const session = this.mixSession();
    if (!session) return false;
    const next = mixReturn(session.state, store.data.settings.howToCards);
    if (next.kind === 'stop' && session.mods) this.openStop(next.p);
    else leaveMix(this.host.app().go, session.live);
    return true;
  }

  pause() {
    mixMemory.pause(store.data);
  }

  inMix(): boolean {
    const round = this.host.round();
    return !!round && mixMemory.current(round, store.data);
  }

  /** The live mix's home spot, stops (its own lineup's pictures) and state, or nothing once it has ended or the save changed. */
  private mixSession() {
    if (!this.host.round() || !this.inMix()) return undefined;
    const session = mixMemory.live(store.data)!;
    const mods = session.ids.map((id) => GAMES.find((m) => m.id === id)).filter((m): m is GameModule => !!m);
    return { place: session.place, state: session.state, mods, ids: session.ids, live: session };
  }

  /** Stop `p`, checked on its own at the press: playable at her band on her home spot, or null. */
  private mixStopAt(p: number): GameModule | null {
    const session = this.mixSession();
    if (!session) return null;
    const band = store.data.profile.band;
    return session.live.stops
      ? dailyStop(band, GAMES, session.live.stops[p])
      : mixStop(band, session.place, GAMES, session.ids[p]);
  }

  /** Again and Next level replay the same stop: a new round there, and the stops to come stay as they were. */
  relaunchMix() {
    const round = this.host.round();
    if (round && this.inMix()) mixMemory.launch(store.data, round.p);
  }

  /** Shown with the result's buttons, only to touch, like D1b's offer; rebuilt only when the next stop changes. */
  syncMix() {
    if (!this.host.ready() || !this.host.layer()) return;
    const session = this.mixSession();
    const visible = !!session && this.host.canDiscover();
    const next = session ? nextUp(session.state) : null;
    if (session && session.mods && (!this.mixControls || this.mixControls.next !== next))
      this.buildMix(session.mods, next);
    this.syncPause(visible);
    const c = this.mixControls;
    if (!c) return;
    c.tile.visible = visible;
    if (!visible) c.tile.cancel();
    if (c.skip) {
      c.skip.visible = visible;
      if (!visible) c.skip.cancel();
    }
  }

  private buildMix(mods: GameModule[], next: number | null) {
    this.mixControls?.tile.destroy({ children: true });
    this.mixControls?.skip?.destroy({ children: true });
    const state = this.mixSession()!.state;
    const art = next === null ? allDoneArt(mods) : nextStopArt(mods[next], titleOf(mods[next]), state);
    const tile = new DiscoveryTile(
      288,
      112,
      art,
      () => this.chooseMixNext(),
      () => this.host.canDiscover(),
      swatch.yellow,
    );
    tile.position.set(32, 24);
    const hop = new Container();
    const icon = hopIcon(swatch.yellow.line);
    icon.position.set(56, 60);
    hop.addChild(icon);
    const skip =
      next === null
        ? null
        : new DiscoveryTile(
            112,
            112,
            hop,
            () => this.skipMixNext(),
            () => this.host.canDiscover(),
            swatch.yellow,
          );
    skip?.position.set(32, 160);
    this.host.layer()!.addChild(tile, ...(skip ? [skip] : []));
    this.mixControls = { tile, skip, next };
  }

  /** Says the next stop (or All done); true when the line was said through with no press or newer line over it. */
  sayMix(): Promise<boolean> {
    const session = this.mixSession();
    if (!session?.mods || !this.host.canDiscover()) return Promise.resolve(false);
    const next = nextUp(session.state);
    return this.queueMix(
      next === null ? 'mix.last' : 'mix.next',
      next === null ? undefined : titleOf(session.mods[next]),
    );
  }

  private async queueMix(line: LineId, title?: string): Promise<boolean> {
    const serial = this.host.nextSerial();
    await this.host.speech();
    if (serial !== this.host.serial() || !this.host.canDiscover()) return false;
    await voice.say(line, title ? { title } : undefined);
    return serial === this.host.serial();
  }

  // Keep moving (D6) ------------------------------------------------------------------------

  /** The switch is on, cards are on, and this is a live home-spot mix (never Today's six Play all). */
  private keepMovingOn(): boolean {
    const s = store.data.settings;
    const session = this.mixSession();
    return s.keepMoving && s.howToCards && !!session && !session.live.stops;
  }

  /** Pause is offered: Keep moving is on in this mix and has not been paused. */
  keepMovingShown(): boolean {
    return this.keepMovingOn() && !mixMemory.paused(store.data);
  }

  /** This scene was opened by a handoff into a stop introduced at its resolved level and input. */
  keepMovingIn(): boolean {
    if (this.host.round()?.lead !== 'keep' || !this.keepMovingShown()) return false;
    const input = this.host.introInput();
    return (
      input !== null && introMemory.has(this.host.introToken(), store.data, this.host.introKeyFor(input))
    );
  }

  /** Whether stop `mod` would open at a level and input she pressed Play on this visit, as its own scene will check. */
  private stopIntroduced(mod: GameModule): boolean {
    const input = this.host.introInput();
    if (input === null) return false;
    const band = playBand(mod.bands, store.data.profile.band);
    const level = store.levelFor(mod.id, mod.levels(band), mod.entryLevels);
    return introMemory.has(this.host.introToken(), store.data, introKey({ id: mod.id, band, level, input }));
  }

  keepMovingCase(): KeepMovingCase {
    const session = this.mixSession();
    const next = session ? nextUp(session.state) : null;
    const mod = next === null ? null : this.mixStopAt(next);
    return {
      on: store.data.settings.keepMoving,
      cards: store.data.settings.howToCards,
      homeMix: !!session && !session.live.stops,
      paused: mixMemory.paused(store.data),
      handled: this.handoffSerial !== this.host.serial(),
      pendingKeep: this.host.keepPending(),
      discoverable: this.host.canDiscover(),
      hidden: typeof document !== 'undefined' && document.hidden,
      next,
      introduced: !!mod && this.stopIntroduced(mod),
    };
  }

  /** The result's own speech queue has ended with no press: the moment Keep moving is asked, once (no timer). */
  endOfResultSpeech() {
    this.handoffSerial = this.host.serial();
    this.askKeepMoving();
  }

  askKeepMoving() {
    this.handoffPending = false;
    if (this.handoffSerial !== this.host.serial()) return;
    if (this.host.fingersDown()) {
      this.handoffPending = true;
      return;
    }
    // `go` and `card` launch alike: the next scene checks its own resolved level and input before it skips its card.
    if (keepMoving(this.keepMovingCase()) !== 'wait') this.chooseMixNext('keep');
  }

  /** Pause: Keep moving stops for the rest of this mix, and this result waits as an ordinary one. */
  private pauseKeepMoving() {
    if (!this.host.canDiscover() || !this.keepMovingShown()) return;
    mixMemory.pause(store.data);
    if (this.mixPause) this.mixPause.visible = false;
    void this.host.resultVoice('handoff.stay');
  }

  private syncPause(visible: boolean) {
    const shown = this.keepMovingShown();
    const layer = this.host.layer();
    if (!this.mixPause && shown && layer) {
      const b = (this.mixPause = new RoundButton(pauseBars(), swatch.yellow, 50, () =>
        this.pauseKeepMoving(),
      ));
      b.label = 'keep-moving-pause';
      if (this.host.app().creatureWorld) b.named(RESULT_NAMES.pause, RESULT_NAME_W.pause);
      layer.addChild(b);
      this.layoutPause(this.host.pauseSpot());
    }
    // Nothing follows the last stop, so there is nothing to pause there.
    const session = this.mixSession();
    const last = !session || nextUp(session.state) === null;
    if (this.mixPause) this.mixPause.visible = visible && shown && !last;
  }

  layoutPause(at: { x: number; y: number }) {
    this.mixPause?.position.set(at.x, at.y);
  }

  /** Next stop: a new round at the next stop, latched once; All done goes to the ending on her home spot. */
  chooseMixNext(lead?: MixRound['lead']) {
    const session = this.mixSession();
    if (!session || !this.host.canDiscover()) return;
    const next = nextUp(session.state);
    if (next === null) {
      this.host.navigate(() => leaveMix(this.host.app().go, session.live));
      return;
    }
    this.launchMixStop(next, lead);
  }

  /** Checked again at the press: never a different game behind its picture. */
  private launchMixStop(p: number, lead?: MixRound['lead']) {
    const session = this.mixSession();
    const mod = this.mixStopAt(p);
    if (!session || !mod) {
      mixMemory.apply(store.data, { type: 'unavailable', p });
      this.syncMix();
      void this.queueMix('mix.changed');
      return;
    }
    this.host.navigate(() => this.openStop(p, lead));
  }

  /** A new round at stop `p`, opened on its card (with cards on): already checked, and inside a latched navigation. */
  private openStop(p: number, lead?: MixRound['lead']) {
    const session = this.mixSession();
    const mod = this.mixStopAt(p);
    if (!session) return this.host.app().go.place(store.data.profile.band);
    if (!mod) return leaveMix(this.host.app().go, session.live);
    mixMemory.launch(store.data, p, lead);
    launchStop(this.host.app().go, session.live, p, store.data.profile.band);
  }

  /** The stop row for this card: only on the intro of a live mix stop, and only while the input in use is touch. */
  stopRowFor(): HowToIntro['stops'] {
    const session = this.mixSession();
    const mods = session?.mods;
    if (!session || !mods) return undefined;
    this.stopRow = this.host.usingTouch();
    return {
      count: mods.length,
      shown: () => this.host.usingTouch() && this.inMix(),
      tiles: () => {
        const state = this.mixSession()?.state ?? session.state;
        const next = this.host.round()!.p;
        return mods.map(
          (mod, p) => new StopTile(mod, state.items[p], p === next, () => this.hearStop(p), 100),
        );
      },
      skip: () => this.skipFromCard(),
    };
  }

  /** A stop tile on the card says its title and never launches. */
  private hearStop(p: number) {
    const mods = this.mixSession()?.mods;
    if (!mods || this.host.playing()) return;
    voice.stop();
    void voice.say('mix.stop', { title: titleOf(mods[p]) });
  }

  /** Skip on a stop card: the shown stop is hopped over once, then the next stop's card, or the ending on the home spot. */
  skipFromCard() {
    const session = this.mixSession();
    const p = this.host.round()?.p;
    if (
      !session ||
      p === undefined ||
      this.host.playing() ||
      this.host.navigating() ||
      !this.host.live() ||
      session.state.items[p]?.state !== 'upcoming'
    )
      return;
    const after = mixMemory.apply(store.data, { type: 'skip', p })!;
    const r = mixReturn(after, true);
    this.host.navigate(() => {
      if (r.kind === 'stop' && session.mods) this.openStop(r.p, 'mix.skip');
      else leaveMix(this.host.app().go, session.live); // the home spot or the six page opens the ending and says it
    });
  }

  skipMixNext() {
    const session = this.mixSession();
    const next = session ? nextUp(session.state) : null;
    if (!session || next === null || !this.host.canDiscover()) return;
    mixMemory.apply(store.data, { type: 'skip', p: next });
    this.syncMix();
    void this.queueMix('mix.skip').then(() => this.sayMix());
  }

  /** The pause sheet's Skip this game: an unfinished stop is hopped over (a played one stays played), then the next stop or the ending. */
  skipFromPause() {
    const session = this.mixSession();
    if (!session || this.host.finished()) return;
    mixMemory.apply(store.data, { type: 'skip', p: this.host.round()!.p });
    const next = nextUp(mixMemory.live(store.data)!.state);
    if (next === null || !session.mods) this.host.navigate(() => leaveMix(this.host.app().go, session.live));
    else this.launchMixStop(next);
  }
}

/** Two bars: Keep moving's Pause on a mix's result (D6). */
function pauseBars(): Graphics {
  return new Graphics()
    .roundRect(-16, -20, 11, 40, 4)
    .roundRect(5, -20, 11, 40, 4)
    .fill(0xffffff)
    .stroke({ color: swatch.yellow.line, width: 3 });
}
