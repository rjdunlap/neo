import { Companion, makeCompanion } from '../../creatures/companion';
import { RESIDENTS, Resident } from '../../creatures/resident';
import { Wanderer, wanderKeepOut, wanderRoute } from '../../creatures/wander';
import { makeProp, PROP_TIME, PROPS, type PropSpec } from '../../creatures/props';
import { Rng } from '../../engine/random';
import { meadowKeepOut } from './meadow';
import { Container, Graphics, Rectangle, type FederatedPointerEvent } from 'pixi.js';
import { SPECIES, type SpeciesId } from '../../creatures/species';
import { castArt, type CastId } from '../../art/creatures/cast';
import { pictureSprite } from '../../art/locations';
import { store } from '../../progress/store';
import type { LineId } from '../../content/voice-script';
import type { LandId, LandLayout } from '../../content/lands';
import { ENTRY_NAMES } from '../../ui/origin-art';
import { mapBackArt } from '../../art/folded-map';
import { ink } from '../../art/palette';
import { voice } from '../../audio/voice';
import { sfx } from '../../audio/sfx';
import { palmOnGlass } from '../../engine/input';
import { GROUND_TAPS, tapSound } from '../../content/location-taps';
import type { BackdropStyle } from '../../art/scenery';
import type { View } from '../../engine/view';
import type { App } from '../App';
import { TrailEnd } from '../../art/trail-end';
import { drawHorizon } from './horizons';
import { bakePaper } from '../../art/paperize';
import { neighbours, type PathStop } from '../../content/paths';
import { PEEK, pathBoxes, pathFoot, peekScale, shopBox, shopScale } from '../../content/path-layout';
import {
  gameSpot,
  isTall,
  PLACE_SCENES,
  sceneGround,
  scenePeekScale,
  scenePages,
  sceneUnit,
  spotIn,
  type PlaceScene,
} from '../../content/place-scenes';
import { Poke, SCENE_ART, sceneThing } from '../../art/place-scenes';
import type { Landmark } from '../../ui/landmark';
import { Sparkle } from '../../ui/sparkle';
import { keycap } from '../../ui/keycap';
import { playsByTouch } from '../../games/registry';
import type { GameModule } from '../../games/types';
import { GameShop } from '../../art/game-shop';
import { onTap } from '../../engine/input';
import { ease } from '../../engine/tween';
import type { FocusSpot } from '../screen-keys';
import { type Rect } from '../../content/lands';
import { hostScale, LandScene, type LandHost } from './LandScene';
import { drawBeach } from './beach';
import { drawCanyon } from './canyon';
import { drawCove } from './cove';
import { drawFarm } from './farm';
import { drawGrove, GROVE_BACKDROP, GROVE_HEADING } from './grove';
import { drawLab, LAB_BACKDROP, LAB_HEADING } from './lab';
import { drawLake } from './lakeside';
import { drawMeadow } from './meadow';
import { drawMountain } from './mountain';
import { drawPeaks } from './peaks';
import { drawVillage } from './village';

/**
 * A location's resident (an invented island creature, never collected by being seen) and its scenery: one of the three
 * pilot species (RW13) or one of the second-wave six (RW14 slice 2, `RESIDENTS`). Her own friend stands in the
 * resident's place where it is the resident's species (a sprout child in Rainbow Meadow): it says it is home, and the
 * corner guide hides there, so no location shows her species twice.
 */
interface Place {
  resident?: SpeciesId | CastId;
  scenery: (g: Graphics, layout: LandLayout, view: View, ground: number) => void;
  /** A sky of its own in place of the land's (`classic/` keeps the land's), and the heading's colour over it. */
  backdrop?: BackdropStyle;
  headingColor?: number;
}

