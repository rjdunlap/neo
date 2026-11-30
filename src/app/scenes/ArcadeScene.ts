import { Container, Graphics, Rectangle, Text } from 'pixi.js';
import { landmarkFor } from '../../art/lands';
import { cream, ink, swatch } from '../../art/palette';
import { homeBackdrop } from '../../art/home/backdrop';
import { audio } from '../../audio/engine';
import { music, STYLES } from '../../audio/music';
import { sfx } from '../../audio/sfx';
import { voice } from '../../audio/voice';
import {
  arcadeFilters,
  arcadeList,
  arcadeMemory,
  arcadePage,
  arcadePages,
  clampArcadePage,
  DEFAULT_FILTER,
  FIND_MAX,
  filterLine,
  filterName,
  pageLabel,
  tagsFor,
  type ArcadeFilter,
  type ArcadeFrom,
} from '../../content/arcade';
import { islandDemo } from '../../content/demos';
import { ageOf, exploreMemory } from '../../content/explore';
import { LANDS } from '../../content/lands';
import type { LineId } from '../../content/voice-script';
import { Demo } from '../../couch/demo';
import { gameLoaded, loadGame } from '../../games/lazy';
import {
  ARCADE_CARD,
  ARCADE_PLAY_RADIUS,
  arcadeLayout,
  PAGE_COUNT,
  TOPIC_TILE,
  TOPICS,
  topicsLayout,
  type ArcadeLayout,
} from '../../creatures/arcade-layout';
import { makeCompanion } from '../../creatures/companion';
import { BACK } from '../../creatures/friends-layout';
import { CORNER_RADIUS, PAGE_ARROW_RADIUS } from '../../creatures/home-layout';
import { onTap } from '../../engine/input';
import type { View } from '../../engine/view';
import { GAMES } from '../../games/registry';
import type { GameModule, HubIcon } from '../../games/types';
import { playBand } from '../../progress/bands';
import { levelsInOrder } from '../../progress/difficulty';
import { store } from '../../progress/store';
import { RoundButton, spring, squash } from '../../ui/buttons';
import {
  againIcon,
  arcadeIcon,
  arrowIcon,
  findIcon,
  heartIcon,
  houseIcon,
  playIcon,
  tilesIcon,
} from '../../ui/icons';
import { fitArt } from '../../ui/origin-art';
import { FONT, label } from '../../ui/text';
import type { App } from '../App';
import { Scene } from '../Scene';
import { WayOut } from '../leave';
import '../../arcade-find.css';

const MUTED = 0x6b6b7b;
/** Until she taps, the spotlight moves on after the demonstration finishes a round, or after this long. */
const ATTRACT_SECONDS = 20;

/** One game card on the page, so a script can find and press it. */
export interface ArcadeCard {
  mod: GameModule;
  node: Container;
}

/**
 * The Arcade (docs/rework/ARCADE.md): every game in a paged grid of picture cards with their names and tags, and one large
 * spotlight window where the chosen game's own bot plays it (one at a time: the ghost fingers share a pointer and the drag
 * lock). Until she taps, the spotlight moves along the page like an arcade's attract mode. A first tap on a card spotlights
 * it and says its name; a second tap, or the green Play button, starts it. The Topics button opens picture tiles: For
 * me (her own age's games, where it opens), All games, Played before, Favourites, Find (a name search for the reading
 * bands, in a plain HTML field: docs/definitions/find-a-game.md, D9b) and each subject; a page count sits between the
 * arrows (docs/definitions/one-way-to-browse.md, U6a). A game keeps the origin `{ explore: 'arcade', page }`; the filter
 * the spotlit game and the Find query are remembered for the visit. Looking changes nothing; nothing here gates or is a round. Laid out
 * on the upright area too, for a narrow tablet or a phone held upright.
 */
