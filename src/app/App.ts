import {
  Application,
  Container,
  Graphics,
  GraphicsContextSystem,
  Rectangle,
  Sprite,
  TilingSprite,
  type Renderer,
  type Texture,
} from 'pixi.js';
import { PAPER_ON, paperPass } from '../art/paperize';
import { fibreTexture, PAPER_BG } from '../art/paper';
import { initTextures } from '../art/textures';
import { audio } from '../audio/engine';
import { voice } from '../audio/voice';
import { cancelHeld } from '../engine/drag';
import { trackPointers } from '../engine/input';
import {
  clampInsets,
  computeView,
  needsTurn,
  NO_INSETS,
  phoneSized,
  type Insets,
  type View,
} from '../engine/view';
import { isParentPanelOpen, openParentPanel } from '../parent/panel';
import { store } from '../progress/store';
import { openPauseSheet, type PauseSheet } from '../ui/pause-sheet';
import { TurnPrompt } from '../ui/TurnPrompt';
import { InputInUse } from './input-in-use';
import { escapeAction, PadSheet, padStart } from './pause';
import type { Scene } from './Scene';
import type { Band } from '../progress/bands';
import type { LandId } from '../content/lands';
import type { FormId } from '../creatures/forms';
import type { InvitationsStep, MelodyStep, MixedColor, PicnicStep, WoodlandStep } from '../content/world';
import type { CourseId } from '../couch/courses';
import type { WelcomeStep } from '../content/welcome';
import type { ExploreEntry } from '../content/explore';
import type { ArcadeFilter, ArcadeFrom } from '../content/arcade';
import { mixMemory } from './discovery';
import {
  chooseTransition,
  frameAt,
  slideAt,
  TRANSITION_SECONDS,
  type Box,
  type Transition,
} from './transition';
import { ease } from '../engine/tween';
import { markTiming } from '../engine/timing';
import { PAD_POINTER, PadPointer } from './pad-pointer';
import { CouchInput } from '../engine/controller';

/**
 * A game round played as one story request: at the story's level, coming home to the story's scene. Without a
 * `story` it is a Windy Picnic request (as rounds were saved and scripted before the Woodland Picnic). A `project` round is
 * a step of Welcome a New Friend at the root (RW07), played the same way and coming home to the project page.
 */
export type StoryRound =
  | { story?: 'picnic'; step: PicnicStep; level: number }
  | { story: 'woodland'; step: WoodlandStep; level: number }
  | { story: 'melody'; step: MelodyStep; level: number }
  | { story: 'invitations'; step: Exclude<InvitationsStep, 'envelope'>; level: number }
  | { project: 'welcome'; step: WelcomeStep; level: number };

/**
 * Where a game was opened from, so its home button (and "again") go back there. A story round has its own way home.
 * A `land` origin keeps the page of a full land she opened it from (clamped on arrival); `explore` is one of Explore's entries at the root (RW08), with the page she was on and whether All games showed the other ages.
 */
/**
 * The collection book; `recipe` is a colour goal's (RW10 slice 2), handed to the round as `ctx.request`, and `things`
 * marks Dress opened from a colour on the Things page, whose Back returns to that page.
 */
export type BookOrigin = { book: true; recipe?: MixedColor; form?: FormId; things?: true };
/** Where the book opens: a friend's page, the goal just joined, a colour goal's page, or the Things page. */
export type BookAt =
  { friend: string } | { joined: true } | { colour: MixedColor } | { form: FormId } | { things: true };

export type Origin =
  | { land: LandId; page?: number }
  | { place: Band }
  | { journal: true }
  | { library: true }
  | BookOrigin
  | { explore: ExploreEntry; page: number; from?: ArcadeFrom }
  | { daily: true; day?: string; upright?: boolean; onPhone?: boolean }
  /** Home's yard (the picnic blanket's family play): leaving comes back Home. */
  | { home: true };

