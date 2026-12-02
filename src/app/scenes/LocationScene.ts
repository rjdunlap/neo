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
import { drawTrail } from '../../art/trail';
import { drawHorizon } from './horizons';
import { trailLines } from '../../content/trail';
import { bakePaper } from '../../art/paperize';
import { toward } from '../../art/palette';
import { neighbours, type PathStop } from '../../content/paths';
import { pathBoxes, pathFoot, peekScale, shopBox, shopScale } from '../../content/path-layout';
import { GameShop } from '../../art/game-shop';
import { onTap } from '../../engine/input';
import { ease } from '../../engine/tween';
import type { FocusSpot } from '../screen-keys';
import { layoutSpots, type Rect } from '../../content/lands';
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

/** A place's trail and the clearings its games stand in, where they differ from a sandy path through paler ground. */
const TRAIL_LOOK: Partial<Record<LandId, { path: number; clearing: number }>> = {
  'bubble-beach': { path: 0xe2c48f, clearing: 0xf7e3b5 },
  'story-grove': { path: 0x8f7a9e, clearing: 0x6f6a8f },
  'tinker-lab': { path: 0xb7a99a, clearing: 0xcfc4b8 },
};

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
  readonly paths: TrailEnd[] = [];
  private readonly trail = new Graphics();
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
    // Its illustrated picture where one is prepared and loaded (RW14 slice 4), else its code-drawn scenery.
    const picture = pictureSprite(id);
    super(app, id, {
      host,
      scenery: place.scenery,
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
    this.resident = resident;
    const placed = resident as Companion | Resident | null;
    if (placed instanceof Resident) {
      this.wanderer = new Wanderer(new Rng(), () => this.useProp());
      const id = RESIDENTS[placed.species].carriesOn;
      this.prop = { spec: PROPS[id], ...makeProp(id) };
    }
    this.atHome = atHome;
    this.opensAtRoot = !!back;
    if (back) {
      const n = neighbours(id);
      this.paths.push(new TrailEnd(n.left, -1), new TrailEnd(n.right, 1));
    }
    this.shop = back && id === SHOP_PLACE ? new GameShop() : null;
  }

  protected override pathKeepOut(v: View, ground: number): Rect[] {
    if (!this.paths.length) return [];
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
    this.app.walk(sign.dir, () => (to === 'home' ? this.app.go.hub() : this.app.go.land(to)));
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
    if (this.paths.length) {
      // The trail lies on the ground, under the games.
      this.trail.eventMode = 'none';
      this.content.addChildAt(this.trail, this.content.getChildIndex(this.field));
    }
    for (const p of this.paths) {
      onTap(p, () => void this.walkOff(p), { cooldown: 400 });
      // Over the field: its games keep clear of the peeks (`pathKeepOut`), but a resident's touch circle can reach them.
      this.content.addChildAt(p, this.content.getChildIndex(this.field) + 1);
    }
    // Explore opens with this place's postcard next time (RW14 slice 8).
    if (this.opensAtRoot) store.visitPlace(this.id);
    // Her friend is the resident here: one of her, not two.
    if (this.atHome) this.pip.visible = false;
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
    this.drawTrail(v, ground);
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

  /** The trail from the left peek, past every spot on the page, out through the right one. */
  private drawTrail(v: View, ground: number) {
    const layout = this.layout;
    this.trail.clear();
    if (!this.paths.length || !layout) return;
    const s = peekScale(v, ground);
    const spots = layoutSpots(layout);
    const lines = trailLines(spots, layout.box, v, pathFoot(-1, v, ground), pathFoot(1, v, ground));
    const near = this.land.backdrop.hills[this.land.backdrop.hills.length - 1];
    const look = TRAIL_LOOK[this.id] ?? { path: 0xebd3a3, clearing: toward(near, 0xffffff, 0.3) };
    drawTrail(this.trail, lines, spots, layout.box, look, 64 * Math.max(0.75, s));
    bakePaper(this.trail, v);
  }

  update(dt: number) {
    super.update(dt);
    for (const p of this.paths) p.tick(dt);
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