export class ArcadeScene extends Scene {
  private readonly backdrop = homeBackdrop();
  readonly back = new RoundButton(arrowIcon(-1), swatch.white, CORNER_RADIUS, () =>
    this.sheet
      ? this.closeTopics()
      : this.leave(
          this.back,
          () => this.goBack(),
          () => voice.say('nav.back'),
        ),
  ).means('back');
  readonly home = new RoundButton(houseIcon(), swatch.white, CORNER_RADIUS, () =>
    this.leave(
      this.home,
      () => this.app.go.hub(),
      () => voice.say('nav.home'),
    ),
  ).means('home');
  readonly prev = new RoundButton(arrowIcon(-1), swatch.yellow, PAGE_ARROW_RADIUS, () => this.turn(-1));
  readonly next = new RoundButton(arrowIcon(1), swatch.yellow, PAGE_ARROW_RADIUS, () => this.turn(1));
  readonly play = new RoundButton(
    playIcon(),
    swatch.green,
    ARCADE_PLAY_RADIUS,
    () => !this.sheet && this.spotlit && this.launch(this.spotlit, this.play),
  );
  readonly topics = new Container();
  /** The window's frame, the demonstration (or a still picture) and the caption under it. */
  private readonly frame = new Graphics();
  /** A cream panel under the name and details, so they read over the backdrop. */
  private readonly plate = new Graphics();
  private readonly still = new Container();
  private readonly title = new Text({
    text: '',
    style: {
      fontFamily: FONT,
      fontSize: 26,
      fill: ink,
      fontWeight: '600',
      wordWrap: true,
      wordWrapWidth: 300,
      lineHeight: 30,
    },
  });
  private readonly detail = new Text({
    text: '',
    style: {
      fontFamily: FONT,
      fontSize: 15,
      fill: MUTED,
      fontWeight: '500',
      wordWrap: true,
      wordWrapWidth: 300,
      lineHeight: 19,
    },
  });
  private readonly empty = label('', 22, MUTED, '500');
  /** "2 of 6" between the arrows; hidden when the list fits one page. Not a target. */
  readonly count = new Container();
  private readonly countText = label('', 22, MUTED, '600');
  /** The cards on this page, in reading order. */
  cards: ArcadeCard[] = [];
  /** The Topics sheet while it is open, with its tiles. */
  sheet: { node: Container; tiles: { filter: ArcadeFilter; node: Container }[] } | null = null;
  filter: ArcadeFilter;
  /** What she typed into Find (empty on every other filter). */
  query: string;
  /** The Find field while Find is the filter. */
  find: FindField | null = null;
  list: GameModule[] = [];
  page: number;
  spotlit: GameModule | null = null;
  demo: Demo | undefined;
  private layout: ArcadeLayout;
  private perPage: number;
  private icons: HubIcon[] = [];
  private stillIcon: HubIcon | null = null;
  /** She has tapped a card: the spotlight stays where she put it. */
  private chosen = false;
  private attract = 0;
  private seenRounds = 0;
  private readonly out = new WayOut(
    (seconds) => this.tw.wait(seconds),
    () => this.app.scene === this,
    this.root,
  );
  private readonly youngest = store.data.profile.band === 'lap' || store.data.profile.band === 'toddler';
  /** The last query found nothing, so the pet does not say so again on every keystroke. */
  private foundNone = false;

  /** `filter`: open on that filter from its first page (Today's six's button, an empty Favorites; U6b), remembered as hers. */
  constructor(
    app: App,
    page = 0,
    filter?: ArcadeFilter,
    /** Where it was opened from: Back goes there, and a game's Back comes here still knowing it. */
    readonly from?: ArcadeFrom,
  ) {
    super(app);
    this.upright = this.uprightArea = true;
    if (filter) {
      arcadeMemory.filter = filter;
      arcadeMemory.spotlight = null;
      arcadeMemory.query = '';
      page = 0;
    }
    // A remembered Find falls back to For me at a band that does not read.
    this.filter = arcadeFilters(GAMES, store.data.profile.band).includes(arcadeMemory.filter)
      ? arcadeMemory.filter
      : DEFAULT_FILTER;
    this.query = this.filter === 'find' ? arcadeMemory.query.slice(0, FIND_MAX) : '';
    this.layout = arcadeLayout(this.view);
    this.perPage = this.layout.cards.length;
    this.list = this.listFor(this.filter);
    this.page = clampArcadePage(page, this.list.length, this.perPage);
    exploreMemory.pages.arcade = this.page;
    // Back from a game: the spotlight comes back on the game she chose, and stays there.
    const remembered = this.list.find((g) => g.id === arcadeMemory.spotlight) ?? null;
    if (remembered) {
      this.chosen = true;
      this.spotlit = remembered;
    }
  }

