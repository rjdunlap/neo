import { Circle, Container, Graphics, Rectangle } from 'pixi.js';
import { wordKey } from '../../content/words/pt-PT';
import { Critter, CRITTERS, type CritterName } from '../../art/critter';
import { entryId } from '../../content/journal';
import { swatch, wood } from '../../art/palette';
import { prop } from '../../art/props';
import { companion } from '../../creatures/companion';
import { Backdrop } from '../../art/scenery';
import { sfx } from '../../audio/sfx';
import { draggable, type DragHandle } from '../../engine/drag';
import { onTap } from '../../engine/input';
import { ease } from '../../engine/tween';
import type { View } from '../../engine/view';
import { RoundButton } from '../../ui/buttons';
import { symbol } from '../shared';
import type { LineVars } from '../../audio/voice';
import type { LineId } from '../../content/voice-script';
import type { Game, GameContext, GameModule, TouchIntent } from '../types';
import {
  BITE,
  BITE_SIZES,
  busyTouch,
  BOARD_LINE_H,
  BOARD_SNACKS,
  boardBox,
  boardLines,
  countedFood,
  DIET,
  dietLine,
  dietMats,
  dietTap,
  MAT_MARGIN,
  MAT_SCALE,
  MATS,
  matSlot,
  eaterOf,
  eats,
  eatsTap,
  farBarnAt,
  friendsAfter,
  BIG_SCALE,
  FAVORITE,
  FOOD_WORDS,
  FRIEND_HIT,
  FRIEND_SCALE,
  friendFeet,
  friendXs,
  snackXs,
  spotEdges,
  makeRounds,
  nearestFriend,
  PAIR_PILE,
  pairsBell,
  rowsFor,
  pairsDrop,
  PET_TREAT,
  PET_TURN_WAIT,
  petTurn,
  ROW_STEP,
  SCENE_SPECS,
  sceneFor,
  SOUND_WORDS,
  planFor,
  shouldNudge,
  snackTouch,
  soundDrop,
  soundHelp,
  VOICE,
  type Food,
  type Scene,
  type SnackPlan,
  type SnackRound,
} from './logic';
import { foodArt } from './common';
import {
  boardFrame,
  boardLineArt,
  drawDecor,
  drawMat,
  drawMatOutlines,
  drawSpot,
  drawTick,
  foodBubbleArt,
  matFoods,
  signArt,
  soundBubbleArt,
} from './art';

/** Seconds the bell rings on a right count before the next ask. */
const BELL_BEAT = 0.4;

const ANIMAL_WORDS: Partial<Record<CritterName, string>> = {
  cow: 'cow',
  bunny: 'bunny',
  dog: 'dog',
  cat: 'cat',
  duck: 'duck',
  pig: 'pig',
  bear: 'bear',
  sheep: 'sheep',
  horse: 'horse',
  hen: 'hen',
  mouse: 'mouse',
};

interface Friend {
  name: CritterName;
  node: Critter;
}

interface SnackItem {
  food: Food;
  node: Container;
  drag?: DragHandle;
  eaten: boolean;
  /** Level 8: the pile (row) and place in it, and the animal (by its place in the row) that ate it. */
  slot?: { row: number; col: number };
  by?: number;
}

class AnimalSnack implements Game {
  readonly plan: SnackPlan;
  readonly rounds: SnackRound[];
  readonly friends: Friend[] = [];
  readonly snacks: SnackItem[] = [];
  readonly bell: RoundButton;
  index = -1;
  /** 'munch' and 'float': snacks eaten so far. */
  eatenCount = 0;
  /** Animals she has seen eat their favorite food this round: the discoveries for her journal. */
  private readonly fed = new Set<CritterName>();
  misses = 0;
  hints = 0;
  busy = true;
  finished = false;
  /** The pet's turn after the finale: offered and waiting for a touch, then given a treat or waited out. */
  petTurn: 'none' | 'waiting' | 'treated' | 'passed' = 'none';

  /** Where snack time is today, from the round's seed; `showScene` swaps it (the dev screenshots do). */
  scene: Scene;
  private backdrop: Backdrop | null = null;
  /** The scene's furniture behind the animals: a tree, a fence and vegetable rows, or the moon and stars. */
  private readonly decor = new Container();
  private readonly stars = new Graphics();
  private nextFall = 3;
  /** The feeding spot the snacks sit in: blanket, trough, tub or bowl. */
  private readonly spot = new Graphics();
  private readonly bubble = new Container();
  /** Lap's level 1: a layer over the whole screen, under the animals, so a touch anywhere feeds the nearest. */
  private readonly meadow = new Container();
  private readonly glow = new Graphics();
  private view: View;
  private wrongs = 0;
  private glowing: Container | null = null;
  private clock = 0;
  private idle = 0;
  private nudgeIndex = 0;
  /** Level 7: the eaters found this question, each marked with a green tick above it. */
  found: CritterName[] = [];
  private readonly ticks = new Graphics();
  /** Level 11: the three mats (plants, both, meat), the outlines that make the middle one the overlap, and their art. */
  readonly mats: Container[] = [];
  private readonly matDraw = new Graphics();
  private readonly matArt: Container[][] = [];
  /** Level 11: the animal waiting to be sorted (also the only one in `friends`), and the animals already on a mat. */
  waiting: Friend | null = null;
  private walking = false;
  readonly sorted: { name: CritterName; node: Critter; mat: number; slot: number; moving: boolean }[] = [];
  /** Level 11: how many animals of the round have been sorted. */
  private queue = 0;

  constructor(private readonly ctx: GameContext) {
    this.view = ctx.view;
    this.plan = planFor(ctx.level);
    this.rounds = makeRounds(this.plan, ctx.rng);
    // After the rounds, so the scene never changes which animals a seed deals.
    this.scene = sceneFor(ctx.rng);
    this.glow.eventMode = 'none';
    this.ticks.eventMode = 'none';
    this.decor.eventMode = 'none';
    this.spot.eventMode = 'none';
    this.meadow.eventMode = this.plan.oneBig ? 'static' : 'none';
    if (this.plan.oneBig) onTap(this.meadow, (e) => this.anywhere(e), { cooldown: 350 });
    // In a sound question the bubble is a speaker: tapping it plays the clue again (free, never a hint).
    onTap(
      this.bubble,
      () => {
        if (!this.busy && this.round?.by === 'sound') this.playClue();
      },
      { cooldown: 400 },
    );
    this.bubble.hitArea = new Rectangle(-80, -60, 160, 120);
    this.bubble.eventMode = 'none';
    this.bell = new RoundButton(symbol('bell', 0, 34), swatch.yellow, 56, () => void this.ring());
    this.bell.visible = this.plan.mode === 'count' || this.plan.mode === 'pairs';
    ctx.stage.addChild(this.meadow, this.decor, this.spot, this.bubble, this.glow, this.ticks, this.bell);
    if (this.plan.mode === 'diet') this.makeMats();
    this.showScene(this.scene);
  }