/** The locations built so far (RW13, docs/rework/ISLAND-REVAMP.md#build-slices-in-order; residents: RW14 slice 2). */
export const LOCATIONS: Partial<Record<LandId, Place>> = {
  'rainbow-meadow': { resident: 'sprout', scenery: drawMeadow },
  'counting-cove': { resident: 'river', scenery: drawCove },
  'puzzle-peaks': { resident: 'glider', scenery: drawPeaks },
  'bubble-beach': { resident: 'tote', scenery: drawBeach },
  'music-mountain': { resident: 'trill', scenery: drawMountain },
  treehouse: { resident: 'dapple', scenery: drawCanyon },
  'cozy-village': { resident: 'bramble', scenery: drawVillage },
  // Night falls here only: the grove's own sky replaces the land's day one, which the classic island keeps.
  'story-grove': {
    resident: 'lumen',
    scenery: drawGrove,
    backdrop: GROVE_BACKDROP,
    headingColor: GROVE_HEADING,
  },
  // The lab is in a cave's mouth, so the cave's rock replaces the land's day sky here only.
  'tinker-lab': { resident: 'mossback', scenery: drawLab, backdrop: LAB_BACKDROP, headingColor: LAB_HEADING },
  // The farm and the lake have no resident species: the land's cow and cat greet her, and each keeps its own sky.
  barnyard: { scenery: drawFarm },
  'lantern-lake': { scenery: drawLake },
};

/** The land a resident is at home in: a pilot species' `land`, or a second-wave resident's. */
export const homeOf = (resident: SpeciesId | CastId): LandId =>
  resident in SPECIES ? SPECIES[resident as SpeciesId].land : RESIDENTS[resident as CastId].land;

export const isLocation = (id: LandId) => id in LOCATIONS;

/** The place whose street has the game shop, All games ("Next door", 2026-11-30). */
export const SHOP_PLACE: LandId = 'cozy-village';

/** Set while she walks from one of a place's scenes to the next, so the next one does not greet her again. */
let withinPlace = false;

/**
 * RW13: a land as a location at the site root. It is the land's scene (its games and signpost from `landLayout`, the
 * same suggestions, the same `{ land }` origin, so Home from a game comes back here) with the location's ecosystem drawn
 * over the backdrop and its illustrated resident standing where the host stands. Tapping the resident pokes it, says
 * its hello (a second-wave resident) or the location's line and suggests a game. Built with `back` (the root, RW08),
 * its corner button is a Back arrow with Places' picture, and a house beside it goes Home (RW14 slice 3); without it,
 * Home goes to `go.hub()`.
 */
export class LocationScene extends LandScene {
  /** The illustrated resident (her own friend where this is its home), or null where the land's code-drawn host still stands in. */
  readonly resident: Companion | Resident | null;
  /** Whether her own friend stands here as the resident, so the corner guide hides. */
  readonly atHome: boolean;
  /** P5: a resident that carries on walks its route on its own (null for the rest). */
  readonly wanderer: Wanderer | null = null;
  /** The thing it uses at its first stop (`PROPS`), its moving part, and how far through a use it is. */
  private prop: { spec: PropSpec; node: Container; moving: Graphics } | null = null;
  private propTime = 0;
  private notes = 0;
  private taps = 0;
  private readonly pad = new Container();
  /**
   * "Next door" (2026-11-29): at the root, a way out at each edge to the places either side (`RING`). Since the scenery
   * pass (2026-12-02) a trail winds past the games from one to the other, and each is a corner of that place peeking in.
   */
  paths: TrailEnd[] = [];
  /**
   * A place made of scenes (`PLACE_SCENES`, 2026-12-02): its scenes stand side by side, a page each, and each game stands
   * where its scene puts it. Null for a place whose games still stand in rows.
   */
  readonly scenes: readonly PlaceScene[] | null;
  /** The size each game stands at in its scene. */
  private readonly sceneScale = new Map<Landmark, number>();
  private readonly drawn = new Map<Container, Rect>();
  /** The scene shown and its things to poke; and which scene the edges were made for. */
  private sceneKey = '';
  private pathsKey = '';
  private pokes: Poke[] = [];
  /** The place's far view on its skyline (`drawHorizon`), over the sky and hills, under its own scenery. */
  private readonly horizon = new Graphics();
  /** Cozy Village's game shop at the root, where All games lives ("Next door", 2026-11-30); null elsewhere. */
  readonly shop: GameShop | null;
  /** Opened at the root (with a Back to Places), where a visit is remembered for Explore's postcard. */
  private readonly opensAtRoot: boolean;
  /** Laid out for a phone held upright as well (chunk 31, shell slice 3); the island's own lands at `classic/` stay sideways. */
  upright = true;
  uprightArea = true;