  private listFor(filter: ArcadeFilter) {
    return arcadeList(
      filter,
      store.data.profile.band,
      GAMES,
      LANDS,
      store.data.games,
      store.favorites,
      this.query,
    );
  }

  init() {
    this.content.addChild(this.backdrop);
    this.ui.addChild(
      this.frame,
      this.still,
      this.plate,
      this.title,
      this.detail,
      this.empty,
      this.count,
      this.topics,
      this.back,
      this.home,
      this.prev,
      this.next,
      this.play,
    );
    for (const b of [this.prev, this.next]) b.children[1]?.scale.set(1.4);
    this.count.addChild(
      new Graphics()
        .roundRect(-PAGE_COUNT.w / 2, -PAGE_COUNT.h / 2, PAGE_COUNT.w, PAGE_COUNT.h, PAGE_COUNT.h / 2)
        .fill({ color: cream, alpha: 0.92 }),
      this.countText,
    );
    this.count.eventMode = 'none';
    this.play.children[1]?.scale.set(1.5);
    onTap(
      this.topics,
      () => {
        if (this.out.leaving) return;
        this.find?.input.blur();
        sfx.tick();
        this.topics.scale.set(0.94);
        window.setTimeout(() => !this.topics.destroyed && this.topics.scale.set(1), 110);
        if (this.sheet) this.closeTopics();
        else this.openTopics();
      },
      { cooldown: 400 },
    );
    this.drawTopics();
    this.build();
    if (!this.spotlit) this.spotlight(this.cards[0]?.mod ?? null);
    else this.spotlight(this.spotlit);
    // Back from a game found by name: the field shows her query again, without bringing the keyboard up.
    if (this.filter === 'find') this.openFind(false);
  }

  /** The Topics button: a cream pill with the chosen filter's picture and name. */
  private drawTopics() {
    for (const c of this.topics.removeChildren()) c.destroy({ children: true });
    const art = fitArt(this.filterArt(this.filter), 62);
    art.x -= TOPICS.w / 2 - 50;
    const name = label(this.pillName(), 22, ink);
    name.x = 30;
    this.topics.addChild(
      new Graphics()
        .roundRect(-TOPICS.w / 2, -TOPICS.h / 2, TOPICS.w, TOPICS.h, TOPICS.h / 2)
        .fill(cream)
        .stroke({ color: swatch.purple.line, width: 5 }),
      art,
      name,
    );
    if (name.width > TOPICS.w - 110) name.scale.set((TOPICS.w - 110) / name.width);
    this.topics.hitArea = new Rectangle(-TOPICS.w / 2, -TOPICS.h / 2, TOPICS.w, TOPICS.h);
  }

  /** The Topics button's words: the filter's name, or Find with what she typed. */
  private pillName() {
    const q = this.query.trim();
    return this.filter === 'find' && q ? `Find: "${q.slice(0, 12)}"` : filterName(this.filter);
  }

  private filterArt(f: ArcadeFilter): Container {
    // For me: her own companion, dressed as Home draws it, small and still (a picture no other control uses).
    if (f === 'mine') return makeCompanion();
    if (f === 'hearts') return heartIcon(swatch.pink.fill);
    if (f === 'find') return findIcon();
    return f === 'all' ? tilesIcon() : f === 'played' ? againIcon(swatch.blue.line) : landmarkFor(f);
  }

  /** The cards for this page. */
  private build() {
    for (const c of this.cards) c.node.destroy({ children: true });
    for (const i of this.icons) this.untrack(i);
    this.icons = [];
    const band = store.data.profile.band;
    this.cards = arcadePage(this.list, this.page, this.perPage).map((mod) => ({
      mod,
      node: this.card(mod, band),
    }));
    const pages = arcadePages(this.list.length, this.perPage);
    this.prev.visible = this.page > 0;
    this.next.visible = this.page < pages - 1;
    this.empty.visible = this.list.length === 0;
    this.empty.text = this.list.length
      ? ''
      : this.filter === 'find'
        ? 'No game is called that. Try fewer letters.'
        : 'Nothing here yet';
    const count = pageLabel(this.page, this.list.length, this.perPage);
    this.count.visible = !!count;
    this.countText.text = count ?? '';
    this.countText.scale.set(1);
    if (this.countText.width > PAGE_COUNT.w - 20)
      this.countText.scale.set((PAGE_COUNT.w - 20) / this.countText.width);
    for (const c of this.cards) this.ui.addChildAt(c.node, this.ui.getChildIndex(this.topics));
    this.ring();
    this.place();
  }

