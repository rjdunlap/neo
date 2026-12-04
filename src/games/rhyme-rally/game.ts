import { Container, Graphics, Rectangle } from 'pixi.js';
import { swatch } from '../../art/palette';
import { Backdrop } from '../../art/scenery';
import { sfx } from '../../audio/sfx';
import { onTap } from '../../engine/input';
import { ease } from '../../engine/tween';
import type { View } from '../../engine/view';
import type { Game, GameContext, GameModule, TouchIntent } from '../types';
import { cardArt, drumArt, lineCardArt, lineSheetArt, nextArt, playArt, sheetArt } from './art';
import {
  BEAT,
  PHRASE,
  beatsOf,
  plain,
  Song,
  couplet,
  makeSong,
  onBeat,
  planFor,
  rallyLayout,
  type Box,
  type Move,
  type RallyLayout,
} from './logic';

/** The band's phrase being played: its clock, the beats played so far, and whether the singing has ended. */
interface Playing {
  t: number;
  beats: number;
  /** How many times through the phrase (the finale plays it twice). */
  rounds: number;
  sung: boolean;
  then: () => void;
}

class RhymeRally implements Game {
  readonly song: Song;
  private readonly backdrop: Backdrop;
  private layoutNow: RallyLayout;
  private root = new Container();
  private readonly glowRing = new Graphics();
  private leadNodes: Container[] = [];
  private cardNodes: Container[] = [];
  private drumNode: Container | null = null;
  private playNode: Container | null = null;
  private nextNode: Container | null = null;
  private playing: Playing | null = null;
  private busy = false;
  private finished = false;
  private gone = false;
  private clock = 0;
  private hintGlow: Move | null = null;
  /** Drum taps, and those that landed on a beat while the band played (read by a scripted play; never judged). */
  private drums = 0;
  private onBeats = 0;
  /** The band's critters, hopped on the beat. */
  private bandNodes: Container[] = [];
  private bandRest: number[] = [];

  constructor(private readonly ctx: GameContext) {
    this.song = new Song(ctx.level, makeSong(ctx.level, ctx.rng));
    this.layoutNow = this.layoutFor(ctx.view)!;
    this.backdrop = new Backdrop(
      { sky: [0xf6d9c4, 0xf3efe2], hills: [0xc9ddb0], horizon: 0.96, clouds: 2, sun: true, seed: 417 },
      ctx.view,
    );
    this.glowRing.eventMode = 'none';
    ctx.stage.addChild(this.backdrop, this.root, this.glowRing);
    this.resize(ctx.view);
  }

  private layoutFor(view: View) {
    const v = this.song.current;
    return rallyLayout(view, v.cards.length, v.leadEnds.length, !!v.lines);
  }

  private get dead() {
    return this.gone || this.finished;
  }

  /** What a scripted play reads. */
  get state() {
    const s = this.song;
    return {
      level: s.level,
      verse: s.verse,
      lead: s.leadWord,
      leadEnds: [...s.current.leadEnds],
      cards: [...s.current.cards],
      card: s.cardWord,
      sung: s.sung,
      done: s.done,
      misses: s.misses,
      hints: s.hints,
      busy: this.busy,
      finished: this.finished,
      drums: this.drums,
      onBeats: this.onBeats,
      heard: s.heard.map((h) => [...h]),
      rhymed: s.rhymed.map((h) => [...h]),
      next: s.nextMove(),
      /** A card that does not rhyme (a scripted play's wrong answer). */
      wrong: s.wrongCard(),
    };
  }

  start() {
    const level = planFor(this.song.level).level;
    void this.ctx.instruct(
      level === 1
        ? 'rhyme-rally.start'
        : level === 2
          ? 'rhyme-rally.start.2'
          : level === 3
            ? 'rhyme-rally.start.3'
            : 'rhyme-rally.start.4',
    );
  }

  destroy() {
    this.gone = true;
    this.playing = null;
  }

  // ---- taps ----

  private press(n: Container | null | undefined) {
    if (!n) return;
    this.ctx.tw.kill(n.scale);
    n.scale.set(0.92);
    void this.ctx.tw.to(n.scale, { x: 1, y: 1 }, { duration: 0.2, ease: ease.outBack });
  }

  /** Says the couplet with what is in the blanks (only the first line before a card is chosen). */
  private sayLine() {
    const s = this.song;
    const lead = s.leadWord,
      end = s.cardWord;
    if (lead === null) return void this.ctx.say('rhyme-rally.lead');
    const first = s.current.lines ? plain(s.current.lead) : `${s.current.lead} ${lead}`;
    const line = end === null ? `${first}.` : couplet(s.current, lead, end);
    void this.ctx.say('rhyme-rally.line', { line });
  }