/** Where scenes can send the player. Implemented in routes.ts so scenes don't import each other. */
export interface Routes {
  /**
   * Adult couch play, with its own save and controller-supported games. `true` resumes the trip's chosen
   * game; a course id opens that challenge's page. An `origin` means the island sent the player here (a controller-only
   * puzzle), so leaving goes back there, not to "Who's playing?".
   */
  couch(play?: boolean | CourseId, origin?: Origin): void;
  /**
   * "Who's playing?": the front door, and the way back to it from the map. At the root, while nobody shows a card, it is
   * the first-visit screen; `add` (a guest's Add me) opens the plain chooser with its add form already open.
   */
  start(add?: boolean): void;
  /** Today's six (`?daily` at the root, a trial): six games for the day, played from one page. The island opens it too. */
  daily(): void;
  /** The island map: the themed lands, her home spot and the picnic. */
  hub(): void;
  /**
   * A themed land: its host and its games for her age and younger, with a signpost to the bigger kids' ones. `page` opens
   * a full land's side at that page (a game's origin); without it, the page she was on this session, or the first.
   */
  land(id: LandId, page?: number): void;
  /**
   * Explore at the root (RW08, U6b): with no entry, its entries (Places, Favorites, Arcade, and Little surprises
   * first at lap and toddler); with one, that entry at `page`. The Arcade opens on `filter` from its first page
   * when one is given (Today's six's button and an empty Favorites), else on the filter she last chose. The island has no Explore and goes to the map.
   */
  explore(entry?: ExploreEntry, page?: number, filter?: ArcadeFilter, from?: ArcadeFrom): void;
  /** The home spot for an age band: every game for that age and younger along one path. */
  place(band: Band): void;
  /** The new friend's egg; `quick` skips the egg for someone old enough to choose a friend straight away. */
  hatch(quick?: boolean): void;
  /** Friends: every friend she has met, and Come with me (RW05). Reached from the treehouse's basket; back returns there. `previewId` puts that friend on the stage (back from dressing it). */
  friends(previewId?: string, origin?: BookOrigin): void;
  /** Dressing one owned friend (RW06), from Friends; back returns to Friends with that friend on the stage. */
  dress(id: string, origin?: BookOrigin): void;
  /** A grown-up's friend and its shop (the progression loop, slice 4), from the friend on Today's six; back returns there. */
  friendPage(origin?: Origin): void;
  /** A grown-up's Lantern Lodge, built with shells (the progression loop, slice 7), from Today's six (or `origin`, such as Home); back returns there. */
  lodge(origin?: Origin): void;
  /**
   * Plays a game at the levels for `band` (her own band if omitted), resolved to a band the game has
   * (`playBand`), or as a step of a story (the Windy or the Woodland Picnic). `origin` is where home goes afterwards; without one, her home spot. `level` plays that level (held inside her band's range) instead of her saved one, as the celebration's "next level" does.
   */
  game(id: string, band?: Band, story?: StoryRound, again?: boolean, origin?: Origin, level?: number): void;
  /** The Windy Picnic. `from` is the request whose round just finished, so the scene can show what changed. */
  picnic(from?: PicnicStep): void;
  /** The Woodland Picnic, Hazel's story in Wonder Woods. `from` is the request whose round just finished. */
  woodland(from?: WoodlandStep): void;
  /** The Missing Melody, Wren's story on Bumpy Hills. `from` is the request whose round just finished. */
  melody(from?: MelodyStep): void;
  /** The Mixed-Up Invitations, Hazel's concert errand from the Library. `from` is the job whose round just finished. */
  invitations(from?: InvitationsStep): void;
  /** Welcome a New Friend's page (RW07, the root only; classic sends it to the map). `from` is the step whose round just finished. */
  project(from?: WelcomeStep, origin?: BookOrigin): void;
  stickers(): void;
  /** The pet's treehouse: free furnishings, a frame for one sticker, a pet that plays. At the root, creature play (RW06). */
  room(): void;
  journal(): void;
  /** The library at the root (RW08 slice 2): the journal and the stories. The island has none, so it opens the treehouse. */
  library(): void;
  /** The collection book, optionally returning to a friend or showing the newcomer once after adoption. */
  book(at?: BookAt): void;
}

/** Owns the Pixi app, the logical-unit root, scene switching and the frame loop. */
export class App {
  readonly pixi = new Application();
  /** Scaled so scenes work in logical units (see engine/view.ts). */
  readonly root = new Container();
  view: View = computeView(window.innerWidth, window.innerHeight);
  /** What a notch, rounded corner or home indicator covers, in CSS pixels; the root sits inside it. */
  insets: Insets = NO_INSETS;
  go!: Routes;
  /** The site root's creature world (`src/rework.ts`): Friends and Dress add a Home button there (RW06 slice 2). Classic leaves it false. */
  creatureWorld = false;