  /** A 150-unit card: the game's picture, its name on a pill and its tags under it; the spotlit card has a yellow ring. */
  private card(mod: GameModule, band: typeof store.data.profile.band): Container {
    const node = new Container();
    const half = ARCADE_CARD / 2;
    const icon = this.track(mod.hubIcon());
    this.icons.push(icon);
    const art = new Container();
    art.addChild(icon);
    fitArt(art, ARCADE_CARD - 34);
    const ring = new Graphics()
      .roundRect(-half - 7, -half - 7, ARCADE_CARD + 14, ARCADE_CARD + 14, 32)
      .stroke({ color: swatch.yellow.fill, width: 9 });
    ring.label = 'ring';
    const name = new Text({
      text: mod.name,
      style: {
        fontFamily: FONT,
        fontSize: 18,
        fill: ink,
        fontWeight: '600',
        align: 'center',
        wordWrap: true,
        wordWrapWidth: ARCADE_CARD,
        lineHeight: 20,
      },
    });
    name.anchor.set(0.5, 0);
    name.y = half + 10;
    const pill = new Graphics()
      .roundRect(
        -Math.max(name.width, 60) / 2 - 10,
        name.y - 4,
        Math.max(name.width, 60) + 20,
        name.height + 8,
        14,
      )
      .fill(cream);
    const tags = new Text({
      text: tagsFor(mod, band).join(' · '),
      style: { fontFamily: FONT, fontSize: 14, fill: 0xffffff, fontWeight: '600', align: 'center' },
    });
    tags.anchor.set(0.5, 0);
    tags.y = name.y + name.height + 8;
    const tagPill = new Graphics()
      .roundRect(-tags.width / 2 - 8, tags.y - 2, tags.width + 16, tags.height + 4, 10)
      .fill(swatch.purple.line);
    if (tags.width > ARCADE_CARD + 4) {
      const s = (ARCADE_CARD + 4) / tags.width;
      tags.scale.set(s);
      tagPill
        .clear()
        .roundRect(-tags.width / 2 - 8, tags.y - 2, tags.width + 16, tags.height + 4, 10)
        .fill(swatch.purple.line);
    }
    node.addChild(
      ring,
      new Graphics()
        .roundRect(-half, -half, ARCADE_CARD, ARCADE_CARD, 26)
        .fill(cream)
        .stroke({ color: swatch.green.line, width: 5 }),
      art,
      pill,
      name,
      tagPill,
      tags,
    );
    node.hitArea = new Rectangle(-half, -half, ARCADE_CARD, ARCADE_CARD);
    onTap(
      node,
      () => {
        if (this.out.leaving || this.sheet) return;
        this.find?.input.blur();
        sfx.tick();
        squash(node);
        if (this.spotlit !== mod) spring(node, 110);
        this.pick(mod, node);
      },
      { cooldown: 300 },
    );
    return node;
  }

  /** The yellow ring shows on the spotlit card only. */
  private ring() {
    for (const c of this.cards) {
      const ring = c.node.getChildByLabel('ring');
      if (ring) ring.visible = c.mod === this.spotlit;
    }
  }

  /** A tap on a card: the spotlit one starts; another is spotlit, and says its name (or who it is for). */
  private pick(mod: GameModule, node: Container) {
    if (this.spotlit === mod) {
      this.launch(mod, node);
      return;
    }
    this.chosen = true;
    this.spotlight(mod);
    voice.stop();
    void voice.say(...this.nameLine(mod));
  }

  private nameLine(mod: GameModule): [LineId, { who: string }?] {
    const age = ageOf(mod, store.data.profile.band);
    return age === 'hers'
      ? [mod.titleLine]
      : ['explore.other-age', { who: age === 'bigger' ? 'bigger kids' : 'little ones' }];
  }