  /** Rebuild the sky, hills, furniture and feeding spot for a scene. Animals and snacks stay where they are. */
  showScene(scene: Scene) {
    this.scene = scene;
    const old = this.backdrop;
    this.backdrop = new Backdrop(SCENE_SPECS[scene].backdrop, this.view);
    this.ctx.stage.addChildAt(this.backdrop, 0);
    if (old) {
      this.ctx.stage.removeChild(old);
      old.destroy({ children: true });
    }
    this.nextFall = this.clock + 3;
    this.resize(this.view);
  }

  /** The last ask of a who or count round: nothing follows it but the closing line. */
  private get last() {
    return this.index + 1 >= this.rounds.length;
  }

  get round() {
    return this.rounds[Math.min(this.index, this.rounds.length - 1)];
  }

  start() {
    void this.next();
  }

  resize(v: View) {
    this.view = v;
    this.backdrop?.resize(v);
    this.drawDecor(v);
    this.drawSpot(v);
    this.meadow.hitArea = new Rectangle(0, 0, v.w, v.h);
    const xs = friendXs(this.friends.length, v.w);
    const scale = this.plan.oneBig && this.friends.length === 1 ? BIG_SCALE : FRIEND_SCALE;
    this.friends.forEach((f, i) => {
      f.node.position.set(xs[i], friendFeet(v.h, this.rows));
      f.node.scale.set(scale);
    });
    const loose = this.snacks.filter((s) => !s.eaten);
    const fx = snackXs(loose.length, v.w);
    // Level 8's two piles keep their places, so a snack sent back returns to its own pile.
    const px = snackXs(PAIR_PILE, v.w);
    loose.forEach((s, i) => {
      if (s.drag?.dragging) return;
      const [x, y] = s.slot ? [px[s.slot.col], v.h - 85 - (1 - s.slot.row) * ROW_STEP] : [fx[i], v.h - 85];
      s.node.position.set(x, y);
      if (s.drag) s.drag.home = { x, y };
    });
    this.bubble.position.set(v.w / 2, 120);
    this.bell.position.set(v.w - 80, 110);
    this.drawTicks();
    if (this.plan.mode === 'diet') this.layoutMats(v);
  }

  /**
   * Level 11's three mats, left to right: plants (a tuft of grass), both (grass and fish side by side) and meat (a fish).
   * The whole mat, and a margin that never reaches a neighbor, is its tap area.
   */
  private makeMats() {
    this.matDraw.eventMode = 'none';
    this.ctx.stage.addChildAt(this.matDraw, this.ctx.stage.getChildIndex(this.spot) + 1);
    MATS.forEach((kind, i) => {
      const mat = new Container();
      mat.addChild(new Graphics());
      const art = matFoods(kind).map((food) => {
        const a = foodArt(food);
        a.scale.set(0.8);
        a.alpha = 0.9;
        a.eventMode = 'none';
        mat.addChild(a);
        return a;
      });
      this.matArt.push(art);
      onTap(mat, () => void this.tapMat(i), { cooldown: 350 });
      this.mats.push(mat);
      this.ctx.stage.addChildAt(mat, this.ctx.stage.getChildIndex(this.matDraw) + 1);
    });
  }

  /** Level 11: place and draw the mats, the waiting animal above the middle one, and each sorted animal on its mat. */
  private layoutMats(v: View) {
    const boxes = dietMats(v.w, v.h);
    const b = boxes[1];
    drawMatOutlines(this.matDraw, boxes);
    boxes.forEach((box, i) => {
      const mat = this.mats[i];
      mat.position.set(box.x + box.w / 2, box.y + box.h / 2);
      mat.hitArea = new Rectangle(
        -box.w / 2 - MAT_MARGIN,
        -box.h / 2 - MAT_MARGIN,
        box.w + 2 * MAT_MARGIN,
        box.h + 2 * MAT_MARGIN,
      );
      drawMat(mat.children[0] as Graphics, MATS[i], box.w, box.h);
      const art = this.matArt[i];
      art.forEach((a, k) => a.position.set(art.length === 1 ? 0 : (k === 0 ? -1 : 1) * box.w * 0.22, 0));
    });
    if (this.waiting && !this.walking) {
      this.waiting.node.position.set(b.x + b.w / 2, friendFeet(v.h));
      this.waiting.node.scale.set(FRIEND_SCALE);
    }
    for (const s of this.sorted) {
      if (s.moving) continue;
      const at = matSlot(boxes[s.mat], s.slot);
      s.node.position.set(at.x, at.y);
      s.node.scale.set(MAT_SCALE);
    }
  }

  /** Level 7: a green tick over each eater already found, so the ones found stay marked. */
  private drawTicks() {
    const g = this.ticks.clear();
    for (const f of this.friends) {
      if (!this.found.includes(f.name)) continue;
      drawTick(g, f.node.x, f.node.y - 340 * f.node.scale.y);
    }
  }

  /** The snacks' place at the bottom: a picnic blanket in the meadow, a trough in the orchard, a tin tub in the garden, a big bowl at dusk. */
  private drawSpot(v: View) {
    const g = this.spot.clear();
    // Level 11's mats take the feeding spot's place.
    if (this.plan.mode === 'diet') return;
    const { left, right } = spotEdges(v.w);
    // Level 8's two piles: the spot grows upward by a row; its bottom stays put.
    drawSpot(g, SCENE_SPECS[this.scene].spot, left, right, v.h, this.rows === 2 ? ROW_STEP : 0);
  }

  /** The scene's furniture, behind the animals and out of their way: nothing here takes a touch. The far barn stands on every scene's horizon that has room for it. */
  private drawDecor(v: View) {
    for (const c of this.decor.removeChildren()) {
      this.ctx.tw.kill(c);
      if (c !== this.stars) c.destroy({ children: true });
    }
    this.stars.clear();
    const g = new Graphics();
    // The Barnyard's far barn on the horizon, behind the fence and clear of every friend's tap circle.
    drawDecor(g, this.stars, this.scene, v.w, v.h, farBarnAt(this.scene, v.w, v.h, this.plan.animals));
    this.decor.addChild(g, this.stars);
  }

