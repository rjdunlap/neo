import { Circle, Container, Graphics } from 'pixi.js';
import { cream, RAINBOW, swatch, wood } from '../../art/palette';
import { entryId } from '../../content/journal';
import { sfx } from '../../audio/sfx';
import { draggable, type DragHandle } from '../../engine/drag';
import { textBoost, type View } from '../../engine/view';
import { label } from '../../ui/text';
import type { Game, GameContext, GameModule, TouchIntent } from '../types';
import { letterPicture } from '../../art/letter-pictures';
import { WORDS } from '../../learning/words/letter-words';
import { FRAME, FRAME_X, frameStrokesOf, isLower, strokesOf } from '../../learning/tracing/lowercase';
import { SHAPES, type ShapeGlyph } from '../../learning/tracing/shapes';
import { advanceTrace, sampleStroke, traceWaypoints, type Point } from '../../learning/tracing/strokes';
import {
  BIG_LEVEL,
  guidesFor,
  hintCounts,
  inFrame,
  trailLayout,
  MATTER_LEVEL,
  nameLevel,
  signLevel,
  roundTally,
  severalLetters,
  shapeLevel,
  shapePictures,
  type ShapePicture,
  signName,
  trailLevel,
  trailTolerance,
  trailWord,
  type ShortWord,
} from './logic';
import { wordPicture } from '../word-monsters/pictures';
import { Critter } from '../../art/critter';
import { ease } from '../../engine/tween';
import type { Tally } from '../../progress/coach';
import {
  guideDots,
  guideShown,
  hintDue,
  offTrail,
  pickLook,
  showTheWay,
  startArrow,
  tuneStep,
  type Guide,
  type Look,
} from '../../learning/tracing/feedback';

class LetterTrails implements Game {
  readonly word: string;
  private letterIndex = 0;
  /** Letters whose picture she has seen this round (traced to the end): the discoveries for her journal. */
  private readonly traced = new Set<string>();
  private stroke = 0;
  private progress = 0;
  private points: Point[] = [];
  private previous: Point = [0, 0];
  private readonly background = new Graphics();
  private readonly canvas = new Container();
  /** Level 10's four-line frame (top, dashed middle, base, bottom), under the trail. */
  private readonly frame = new Graphics();
  /** Level 15's capital, faint in the corner: shown beside the little letter, never traced or judged. */
  private readonly ghost = new Graphics();
  private readonly outline = new Graphics();
  private readonly ink = new Graphics();
  private readonly beacon = new Graphics();
  private readonly pips = new Graphics();
  private readonly firefly = new Container();
  private readonly heading = label('', 38, swatch.purple.line);
  private readonly handle: DragHandle;
  private picture: Container | null = null;
  private size = 420;
  private busy = false;
  private done = false;
  /** Each letter's misses and hints; a word or a name reports at most one of each per letter (`roundTally`). */
  private readonly perLetter: Tally[];
  private wrong = 0;
  private missedDrag = false;
  private clock = 0;
  private tolerance: number;
  private readonly look: Look;
  /** The fifth of the stroke whose note last sounded; the firefly's note climbs as she reaches each new one. */
  private fifth = 0;
  /** The second wander on a stroke asks the firefly to show the way once she lets go. */
  private showPending = false;
  /** Less help each time (level 9): the guide each try shows, the try she is on, and the hints counted on it. */
  private readonly guides: readonly Guide[];
  private attempt = 0;
  private tryHints = 0;
  /** Level 19: tracing shapes, not letters (no boing, no misses), and what each shape becomes. */
  private readonly shapes: boolean;
  private readonly becomes: ShapePicture[] = [];