  /** The scene on screen. */
  scene: Scene | null = null;
  /** Over the stage while a scene changes, swallowing taps; it draws nothing (RW14 slice 9: no screen blinks to cream). */
  private readonly blocker = new Container();
  private switching = false;
  /** The box of the card or spot just tapped, read once by the `show` its route calls (`growFrom`). */
  private growBox: Box | null = null;
  /** The way she walked into the scene being shown (1: she came walking right), for it to walk her friend in; read once by `arrived`. */
  private arriving: -1 | 1 | null = null;
  /** The way she walked in, once (null if she did not walk); a scene calls it as it enters. */
  arrived(): -1 | 1 | null {
    const d = this.arriving;
    this.arriving = null;
    return d;
  }
  /** Set by `walk` for the one `show` its route calls: the new place slides in from that side. */
  private slideDir: -1 | 1 | null = null;
  /** The change on screen: its kind, its progress, the old screen's picture and what it finishes. */
  private moving: {
    how: Transition;
    t: number;
    layer: Container;
    picture: Sprite | null;
    done: () => void;
  } | null = null;
  /** An invisible element whose padding is the safe area (see `#safe-area` in style.css). */
  private readonly probe = document.createElement('div');
  /** Cream over the strips the insets leave, so scenery the root draws past its edge never shows in them. */
  private readonly frame = new Graphics();
  /** Over everything while an upright phone is asked to turn; the scene underneath waits. */
  private readonly turn = new TurnPrompt();
  /** The paper ground's fibre, under everything. */
  private ground: TilingSprite | null = null;
  private turning = false;
  private layoutKey = '';
  /** Esc was pressed: the scene holds still behind the pause sheet (or the grown-ups' page opened from it). */
  paused = false;
  private sheet: PauseSheet | null = null;
  /** A pad on the open sheet: made fresh with it, so a button held as it opens does nothing. */
  private padSheet: PadSheet | null = null;
  /** What the person is using across the plain island screens (the map, the lands): a finger until a key or button, a finger again on a touch. A game round keeps its own. */
  readonly input = new InputInUse();
  /** Keys and a pad on a screen with no key handling of its own (`Scene.padPointer`): a hand that taps and drags. */
  private padKeys?: CouchInput;
  private padPointer?: PadPointer;

  get renderer(): Renderer {
    return this.pixi.renderer;
  }

  async init(host: HTMLElement) {
    // Paper outlines are traced as many short curves (docs/ART-STYLE.md), so each needs few segments: fewer triangles
    // for a phone to draw, with no visible change.
    (GraphicsContextSystem.defaultOptions as { bezierSmoothness: number }).bezierSmoothness = 0.2;
    await this.pixi.init({
      resizeTo: window,
      background: PAPER_BG,
      antialias: true,
      autoDensity: true,
      resolution: Math.min(window.devicePixelRatio || 1, 2),
      preference: 'webgl',
    });
    host.appendChild(this.pixi.canvas);
    this.pixi.stage.eventMode = 'static';
    this.blocker.eventMode = 'none';
    // The oatmeal paper every scene sits on, with its fibre (docs/ART-STYLE.md); a scene's own backdrop covers it.
    const fibre = fibreTexture();
    if (fibre) {
      this.ground = new TilingSprite({ texture: fibre, width: 1, height: 1, alpha: 0.35 });
      this.ground.eventMode = 'none';
      this.pixi.stage.addChild(this.ground);
    }
    this.pixi.stage.addChild(this.root, this.frame, this.blocker, this.turn);
    initTextures(this.pixi.renderer);
    trackPointers();
    this.probe.id = 'safe-area';
    this.probe.setAttribute('aria-hidden', 'true');
    document.body.appendChild(this.probe);
    this.applyView();

    window.addEventListener('resize', () => this.applyView());
    // iOS settles the safe area a moment after a turn; the probe's box changes when it does.
    if (typeof ResizeObserver === 'function') new ResizeObserver(() => this.applyView()).observe(this.probe);
    document.addEventListener('visibilitychange', () => this.syncSleep());
    // The pad pointer's presses are keys at work, not a finger (`pad-pointer.ts`).
    window.addEventListener(
      'pointerdown',
      (e) => {
        if (e.pointerId === PAD_POINTER) return;
        this.input.touched();
        this.padPointer?.lift();
      },
      true,
    );
    this.padKeys = new CouchInput(
      () => {
        audio.unlock();
        voice.unlock();
      },
      () => undefined,
      { listening: () => this.padPointerOn() },
    );
    this.padPointer = new PadPointer(this.pixi.canvas, this.root, () => this.renderer.screen);
    this.padPointer.root = () => this.scene?.root ?? this.root;
    this.pixi.stage.addChild(this.padPointer.layer);
    window.addEventListener('keydown', (e) => this.onKey(e));
    this.pixi.ticker.add((t) => this.tick(Math.min(t.deltaMS / 1000, 0.05)));
    // The paper look (docs/ART-STYLE.md): new or redrawn flat shapes become paper cut-outs before the frame is drawn.
    // `?nopaper` leaves every drawing flat, to compare the frame rate on a phone.
    if (PAPER_ON) this.pixi.ticker.add(() => paperPass(this.pixi.stage, this.pixi.renderer.resolution));
  }