  /** The orchard drops one apple from the tree now and then, a picture of where apples come from; it is never a snack. */
  private dropApple(v: View) {
    const apple = prop('apple', 'red');
    apple.eventMode = 'none';
    apple.position.set(150, v.h * 0.5 - 100);
    apple.scale.set(0.7);
    this.decor.addChild(apple);
    void this.ctx.tw
      .to(apple, { y: v.h * 0.5 + 44, rotation: 0.6 }, { duration: 0.7, ease: ease.inQuad })
      .then(() => this.ctx.tw.to(apple, { alpha: 0 }, { duration: 1.2, delay: 1.5 }))
      .then(() => {
        if (!apple.destroyed) apple.destroy({ children: true });
      });
  }

  update(dt: number) {
    this.clock += dt;
    this.backdrop?.update(dt);
    if (this.scene === 'dusk') this.stars.alpha = 0.75 + 0.25 * Math.sin(this.clock * 2.2);
    if (this.scene === 'orchard' && this.clock >= this.nextFall) {
      this.nextFall = this.clock + 9;
      this.dropApple(this.view);
    }
    if (!this.busy && !this.finished) this.idle += dt;
    if (shouldNudge(this.plan.mode, this.idle, this.busy, this.finished) && this.friends.length) {
      this.idle = 0;
      const friend = this.friends[this.nudgeIndex++ % this.friends.length];
      friend.node.poke();
      const snack = this.snacks.find((s) => !s.eaten && s.food === FAVORITE[friend.name]);
      const p = snack?.node ?? this.mouth(friend);
      this.ctx.particles.burst(p.x, p.y, {
        colors: [swatch.yellow.fill, swatch.white.fill],
        count: 5,
        speed: [20, 50],
        gravity: 0,
        size: [0.2, 0.3],
      });
    }
    const g = this.glow.clear();
    if (this.glowing && !this.busy) {
      // Bounds are in screen space; the glow draws in the stage's, which is scaled on a phone.
      const wb = this.glowing.getBounds();
      const tl = this.glow.parent!.toLocal({ x: wb.x, y: wb.y });
      const br = this.glow.parent!.toLocal({ x: wb.x + wb.width, y: wb.y + wb.height });
      const b = { x: tl.x, y: tl.y, width: br.x - tl.x, height: br.y - tl.y };
      g.roundRect(b.x - 12, b.y - 12, b.width + 24, b.height + 24, 30).stroke({
        width: 6 + 2 * Math.sin(this.clock * 5),
        color: swatch.yellow.fill,
      });
    }
  }

  /** The ghost finger: tap the animals or snacks, carry a snack to the animal that eats it, count out the number asked for and ring the bell. */
  /** Guided first play points at the bot's next move: `autotouch` here only reads the board. */
  showMove(): TouchIntent | null {
    return this.autotouch();
  }

  autotouch(): TouchIntent | null {
    if (this.busy || this.finished || this.index < 0) return null;
    const move = snackTouch(this.plan, {
      friends: this.friends.map((f) => f.name),
      snacks: this.snacks.map((s) => ({ food: s.food, eaten: s.eaten })),
      ask: this.round.ask,
      n: this.round.n,
      eatenCount: this.eatenCount,
      food: this.round.food,
      found: this.found,
      wants: this.round.wants,
      given: this.given(),
      waiting: this.waiting?.name,
    });
    if (!move) return null;
    if (move === 'bell') return { tap: { on: this.bell } };
    if ('mat' in move) return { tap: { on: this.mats[move.mat] } };
    // An animal's body is the middle of its tap area, and a snack dropped there lands within reach of its mouth.
    if ('friend' in move) return { tap: { on: this.friends[move.friend].node, y: -125 } };
    if ('snack' in move) return { tap: { on: this.snacks[move.snack].node } };
    return { drag: { on: this.snacks[move.give].node }, to: { on: this.friends[move.to].node, y: -200 } };
  }

  destroy() {
    for (const s of this.snacks) s.drag?.destroy();
  }

  private mouth(f: Friend) {
    return { x: f.node.x, y: f.node.y - 150 * f.node.scale.y };
  }

  private setFriends(names: CritterName[]) {
    for (const f of this.friends.splice(0)) {
      this.ctx.untrack(f.node);
      f.node.destroy({ children: true });
    }
    for (const name of names) this.friends.push(this.makeFriend(name));
    // Animals made after the shell's resize (every round) would otherwise wait at the corner for a snack tray to place them.
    this.resize(this.view);
  }

  private makeFriend(name: CritterName): Friend {
    const node = new Critter(CRITTERS[name]);
    node.scale.set(FRIEND_SCALE);
    node.hitArea = new Circle(0, FRIEND_HIT.y, FRIEND_HIT.r);
    const f: Friend = { name, node };
    if (this.plan.oneBig) onTap(node, (e) => this.anywhere(e), { cooldown: 350 });
    else
      onTap(
        node,
        (e) => {
          this.idle = 0;
          const p = this.ctx.stage.toLocal(e.global);
          const i = nearestFriend(
            this.friends.map((friend) => ({
              x: friend.node.x,
              y: friend.node.y - 125 * friend.node.scale.y,
            })),
            p.x,
            p.y,
          );
          if (i >= 0) void this.tapFriend(this.friends[i]);
        },
        { cooldown: 350 },
      );
    this.ctx.track(node);
    this.ctx.stage.addChildAt(node, this.ctx.stage.getChildIndex(this.spot));
    return f;
  }

  /** Lap's level 1: a touch anywhere goes to the nearest animal on the meadow, however far away. */
  private anywhere(e: { global: { x: number; y: number } }) {
    if (this.finished || !this.friends.length) return;
    this.idle = 0;
    const p = this.ctx.stage.toLocal(e.global);
    const i = nearestFriend(
      this.friends.map((f) => ({ x: f.node.x, y: f.node.y + FRIEND_HIT.y * f.node.scale.y })),
      p.x,
      p.y,
      Infinity,
    );
    if (i >= 0) void this.tapFriend(this.friends[i]);
  }

  /** The next friend walks in from the right edge with its call, and the big animal eases down to make room. */
  private async walkIn(name: CritterName) {
    const v = this.view;
    const f = this.makeFriend(name);
    f.node.position.set(v.w + 160, friendFeet(v.h));
    this.friends.push(f);
    const xs = friendXs(this.friends.length, v.w);
    await Promise.all(
      this.friends.map((g, i) => {
        this.ctx.tw.kill(g.node);
        this.ctx.tw.kill(g.node.scale);
        return Promise.all([
          this.ctx.tw.to(g.node, { x: xs[i] }, { duration: 0.9, ease: ease.inOutSine }),
          this.ctx.tw.to(g.node.scale, { x: FRIEND_SCALE, y: FRIEND_SCALE }, { duration: 0.9 }),
        ]);
      }),
    );
    // A turn of the phone during the walk would leave the tweens' old-width places; settle on the current view.
    this.resize(this.view);
    const voice = VOICE[name];
    if (voice) sfx.animal(voice);
    f.node.cheer();
  }