  constructor(private readonly ctx: GameContext) {
    this.word = trailWord(ctx.level, ctx.childName, ctx.rng, ctx);
    this.perLetter = this.word.split('').map(() => ({ misses: 0, hints: 0 }));
    this.tolerance = trailTolerance(ctx.level);
    this.guides = guidesFor(ctx.level);
    // Drawn after the word, so a look never changes which letter or word a seed gives.
    this.look = pickLook(ctx.rng);
    this.shapes = shapeLevel(ctx.level);
    if (this.shapes) this.becomes = shapePictures(ctx.rng);
    ctx.stage.addChild(this.background, this.ghost, this.canvas, this.heading, this.pips);
    this.canvas.addChild(this.frame, this.outline, this.ink, this.beacon, this.firefly);
    this.firefly.addChild(
      new Graphics()
        .ellipse(-14, -12, 16, 10)
        .ellipse(14, -12, 16, 10)
        .fill(swatch.teal.light)
        .circle(0, 0, 18)
        .fill(swatch.yellow.fill)
        .stroke({ width: 4, color: swatch.yellow.line })
        .circle(-6, -3, 3)
        .circle(6, -3, 3)
        .fill(swatch.brown.line),
    );
    this.firefly.hitArea = new Circle(0, 0, 56);
    this.handle = draggable(this.firefly, ctx.tw, {
      lift: 0,
      onPick: () => {
        this.previous = this.points[this.progress];
        this.missedDrag = false;
        sfx.bell(7, 0.15);
      },
      onMove: (x, y) => this.trace([x / this.size, y / this.size]),
      onDrop: () => {
        this.placeFirefly();
        if (this.showPending) void this.showWay();
        return true;
      },
    });
    this.prepareStroke();
  }

  private get letter() {
    return this.word[this.letterIndex];
  }
  /** The letter's strokes: in the frame from level 10 (a little letter, or level 17's capital standing in it). */
  private get strokes() {
    if (this.shapes) return SHAPES[this.letter as ShapeGlyph];
    return inFrame(this.ctx.level) ? frameStrokesOf(this.letter) : strokesOf(this.letter);
  }
  /** The instruction for the letter she is about to trace: a little letter, level 15's pair, or a capital. */
  private get startLine() {
    if (this.shapes) return 'trails.shape';
    return trailLevel(this.ctx.level) === BIG_LEVEL
      ? 'trails.big'
      : isLower(this.letter)
        ? 'trails.little'
        : 'trails.start';
  }
  /** The capital: what the picture, the journal and the voice use, for a little letter too. */
  private get capital() {
    return this.letter.toUpperCase();
  }
  private prepareStroke() {
    this.points = sampleStroke(this.strokes[this.stroke]);
    this.progress = 0;
    this.previous = this.points[0];
    this.wrong = 0;
    this.fifth = 0;
    this.showPending = false;
    this.handle.enabled = true;
    this.firefly.visible = true;
    this.draw();
    this.placeFirefly();
  }

  private placeFirefly() {
    const p = this.points[this.progress];
    this.firefly.position.set(p[0] * this.size, p[1] * this.size);
    this.handle.home.x = this.firefly.x;
    this.handle.home.y = this.firefly.y;
  }

  private trace(to: Point) {
    if (this.busy || this.done) {
      this.placeFirefly();
      return;
    }
    const next = advanceTrace(this.points, this.progress, this.previous, to, this.tolerance);
    const checkpoint = this.points[this.progress];
    if (next === this.progress && offTrail(to, checkpoint, this.tolerance) && !this.missedDrag) {
      this.missedDrag = true;
      if (this.shapes) this.wander();
      else this.miss();
    }
    this.progress = next;
    const fifth = tuneStep(next, this.points.length);
    if (fifth > this.fifth) {
      this.fifth = fifth;
      sfx.marimba(5 + fifth, 0.3);
    }
    this.previous = to;
    this.placeFirefly();
    this.draw();
    if (this.progress === this.points.length - 1) void this.completeStroke();
  }

  /** Off the trail on a letter: a miss, a boing and a spoken hint; the second on one stroke has the firefly show the way. */
  private miss() {
    this.perLetter[this.letterIndex].misses++;
    this.wrong++;
    sfx.boing();
    void this.ctx.say('trails.wrong');
    if (hintCounts(this.ctx.level, this.wrong, this.tryHints)) {
      this.perLetter[this.letterIndex].hints++;
      this.tryHints++;
    }
    if (hintDue(this.wrong)) this.showPending = true;
  }

  /**
   * Off the trail on a shape (level 19): no boing and no miss, the firefly just waits. The second time on one shape it
   * says to come back and shows the way, which counts one hint, so a round that needed help can still step her down.
   */
  private wander() {
    this.wrong++;
    if (!hintDue(this.wrong)) return;
    void this.ctx.say('trails.wrong');
    this.perLetter[this.letterIndex].hints++;
    this.showPending = true;
  }