  /** Put a game in the window: its bot's demonstration at her level, or its picture when it has no bot. */
  private spotlight(mod: GameModule | null) {
    this.spotlit = mod;
    arcadeMemory.spotlight = this.chosen && mod ? mod.id : arcadeMemory.spotlight;
    this.demo?.destroy();
    this.demo = undefined;
    if (this.stillIcon) this.untrack(this.stillIcon);
    for (const c of this.still.removeChildren()) c.destroy({ children: true });
    this.stillIcon = null;
    this.attract = 0;
    this.seenRounds = 0;
    this.play.visible = !!mod;
    if (!mod) {
      this.still.addChild(fitArt(arcadeIcon(), 160));
      this.title.text = '';
      this.detail.text = '';
      this.ring();
      this.place();
      return;
    }
    const band = playBand(mod.bands, store.data.profile.band);
    // Looking changes nothing: a game she has never played shows its first level without making a save entry for it.
    const range = mod.levels(band);
    const level = store.data.games[mod.id]
      ? store.levelFor(mod.id, range, mod.entryLevels)
      : levelsInOrder(range)[0];
    // A game whose gameplay is not loaded yet shows its picture, and its demonstration once the chunk arrives.
    const ready = gameLoaded(mod);
    if (!ready)
      void loadGame(mod).then(
        () => {
          if (this.spotlit === mod && this.app.scene === this) this.spotlight(mod);
        },
        () => undefined,
      );
    // No demonstration while the keyboard is up: the ghost finger never runs under it.
    const spec = ready && !this.find?.typing ? islandDemo(mod, level, band) : undefined;
    if (spec) {
      this.demo = new Demo(mod, { ...spec, renderer: this.app.renderer });
      this.demo.root.eventMode = 'none';
      this.ui.addChildAt(this.demo.root, this.ui.getChildIndex(this.still) + 1);
      if (!this.demo.hasBot) {
        // A game whose bot is not in this build: the round stands still, so show the picture instead.
        this.demo.destroy();
        this.demo = undefined;
      }
    }
    if (!this.demo) {
      const icon = this.track(mod.hubIcon());
      this.stillIcon = icon;
      const art = new Container();
      art.addChild(icon);
      this.still.addChild(fitArt(art, 200));
    }
    this.title.text = mod.name;
    const describe = mod.describeLevel(spec?.level ?? level);
    this.detail.text = [
      tagsFor(mod, store.data.profile.band).join(' · '),
      describe,
      mod.skills.slice(0, 3).join(', '),
    ]
      .filter(Boolean)
      .join('\n');
    this.ring();
    this.place();
  }

  /** Back to where All games was opened from: Home, a place (Cozy Village's shop), Today's six, else Explore. */
  private goBack() {
    const from = this.from;
    if (from === 'home') this.app.go.hub();
    else if (from === 'daily') this.app.go.daily();
    else if (from) this.app.go.land(from);
    else this.app.go.explore();
  }

  /** Start a game, saying its name first; Back from it comes to this page. */
  private launch(mod: GameModule, node: Container) {
    if (this.out.leaving) return;
    arcadeMemory.spotlight = mod.id;
    const origin = { explore: 'arcade' as const, page: this.page, ...(this.from ? { from: this.from } : {}) };
    this.leave(
      node,
      () => this.app.go.game(mod.id, undefined, undefined, false, origin),
      () => voice.say(...this.nameLine(mod)),
    );
  }

  /** The arrows: a page back or on. Before she has chosen, the spotlight follows to the new page's first card. */
  private turn(d: -1 | 1) {
    if (this.out.leaving || this.sheet) return;
    this.find?.input.blur();
    const page = this.page + d;
    if (page < 0 || page >= arcadePages(this.list.length, this.perPage)) return;
    this.page = page;
    exploreMemory.pages.arcade = page;
    sfx.whoosh();
    this.build();
    if (!this.chosen) this.spotlight(this.cards[0]?.mod ?? null);
    void voice.say('explore.page', { n: this.cards.length });
  }