  /** `back`, at the root (RW08), turns the corner button into a Back arrow to Explore's Places; `page` opens a full land at that page (a game's origin). */
  constructor(app: App, id: LandId, back?: () => void, page?: number) {
    const place = LOCATIONS[id];
    if (!place) throw new Error(`${id} is not a location yet`);
    let resident: Companion | Resident | null = null;
    const species = place.resident;
    const atHome = !!species && store.companion?.species === species;
    let host: (() => LandHost) | undefined;
    let hostLine: LineId | undefined;
    if (species && atHome) {
      host = () => {
        resident = makeCompanion();
        return { node: resident, critter: resident, hitArea: resident.touchArea(10) };
      };
      hostLine = 'location.home';
    } else if (species && species in SPECIES) {
      host = () => {
        resident = new Companion({
          species: species as SpeciesId,
          look: { color: SPECIES[species as SpeciesId].color },
          id: null,
        });
        return { node: resident, critter: resident, hitArea: resident.touchArea(10) };
      };
    } else if (species && castArt(species as CastId)) {
      // Without its art (a failed load), the land's code-drawn host greets her instead.
      host = () => {
        resident = new Resident(species as CastId);
        return { node: resident, critter: resident, hitArea: resident.touchArea(10) };
      };
      hostLine = RESIDENTS[species as CastId].line;
    }
    // A place made of scenes draws the scene she is in; else its illustrated picture where one is prepared and loaded
    // (RW14 slice 4), else its code-drawn scenery.
    const scenes = back ? (PLACE_SCENES[id] ?? null) : null;
    const self: { scene?: LocationScene } = {};
    const picture = scenes ? null : pictureSprite(id);
    super(app, id, {
      host,
      scenery: scenes ? (g, _layout, v) => self.scene?.drawScene(g, v) : place.scenery,
      ...(picture ? { backdropImage: picture } : {}),
      backdrop: place.backdrop,
      headingColor: place.headingColor,
      hostSaysLine: true,
      hostLine,
      page,
      // At the root Back carries a folded paper map of the island with a pin where she is ("Next door", 2026-11-30),
      // and a house beside it goes Home (RW14 slice 3).
      ...(back
        ? {
            home: back,
            homeIcon: () => mapBackArt(id, 50, ink),
            root: { homeSays: () => voice.say('result.back', { place: ENTRY_NAMES.places }) },
          }
        : {}),
    });
    self.scene = this;
    this.scenes = scenes;
    this.greetQuietly = withinPlace;
    withinPlace = false;
    this.resident = resident;
    const placed = resident as Companion | Resident | null;
    if (placed instanceof Resident) {
      this.wanderer = new Wanderer(new Rng(), () => this.useProp());
      const id = RESIDENTS[placed.species].carriesOn;
      this.prop = { spec: PROPS[id], ...makeProp(id) };
    }
    this.atHome = atHome;
    this.opensAtRoot = !!back;
    if (back && !scenes) {
      const n = neighbours(id);
      this.paths.push(new TrailEnd(n.left, -1), new TrailEnd(n.right, 1));
    }
    this.shop = back && id === SHOP_PLACE ? new GameShop() : null;
  }

  protected override pathKeepOut(v: View, ground: number): Rect[] {
    if (!this.paths.length || this.scenes) return [];
    return this.shop ? [...pathBoxes(v, ground), shopBox(v, ground)] : pathBoxes(v, ground);
  }