  /** The hint: the firefly flies the next stretch of trail by itself, leaving dots where it went, then comes back to her. */
  private async showWay() {
    this.showPending = false;
    if (this.busy || this.done) return;
    this.busy = true;
    this.handle.enabled = false;
    const path = showTheWay(this.points, this.progress);
    const trail = new Graphics();
    this.canvas.addChildAt(trail, this.canvas.getChildIndex(this.firefly));
    sfx.chirp();
    for (const p of path.slice(1)) {
      await this.ctx.tw.to(this.firefly, { x: p[0] * this.size, y: p[1] * this.size }, { duration: 0.07 });
      trail.circle(p[0] * this.size, p[1] * this.size, 7).fill({ color: swatch.yellow.fill, alpha: 0.8 });
    }
    await this.ctx.tw.wait(0.3);
    const home = this.points[this.progress];
    await this.ctx.tw.to(
      this.firefly,
      { x: home[0] * this.size, y: home[1] * this.size },
      { duration: 0.35 },
    );
    trail.destroy();
    if (this.done) return;
    this.busy = false;
    this.handle.enabled = true;
    this.placeFirefly();
  }

  private async completeStroke() {
    this.busy = true;
    this.handle.enabled = false;
    sfx.sparkle();
    // Every new stroke starts with a fresh touch, so moving across a pen lift never draws it.
    while (this.handle.dragging) await this.ctx.tw.wait(0.05);
    await this.ctx.tw.wait(0.2);
    this.stroke++;
    if (this.stroke < this.strokes.length) {
      this.busy = false;
      this.prepareStroke();
      void this.ctx.instruct('trails.stroke');
      return;
    }
    if (this.attempt < this.guides.length - 1) {
      // The same letter again with less of the trail shown: the ink clears and the firefly goes back to the start.
      await this.ctx.tw.wait(0.5);
      if (this.done) return;
      this.attempt++;
      this.tryHints = 0;
      this.stroke = 0;
      this.busy = false;
      this.prepareStroke();
      void this.ctx.instruct(this.guides[this.attempt] === 'dotted' ? 'trails.dots' : 'trails.alone', {
        letter: this.letter,
      });
      return;
    }
    this.pips.clear();
    this.outline.clear();
    this.ink.clear();
    this.beacon.clear();
    this.firefly.visible = false;
    this.frame.clear();
    this.ghost.clear();
    if (this.shapes) await this.becomePicture();
    else if (this.several) {
      this.traced.add(this.capital);
      await this.flourish();
    } else {
      this.traced.add(this.capital);
      this.picture = letterPicture(this.capital);
      this.picture.position.set(this.size / 2, this.size / 2);
      this.picture.scale.set(this.pictureScale);
      this.canvas.addChild(this.picture);
      this.heading.text = `${this.capital} · ${WORDS[this.capital]}`;
      void this.ctx.say('trails.picture', { letter: this.capital, word: WORDS[this.capital] });
      await this.ctx.tw.wait(2.6);
      this.picture.destroy({ children: true });
      this.picture = null;
    }
    this.letterIndex++;
    if (this.letterIndex === this.word.length) {
      if (this.several) await this.closing();
      this.done = true;
      this.ctx.finish({
        ...roundTally(this.ctx.level, this.perLetter),
        discoveries: [...this.traced].map((l) => entryId('letter-trails', l)),
      });
      return;
    }
    this.stroke = 0;
    this.busy = false;
    this.prepareStroke();
    void this.ctx.instruct(this.startLine, { letter: this.capital, name: this.ctx.childName });
  }

  /** Level 19: the shape she traced turns into its picture (a tree, a log, a ball or a sun), named aloud. */
  private async becomePicture() {
    const word = this.becomes[this.letterIndex];
    const p = shapeArt(word);
    p.position.set(this.size / 2, this.size / 2);
    p.scale.set(0);
    this.picture = p;
    this.canvas.addChild(p);
    const scale = this.pictureScale;
    sfx.sparkle();
    void this.ctx.tw.to(p.scale, { x: scale, y: scale }, { duration: 0.4, ease: ease.outBack });
    this.heading.text = word;
    void this.ctx.say('trails.became', { word });
    await this.ctx.tw.wait(2.4);
    p.destroy({ children: true });
    this.picture = null;
  }

  /** Every miss and hint as it came (the browser suites read these); `ctx.finish` gets `roundTally`'s count. */
  get misses() {
    return this.perLetter.reduce((n, t) => n + t.misses, 0);
  }
  get hints() {
    return this.perLetter.reduce((n, t) => n + t.hints, 0);
  }

