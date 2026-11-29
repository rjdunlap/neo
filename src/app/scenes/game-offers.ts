import { Container, Graphics } from 'pixi.js';
import { ink, swatch } from '../../art/palette';
import { voice } from '../../audio/voice';
import { dayKey, nextOfSix, playedOn, type DailyPick } from '../../content/daily';
import { discoveryCandidates, suggestDiscovery } from '../../content/discovery';
import { SCRIPT, type LineId } from '../../content/voice-script';
import type { View } from '../../engine/view';
import { GAMES } from '../../games/registry';
import type { GameModule } from '../../games/types';
import type { Band } from '../../progress/bands';
import { store } from '../../progress/store';
import { RoundButton } from '../../ui/buttons';
import { DiscoveryTile, anotherGameArt, nextGameArt } from '../../ui/discovery';
import { openPlaytestSheet, type PlaytestSheet } from '../../ui/playtest-sheet';
import type { App, Origin, StoryRound } from '../App';
import { todaysSix } from '../daily-six';
import { discoveryMemory, launchDiscovery } from '../discovery';
import { titleOf } from '../mix';
import { dailyOriginContext } from '../origin';
import { DAILY_NEXT, dailySpots } from '../result-layout';

/**
 * What the result offers next besides its own buttons (split out of `GameScene`, G7): D1b's discovery offer (a next game
 * and its "another" cycle) or, on a Today's six round, the next of the six and the grown-up's playtest pencil. A mix's
 * own controls take the same rectangles, so a mix round offers neither.
 *
 * The scene keeps the state these share with its other result buttons (the speech serial, the navigation latch, whether
 * the result is ready) and lends it here through `OfferHost`, read live on every call.
 */
export interface OfferHost {
  /** The round the result is for. */
  round(): OfferRound;
  view(): View;
  /** The result's layer, once the celebration has made it. */
  layer(): Container | null;
  /** The result is still this scene's, on the save it was made for. */
  live(): boolean;
  navigating(): boolean;
  ready(): boolean;
  /** Offers show and take presses: a live, ready result under touch, nothing over it. */
  canDiscover(): boolean;
  /** The round is a Little surprises stop (claimed as the scene was built). */
  mixed(): boolean;
  /** A Today's six card's round, or its Again / Next level. */
  daily(): boolean;
  /** Latches the navigation, quiets the result and runs `run` (the scene's `navigateResult`). */
  navigate(run: () => void): void;
  /** Moves the result's speech serial on and returns it. */
  nextSerial(): number;
  serial(): number;
  /** The result's own line in flight, which an offer's line waits for. */
  speech(): Promise<void>;
}

export interface OfferRound {
  app: App;
  mod: GameModule;
  band: Band;
  story?: StoryRound;
  origin?: Origin;
  discoveryToken: ReturnType<typeof discoveryMemory.token>;
}

export class ResultOffers {
  discovery: {
    id: string;
    tile: DiscoveryTile;
    another: DiscoveryTile | null;
    anotherId?: string;
  } | null = null;
  /** A daily round's result: the next-of-six tile, the grown-up's note pencil and its open sheet. */
  dailyNext: DiscoveryTile | null = null;
  dailyNote: RoundButton | null = null;
  private dailySheet: PlaytestSheet | null = null;

  constructor(private readonly host: OfferHost) {}

  /** A key arriving between frames cancels a held choice before its pointer can release. */
  cancel() {
    this.discovery?.tile.cancel();
    this.discovery?.another?.cancel();
  }

  destroy() {
    this.dailySheet?.close();
  }

  /**
   * On a daily round's result: the next of today's six not yet played, in D1b's rectangle (so "Play all" is one tap per
   * game), and for a grown-up a pencil that opens the playtest note for this game. Nothing when the six are done: the way
   * out goes back to the page and its flourish.
   */
  showDailyNext(): DailyPick | null {
    const h = this.host;
    const r = h.round();
    const layer = h.layer();
    if (!h.daily() || h.mixed() || !layer) return null;
    const { day, upright, onPhone } = dailyOriginContext(
      r.origin,
      dayKey(new Date()),
      r.app.uprightPhone(),
      r.app.onPhone,
    );
    const played = (id: string) => playedOn(store.data.games[id]?.history, day);
    const picks = todaysSix(day, upright, onPhone);
    const live = () => h.live() && !h.navigating() && h.ready() && !this.dailySheet;
    const next = nextOfSix(picks, r.mod.id, played);
    if (next) {
      const nextOrigin: Origin = { daily: true, day, upright, onPhone };
      const tile = new DiscoveryTile(
        DAILY_NEXT.w,
        DAILY_NEXT.h,
        nextGameArt(next.mod, titleOf(next.mod)),
        () =>
          h.navigate(() => r.app.go.game(next.mod.id, next.band, undefined, false, nextOrigin, next.level)),
        live,
      );
      layer.addChild(tile);
      this.dailyNext = tile;
    }
    if (store.data.profile.band === 'grownup' && picks.some((p) => p.mod.id === r.mod.id)) {
      const pencil = new RoundButton(noteIcon(), swatch.white, 50, () => {
        if (!live()) return;
        h.nextSerial();
        voice.stop();
        this.dailySheet = openPlaytestSheet({
          day,
          picks,
          played,
          only: r.mod.id,
          onClose: () => (this.dailySheet = null),
        });
      });
      layer.addChild(pencil);
      this.dailyNote = pencil;
    }
    this.layoutDaily(h.view());
    return next;
  }