  /** Snacks at the feeding spot: tappable on the float and count levels, draggable for matching. */
  private setSnacks(foods: Food[], slots?: { row: number; col: number }[]) {
    for (const s of this.snacks.splice(0)) {
      s.drag?.destroy();
      s.node.destroy({ children: true });
    }
    foods.forEach((food, i) => {
      const node = foodArt(food);
      node.scale.set(1.2);
      node.hitArea = new Circle(0, 0, 55);
      const item: SnackItem = { food, node, eaten: false, slot: slots?.[i] };
      if (this.plan.mode === 'match' || this.plan.mode === 'sound' || this.plan.mode === 'pairs')
        item.drag = draggable(node, this.ctx.tw, {
          onPick: () => sfx.tick(),
          onDrop: (x, y) => this.drop(item, x, y),
        });
      else onTap(node, () => void this.tapSnack(item), { cooldown: 300 });
      this.snacks.push(item);
      this.ctx.stage.addChild(node);
    });
    this.resize(this.view);
  }

  private async next() {
    this.busy = true;
    this.index++;
    this.idle = 0;
    this.wrongs = 0;
    this.glowing = null;
    this.found = [];
    this.drawTicks();
    const mode = this.plan.mode;
    if (mode === 'diet') {
      if (this.index > 0) return void this.finale();
      this.setFriends([]);
      this.queue = 0;
      await this.ctx.say('snack.dietintro', { meat: 'fish and bugs' });
      return this.walkUp();
    }
    if (mode === 'munch' || mode === 'float' || mode === 'match') {
      if (this.index > 0) return void this.finale();
      this.setFriends(this.plan.oneBig ? this.round.animals.slice(0, 1) : this.round.animals);
      if (mode !== 'munch') this.refill();
      this.busy = false;
      return this.ctx.instruct(
        this.plan.oneBig
          ? 'snack.big'
          : mode === 'munch'
            ? 'snack.munch'
            : mode === 'float'
              ? 'snack.float'
              : 'snack.match',
      );
    }
    if (this.index >= this.rounds.length) return void this.finale();
    const r = this.round;
    this.setFriends(r.animals);
    if (mode === 'pairs') {
      // One pile of each animal's own food, a row each, in the order the animals stand; the food is never named.
      const foods = r.animals.flatMap((a) => Array<Food>(PAIR_PILE).fill(FAVORITE[a]!));
      this.setSnacks(
        foods,
        foods.map((_, i) => ({ row: Math.floor(i / PAIR_PILE), col: i % PAIR_PILE })),
      );
      if (this.plan.board) {
        this.showBoard();
        this.busy = false;
        return this.ctx.instruct('snack.longmenu');
      }
      this.showSign(r.animals, r.wants!);
      this.busy = false;
      return this.ctx.instruct('snack.pairs', {
        animal: ANIMAL_WORDS[r.animals[0]]!,
        n: r.wants![0],
        other: ANIMAL_WORDS[r.animals[1]]!,
        m: r.wants![1],
      });
    }
    if (mode === 'eats') {
      this.setSnacks([]);
      this.showBubble(r.food!);
      this.busy = false;
      return this.ctx.instruct('snack.eats', { food: FOOD_WORDS[r.food!] });
    }
    const food = FAVORITE[r.ask!]!;
    if (this.plan.board) {
      // Level 9: ten of the animal's food on the two-row blanket; the number is only on the board and its speaker.
      this.setSnacks(
        Array<Food>(BOARD_SNACKS).fill(food),
        Array.from({ length: BOARD_SNACKS }, (_, i) => ({
          row: Math.floor(i / PAIR_PILE),
          col: i % PAIR_PILE,
        })),
      );
      this.showBoard();
      this.busy = false;
      return this.ctx.instruct('snack.board');
    }
    if (mode === 'count') this.setSnacks(Array<Food>(5).fill(food));
    else if (mode === 'sound') this.refill();
    else this.setSnacks([]);
    this.showBubble(food, mode === 'count' ? r.n : undefined, r.by === 'sound');
    this.busy = false;
    if (r.by === 'sound') {
      const done = this.ctx.instruct(mode === 'sound' ? 'snack.givesound' : 'snack.whosound', {
        sound: SOUND_WORDS[r.ask!]!,
      });
      this.playClue();
      return done;
    }
    if (mode === 'who') return this.ctx.instruct('snack.who', { food: FOOD_WORDS[food] });
    return this.ctx.instruct('snack.count', {
      animal: ANIMAL_WORDS[r.ask!]!,
      n: r.n!,
      food: countedFood(food, r.n!),
    });
  }

  /** One snack for each animal, shuffled, for floating, matching and level 6's sound questions. */
  private refill() {
    this.setSnacks(this.ctx.rng.shuffle(this.friends.map((f) => FAVORITE[f.name]!)));
  }

  private playClue() {
    const voice = VOICE[this.round.ask!];
    if (voice) sfx.animal(voice);
  }

  /** Level 8's picture sign: each animal with a row of dots for how many it wants, in the order they stand. */
  private showSign(animals: CritterName[], wants: number[]) {
    this.bubble.removeChildren().forEach((c) => c.destroy({ children: true }));
    this.bubble.eventMode = 'none';
    this.bubble.addChild(...signArt(animals, wants));
  }

  /**
   * Levels 9–10's menu board: a chalkboard with a line per animal, each the animal's picture, a printed numeral and the
   * printed food word (and the food's picture at level 9). Each whole line is a speaker: a tap reads it aloud, free,
   * never a miss or a hint. It stays clear of the bell at the top right.
   */
  private showBoard() {
    this.bubble.removeChildren().forEach((c) => c.destroy({ children: true }));
    this.bubble.eventMode = 'passive';
    const lines = boardLines(this.round);
    const width = Math.min(520, this.view.w - 300);
    const lineH = BOARD_LINE_H;
    const { top, height } = boardBox(lines.length);
    this.bubble.addChild(boardFrame(width, top, height));
    lines.forEach((line, i) => {
      const row = new Container();
      row.position.set(0, top + 12 + lineH * (i + 0.5));
      row.hitArea = new Rectangle(-width / 2, -lineH / 2, width, lineH);
      row.addChild(...boardLineArt(line, width, this.plan.board === 'picture'));
      onTap(row, () => this.readLine(i), { cooldown: 400 });
      this.bubble.addChild(row);
    });
  }