  /** The Topics sheet: a cream cover with a picture tile for each filter; a tap outside the tiles closes it. */
  private openTopics() {
    const node = new Container();
    const cover = new Graphics().rect(0, 0, this.view.w, this.view.h).fill({ color: cream, alpha: 0.94 });
    onTap(cover, () => this.closeTopics(), { cooldown: 300 });
    node.addChild(cover);
    const filters = arcadeFilters(GAMES, store.data.profile.band);
    const spots = topicsLayout(this.view, filters.length);
    const tiles = filters.map((filter, i) => {
      const tile = new Container();
      const half = TOPIC_TILE / 2;
      const name = label(filterName(filter), 20, ink);
      name.y = half + 22;
      tile.addChild(
        new Graphics()
          .roundRect(-half, -half, TOPIC_TILE, TOPIC_TILE, 26)
          .fill(0xffffff)
          .stroke({
            color: filter === this.filter ? swatch.yellow.fill : swatch.purple.line,
            width: filter === this.filter ? 9 : 5,
          }),
        fitArt(this.filterArt(filter), TOPIC_TILE - 40),
        name,
      );
      tile.position.set(spots[i].x, spots[i].y);
      tile.hitArea = new Rectangle(-half, -half, TOPIC_TILE, TOPIC_TILE);
      onTap(
        tile,
        () => {
          sfx.tick();
          tile.scale.set(0.92);
          this.choose(filter);
        },
        { cooldown: 400 },
      );
      node.addChild(tile);
      return { filter, node: tile };
    });
    // Over everything but the top bar: Back closes the sheet, and the Topics button shows what is chosen.
    this.ui.addChild(node, this.topics, this.back, this.home);
    this.sheet = { node, tiles };
    if (this.find) this.find.wrap.hidden = true;
    if (this.demo) this.demo.root.visible = false;
    voice.stop();
    void voice.say('arcade.topics');
  }

  private closeTopics() {
    if (!this.sheet) return;
    this.sheet.node.destroy({ children: true });
    this.sheet = null;
    if (this.demo) this.demo.root.visible = true;
    if (this.find) this.find.wrap.hidden = false;
  }

  /** A filter from the sheet: its list from the first page, the spotlight on its first game. */
  choose(filter: ArcadeFilter) {
    this.filter = filter;
    arcadeMemory.filter = filter;
    arcadeMemory.spotlight = null;
    // Every choice of a tile, Find included, starts with no query.
    this.query = arcadeMemory.query = '';
    this.foundNone = false;
    this.chosen = false;
    if (filter !== 'find') this.closeFind();
    this.closeTopics();
    this.drawTopics();
    this.list = this.listFor(filter);
    this.page = 0;
    exploreMemory.pages.arcade = 0;
    // Find's field takes focus inside the tap, so a phone raises its keyboard; then the spotlight has no demonstration.
    if (filter === 'find') this.openFind(true);
    this.build();
    this.spotlight(this.cards[0]?.mod ?? null);
    voice.stop();
    void voice.say(this.list.length ? filterLine(filter) : 'arcade.empty');
  }

  /** Find's field: made once while Find is the filter, focused when she chose the tile, at rest when she came back. */
  private openFind(focus: boolean) {
    if (!this.find) {
      this.find = new FindField({
        query: this.query,
        onInput: (q) => this.typed(q),
        onTyping: () => {
          // The keyboard came up or went down: the demonstration stops under it, or starts again in the spotlight.
          this.spotlight(this.spotlit);
          this.placeFind();
        },
      });
      this.placeFind();
    }
    if (focus) this.find.focus();
  }

  private closeFind() {
    this.find?.destroy();
    this.find = null;
  }

  /** A keystroke in Find: the matches from the first page, the spotlight on the first of them. */
  private typed(q: string) {
    this.query = arcadeMemory.query = q.slice(0, FIND_MAX);
    arcadeMemory.spotlight = null;
    this.chosen = false;
    this.list = this.listFor('find');
    this.page = 0;
    exploreMemory.pages.arcade = 0;
    this.drawTopics();
    this.build();
    this.spotlight(this.cards[0]?.mod ?? null);
    const none = this.list.length === 0;
    if (none && !this.foundNone) {
      voice.stop();
      void voice.say('find.none');
    }
    this.foundNone = none;
  }

  /**
   * Where the field sits, in CSS pixels from the view: across the top while she types (over Back, Home and Topics, which
   * Done gives back), and right of the Topics button at rest, as tall as it.
   */
  private placeFind() {
    if (!this.find) return;
    const v = this.view;
    const s = v.scale;
    const inset = this.app.insets ?? { top: 0, left: 0 };
    if (this.find.typing) {
      this.find.place({ left: inset.left + 8, top: inset.top + 8, width: v.w * s - 16, height: 80 });
      return;
    }
    const l = this.layout;
    const x0 = l.topics.x + TOPICS.w / 2 + 16;
    const h = Math.max(48, TOPICS.h * s);
    this.find.place({
      left: inset.left + x0 * s,
      top: inset.top + BACK.y * s - h / 2,
      width: Math.max(96, (v.w - 24 - x0) * s),
      height: h,
    });
  }