  layoutDaily(view: View) {
    const at = dailySpots(view);
    this.dailyNext?.position.set(at.next.x, at.next.y);
    this.dailyNote?.position.set(at.note.x, at.note.y);
  }

  candidates() {
    const h = this.host;
    const r = h.round();
    // Inside a mix the mix's own controls take D1b's rectangles, so two "next" pictures never compete; so does a daily round's next of six.
    if (h.mixed() || h.daily()) return [];
    return discoveryCandidates(
      { current: r.mod.id, band: store.data.profile.band, playedBand: r.band, story: !!r.story },
      GAMES,
    );
  }

  /** Only eligibility changes can replace a displayed offer. Frames/resize/Heart/Keep retain it. */
  sync(speak = true) {
    const h = this.host;
    if (!h.ready()) return;
    const candidates = h.live() ? this.candidates() : [];
    if (this.discovery && !candidates.some((m) => m.id === this.discovery!.id))
      this.replace(candidates, speak);
    else if (!this.discovery && candidates.length && h.canDiscover()) this.replace(candidates, speak);
    const offer = this.discovery;
    if (!offer) return;
    const visible = h.canDiscover();
    const other = candidates.find((m) => m.id !== offer.id);
    const mod = candidates.find((m) => m.id === offer.id);
    if (visible && mod && other?.id !== offer.anotherId) {
      offer.another?.destroy({ children: true });
      offer.another = other ? this.makeAnother(mod, other) : null;
      offer.anotherId = other?.id;
    }
    offer.tile.visible = visible;
    if (!visible) offer.tile.cancel();
    if (offer.another) {
      offer.another.visible = visible && candidates.length > 1;
      if (!offer.another.visible) offer.another.cancel();
    }
  }

  private replace(candidates = this.candidates(), speak = true, another = false) {
    const h = this.host;
    const r = h.round();
    this.discovery?.tile.destroy({ children: true });
    this.discovery?.another?.destroy({ children: true });
    this.discovery = null;
    const mod = suggestDiscovery(candidates, store.data.games, discoveryMemory.last);
    if (!mod || !h.canDiscover()) {
      if (!mod && speak && h.canDiscover()) void this.queue('discovery.empty');
      return;
    }
    const tile = new DiscoveryTile(
      288,
      112,
      nextGameArt(mod, SCRIPT[mod.titleLine][0].replace(/!$/, '')),
      () => this.choose(mod.id),
      () => h.canDiscover(),
    );
    tile.position.set(32, 24);
    const other = candidates.find((m) => m.id !== mod.id);
    h.layer()!.addChild(tile);
    const cycle = other ? this.makeAnother(mod, other) : null;
    this.discovery = { id: mod.id, tile, another: cycle, anotherId: other?.id };
    discoveryMemory.displayed(r.discoveryToken, store.data, mod.id);
    if (speak) this.say(another ? 'discovery.another' : 'discovery.offer');
  }

  private makeAnother(mod: GameModule, other: GameModule): DiscoveryTile {
    const h = this.host;
    const tile = new DiscoveryTile(
      112,
      112,
      anotherGameArt(mod, other),
      () => {
        if (h.canDiscover()) this.replace(this.candidates(), true, true);
      },
      () => h.canDiscover(),
    );
    tile.position.set(32, 160);
    h.layer()!.addChild(tile);
    return tile;
  }

  say(line: 'discovery.offer' | 'discovery.another') {
    const mod = this.candidates().find((m) => m.id === this.discovery?.id);
    if (!mod || !this.host.canDiscover()) return;
    void this.queue(line, SCRIPT[mod.titleLine][0].replace(/!$/, ''), mod.id);
  }

  /** An offer restored or deliberately changed mid-speech waits for the ordinary result/Keep line. */
  private async queue(line: LineId, title?: string, id = this.discovery?.id) {
    const h = this.host;
    const serial = h.nextSerial();
    await h.speech();
    if (serial !== h.serial() || this.discovery?.id !== id || !h.canDiscover()) return;
    await voice.say(line, title ? { title } : undefined);
  }

  choose(id: string) {
    const h = this.host;
    const r = h.round();
    if (!h.canDiscover() || id !== this.discovery?.id) return;
    if (!this.candidates().some((m) => m.id === id)) {
      this.replace(); // Never launch a replacement behind the old picture.
      return;
    }
    h.navigate(() => launchDiscovery(r.app.go, id, store.data.profile.band, r.origin));
  }
}

/** A pencil, for a grown-up's playtest note on a daily round's result. */
function noteIcon(): Graphics {
  return new Graphics()
    .poly([-18, 18, -13, 2, 9, -20, 20, -9, -2, 13])
    .fill(swatch.yellow.fill)
    .stroke({ color: ink, width: 4, join: 'round' })
    .poly([-18, 18, -13, 2, -2, 13])
    .fill(0xfff4e3)
    .stroke({ color: ink, width: 4, join: 'round' });
}