  /**
   * Shows the next scene without passing through a bare colour (RW14 slice 9). The old scene is pictured, then left and
   * destroyed at once, before the new one starts. The new screen grows out of the box `growFrom` recorded for this
   * route; Back shrinks the old picture into the box the new scene gives for where it came from (`returnBox`); any other
   * change crossfades the old picture away over the new scene.
   */
  async show(next: Scene) {
    const from = this.growBox;
    this.growBox = null;
    const slide = this.slideDir;
    this.slideDir = null;
    if (this.switching) return;
    this.switching = true;
    // Any scene other than the mix's own round or its home spot ends the mix.
    if (!next.holdsMix()) mixMemory.end();
    this.unpause();
    this.blocker.eventMode = 'static'; // swallow taps mid-transition
    markTiming('show');
    const old = this.scene;
    let picture: Sprite | null = null;
    let key: string | null = null;
    if (old) {
      key = old.transitionKey();
      picture = this.picture(old);
      old.exit();
      this.root.removeChild(old.root);
      old.destroy();
    }
    this.scene = next;
    next.init();
    // An upright phone lays an upright-ready scene out on the upright area (chunk 31): the view can change with the scene.
    const before = this.view;
    this.applyView();
    const reshaped = before.w !== this.view.w || before.h !== this.view.h;
    // The old picture was drawn at the old scale; it keeps its size on the glass, and only a crossfade suits two areas.
    if (picture && reshaped) picture.scale.set(before.scale / this.view.scale);
    next.resize(this.view);
    markTiming('init');
    this.root.addChild(next.root);
    this.refreshTurn();
    const how: Transition =
      picture && !reshaped
        ? slide
          ? { kind: 'slide', dir: slide }
          : chooseTransition(from, key ? next.returnBox(key) : null, this.view)
        : { kind: 'fade' };
    // A grow draws the new screen over the old picture; a shrink or fade draws the old picture over the new screen.
    if (picture)
      this.root.addChildAt(
        picture,
        how.kind === 'grow' ? this.root.getChildIndex(next.root) : this.root.children.length,
      );
    const layer = how.kind === 'grow' ? next.root : (picture ?? next.root);
    next.enter();
    await new Promise<void>((done) => {
      this.moving = { how, t: 0, layer, picture, done };
      this.step(0);
      this.pixi.ticker.addOnce(() => markTiming('frame'));
    });
    markTiming('settled');
    this.blocker.eventMode = 'none';
    this.switching = false;
  }

  /**
   * Records the box of a tapped card or spot, then calls `route`: the scene it shows grows out of that box. The box is
   * read only by a `show` the route calls at once; a route that shows nothing leaves no box behind for a later one.
   */
  growFrom(node: Container, route: () => void) {
    this.growBox = this.boxOf(node);
    try {
      route();
    } finally {
      this.growBox = null;
    }
  }

  /** Walks to the place next door: `route` shows it, sliding in from the `dir` side (1 is the right) as the old one leaves. */
  walk(dir: -1 | 1, route: () => void) {
    this.slideDir = dir;
    this.arriving = dir;
    try {
      route();
    } finally {
      this.slideDir = null;
    }
  }

  /** Where `node` sits on the screen, in the root's logical units. */
  boxOf(node: Container): Box {
    const b = node.getBounds();
    const a = this.root.toLocal({ x: b.minX, y: b.minY });
    const z = this.root.toLocal({ x: b.maxX, y: b.maxY });
    return { x: a.x, y: a.y, w: z.x - a.x, h: z.y - a.y };
  }