  /** A word or a name: several letters, each a short flourish, and the whole thing shown at the end. */
  private get several() {
    return severalLetters(this.ctx.level);
  }
  private get pictureScale() {
    return Math.min(1.2, this.size / 330);
  }
  /** What she hears: the word in lower case (so device speech says it, not its letters), or her name as it is written. */
  private get spoken() {
    // Level 18's word is kept as it is written ("Nana", "Biscuit"), so device speech says it as a word.
    if (trailLevel(this.ctx.level) === MATTER_LEVEL) return this.word;
    return nameLevel(this.ctx.level)
      ? // A name with no Latin letter is traced and signed as PIP (`nameLetters`), so she hears Pip too.
        /[a-z]/i.test(this.ctx.childName.normalize('NFD'))
        ? this.ctx.childName.trim()
        : 'Pip'
      : this.word.toLowerCase();
  }

  /** Between the letters of a word or a name: the letter's picture pops up small and goes, unspoken, so the next letter comes soon. */
  private async flourish() {
    const p = letterPicture(this.capital);
    p.position.set(this.size / 2, this.size / 2);
    p.scale.set(0);
    this.picture = p;
    this.canvas.addChild(p);
    const scale = this.pictureScale * 0.55;
    await this.ctx.tw.to(p.scale, { x: scale, y: scale }, { duration: 0.3, ease: ease.outBack });
    await this.ctx.tw.wait(0.45);
    await this.ctx.tw.to(p.scale, { x: 0, y: 0 }, { duration: 0.2 });
    p.destroy({ children: true });
    this.picture = null;
  }

  /** The end of a word or a name: the word's own picture (the dog, the sun), or a sign with her whole name or level 18's word. */
  private async closing() {
    const name = signLevel(this.ctx.level);
    const mine = trailLevel(this.ctx.level) === MATTER_LEVEL;
    const p = name ? this.nameSign() : wordPicture(this.word.toLowerCase() as ShortWord);
    p.position.set(this.size / 2, this.size / 2);
    p.scale.set(0);
    this.picture = p;
    this.canvas.addChild(p);
    this.heading.text = name ? '' : this.word;
    const scale = name ? 1 : this.pictureScale;
    void this.ctx.tw.to(p.scale, { x: scale, y: scale }, { duration: 0.4, ease: ease.outBack });
    for (const c of p.children) if (c instanceof Critter) c.cheer();
    sfx.sparkle();
    if (mine) void this.ctx.say('trails.wrote', { word: this.spoken });
    else
      void this.ctx.say(
        name ? 'trails.name' : 'trails.made',
        name ? { name: this.spoken } : { word: this.spoken },
      );
    await this.ctx.tw.wait(2.8);
  }

  /** A wooden sign as wide as the canvas with her whole name, even past the eight letters she traced (as she traced it), or level 18's word. */
  private nameSign(): Container {
    const c = new Container();
    const text =
      trailLevel(this.ctx.level) === MATTER_LEVEL ? this.word : signName(this.ctx.level, this.ctx.childName);
    const w = this.size,
      h = Math.max(120, this.size * 0.36);
    c.addChild(
      new Graphics()
        .roundRect(-w / 2, -h / 2, w, h, 22)
        .fill(wood.light)
        .stroke({ width: 8, color: wood.line }),
    );
    const t = label(text, Math.min(96, ((w - 48) / text.length) * 1.45), swatch.purple.line);
    // Wide capitals (M, W) can outgrow the estimate: shrink to the sign's inner width.
    if (t.width > w - 48) t.scale.set((w - 48) / t.width);
    c.addChild(t);
    return c;
  }

  private drawPath(g: Graphics, points: readonly Point[], color: number, width: number) {
    g.moveTo(points[0][0] * this.size, points[0][1] * this.size);
    points.slice(1).forEach((p) => g.lineTo(p[0] * this.size, p[1] * this.size));
    g.stroke({ width, color, cap: 'round', join: 'round' });
  }
  /** The round's look: teal, a rainbow that changes color along the trail, gold with glitter, or sand. Paint only. */
  private drawInk(points: readonly Point[]) {
    if (this.look === 'rainbow') {
      for (let i = 1; i < points.length; i++)
        this.drawPath(
          this.ink,
          [points[i - 1], points[i]],
          swatch[RAINBOW[Math.floor(i / 4) % RAINBOW.length]].fill,
          24,
        );
    } else if (this.look === 'glitter') {
      this.drawPath(this.ink, points, swatch.yellow.fill, 24);
      points.forEach((p, i) => {
        if (i % 3 === 1)
          this.ink
            .circle(p[0] * this.size + (i % 2 ? 5 : -5), p[1] * this.size + (i % 4 < 2 ? -4 : 4), 3)
            .fill(swatch.white.fill);
      });
    } else {
      this.drawPath(this.ink, points, this.look === 'sand' ? swatch.brown.light : swatch.teal.fill, 24);
      if (this.look === 'sand') this.drawPath(this.ink, points, swatch.brown.fill, 6);
    }
  }