  private tapLead(i: number) {
    if (this.dead || this.busy) return;
    this.song.chooseLead(i);
    if (this.hintGlow && 'lead' in this.hintGlow) this.hintGlow = null;
    sfx.pop(4 + 3 * i);
    this.build();
    this.press(this.leadNodes[i]);
    this.sayLine();
  }

  private tapCard(i: number) {
    if (this.dead || this.busy) return;
    this.song.chooseCard(i);
    if (this.hintGlow && 'card' in this.hintGlow) this.hintGlow = null;
    sfx.pop(7 + 2 * i);
    this.build();
    this.press(this.cardNodes[i]);
    this.sayLine();
  }

  private tapDrum() {
    if (this.gone) return;
    this.drums++;
    sfx.clap(0.8);
    if (this.playing && onBeat(this.playing.t)) {
      this.onBeats++;
      sfx.sparkle();
    }
    this.press(this.drumNode);
  }

  private tapPlay() {
    if (this.dead || this.busy) return;
    this.press(this.playNode);
    const s = this.song;
    if (s.leadWord === null) return void this.ctx.say('rhyme-rally.lead');
    const out = s.play();
    if (out.kind === 'none') return void this.ctx.say('rhyme-rally.start');
    this.hintGlow = null;
    if (out.kind === 'off') {
      sfx.boing();
      if (out.glow) this.hintGlow = s.nextMove();
      this.build();
      const w = out.why;
      // Whole lines say which part does not fit: the beats (both counts), a look-alike ending, or the rhyme.
      const key = !w
        ? 'rhyme-rally.off'
        : w.rhyme
          ? 'rhyme-rally.beats'
          : w.look
            ? 'rhyme-rally.look'
            : 'rhyme-rally.off';
      if (!out.miss)
        return void this.ctx.say(w?.rhyme ? 'rhyme-rally.beats.free' : 'rhyme-rally.off.free', {
          lead: out.lead,
          end: out.end,
        });
      return void this.ctx.say(key, {
        lead: out.lead,
        end: out.end,
        beats: String(w?.beats ?? 0),
        target: String(w?.target ?? 0),
      });
    }
    const line = couplet(s.current, out.lead, out.end);
    this.band(line, 1, () => {
      sfx.sparkle();
      this.build();
      const last = s.verse === s.verses.length - 1;
      void (async () => {
        await this.ctx.say(out.first ? 'rhyme-rally.yes' : 'rhyme-rally.again', {
          lead: out.lead,
          end: out.end,
        });
        if (this.gone || !out.first) return;
        void this.ctx.say(last ? 'rhyme-rally.last' : 'rhyme-rally.next.free');
      })();
    });
  }

  private tapNext() {
    if (this.dead || this.busy) return;
    const s = this.song;
    if (!s.sung) {
      sfx.boing();
      return void this.ctx.say(s.leadWord === null ? 'rhyme-rally.lead' : 'rhyme-rally.start');
    }
    this.press(this.nextNode);
    this.hintGlow = null;
    s.next();
    if (s.done) {
      // The whole song: each verse as it was last sung.
      const whole = s.verses.map((v, i) => couplet(v, ...s.sungAs[i]!)).join(' ');
      this.band(whole, 2, () => {
        this.finished = true;
        sfx.tada();
        this.build();
        void (async () => {
          await this.ctx.say('rhyme-rally.done');
          if (this.gone) return;
          this.ctx.finish({ misses: s.misses, hints: s.hints });
        })();
      });
      return;
    }
    sfx.whoosh();
    this.layoutNow = this.layoutFor(this.ctx.view) ?? this.layoutNow;
    this.build();
    void this.ctx.say('rhyme-rally.next');
  }

  /** The band plays its phrase `rounds` times while the line is sung, then `then` runs. Timed by `update`. */
  private band(line: string, rounds: number, then: () => void) {
    this.busy = true;
    this.playing = { t: 0, beats: 0, rounds, sung: false, then };
    this.build();
    void this.ctx.say('rhyme-rally.line', { line }).then(() => {
      if (this.playing) this.playing.sung = true;
    });
  }

  /** The pause sheet's Show a hint: counts one and lights the next helpful touch. */
  askForHint() {
    if (this.dead || this.busy) return;
    if (this.hintGlow) return void this.ctx.say('rhyme-rally.hint');
    this.hintGlow = this.song.takeHint();
    if (this.hintGlow) void this.ctx.say('rhyme-rally.hint');
  }

  // ---- drawing ----

  private button(art: Container, b: Box, fn: () => void) {
    const n = new Container();
    n.addChild(art);
    n.hitArea = new Rectangle(-b.w / 2, -b.h / 2, b.w, b.h);
    n.position.set(b.x, b.y);
    onTap(n, fn);
    this.root.addChild(n);
    return n;
  }