  /** The leaving scene as one picture the size of the view, drawn before it is destroyed. */
  private picture(old: Scene): Sprite | null {
    const { w, h, scale } = this.view;
    try {
      const texture: Texture = this.renderer.generateTexture({
        target: old.root,
        frame: new Rectangle(0, 0, w, h),
        resolution: scale * this.renderer.resolution,
      });
      return new Sprite(texture);
    } catch {
      return null; // no picture (a lost context): the new scene simply appears
    }
  }

  /** Moves the change on by `dt` seconds; at its end the layers settle where they belong and the picture is released. */
  private step(dt: number) {
    const m = this.moving;
    if (!m) return;
    m.t = Math.min(1, m.t + dt / TRANSITION_SECONDS[m.how.kind]);
    const k = ease.outCubic(m.t);
    const v = this.view;
    if (m.how.kind === 'grow') {
      const f = frameAt(m.how.from, v, k);
      m.layer.position.set(f.x, f.y);
      m.layer.scale.set(f.scale);
      m.layer.alpha = Math.min(1, m.t * 2.5);
    } else if (m.how.kind === 'shrink') {
      const f = frameAt(m.how.into, v, 1 - k);
      m.layer.position.set(f.x, f.y);
      m.layer.scale.set(f.scale);
      m.layer.alpha = 1 - Math.max(0, m.t - 0.4) / 0.6;
    } else if (m.how.kind === 'slide') {
      const at = slideAt(m.how.dir, v.w, ease.inOutSine(m.t));
      if (m.picture) m.picture.x = at.old;
      if (this.scene) this.scene.root.x = at.next;
    } else if (m.picture) m.layer.alpha = 1 - k;
    if (m.t < 1) return;
    this.settle();
  }

  /** Ends the change at once (its last frame, a resize or a new view): the new scene full size, the picture gone. */
  private settle() {
    const m = this.moving;
    if (!m) return;
    this.moving = null;
    const scene = this.scene;
    if (scene) {
      scene.root.position.set(0, 0);
      scene.root.scale.set(1);
      scene.root.alpha = 1;
    }
    if (m.picture) {
      m.picture.parent?.removeChild(m.picture);
      m.picture.destroy({ texture: true, textureSource: true });
    }
    m.done();
  }

  /** Recompute the scene's view when the window, safe area or upright layout changes. */
  applyView() {
    const w = window.innerWidth,
      h = window.innerHeight;
    const insets = clampInsets(this.readInsets(), w, h);
    // A window resize and the probe's observer both land here; lay out once per change.
    const upright = this.uprightPhone() && !!this.scene?.uprightArea;
    const key = [w, h, insets.top, insets.right, insets.bottom, insets.left, upright].join();
    if (key === this.layoutKey) return;
    this.layoutKey = key;
    this.insets = insets;
    this.view = computeView(w, h, this.insets, upright);
    this.root.scale.set(this.view.scale);
    // The island sits inside the cutouts; the paper behind it shows in the strips they leave.
    this.root.position.set(this.insets.left, this.insets.top);
    // Grown-up DOM screens (couch play) grow with the window so they stay readable from a couch.
    document.documentElement.style.setProperty('--u', String(Math.min(2.2, Math.max(1, this.view.scale))));
    this.blocker.hitArea = new Rectangle(0, 0, w, h);
    this.ground?.setSize(w, h);
    // The fibre keeps its size in logical units, like the fibre on every piece.
    this.ground?.tileScale.set(this.view.scale);
    // A change on screen ends at once: its picture was the old size.
    this.settle();
    this.drawFrame(w, h);
    this.turn.layout(w, h);
    this.refreshTurn();
    this.scene?.resize(this.view);
  }

  /** The four strips outside the insets, in the paper colour; it swallows taps there and is absent on a screen with no cutouts. */
  private drawFrame(w: number, h: number) {
    const { top, right, bottom, left } = this.insets;
    this.frame.clear();
    const any = top + right + bottom + left > 0;
    this.frame.eventMode = any ? 'static' : 'none';
    if (!any) return;
    const mid = h - top - bottom;
    this.frame
      .rect(0, 0, w, top)
      .rect(0, h - bottom, w, bottom)
      .rect(0, top, left, mid)
      .rect(w - right, top, right, mid)
      .fill(PAPER_BG);
  }

  private readInsets(): Insets {
    const style = getComputedStyle(this.probe);
    const px = (v: string) => parseFloat(v) || 0;
    return {
      top: px(style.paddingTop),
      right: px(style.paddingRight),
      bottom: px(style.paddingBottom),
      left: px(style.paddingLeft),
    };
  }