  protected override pathSpots(): FocusSpot[] {
    const shop = this.shop;
    const shopSpot: FocusSpot[] = shop
      ? [
          {
            id: 'shop',
            x: shop.x,
            y: shop.y - 120 * shop.scale.x,
            r: 120 * shop.scale.x,
            press: () => this.openShop(),
          },
        ]
      : [];
    return [
      ...shopSpot,
      ...this.paths.map((p) => ({
        id: `path-${p.to}`,
        x: p.x - p.dir * 80 * p.scale.x,
        y: p.y - 60 * p.scale.x,
        r: 100 * p.scale.x,
        press: () => void this.walkOff(p),
      })),
    ];
  }

  /** Into Cozy Village's shop: every game (Explore's arcade). */
  private openShop() {
    sfx.tick();
    void this.leave(
      () => this.app.go.explore('arcade', undefined, undefined, this.id),
      () => voice.say('explore.all'),
    );
  }

  /** Off along a path: her friend walks off that side, and the place next door slides in as this one slides away. */
  private async walkOff(sign: TrailEnd) {
    if (this.leaving) return;
    this.leaving = true;
    voice.stop();
    sfx.tick();
    void this.tw.to(sign.pill, { x: sign.dir * 12 }, { duration: 0.12, ease: ease.outBack });
    const pip = this.pip;
    if (pip.visible) {
      pip.scale.x = Math.abs(pip.scale.x) * sign.dir;
      sfx.whoosh();
      await this.tw.to(
        pip,
        { x: sign.dir > 0 ? this.view.w + 140 : -140 },
        { duration: 0.55, ease: ease.inQuad },
      );
    } else await this.tw.wait(0.2);
    if (this.app.scene !== this) return;
    const to: PathStop = sign.to;
    const scene = sign.scene;
    if (scene) {
      withinPlace = true;
      this.app.walk(sign.dir, () => this.app.go.land(this.id, scene.page));
      return;
    }
    // Into a place made of scenes from its left it opens on its first scene, from its right on its last.
    const page = to !== 'home' && PLACE_SCENES[to] ? (sign.dir > 0 ? 0 : 99) : undefined;
    this.app.walk(sign.dir, () => (to === 'home' ? this.app.go.hub() : this.app.go.land(to, page)));
  }

  /** Arriving along a path, her friend walks in from the side she came from to its corner. */
  private walkIn(dir: -1 | 1) {
    const pip = this.pip;
    if (!pip.visible) return;
    const home = pip.x;
    pip.x = dir > 0 ? this.view.w + 140 : -140;
    pip.scale.x = -Math.abs(pip.scale.x) * dir;
    void this.tw.to(pip, { x: home }, { duration: 0.7, ease: ease.outQuad }).then(() => {
      pip.scale.x = Math.abs(pip.scale.x);
    });
  }

  enter() {
    super.enter();
    const dir = this.app.arrived();
    if (dir) this.walkIn(dir);
  }

  init() {
    super.init();
    // The place's own ground does something when tapped (2026-11-28): a pad under everything catches the touches that miss
    // the games, the resident and the buttons, which arrive at the root as their own target.
    this.pad.eventMode = 'static';
    this.content.addChildAt(this.pad, 0);
    // Just over the backdrop (the pad, then the backdrop, stand first).
    this.horizon.eventMode = 'none';
    this.content.addChildAt(this.horizon, 2);
    this.root.eventMode = 'static';
    let last = -Infinity;
    this.root.on('pointerdown', (e: FederatedPointerEvent) => {
      if (e.target !== this.root && e.target !== this.pad) return;
      if (e.timeStamp - last < 180 || palmOnGlass()) return;
      last = e.timeStamp;
      this.groundTap(this.content.toLocal(e.global));
    });
    if (this.wanderer) {
      // Any touch on the screen turns the resident toward it.
      this.root.on('pointerdown', (e: FederatedPointerEvent) =>
        this.wanderer?.look(this.field.toLocal(e.global).x),
      );
      if (this.prop) this.content.addChildAt(this.prop.node, this.content.getChildIndex(this.field));
    }
    if (this.shop) {
      onTap(this.shop, () => this.openShop(), { cooldown: 400 });
      this.content.addChildAt(this.shop, this.content.getChildIndex(this.field) + 1);
    }
    for (const p of this.paths) this.addPath(p);
    // Explore opens with this place's postcard next time (RW14 slice 8).
    if (this.opensAtRoot) store.visitPlace(this.id);
    // Her friend is the resident here: one of her, not two.
    if (this.atHome) this.pip.visible = false;
  }