  /** Draws the sheet, cards and buttons from the layout and the song. */
  private build() {
    const l = this.layoutNow;
    const s = this.song;
    const v = s.current;
    const old = this.root;
    this.root = new Container();
    this.ctx.stage.addChildAt(this.root, this.ctx.stage.getChildIndex(old));
    old.destroy({ children: true });

    const leadRow = l.leads.length ? l.leads[0].h + 30 : 0;
    const card = s.cardWord;
    const { node: sheet, band } = v.lines
      ? lineSheetArt(
          l.sheet,
          plain(v.lead),
          beatsOf(v.lead),
          card === null ? null : plain(card),
          card === null ? 0 : beatsOf(card),
          s.sung || this.finished,
          s.verse,
          s.verses.length,
        )
      : sheetArt(
          l.sheet,
          [
            { text: v.lead, end: s.leadWord },
            { text: v.stem, end: s.cardWord },
          ],
          s.sung || this.finished,
          s.verse,
          s.verses.length,
          leadRow,
        );
    this.bandNodes = band;
    this.bandRest = band.map((n) => n.y);
    sheet.eventMode = 'none';
    this.root.addChild(sheet);

    this.leadNodes = l.leads.map((b, i) =>
      this.button(cardArt(v.leadEnds[i], b.w, b.h, s.lead === i, s.sung), b, () => this.tapLead(i)),
    );
    this.cardNodes = l.cards.map((b, i) =>
      this.button(
        (v.lines ? lineCardArt : cardArt)(
          v.lines ? plain(v.cards[i]) : v.cards[i],
          b.w,
          b.h,
          s.card === i,
          s.sung && s.card === i,
        ),
        b,
        () => this.tapCard(i),
      ),
    );
    this.drumNode = this.button(drumArt(l.drum.w, !!this.playing), l.drum, () => this.tapDrum());
    this.playNode = this.button(playArt(l.play.w, s.ready && !this.busy && !this.finished), l.play, () =>
      this.tapPlay(),
    );
    this.nextNode = this.button(
      nextArt(l.next.w, s.sung && !this.busy && !this.finished, s.verse === s.verses.length - 1),
      l.next,
      () => this.tapNext(),
    );
  }

  resize(view: View) {
    this.layoutNow = this.layoutFor(view) ?? this.layoutNow;
    this.backdrop.resize(view);
    this.build();
  }

  update(dt: number) {
    this.clock += dt;
    const p = this.playing;
    if (p && !this.gone) {
      p.t += dt;
      while (p.beats < PHRASE.length * p.rounds && p.t >= p.beats * BEAT) {
        const step = PHRASE[p.beats % PHRASE.length];
        sfx.marimba(step, 0.4);
        if (p.beats % 2 === 0) sfx.pluck(step % 5, 0.12);
        p.beats++;
        this.bandNodes.forEach((n, i) => {
          this.ctx.tw.kill(n);
          n.y = this.bandRest[i] - 16;
          void this.ctx.tw.to(
            n,
            { y: this.bandRest[i] },
            { duration: BEAT * 0.8, ease: ease.outBack, delay: (i % 2) * 0.08 },
          );
        });
      }
      if (p.beats >= PHRASE.length * p.rounds && p.t >= p.beats * BEAT && p.sung) {
        this.playing = null;
        this.busy = false;
        p.then();
      }
    }
    this.glowRing.clear();
    if (this.dead || this.busy) return;
    const m = this.hintGlow;
    const b = m && this.boxOf(m);
    if (!b) return;
    const pulse = 6 + 4 * Math.sin(this.clock * 5);
    this.glowRing
      .roundRect(b.x - b.w / 2 - pulse, b.y - b.h / 2 - pulse, b.w + 2 * pulse, b.h + 2 * pulse, 26)
      .stroke({ width: 7, color: swatch.yellow.fill });
  }

  private boxOf(m: Move): Box | null {
    const l = this.layoutNow;
    if ('lead' in m) return l.leads[m.lead] ?? null;
    if ('card' in m) return l.cards[m.card] ?? null;
    if ('play' in m) return l.play;
    return l.next;
  }

  private nodeOf(m: Move): Container | null {
    if ('lead' in m) return this.leadNodes[m.lead] ?? null;
    if ('card' in m) return this.cardNodes[m.card] ?? null;
    if ('play' in m) return this.playNode;
    return this.nextNode;
  }

  // ---- the ghost finger ----

  /** Guided first play points at the bot's next move: it only reads the board. */
  showMove(): TouchIntent | null {
    return this.autotouch();
  }

  /** Like a careful listener: a first-line ending, a card that rhymes with it, Play, then the arrow. */
  autotouch(): TouchIntent | null {
    if (this.dead || this.busy) return null;
    const m = this.song.nextMove();
    const n = m && this.nodeOf(m);
    if (!m || !n) return null;
    return { tap: { on: n }, pause: 'play' in m || 'next' in m ? 1.6 : 1.2 };
  }
}

/** The game itself, loaded when a round opens (`lazyCreate` in `index.ts`). */
export const create: GameModule['create'] = (ctx) => new RhymeRally(ctx);