  /** Read one menu line aloud: the same animal, numeral and word the board prints. Free help, never counted. */
  readLine(i: number) {
    if (this.finished) return;
    const line = boardLines(this.round)[i];
    if (!line) return;
    void this.ctx.say('snack.boardline', {
      animal: ANIMAL_WORDS[line.animal]!,
      n: line.numeral,
      word: line.word,
    });
  }

  /** Rows of snacks at the feeding spot: two at levels 8–10, one row everywhere else. */
  private get rows() {
    return rowsFor(this.plan);
  }

  /** Level 8: how many of its food each animal in the row has eaten. */
  private given() {
    return this.friends.map((_, i) => this.snacks.filter((s) => s.eaten && s.by === i).length);
  }

  /** Level 8's help: the animal (or the first of them) whose count is not yet right. */
  private glowOff() {
    const wants = this.round.wants!;
    const given = this.given();
    const off = wants.findIndex((w, i) => given[i] !== w);
    return off < 0 ? this.bell : this.friends[off].node;
  }

  private showBubble(food: Food, n?: number, sound = false) {
    this.bubble.removeChildren().forEach((c) => c.destroy({ children: true }));
    this.bubble.eventMode = sound ? 'static' : 'none';
    this.bubble.addChild(...(sound ? soundBubbleArt() : foodBubbleArt(food, n)));
  }

  /** An animal eats `food` in three bites; only its own favorite files a journal discovery. */
  private async eat(f: Friend, node: Container, food: Food = FAVORITE[f.name]!) {
    if (food === FAVORITE[f.name]) this.fed.add(f.name);
    const m = this.mouth(f);
    this.ctx.tw.kill(node);
    await this.ctx.tw.to(node, { x: m.x, y: m.y }, { duration: 0.35, ease: ease.inOutSine });
    const start = node.scale.x;
    const kind = BITE[food];
    for (const left of BITE_SIZES) {
      sfx.bite(kind);
      this.ctx.particles.burst(m.x, m.y, {
        colors: [wood.fill, swatch.yellow.light],
        count: 3,
        speed: [40, 110],
        gravity: 500,
        size: [0.15, 0.3],
      });
      f.node.poke();
      await this.ctx.tw.to(node.scale, { x: start * left, y: start * left }, { duration: 0.1 });
    }
    node.visible = false;
    const voice = VOICE[f.name];
    if (voice) sfx.animal(voice);
    f.node.cheer();
    this.ctx.particles.burst(m.x, m.y, {
      colors: [wood.fill, swatch.yellow.light],
      count: 6,
      speed: [80, 180],
      gravity: 500,
      size: [0.25, 0.4],
    });
  }

  private async tapFriend(f: Friend) {
    if (busyTouch(this.busy, this.finished, { friend: true })) {
      f.node.poke();
      sfx.tick();
      return;
    }
    if (this.busy || this.finished) return;
    const mode = this.plan.mode;
    if (mode === 'munch') {
      this.busy = true;
      const node = foodArt(FAVORITE[f.name]!);
      const m = this.mouth(f);
      node.position.set(m.x, m.y - 80);
      node.eventMode = 'none';
      this.ctx.stage.addChild(node);
      await this.eat(f, node);
      node.destroy({ children: true });
      void this.ctx.say('snack.yum', { animal: ANIMAL_WORDS[f.name]!, food: FOOD_WORDS[FAVORITE[f.name]!] });
      // WL2: she chose the animal, so the animal's word (never the food's too).
      this.ctx.sayWord(wordKey('animal', f.name));
      this.eatenCount++;
      if (this.eatenCount >= this.plan.rounds) return void this.finale();
      const want = friendsAfter(this.eatenCount, this.round.animals.length);
      if (this.plan.oneBig && want > this.friends.length)
        await this.walkIn(this.round.animals[this.friends.length]);
      this.busy = false;
      return;
    }
    if (mode === 'eats') return this.tapEats(f);
    // Level 11: the waiting animal asks again, free.
    if (mode === 'diet') return void this.askDiet();
    if (mode !== 'who') {
      f.node.poke();
      const voice = VOICE[f.name];
      if (voice) sfx.animal(voice);
      return;
    }
    const want = this.round.ask!;
    if (f.name === want) {
      this.busy = true;
      this.glowing = null;
      const node = foodArt(FAVORITE[want]!);
      node.position.set(this.bubble.x, this.bubble.y);
      node.eventMode = 'none';
      this.ctx.stage.addChild(node);
      this.bubble.removeChildren().forEach((c) => c.destroy({ children: true }));
      await this.eat(f, node);
      node.destroy({ children: true });
      // The next ask follows the eating, not the line (U7 R4), and cuts it; only the last yum, with nothing to ask
      // after it, is heard out before the closing line.
      const yum = this.ctx.say('snack.yum', {
        animal: ANIMAL_WORDS[f.name]!,
        food: FOOD_WORDS[FAVORITE[f.name]!],
      });
      // WL2: the answer was an animal, whether the question was its food or its sound.
      this.ctx.sayWord(wordKey('animal', f.name));
      if (this.last) await yum;
      return void this.next();
    }
    this.miss(f, FAVORITE[want]!, this.round.by === 'sound' ? want : undefined);
  }

  /** A wrong animal shakes its head and says what it eats instead. */
  private miss(f: Friend, food: Food, soundOf?: CritterName) {
    this.misses++;
    this.wrongs++;
    sfx.boing();
    this.shake(f);
    if (soundOf) {
      // A wrong animal answers in its own voice, so the mistake is also a second listen.
      const voice = VOICE[f.name];
      if (voice) sfx.animal(voice);
      void this.ctx.say('snack.notme', { animal: ANIMAL_WORDS[f.name]!, sound: SOUND_WORDS[soundOf]! });
    } else
      void this.ctx.say('snack.nothanks', {
        animal: ANIMAL_WORDS[f.name]!,
        mine: FOOD_WORDS[FAVORITE[f.name]!],
        food: FOOD_WORDS[food],
      });
    if (this.wrongs >= 2 && !this.glowing) {
      this.hints++;
      this.glowing =
        this.friends.find(
          (x) =>
            x.name ===
            eaterOf(
              food,
              this.friends.map((x) => x.name),
            ),
        )?.node ?? null;
    }
  }