  /** Over the field: its games keep clear of the peeks (`pathKeepOut`), but a resident's touch circle can reach them. */
  private addPath(p: TrailEnd) {
    onTap(p, () => void this.walkOff(p), { cooldown: 400 });
    this.content.addChildAt(p, this.content.getChildIndex(this.field) + 1);
  }

  /** In a place made of scenes, a game drawn as part of its scene stands as that thing, at its own size. */
  protected override makeMark(mod: GameModule, fresh: boolean): Landmark {
    const icon = this.scenes ? sceneThing(this.id, mod.id) : null;
    if (!icon) return super.makeMark(mod, fresh);
    const b = icon.getLocalBounds();
    const node = new Container();
    node.addChild(icon);
    let sparkle: Sparkle | null = null;
    if (fresh) {
      sparkle = new Sparkle();
      sparkle.position.set(b.x + b.width - 10, b.y + 10);
      node.addChild(sparkle);
    }
    // A game that takes only a keyboard or a controller says so with a key cap, as in a land's rows.
    if (!playsByTouch(mod)) {
      const cap = keycap();
      cap.position.set(b.x + b.width - 22, b.y + b.height - 26);
      node.addChild(cap);
    }
    node.eventMode = 'static';
    node.cursor = 'pointer';
    this.drawn.set(node, { x: b.x, y: b.y, w: b.width, h: b.height });
    return { mod, node, icon, sparkle };
  }

  /** The drawing's own box in its node (a game drawn into the scene, or its picture as `makeLandmark` placed it). */
  private drawnBox(mark: Landmark): Rect {
    let box = this.drawn.get(mark.node);
    if (!box) {
      const b = mark.icon.getLocalBounds();
      const { x, y } = mark.icon.position;
      const k = mark.icon.scale.x;
      box = { x: x + b.x * k, y: y + b.y * k, w: b.width * k, h: b.height * k };
      this.drawn.set(mark.node, box);
    }
    return box;
  }

  /**
   * In a scene, a game takes touches on its drawing alone, so things standing close never share a touch; a small or flat
   * thing's box grows round its middle to 104 units on screen each way.
   */
  private fitTouch(mark: Landmark, s: number) {
    const b = this.drawnBox(mark);
    const w = Math.max(b.w, 104 / s);
    const h = Math.max(b.h, 104 / s);
    mark.node.hitArea = new Rectangle(b.x + b.w / 2 - w / 2, b.y + b.h / 2 - h / 2, w, h);
  }

  protected override markScale(mark: Landmark): number {
    return this.sceneScale.get(mark) ?? super.markScale(mark);
  }

  /** The side's scenes with its games in each (a place made of scenes); empty otherwise. */
  private scenePages(): { scene: PlaceScene; games: Landmark[] }[] {
    if (!this.scenes) return [];
    const pages = scenePages(this.scenes, this.side, (m) => m.mod.id);
    // A side with none of the place's games (hers, for a child too young for any here) still stands in its first scene.
    return pages.length ? pages : [{ scene: this.scenes[0], games: [] }];
  }

  override get pages(): Landmark[][] {
    return this.scenes ? this.scenePages().map((p) => p.games) : super.pages;
  }

  /** The scene she is in (a place made of scenes). */
  get scene(): PlaceScene | null {
    const pages = this.scenePages();
    return pages.length ? pages[Math.min(Math.max(0, this.page), pages.length - 1)].scene : null;
  }