  /**
   * A phone at the root: Today's six deals its phone week (`dailySix`'s `phone`). Since 2026-11-28 a phone reaches Home
   * and everything under it like any device (the developer: one main flow); "Opens with" still picks the first screen.
   * Read when a scene opens; a tablet or computer is never one.
   */
  get onPhone(): boolean {
    const touch = typeof matchMedia === 'function' && matchMedia('(pointer: coarse)').matches;
    return this.creatureWorld && phoneSized(window.innerWidth, window.innerHeight, touch);
  }

  /** A touch screen held upright (a phone): the turn prompt's condition, and the upright design area's for a ready scene. */
  uprightPhone(): boolean {
    const touch = typeof matchMedia === 'function' && matchMedia('(pointer: coarse)').matches;
    return needsTurn(window.innerWidth, window.innerHeight, touch);
  }

  /** An upright phone gets the turn prompt, unless the scene suits it (plain HTML, or a layout of its own for the upright area). */
  private refreshTurn() {
    // No scene yet (boot): nothing to cover, so the prompt never flashes before the first screen.
    const on = this.uprightPhone() && !!this.scene && !this.scene.upright;
    if (on === this.turning) return;
    this.turning = on;
    this.turn.visible = on;
    // Plain-HTML buttons sit above the canvas (couch play's entry, the hatch name field); the prompt must not be bypassed.
    document.documentElement.classList.toggle('turning', on);
    if (on) voice.stop();
    this.syncSleep();
  }

  private syncSleep() {
    audio.sleep(document.hidden || this.turning || this.paused);
  }

  /** Esc: hold the scene still behind the pause sheet, or let it go again. */
  private onKey(e: KeyboardEvent) {
    if (e.key !== 'Escape' || e.repeat) return;
    this.escape();
  }

  /** Esc, or Start on a pad: the one owner of the pause sheet, so a scene's own key sampling never takes it. */
  escape() {
    const action = escapeAction({
      panelOpen: isParentPanelOpen(),
      paused: this.paused,
      canPause: !!this.scene?.canPause && !this.turning,
      busy: this.switching,
    });
    if (action === 'pause') this.pause();
    else if (action === 'resume') this.unpause();
  }

  private pause() {
    this.paused = true;
    // The pause sheet covers the round: a piece held by a tap goes back first.
    cancelHeld();
    voice.stop();
    this.syncSleep();
    this.padSheet = new PadSheet();
    this.padSheet.poll();
    this.sheet = openPauseSheet({
      actions: this.scene?.pauseActions() ?? [],
      onResume: () => this.unpause(),
      onShort: () => void voice.say('parent.ask'),
      onGrownUps: () => {
        // The scene stays frozen behind the page; closing it goes to the island map, which shows any change at once.
        this.closeSheet();
        voice.stop();
        openParentPanel(
          () => (store.data.creatures.owned.length > 0 ? this.go.hub() : this.go.hatch()),
          () => this.go.start(),
          { app: this.creatureWorld ? 'root' : 'classic' },
        );
      },
    });
  }

  private unpause() {
    this.closeSheet();
    if (!this.paused) return;
    this.paused = false;
    this.syncSleep();
  }

  private closeSheet() {
    this.sheet?.close();
    this.sheet = null;
    this.padSheet = null;
  }

  private tick(dt: number) {
    this.step(dt);
    if (this.turning) {
      this.turn.update(dt);
      return;
    }
    // Start on a pad pauses and resumes like Esc, also while the scene is held still.
    if (padStart.poll() && this.scene && !this.turning) this.escape();
    if (this.sheet && this.padSheet) {
      const action = this.padSheet.poll();
      if (action === 'press') this.sheet.press();
      else if (action) this.sheet.move(action === 'up' ? -1 : 1);
    }
    // Polled every frame, so a press is never read twice on the screen it lands on.
    const keys = this.padKeys?.poll();
    if (keys) this.padPointer?.update(keys, dt, this.padPointerOn());
    if (!this.scene || this.paused) return;
    this.scene.update(dt);
  }

  /** The app's own pad pointer is in play: a screen without keys of its own, nothing over it and nothing changing. */
  private padPointerOn(): boolean {
    return (
      !!this.scene?.padPointer && !this.paused && !this.switching && !this.turning && !isParentPanelOpen()
    );
  }
}