  /**
   * Level 7, Who eats it too?: each eater found eats a piece of the food and keeps a tick; one already found just says
   * hello; the one that never eats it shakes its head and says what it eats (a miss). The second miss glows an eater
   * still to find (a hint).
   */
  private async tapEats(f: Friend) {
    const food = this.round.food!;
    const result = eatsTap(food, f.name, this.found);
    if (result === 'again') {
      f.node.poke();
      const voice = VOICE[f.name];
      if (voice) sfx.animal(voice);
      return;
    }
    if (result === 'wrong') {
      this.misses++;
      this.wrongs++;
      sfx.boing();
      this.shake(f);
      void this.ctx.say('snack.nothanks', {
        animal: ANIMAL_WORDS[f.name]!,
        mine: FOOD_WORDS[FAVORITE[f.name]!],
        food: FOOD_WORDS[food],
      });
      if (this.wrongs >= 2 && !this.glowing) {
        this.hints++;
        this.glowing =
          this.friends.find((x) => eats(x.name, food) && !this.found.includes(x.name))?.node ?? null;
      }
      return;
    }
    this.busy = true;
    this.glowing = null;
    this.found.push(f.name);
    const node = foodArt(food);
    node.position.set(this.bubble.x, this.bubble.y);
    node.eventMode = 'none';
    this.ctx.stage.addChild(node);
    await this.eat(f, node, food);
    node.destroy({ children: true });
    this.drawTicks();
    const left = this.round.animals.filter((a) => eats(a, food) && !this.found.includes(a)).length;
    if (left > 0) {
      void this.ctx.say('snack.eatsmore', { animal: ANIMAL_WORDS[f.name]!, food: FOOD_WORDS[food] });
      this.wrongs = 0;
      this.busy = false;
      return;
    }
    const yum = this.ctx.say('snack.eatsboth', { food: FOOD_WORDS[food] });
    if (this.last) await yum;
    return void this.next();
  }

  private shake(f: Friend) {
    f.node.setMood('surprised', 1);
    void this.ctx.tw
      .to(f.node, { rotation: 0.08 }, { duration: 0.1 })
      .then(() => this.ctx.tw.to(f.node, { rotation: -0.08 }, { duration: 0.15 }))
      .then(() => this.ctx.tw.to(f.node, { rotation: 0 }, { duration: 0.1 }));
  }

  /**
   * Level 6, Who says moo?: a snack dropped on an animal. The right animal with its own snack eats it and the next sound
   * follows; any other animal answers in its own voice, and the right animal turns down another's food. The second miss
   * of a question glows the animal that made the sound, the fourth its snack.
   */
  private dropSound(item: SnackItem, f: Friend): boolean {
    const ask = this.round.ask!;
    const verdict = soundDrop(ask, item.food, f.name);
    if (verdict === 'yum') {
      item.eaten = true;
      if (item.drag) item.drag.enabled = false;
      this.busy = true;
      this.glowing = null;
      this.bubble.removeChildren().forEach((c) => c.destroy({ children: true }));
      this.bubble.eventMode = 'none';
      void this.eat(f, item.node).then(async () => {
        // As in level 3: the next sound follows the eating, and only the last yum is heard out before the closing line.
        const yum = this.ctx.say('snack.yum', { animal: ANIMAL_WORDS[f.name]!, food: FOOD_WORDS[item.food] });
        if (this.last) await yum;
        void this.next();
      });
      return true;
    }
    this.misses++;
    this.wrongs++;
    sfx.boing();
    this.shake(f);
    if (verdict === 'wrongAnimal') {
      const voice = VOICE[f.name];
      if (voice) sfx.animal(voice);
      void this.ctx.say('snack.notme', { animal: ANIMAL_WORDS[f.name]!, sound: SOUND_WORDS[ask]! });
    } else
      void this.ctx.say('snack.notmine', {
        animal: ANIMAL_WORDS[f.name]!,
        mine: FOOD_WORDS[FAVORITE[f.name]!],
      });
    const help = soundHelp(this.wrongs);
    if (help) {
      this.hints++;
      this.glowing =
        help === 'animal'
          ? (this.friends.find((x) => x.name === ask)?.node ?? null)
          : (this.snacks.find((s) => !s.eaten && s.food === FAVORITE[ask])?.node ?? null);
    }
    return false;
  }

  private async tapSnack(item: SnackItem) {
    this.idle = 0;
    if (busyTouch(this.busy, this.finished, { snack: { eaten: item.eaten, visible: item.node.visible } }))
      return this.wiggle(item);
    if (this.busy || this.finished || item.eaten) return;
    if (this.plan.mode === 'float') {
      this.busy = true;
      item.eaten = true;
      const f = this.friends.find(
        (x) =>
          x.name ===
          eaterOf(
            item.food,
            this.friends.map((y) => y.name),
          ),
      )!;
      await this.eat(f, item.node);
      void this.ctx.say('snack.yum', { animal: ANIMAL_WORDS[f.name]!, food: FOOD_WORDS[item.food] });
      // WL2: she chose the snack, so the snack's word.
      this.ctx.sayWord(wordKey('food', item.food));
      this.eatenCount++;
      this.busy = false;
      if (this.eatenCount >= this.plan.rounds) return void this.finale();
      if (this.snacks.every((s) => s.eaten)) this.refill();
      return;
    }
    if (this.plan.mode === 'count') {
      this.busy = true;
      item.eaten = true;
      const f = this.friends.find((x) => x.name === this.round.ask)!;
      await this.eat(f, item.node);
      void this.ctx.say('count', { n: this.snacks.filter((s) => s.eaten).length });
      this.busy = false;
    }
  }

  /** A snack touched while busy wiggles its drawing, never the node, which eat() reads its starting size from. */
  private wiggle(item: SnackItem) {
    const art = item.node.children[0];
    if (!art || art.destroyed) return;
    sfx.tick();
    this.ctx.tw.kill(art);
    art.rotation = 0;
    void this.ctx.tw
      .to(art, { rotation: 0.18 }, { duration: 0.05 })
      .then(() => this.ctx.tw.to(art, { rotation: -0.18 }, { duration: 0.1 }))
      .then(() => this.ctx.tw.to(art, { rotation: 0 }, { duration: 0.05 }));
  }