  private leave(node: Container, go: () => void, say: () => Promise<void>) {
    // The field goes at once, so the keyboard drops while the scene turns; the query is remembered for Back.
    this.closeFind();
    const choices = [
      this.back,
      this.home,
      this.topics,
      this.prev,
      this.next,
      this.play,
      ...this.cards.map((c) => c.node),
      ...(this.sheet?.tiles.map((tile) => tile.node) ?? []),
    ];
    void this.out.take(node, choices, go, say);
  }

  resize(v: View) {
    if (this.out.leaving) return;
    this.layout = arcadeLayout(v);
    const perPage = this.layout.cards.length;
    if (perPage !== this.perPage) {
      // A turn of the iPad changes how many fit: keep the spotlit game (or the page's first) in view.
      const first = this.spotlit ?? this.cards[0]?.mod;
      const at = first ? this.list.indexOf(first) : -1;
      this.perPage = perPage;
      this.page = clampArcadePage(at >= 0 ? Math.floor(at / perPage) : this.page, this.list.length, perPage);
      this.build();
    }
    if (this.sheet) {
      const filter = this.filter;
      this.closeTopics();
      this.filter = filter;
      this.openTopics();
    }
    this.place();
    // A keyboard rising can resize the window: the field moves, and keeps its focus.
    this.placeFind();
  }

  private place() {
    const l = this.layout;
    const v = this.view;
    const scale = Math.max(v.w / 1536, v.h / 1024);
    this.backdrop.position.set(v.w / 2, v.h);
    this.backdrop.scale.set(scale);
    this.back.position.set(l.back.x, l.back.y);
    this.home.position.set(l.home.x, l.home.y);
    this.topics.position.set(l.topics.x, l.topics.y);
    this.prev.position.set(l.prev.x, l.prev.y);
    this.next.position.set(l.next.x, l.next.y);
    this.count.position.set(l.count.x, l.count.y);
    this.play.position.set(l.play.x, l.play.y);
    const w = l.window.w;
    const h = (w * 3) / 4;
    this.frame
      .clear()
      .roundRect(l.window.x - 8, l.window.y - 8, w + 16, h + 16, 26)
      .fill(0xffffff)
      .stroke({ color: swatch.purple.line, width: 6 });
    this.demo?.layout(l.window.x, l.window.y, w);
    this.still.position.set(l.window.x + w / 2, l.window.y + h / 2);
    this.title.position.set(l.caption.x, l.caption.y);
    this.title.style.wordWrapWidth = l.caption.w;
    this.detail.position.set(l.caption.x, l.caption.y + this.title.height + 4);
    this.detail.style.wordWrapWidth = l.caption.w;
    this.plate.clear();
    if (this.title.text)
      this.plate
        .roundRect(
          l.caption.x - 12,
          l.caption.y - 6,
          l.caption.w + 24,
          this.title.height + this.detail.height + 20,
          18,
        )
        .fill({ color: cream, alpha: 0.92 });
    const g = this.layout.cards;
    this.cards.forEach((c, i) => c.node.position.set(g[i].x, g[i].y));
    const mid = g.length
      ? { x: (g[0].x + g[g.length - 1].x) / 2, y: (g[0].y + g[g.length - 1].y) / 2 }
      : { x: v.w / 2, y: v.h / 2 };
    this.empty.position.set(mid.x, mid.y);
  }

  update(dt: number) {
    super.update(dt);
    if (this.sheet) return;
    this.demo?.update(dt);
    if (
      this.chosen ||
      this.out.leaving ||
      !this.spotlit ||
      this.cards.length < 2 ||
      this.youngest ||
      this.find?.typing
    )
      return;
    // Attract mode: after a finished round, or a while, the spotlight moves to the next card on the page. Not at lap and
    // toddler, where RW03 asks for nothing that changes by itself (docs/rework/ARCADE.md#design; the developer's call).
    this.attract += dt;
    const finished = (this.demo?.finishedRounds ?? 0) > this.seenRounds;
    if (finished || this.attract > ATTRACT_SECONDS) {
      const i = this.cards.findIndex((c) => c.mod === this.spotlit);
      this.spotlight(this.cards[(i + 1) % this.cards.length].mod);
    }
  }