  /** A small arrow beside the current stroke's start, pointing the way the trail goes. Shown until she sets off. */
  private drawArrow() {
    if (this.progress > 0) return;
    const { at, angle } = startArrow(this.points);
    const cos = Math.cos(angle),
      sin = Math.sin(angle);
    // Off to the side of the trail (a quarter turn), so the arrow never sits under the firefly.
    const ox = at[0] * this.size - sin * 46,
      oy = at[1] * this.size + cos * 46;
    const pt = (x: number, y: number) => [ox + x * cos - y * sin, oy + x * sin + y * cos] as const;
    const [ax, ay] = pt(-14, 0),
      [bx, by] = pt(16, 0),
      [l1x, l1y] = pt(4, -10),
      [l2x, l2y] = pt(4, 10);
    this.outline
      .moveTo(ax, ay)
      .lineTo(bx, by)
      .moveTo(l1x, l1y)
      .lineTo(bx, by)
      .lineTo(l2x, l2y)
      .stroke({ width: 6, color: swatch.purple.fill, cap: 'round', join: 'round' });
  }

  /** The guide on screen for the stroke she is on: the try's own, or the solid trail again once she has wandered. */
  private guideNow(): Guide {
    return guideShown(this.guides[this.attempt], this.wrong);
  }

  private draw() {
    if (this.picture || this.done) return;
    this.outline.clear();
    this.ink.clear();
    this.strokes.forEach((stroke, i) => {
      const color = i === this.stroke ? swatch.purple.light : swatch.white.line;
      const guide = i === this.stroke ? this.guideNow() : this.guides[this.attempt];
      // Shape Trails draws its wider trail wider, so a toddler sees how much room she has.
      if (guide === 'solid') this.drawPath(this.outline, stroke, color, this.shapes ? 48 : 28);
      else if (guide === 'dotted')
        for (const p of guideDots(sampleStroke(stroke)))
          this.outline
            .circle(p[0] * this.size, p[1] * this.size, 8)
            .fill(i === this.stroke ? { color: swatch.purple.fill, alpha: 0.55 } : color);
      if (i < this.stroke) this.drawInk(sampleStroke(stroke));
    });
    if (this.progress > 0) this.drawInk(this.points.slice(0, this.progress + 1));
    else if (this.guideNow() === 'start') {
      // Only the start: a ring round the firefly where the stroke begins, and the arrow beside it.
      const [x, y] = this.points[0];
      this.outline.circle(x * this.size, y * this.size, 30).stroke({ width: 6, color: swatch.purple.fill });
    }
    this.drawArrow();
    this.drawPips();
    this.heading.text = this.shapes
      ? ''
      : this.word.length > 1
        ? this.word
            .split('')
            .map((c, i) => (i === this.letterIndex ? `[ ${c} ]` : c))
            .join('  ')
        : inFrame(this.ctx.level)
          ? // The capital beside the little letter: a free peek at the letter she knows.
            `${this.capital}  ${this.letter}`
          : this.letter;
  }