  private drop(item: SnackItem, x: number, y: number): boolean {
    if (this.busy || this.finished) return false;
    // The animal nearest the drop, if it's close enough to mean it.
    const near = this.friends
      .map((f) => ({ f, d: Math.hypot(f.node.x - x, f.node.y - 120 - y) }))
      .sort((a, b) => a.d - b.d)[0];
    if (!near || near.d > 200) return false;
    if (this.plan.mode === 'sound') return this.dropSound(item, near.f);
    if (this.plan.mode === 'pairs') return this.dropPairs(item, near.f);
    if (
      near.f.name !==
      eaterOf(
        item.food,
        this.friends.map((f) => f.name),
      )
    ) {
      this.miss(near.f, item.food);
      return false;
    }
    item.eaten = true;
    if (item.drag) item.drag.enabled = false;
    this.glowing = null;
    this.wrongs = 0;
    void this.eat(near.f, item.node).then(() => {
      void this.ctx.say('snack.yum', { animal: ANIMAL_WORDS[near.f.name]!, food: FOOD_WORDS[item.food] });
      // WL2: she delivered the snack, so the snack's word; only level 4's matching, not the later modes that share this drop.
      if (this.plan.mode === 'match') this.ctx.sayWord(wordKey('food', item.food));
      if (this.snacks.every((s) => s.eaten)) void this.next();
    });
    return true;
  }

  /**
   * Level 8, Their own snacks: an animal eats any number of its own food and the count is said; another animal's food
   * is a no thank you and slides home (a miss). The second miss glows the animal whose count is not yet right.
   */
  private dropPairs(item: SnackItem, f: Friend): boolean {
    if (pairsDrop(item.food, f.name) === 'yum') {
      item.eaten = true;
      item.by = this.friends.indexOf(f);
      if (item.drag) item.drag.enabled = false;
      this.busy = true;
      void this.eat(f, item.node).then(() => {
        if (this.finished) return;
        void this.ctx.say('count', { n: this.given()[item.by!] });
        // A glow already showing moves on to the animal still off, or to the bell once both are right.
        if (this.glowing) this.glowing = this.glowOff();
        this.busy = false;
      });
      return true;
    }
    this.misses++;
    this.wrongs++;
    sfx.boing();
    this.shake(f);
    void this.ctx.say('snack.notmine', {
      animal: ANIMAL_WORDS[f.name]!,
      mine: FOOD_WORDS[FAVORITE[f.name]!],
    });
    if (this.wrongs >= 2 && !this.glowing) {
      this.hints++;
      this.glowing = this.glowOff();
    }
    return false;
  }

  /** Level 8's bell: both counts right moves on; otherwise extras come back and the first animal that is off says so. */
  private async ringPairs() {
    const r = this.round;
    const verdict = pairsBell(r.wants!, this.given());
    this.busy = true;
    if (verdict.ok) {
      this.glowing = null;
      sfx.bell(7, 0.3);
      for (const f of this.friends) f.node.cheer();
      const full = this.ctx.say('snack.pairsfull');
      await (this.last ? full : this.ctx.tw.wait(BELL_BEAT));
      return void this.next();
    }
    this.misses++;
    this.wrongs++;
    sfx.boing();
    // Extras are named by the first animal that sent some back; otherwise the first animal that is off.
    const sender = verdict.extras.findIndex((n) => n > 0);
    verdict.extras.forEach((extra, i) => {
      if (!extra) return;
      for (const s of this.snacks.filter((x) => x.eaten && x.by === i).slice(-extra)) {
        s.eaten = false;
        s.by = undefined;
        s.node.visible = true;
        s.node.scale.set(1.2);
        if (s.drag) s.drag.enabled = true;
      }
    });
    if (sender >= 0) this.resize(this.view);
    const who = sender >= 0 ? sender : verdict.off;
    await this.ctx.say(sender >= 0 ? 'snack.pairsextra' : 'snack.pairsoff', {
      animal: ANIMAL_WORDS[this.friends[who].name]!,
      have: sender >= 0 ? r.wants![who] + verdict.extras[who] : verdict.have,
      n: r.wants![who],
    });
    if (this.wrongs >= 2 && !this.glowing) {
      this.hints++;
      this.glowing = this.glowOff();
    }
    this.busy = false;
  }

  /** Level 11: the next animal of the sort walks up from the right with its call and asks what it eats. */
  private async walkUp() {
    const name = this.round.animals[this.queue];
    this.wrongs = 0;
    this.glowing = null;
    const v = this.view;
    const f = this.makeFriend(name);
    this.friends.length = 0;
    this.friends.push(f);
    this.waiting = f;
    this.walking = true;
    const mid = dietMats(v.w, v.h)[1];
    f.node.position.set(v.w + 160, friendFeet(v.h));
    await this.ctx.tw.to(f.node, { x: mid.x + mid.w / 2 }, { duration: 0.9, ease: ease.inOutSine });
    this.walking = false;
    // A turn of the phone during the walk would leave the old width's place.
    this.resize(this.view);
    const voice = VOICE[name];
    if (voice) sfx.animal(voice);
    this.busy = false;
    return this.askDiet();
  }

  private askDiet() {
    if (!this.waiting) return Promise.resolve();
    return this.ctx.instruct('snack.diet', { animal: ANIMAL_WORDS[this.waiting.name]! });
  }

  /**
   * Level 11, Plants, meat or both?: a tap on a mat. The right mat: the animal hops on and shrinks to fit, nibbles once,
   * and the pet says its kind and two true foods. A wrong mat shakes its head and says one true food with a question (a
   * miss); the second miss on the same animal glows its mat (a hint), and later misses only repeat the reply.
   */
  async tapMat(i: number) {
    if (this.busy || this.finished || !this.waiting) return;
    this.idle = 0;
    const f = this.waiting;
    const line = dietLine(f.name, MATS[i]);
    const vars = { animal: ANIMAL_WORDS[f.name]!, ...line.vars };
    if (dietTap(f.name, MATS[i]) === 'wrong') {
      this.misses++;
      this.wrongs++;
      sfx.boing();
      this.shake(f);
      void this.ctx.say(line.id, vars);
      if (this.wrongs === 2) {
        this.hints++;
        this.glowing = this.mats[MATS.indexOf(DIET[f.name]!.kind)];
      }
      return;
    }
    this.busy = true;
    this.glowing = null;
    this.waiting = null;
    this.friends.length = 0;
    const slot = this.sorted.filter((s) => s.mat === i).length;
    const entry = { name: f.name, node: f.node, mat: i, slot, moving: true };
    this.sorted.push(entry);
    f.node.eventMode = 'none';
    this.ctx.stage.addChild(f.node);
    const to = matSlot(dietMats(this.view.w, this.view.h)[i], slot);
    this.ctx.tw.kill(f.node);
    this.ctx.tw.kill(f.node.scale);
    f.node.rotation = 0;
    await Promise.all([
      this.ctx.tw.to(f.node, { x: to.x, y: to.y }, { duration: 0.45, ease: ease.inOutSine }),
      this.ctx.tw.to(f.node.scale, { x: MAT_SCALE, y: MAT_SCALE }, { duration: 0.45 }),
    ]);
    entry.moving = false;
    this.resize(this.view);
    sfx.bite(BITE[FAVORITE[f.name]!]);
    f.node.poke();
    await this.ctx.say(line.id, vars);
    this.queue++;
    if (this.queue < this.round.animals.length) return this.walkUp();
    // The closing lines carry the count, so they stay on device speech like the other filled-in lines.
    const done = this.round.animals.includes('cat') ? 'snack.dietdone' : 'snack.dietdonenomeat';
    return void this.finale(done, { n: this.round.animals.length });
  }