  /** The scene's ground and set pieces, a darker sky with stars at night. */
  drawScene(g: Graphics, v: View) {
    g.clear();
    const scene = this.scene;
    const art = scene && SCENE_ART[this.id]?.[scene.key];
    if (!scene || !art) return;
    if (art.night) g.rect(-10, -10, v.w + 20, v.h + 20).fill({ color: 0x2b2f5a, alpha: 0.55 });
    art.draw(g, v, sceneGround(scene, v), sceneUnit(v), isTall(v));
  }

  /** Lays the scene out: each game, the host and the signpost where the scene puts them, its pokes, and its two edges. */
  private layoutScene(v: View) {
    const pages = this.scenePages();
    if (!pages.length) return;
    const at = Math.min(Math.max(0, this.page), pages.length - 1);
    const { scene, games } = pages[at];
    this.sceneScale.clear();
    games.forEach((mark, i) => {
      const spot = spotIn(gameSpot(scene, mark.mod.id, i, games.length), v);
      mark.node.position.set(spot.x, spot.y);
      mark.node.scale.set(spot.s);
      this.sceneScale.set(mark, spot.s);
      this.fitTouch(mark, spot.s);
    });
    const u = sceneUnit(v);
    const host = spotIn(scene.host, v);
    this.host.position.set(host.x, host.y);
    // Never so small that its touch circle (230 across at scale 1) is under 104 units.
    this.host.scale.set(Math.max(0.46, 0.5 * u));
    if (this.sign) {
      const sign = spotIn(scene.sign, v);
      this.sign.position.set(sign.x, sign.y);
      this.sign.scale.set(0.85 * u);
    }
    this.prevArrow.visible = false;
    this.nextArrow.visible = false;
    this.pip.position.set(v.w / 2, v.h - 12);
    this.syncPokes(scene, v);
    this.syncPaths(pages, at, v);
  }

  /** The scene's things to poke, made again when the scene changes. */
  private syncPokes(scene: PlaceScene, v: View) {
    const art = SCENE_ART[this.id]?.[scene.key];
    if (this.sceneKey !== scene.key) {
      this.sceneKey = scene.key;
      for (const p of this.pokes) p.destroy({ children: true });
      this.pokes = (art?.pokes ?? []).map((make) => {
        const p = make();
        onTap(p, () => p.poke(), { cooldown: 300 });
        this.content.addChildAt(p, this.content.getChildIndex(this.field));
        return p;
      });
    }
    this.pokes.forEach((p, i) => {
      const spot = scene.pokes?.[i];
      p.visible = !!spot;
      if (!spot) return;
      const at = spotIn(spot, v);
      p.position.set(at.x, at.y);
      p.scale.set(at.s);
    });
  }

  /**
   * The two edges of the scene she is in: to the scene beside it in the place, with its name and a picture of its first
   * game, or past the place's first or last scene to the place next door.
   */
  private syncPaths(pages: { scene: PlaceScene; games: Landmark[] }[], at: number, v: View) {
    if (!this.opensAtRoot) return;
    const key = `${this.showingOlder}:${at}:${pages.length}`;
    if (key !== this.pathsKey) {
      this.pathsKey = key;
      for (const p of this.paths) p.destroy({ children: true });
      const n = neighbours(this.id);
      const inner = (page: number) => {
        const first = pages[page].games[0].mod;
        return {
          name: pages[page].scene.name,
          picture: sceneThing(this.id, first.id) ?? first.hubIcon(),
          page,
        };
      };
      this.paths = [
        at > 0 ? new TrailEnd(this.id, -1, inner(at - 1)) : new TrailEnd(n.left, -1),
        at < pages.length - 1 ? new TrailEnd(this.id, 1, inner(at + 1)) : new TrailEnd(n.right, 1),
      ];
      for (const p of this.paths) this.addPath(p);
    }
    // In the scene's bottom corners.
    const s = scenePeekScale(v);
    for (const p of this.paths) {
      p.position.set(p.dir < 0 ? 0 : v.w, v.h - (PEEK.h - PEEK.foot) * s - 6);
      p.scale.set(s);
    }
  }