  /** The four lines little letters are written between, as on school writing paper; the middle one is dashed. */
  private drawFrame() {
    this.frame.clear();
    if (!inFrame(this.ctx.level) || this.picture || this.done) return;
    const [x0, x1] = FRAME_X.map((x) => x * this.size);
    const line = (y: number, color: number, width: number) =>
      this.frame
        .moveTo(x0, y * this.size)
        .lineTo(x1, y * this.size)
        .stroke({ width, color, cap: 'round' });
    line(FRAME.top, swatch.blue.light, 6);
    line(FRAME.base, swatch.blue.line, 6);
    line(FRAME.bottom, swatch.blue.light, 6);
    const dash = 22;
    for (let x = x0; x < x1; x += dash * 2)
      this.frame
        .moveTo(x, FRAME.mid * this.size)
        .lineTo(Math.min(x1, x + dash), FRAME.mid * this.size)
        .stroke({ width: 5, color: swatch.blue.fill, cap: 'round' });
  }
  /** Level 15: the letter's capital drawn faint in the top-left corner, as a picture to match. */
  private drawGhost(v: View) {
    this.ghost.clear();
    if (trailLevel(this.ctx.level) !== BIG_LEVEL || this.picture || this.done) return;
    const { ghost } = trailLayout(v, this.ctx.level);
    const box = ghost.size;
    this.ghost.position.set(ghost.x, ghost.y);
    for (const stroke of strokesOf(this.capital)) {
      stroke.forEach(([x, y], i) => {
        if (i === 0) this.ghost.moveTo(x * box, y * box);
        else this.ghost.lineTo(x * box, y * box);
      });
      this.ghost.stroke({ width: 12, color: swatch.purple.fill, alpha: 0.35, cap: 'round', join: 'round' });
    }
  }
  /** Less help each time: three pips under the heading, filled up to the try she is on. */
  private drawPips() {
    this.pips.clear();
    if (this.guides.length < 2) return;
    this.guides.forEach((_, i) => {
      const x = this.heading.x + (i - (this.guides.length - 1) / 2) * 34;
      this.pips.circle(x, 112, 9).stroke({ width: 4, color: swatch.purple.line });
      if (i <= this.attempt) this.pips.circle(x, 112, 9).fill(swatch.purple.fill);
    });
  }

  resize(v: View) {
    this.background.clear().rect(0, 0, v.w, v.h).fill(cream);
    // The frame's lines run across most of the box but its letters stay in the middle, so the box may grow until the
    // lines fill the width a capital's box would (on a tall view; a phone turned sideways is limited by its height).
    const L = trailLayout(v, this.ctx.level);
    this.size = L.size;
    this.canvas.position.set(L.x, L.y);
    this.heading.position.set(v.w / 2, 65);
    // Enlarged on a phone (where the view is drawn small), as big as fits between the corner buttons: a word's heading
    // is about three characters a letter ("c  [ a ]  t").
    const chars = this.word.length > 1 && !this.shapes ? this.word.length * 3 + 2 : 4;
    this.heading.style.fontSize = Math.min(38 * textBoost(v.scale), (v.w - 240) / (chars * 0.6));
    this.drawFrame();
    this.drawGhost(v);
    this.draw();
    this.placeFirefly();
    if (this.picture) this.picture.position.set(this.size / 2, this.size / 2);
  }
  async start() {
    if (this.several) await this.ctx.say('trails.word', { word: this.spoken });
    void this.ctx.instruct(this.startLine, { letter: this.capital, name: this.ctx.childName });
  }
  update(dt: number) {
    this.clock += dt;
    this.beacon.clear();
    if (this.busy || this.done) return;
    const lead = Math.min(
      this.points.length - 1,
      this.progress + 1 + Math.floor(((this.clock % 1.8) / 1.8) * 16),
    );
    const p = this.points[lead];
    // The dot that runs ahead is part of the trail: the start-only try hides it until she has wandered.
    if (this.guideNow() !== 'start')
      this.beacon
        .circle(p[0] * this.size, p[1] * this.size, 12)
        .fill({ color: swatch.yellow.fill, alpha: 0.7 });
    if (this.wrong >= 2)
      this.beacon
        .circle(this.firefly.x, this.firefly.y, 40 + Math.sin(this.clock * 4) * 5)
        .stroke({ width: 6, color: swatch.yellow.line });
  }
  /** Guided first play points at the bot's next move: `autotouch` here only reads the board. */
  showMove(): TouchIntent | null {
    return this.autotouch();
  }

  autotouch(): TouchIntent | null {
    if (this.busy || this.done || !this.firefly.visible) return null;
    const route = traceWaypoints(this.points.slice(this.progress));
    if (route.length < 2) return null;
    return {
      trace: { on: this.firefly },
      via: route.slice(1).map((p) => ({ on: this.canvas, x: p[0] * this.size, y: p[1] * this.size })),
      pause: 0.12,
    };
  }
  destroy() {
    this.handle.destroy();
  }
}

/** What a traced shape becomes: pictures the game already draws for T (tree), B (ball) and S (sun), and the word log. */
function shapeArt(word: ShapePicture): Container {
  if (word === 'log') return wordPicture('log');
  return letterPicture(word === 'tree' ? 'T' : word === 'ball' ? 'B' : 'S');
}

/** The game itself, loaded when a round opens (`lazyCreate` in `index.ts`). */
export const create: GameModule['create'] = (ctx) => new LetterTrails(ctx);