  enter() {
    music.play(STYLES.hub);
    // The demonstrations' effects stay low, as on the how-to card.
    // Explore's card already said `arcade.open` on the way in.
    audio.hush(true);
  }

  exit() {
    audio.hush(false);
  }

  destroy() {
    this.closeFind();
    audio.hush(false);
    this.demo?.destroy();
    this.demo = undefined;
    super.destroy();
  }
}

/**
 * Find's plain HTML field over the canvas (D9b): a search input with the phone's own keyboard, a clear (×) and a Done
 * button. Enter, Esc, Done or a tap anywhere else drops the keyboard; the field stays, showing the query. Its listeners
 * share one AbortController, and `destroy()` removes the element.
 */
class FindField {
  readonly wrap = document.createElement('div');
  readonly input = document.createElement('input');
  private readonly off = new AbortController();
  typing = false;

  constructor(opts: { query: string; onInput: (q: string) => void; onTyping: () => void }) {
    const signal = this.off.signal;
    this.wrap.className = 'arcade-find';
    this.wrap.setAttribute('role', 'search');
    const input = this.input;
    input.type = 'search';
    input.className = 'arcade-find__input';
    input.value = opts.query;
    input.maxLength = FIND_MAX;
    input.placeholder = 'Find a game';
    input.setAttribute('aria-label', 'Find a game');
    input.setAttribute('enterkeyhint', 'search');
    input.setAttribute('autocomplete', 'off');
    input.setAttribute('autocapitalize', 'off');
    input.setAttribute('autocorrect', 'off');
    input.spellcheck = false;
    const clear = document.createElement('button');
    clear.type = 'button';
    clear.className = 'arcade-find__clear';
    clear.textContent = '×';
    clear.setAttribute('aria-label', 'Clear');
    const done = document.createElement('button');
    done.type = 'button';
    done.className = 'arcade-find__done';
    done.textContent = 'Done';
    this.wrap.append(input, clear, done);
    document.body.append(this.wrap);
    input.addEventListener('input', () => opts.onInput(input.value), { signal });
    const typing = (on: boolean) => {
      if (this.typing === on) return;
      this.typing = on;
      this.wrap.classList.toggle('arcade-find--typing', on);
      opts.onTyping();
    };
    input.addEventListener('focus', () => typing(true), { signal });
    input.addEventListener('blur', () => typing(false), { signal });
    // The page's own keys (Esc pauses, a pad's keys) never see her typing; Enter and Esc put the keyboard away.
    input.addEventListener(
      'keydown',
      (e) => {
        e.stopPropagation();
        if (e.key === 'Enter' || e.key === 'Escape') {
          e.preventDefault();
          input.blur();
        }
      },
      { signal },
    );
    // Pressing a button keeps the caret in the field until the button acts.
    for (const b of [clear, done]) b.addEventListener('pointerdown', (e) => e.preventDefault(), { signal });
    clear.addEventListener(
      'click',
      () => {
        input.value = '';
        opts.onInput('');
        input.focus();
      },
      { signal },
    );
    done.addEventListener('click', () => input.blur(), { signal });
    // A tap anywhere else (the grid, the window, the arrows) puts the keyboard away; a phone does not always do it.
    window.addEventListener(
      'pointerdown',
      (e) => {
        if (this.typing && !this.wrap.contains(e.target as Node)) input.blur();
      },
      { signal, capture: true },
    );
  }

  /** Focus now, inside the tap; a phone that wants the end of the touch for its keyboard gets a second try then. */
  focus() {
    this.input.focus();
    const again = () => {
      if (!this.typing && this.wrap.isConnected) this.input.focus();
    };
    window.addEventListener('touchend', again, { once: true, signal: this.off.signal });
    window.addEventListener('pointerup', again, { once: true, signal: this.off.signal });
  }

  place(r: { left: number; top: number; width: number; height: number }) {
    Object.assign(this.wrap.style, {
      left: `${Math.round(r.left)}px`,
      top: `${Math.round(r.top)}px`,
      width: `${Math.round(r.width)}px`,
      height: `${Math.round(r.height)}px`,
    });
  }

  destroy() {
    this.off.abort();
    if (this.typing) this.input.blur();
    this.wrap.remove();
  }
}