  /** A burst of the place's own stuff where its ground was tapped, and its sound (`GROUND_TAPS`). */
  groundTap(at: { x: number; y: number }) {
    if (this.leaving) return;
    const tap = GROUND_TAPS[this.id];
    const { call, arg } = tapSound(tap.sound, this.taps++);
    (sfx as unknown as Record<string, (a?: number | string) => void>)[call](arg);
    this.particles.burst(at.x, at.y, {
      kind: tap.kind,
      colors: [...tap.colors],
      count: tap.count,
      speed: tap.gravity < 0 ? [40, 110] : [120, 260],
      gravity: tap.gravity,
      ...(tap.fan ? { spread: 1.3 } : {}),
    });
  }

  resize(v: View) {
    super.resize(v);
    if (this.scenes) {
      this.layoutScene(v);
      this.pad.hitArea = new Rectangle(0, 0, v.w, v.h);
      return;
    }
    const ground = this.groundLine;
    if (this.shop) {
      const b = shopBox(v, ground);
      this.shop.position.set(b.x + b.w / 2, ground + 24);
      this.shop.scale.set(shopScale(ground));
    }
    for (const p of this.paths) {
      const at = pathFoot(p.dir, v, ground);
      p.position.set(at.x, at.y);
      p.scale.set(peekScale(v, ground));
    }
    if (drawHorizon(this.horizon, this.id, v, ground)) bakePaper(this.horizon, v);
    const walker = this.wanderer;
    const res = this.resident;
    const layout = this.layout;
    this.pad.hitArea = new Rectangle(0, 0, v.w, v.h);
    if (!walker || !(res instanceof Resident) || !layout) return;
    // Home, and where free ground allows a stop or two; a full land screen leaves it standing at home.
    const s = hostScale(layout.box);
    const route = wanderRoute(
      layout,
      v,
      wanderKeepOut(layout, meadowKeepOut(layout, v)),
      Resident.footprint(res.species),
      s,
    );
    walker.setRoute(route);
    this.placeProp(route[1] ?? null, s);
    this.placeResident();
  }

  update(dt: number) {
    super.update(dt);
    for (const p of this.paths) p.tick(dt);
    for (const p of this.pokes) p.update(dt);
    const walker = this.wanderer;
    if (!walker) return;
    walker.update(dt);
    this.placeResident();
    const prop = this.prop;
    if (!prop) return;
    if (this.propTime > 0) {
      this.propTime = Math.max(0, this.propTime - dt);
      prop.spec.animate(prop.moving, this.propTime / PROP_TIME);
    }
    if (this.notes > 0 && (this.notesIn -= dt) <= 0) {
      this.notesIn = 0.2;
      // Its sounds on the land's pentatonic range, each softer than a game's own.
      prop.spec.play(prop.spec.notes - this.notes, this.land.music.range[0]);
      this.notes--;
    }
  }

  private notesIn = 0;

  /** Where the walker is, as the host's place, facing and touch circle. */
  private placeResident() {
    const walker = this.wanderer;
    const res = this.resident;
    if (!walker || !(res instanceof Resident)) return;
    this.host.position.set(walker.x, walker.y);
    res.face(walker.facing, this.hostHit);
  }

  /** It reached its thing: it flutters, and the thing moves and sounds. */
  private useProp() {
    if (!this.prop) return;
    this.resident?.poke();
    this.propTime = PROP_TIME;
    this.notes = this.prop.spec.notes;
    this.notesIn = 0.15;
  }

  /** The thing at the first stop, in host units behind where the resident stands (none where there is no stop). */
  private placeProp(stop: { x: number; y: number } | null, s: number) {
    const prop = this.prop;
    if (!prop) return;
    prop.node.visible = !!stop;
    if (!stop) return;
    prop.node.position.set(stop.x, stop.y);
    prop.node.scale.set(s);
    this.propTime = 0;
    this.notes = 0;
    prop.spec.animate(prop.moving, 0);
  }
}