  /** Count levels: the bell says "that's how many". Too many come back to the basket. */
  private async ring() {
    if (this.busy || this.finished) return;
    if (this.plan.mode === 'pairs') return this.ringPairs();
    if (this.plan.mode !== 'count') return;
    const r = this.round;
    const fed = this.snacks.filter((s) => s.eaten);
    if (fed.length === r.n) {
      this.busy = true;
      this.glowing = null;
      sfx.bell(7, 0.3);
      // The bell rings for a beat, then the next ask: the line never holds it (U7 R4), except before the closing line.
      const full = this.ctx.say('snack.full', { animal: ANIMAL_WORDS[r.ask!]!, n: r.n! });
      await (this.last ? full : this.ctx.tw.wait(BELL_BEAT));
      return void this.next();
    }
    this.busy = true;
    this.misses++;
    this.wrongs++;
    sfx.boing();
    if (fed.length > r.n!) {
      for (const s of fed.slice(r.n)) {
        s.eaten = false;
        s.node.visible = true;
        s.node.scale.set(1.2);
      }
      this.resize(this.view);
      await this.ctx.say('snack.toomany', { n: r.n! });
    } else await this.ctx.say('snack.more', { animal: ANIMAL_WORDS[r.ask!]!, n: r.n!, have: fed.length });
    if (this.wrongs >= 2 && !this.glowing) {
      this.hints++;
      this.glowing = fed.length === r.n ? this.bell : (this.snacks.find((s) => !s.eaten)?.node ?? null);
    }
    this.busy = false;
  }

  private async finale(line: LineId = 'snack.done', vars?: LineVars) {
    if (this.finished) return;
    this.finished = true;
    this.busy = true;
    sfx.tada();
    for (const f of this.friends) f.node.cheer();
    for (const s of this.sorted) s.node.cheer();
    await this.ctx.say(line, vars);
    const turn = {
      saved: companion() !== null,
      canWalkIn: !!this.ctx.teach,
      demo: !!this.ctx.demo,
      couch: !!this.ctx.couch,
    };
    if (petTurn(turn)) await this.petsTurn();
    await this.ctx.tw.wait(0.5);
    this.ctx.finish({
      misses: this.misses,
      hints: this.hints,
      discoveries: [...this.fed].map((a) => entryId('animal-snack', a)),
    });
  }

  /**
   * The pet's turn (dive slice 9): the pet walks in, and one touch anywhere sends it an apple, which it eats and cheers.
   * Never a need: nothing is counted or saved, and if no touch comes the round simply ends.
   */
  private async petsTurn() {
    const { ctx } = this;
    const layer = new Container();
    layer.hitArea = new Rectangle(-4000, -4000, 8000, 8000);
    ctx.stage.addChild(layer);
    // The guide itself is the likeliest thing to touch on its turn; it sits above the stage, so it is heard here too.
    const pet = ctx.pet;
    let onGuide: (() => void) | null = null;
    const touched = new Promise<{ x: number; y: number }>((resolve) => {
      onTap(layer, (e) => resolve(ctx.stage.toLocal(e.global)));
      onGuide = () =>
        resolve(
          ctx.stage.toLocal(
            pet.toGlobal({ x: pet.touch.x + pet.touch.r * 3, y: pet.touch.y - pet.touch.r * 3 }),
          ),
        );
      pet.once('pointerdown', onGuide);
    });
    // The guide is off game scenes, so the pet walks in for its turn as it does for a lesson, and walks off after.
    await ctx.teach?.(true);
    // A touch during the line counts too; the wait for one starts when the line ends.
    const waited = ctx
      .instruct('snack.petturn')
      .then(() => ctx.tw.wait(PET_TURN_WAIT))
      .then(() => null);
    this.petTurn = 'waiting';
    const at = await Promise.race([touched, waited]);
    layer.eventMode = 'none';
    if (onGuide) pet.off('pointerdown', onGuide);
    this.petTurn = at ? 'treated' : 'passed';
    if (at) await this.feedPet(at);
    await ctx.teach?.(false);
  }

  /** The apple pops where she touched, flies to the pet's face and is eaten in three bites. */
  private async feedPet(at: { x: number; y: number }) {
    const { ctx } = this;
    const pet = ctx.pet;
    const treat = foodArt(PET_TREAT);
    treat.eventMode = 'none';
    treat.position.set(at.x, at.y);
    treat.scale.set(0);
    ctx.stage.addChild(treat);
    sfx.pop();
    await ctx.tw.to(treat.scale, { x: 1, y: 1 }, { duration: 0.2, ease: ease.outBack });
    // Beside the guide's face rather than behind it: the stage draws under the guide.
    const face = ctx.stage.toLocal(
      pet.toGlobal({ x: pet.touch.x + pet.touch.r, y: pet.touch.y - pet.touch.r * 0.4 }),
    );
    await ctx.tw.to(treat, { x: face.x, y: face.y }, { duration: 0.5, ease: ease.inOutSine });
    for (const left of BITE_SIZES) {
      sfx.bite(BITE[PET_TREAT]);
      ctx.particles.burst(face.x, face.y, {
        colors: [wood.fill, swatch.yellow.light],
        count: 3,
        speed: [40, 110],
        gravity: 500,
        size: [0.15, 0.3],
      });
      pet.hop(0.25);
      await ctx.tw.to(treat.scale, { x: left, y: left }, { duration: 0.12 });
    }
    treat.destroy({ children: true });
    pet.cheer();
    await ctx.say('snack.petyum');
  }
}

/** The game itself, loaded when a round opens (`lazyCreate` in `index.ts`). */
export const create: GameModule['create'] = (ctx) => new AnimalSnack(ctx);
