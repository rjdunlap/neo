import { Container, Graphics, Rectangle } from 'pixi.js';
import { swatch } from '../../art/palette';
import { sfx } from '../../audio/sfx';
import { onTap } from '../../engine/input';
import { ease } from '../../engine/tween';
import type { Game, GameContext, TouchIntent } from '../types';
import { CLAY, detCellArt, detSignArt, readArt, rebusCellArt, rebusSignArt, sentenceBarArt } from './art';
import { TabletBase } from './base';
import {
  askDeterminative,
  askRebus,
  centre,
  DET_SIGNS,
  determinativeHint,
  determinativeTally,
  liftSlot,
  pickDeterminative,
  placeSign,
  readRebus,
  rebusHint,
  rebusTally,
  sentenceFor,
  startDeterminative,
  startRebus,
  tabletLayout,
  type DetId,
  type DeterminativeBrief,
  type DetState,
  type RebusBrief,
  type RebusState,
  type Rect,
  type SignId,
  type TabletLayout,
} from './logic';

/** What the pet calls each picture-sign (bounded spoken words, never free text). */
const SIGN_NAMES: Record<SignId, string> = {
  eye: 'Eye',
  sea: 'Sea',
  deer: 'Deer',
  sun: 'Sun',
  wood: 'Wood',
  knot: 'Knot',
  bee: 'Bee',
  pear: 'Pear',
  flower: 'Flower',
  jar: 'Jar',
  sheep: 'Sheep',
  crate: 'Crate',
  leaf: 'Leaf',
  moon: 'Moon',
  cup: 'Cup',
  boot: 'Boot',
  drum: 'Drum',
  ant: 'Ant',
  fir: 'Fir',
};
const DET_NAMES: Record<DetId, string> = { person: 'person', sky: 'sky', plant: 'plant', animal: 'animal' };
/** Levels 7–8: picture-signs say a sentence (7), and a meaning-sign tells which word a sound-sign means (8). */
export class SignTablets extends TabletBase<RebusBrief | DeterminativeBrief> implements Game {
  /** Level 7: one state per sentence (`cartIndex` is the one on the tablet). */
  rebuses: RebusState[] = [];
  /** Level 8: one state per sentence (`cartIndex` is the one on the tablet). */
  dets: DetState[] = [];
  cartIndex = 0;
  /** Level 7: the sentence bar, the tablet's three cells, the tray's six signs (tray order) and Read. */
  barNode: Container | null = null;
  slotNodes: Container[] = [];
  trayNodes: Container[] = [];
  readNode: Container | null = null;
  /** Level 8: the sound-sign cell, the meaning cell and the four meaning-sign buttons. */
  soundNode: Container | null = null;
  detCellNode: Container | null = null;
  detNodes: Container[] = [];

  constructor(ctx: GameContext, brief: RebusBrief | DeterminativeBrief) {
    super(ctx, brief);
    if (brief.id === 'rebus') this.rebuses = brief.cases.map((c) => startRebus(c));
    else this.dets = brief.cases.map((c) => startDeterminative(c));
  }

  get tally() {
    return this.brief.id === 'rebus' ? rebusTally(this.rebuses) : determinativeTally(this.dets);
  }

  start() {
    this.build();
    if (this.brief.id === 'rebus') {
      // One line at a time: the instruction, then the first sentence.
      void this.ctx.instruct('rt.instruct.7').then(() => {
        if (this.alive && !this.finished) void this.sayRebusSentence();
      });
      return;
    }
    void this.ctx.instruct('rt.instruct.8').then(() => {
      if (this.alive && !this.finished) void this.sayDetSentence();
    });
  }

  protected build() {
    this.epoch++;
    this.relayout = false;
    this.barNode = this.readNode = this.soundNode = this.detCellNode = null;
    this.slotNodes = [];
    this.trayNodes = [];
    this.detNodes = [];
    this.glow.removeFromParent();
    for (const c of this.board.removeChildren()) c.destroy({ children: true });
    if (this.finished) return;
    const l = tabletLayout(this.level, this.view);
    this.layoutNow = l;
    if (!l) return;
    if (this.brief.id === 'rebus') this.buildRebus(l);
    else this.buildDet(l);
    this.board.addChild(this.glow);
  }

  // ——— Level 7: say it with pictures ———

  get rebusNow(): RebusState {
    return this.rebuses[this.cartIndex];
  }

  private buildRebus(l: TabletLayout) {
    const bar = new Container();
    bar.position.set(l.lane.x, l.lane.y);
    bar.addChild(sentenceBarArt(l.lane.w, l.lane.h));
    bar.hitArea = new Rectangle(0, 0, l.lane.w, l.lane.h);
    onTap(bar, () => void this.sayRebusSentence(), { cooldown: 300 });
    this.board.addChild(bar);
    this.barNode = bar;
    const t = l.tablet!;
    const face = new Graphics();
    face.roundRect(t.x, t.y + 8, t.w, t.h, 30).fill(CLAY.dark);
    face.roundRect(t.x, t.y, t.w, t.h, 30).fill(CLAY.fill).stroke({ width: 6, color: CLAY.line });
    face.eventMode = 'none';
    this.board.addChild(face);
    this.slotNodes = l.slots!.map((r, i) => this.rebusNode(r, () => this.tapSlot(i)));
    this.trayNodes = l.signs!.map((r, i) => this.rebusNode(r, () => this.tapSign(i)));
    const rd = l.handIn!;
    const read = new Container();
    read.position.copyFrom(centre(rd));
    read.addChild(readArt(rd.w, rd.h));
    read.hitArea = new Rectangle(-rd.w / 2 - 6, -rd.h / 2 - 6, rd.w + 12, rd.h + 12);
    onTap(read, () => void this.readRebusTablet(), { cooldown: 300 });
    this.board.addChild(read);
    this.readNode = read;
    this.redrawRebus();
  }

  /** A centred tap target for one cell or sign. */
  private rebusNode(r: Rect, on: () => void): Container {
    const node = new Container();
    node.position.copyFrom(centre(r));
    node.hitArea = new Rectangle(-r.w / 2 - 4, -r.h / 2 - 4, r.w + 8, r.h + 8);
    onTap(node, on, { cooldown: 150 });
    this.board.addChild(node);
    return node;
  }

  /** The cells show what is on the tablet; a placed sign leaves its tray place empty. */
  private redrawRebus() {
    const l = this.layoutNow;
    if (!l?.slots) return;
    const s = this.rebusNow;
    s.slots.forEach((id, i) => {
      const node = this.slotNodes[i];
      if (!node) return;
      for (const ch of node.removeChildren()) ch.destroy({ children: true });
      node.addChild(rebusCellArt(l.slots![i].w, id));
    });
    s.tray.forEach((id, i) => {
      const node = this.trayNodes[i];
      if (!node) return;
      for (const ch of node.removeChildren()) ch.destroy({ children: true });
      if (!s.slots.includes(id)) node.addChild(rebusSignArt(id, l.signs![i].w));
    });
  }

  private async sayRebusSentence() {
    if (this.finished) return;
    await this.ctx.say('rt.rebus.sentence', { sentence: sentenceFor(this.rebusNow.id).text });
  }

  private pulse(node: Container | null | undefined) {
    if (!node) return;
    node.scale.set(0.9);
    void this.ctx.tw.to(node.scale, { x: 1, y: 1 }, { duration: 0.2, ease: ease.outBack });
  }

  /** A tray sign goes in the leftmost empty cell and says its name; a full tablet only wobbles. Never counted. */
  private tapSign(i: number) {
    if (this.finished || this.busy || this.brief.id !== 'rebus') return;
    const s = this.rebusNow;
    const id = s.tray[i];
    if (s.slots.includes(id)) return;
    const r = placeSign(s, id);
    if (r.result === 'none') return;
    if (r.result === 'full') {
      this.pulse(this.trayNodes[i]);
      sfx.clunk();
      void this.ctx.say('rt.rebus.full');
      return;
    }
    this.rebuses[this.cartIndex] = r.state;
    const at = r.state.slots.indexOf(id);
    sfx.pop(at + 3);
    this.redrawRebus();
    this.pulse(this.slotNodes[at]);
    void this.ctx.say('rt.rebus.sign', { sign: SIGN_NAMES[id] });
  }

  /** Tapping a filled cell lifts its sign back to the tray, free. */
  private tapSlot(i: number) {
    if (this.finished || this.busy || this.brief.id !== 'rebus') return;
    const s = this.rebusNow;
    if (s.slots[i] === null) return;
    this.rebuses[this.cartIndex] = liftSlot(s, i);
    sfx.pop(2);
    this.redrawRebus();
  }

  /** Read is the commit: three right signs finish the sentence; a wrong reading is one miss and the pet says the pictures it heard. */
  private async readRebusTablet() {
    if (this.finished || this.busy || this.brief.id !== 'rebus') return;
    this.pulse(this.readNode);
    const before = this.rebusNow;
    const r = readRebus(before);
    if (r.result === 'none') return;
    if (r.result === 'fill') {
      sfx.clunk();
      void this.ctx.say('rt.rebus.fill-first');
      return;
    }
    this.rebuses[this.cartIndex] = r.state;
    const epoch = this.epoch;
    this.busy = true;
    sfx.clunk();
    if (r.result === 'right') {
      sfx.sparkle();
      await this.ctx.say('rt.rebus.sentence', { sentence: sentenceFor(r.state.id).text });
      if (!this.live(epoch)) return;
      await this.ctx.say('rt.rebus.right');
      if (!this.live(epoch)) return;
      void this.nextRebus();
      return;
    }
    sfx.boing();
    for (const id of r.state.slots) {
      if (id) await this.ctx.say('rt.rebus.sign', { sign: SIGN_NAMES[id] });
      if (!this.live(epoch)) return;
    }
    await this.ctx.say('rt.rebus.wrong');
    if (!this.live(epoch)) return;
    if (r.state.glowing && !before.glowing) await this.sayRebusHelp();
    if (!this.live(epoch)) return;
    this.busy = false;
    if (this.relayout) this.build();
  }

  /** What the glow is pointing at, in words. */
  private async sayRebusHelp() {
    const h = rebusHint(this.rebusNow);
    await this.ctx.say(
      h.action === 'lift'
        ? 'rt.rebus.help.lift'
        : h.action === 'place'
          ? 'rt.rebus.help.place'
          : 'rt.rebus.help.read',
    );
  }

  /** The next sentence, or the round is done. */
  private async nextRebus() {
    if (this.cartIndex + 1 >= this.rebuses.length) {
      this.celebrate();
      return;
    }
    this.cartIndex++;
    this.busy = false;
    this.build();
    sfx.ratchet(3);
    await this.ctx.say('rt.history.rebus');
    if (!this.alive || this.finished) return;
    await this.sayRebusSentence();
  }

  /** The rect the glow points at now: the cell to lift, the tray sign to place, or Read. */
  private rebusGlowRect(): Rect | null {
    const l = this.layoutNow;
    const s = this.rebuses[this.cartIndex];
    if (!l?.slots || !s || s.done || !s.glowing) return null;
    const h = rebusHint(s);
    if (h.action === 'lift') return l.slots[h.slot];
    if (h.action === 'place') return l.signs![s.tray.indexOf(h.sign as SignId)];
    return l.handIn!;
  }

  // ——— Level 8: which one do I mean? ———

  get detNow(): DetState {
    return this.dets[this.cartIndex];
  }

  private buildDet(l: TabletLayout) {
    const bar = new Container();
    bar.position.set(l.lane.x, l.lane.y);
    bar.addChild(sentenceBarArt(l.lane.w, l.lane.h));
    bar.hitArea = new Rectangle(0, 0, l.lane.w, l.lane.h);
    onTap(bar, () => void this.sayDetSentence(), { cooldown: 300 });
    this.board.addChild(bar);
    this.barNode = bar;
    const t = l.tablet!;
    const face = new Graphics();
    face.roundRect(t.x, t.y + 8, t.w, t.h, 30).fill(CLAY.dark);
    face.roundRect(t.x, t.y, t.w, t.h, 30).fill(CLAY.fill).stroke({ width: 6, color: CLAY.line });
    face.eventMode = 'none';
    this.board.addChild(face);
    this.soundNode = this.rebusNode(l.soundCell!, () => this.tapDetSound());
    this.detCellNode = new Container();
    this.detCellNode.position.copyFrom(centre(l.detCell!));
    this.detCellNode.eventMode = 'none';
    this.board.addChild(this.detCellNode);
    this.detNodes = l.dets!.map((r, i) => this.rebusNode(r, () => void this.tapDet(i)));
    this.redrawDet();
  }

  private redrawDet() {
    const l = this.layoutNow;
    if (!l?.dets) return;
    const s = this.detNow;
    const clear = (n: Container | null) => {
      if (n) for (const ch of n.removeChildren()) ch.destroy({ children: true });
    };
    clear(this.soundNode);
    this.soundNode?.addChild(rebusCellArt(l.soundCell!.w, s.sound));
    clear(this.detCellNode);
    this.detCellNode?.addChild(detCellArt(l.detCell!.w, s.stamped));
    DET_SIGNS.forEach((id, i) => {
      const node = this.detNodes[i];
      if (!node) return;
      clear(node);
      node.addChild(detSignArt(id, l.dets![i].w));
    });
  }

  private async sayDetSentence() {
    if (this.finished) return;
    await this.ctx.say('rt.rebus.sentence', { sentence: this.detNow.text });
  }

  /** Tapping the sound-sign says its name: free, as often as she likes. */
  private tapDetSound() {
    if (this.finished || this.busy || this.brief.id !== 'determinative') return;
    this.pulse(this.soundNode);
    sfx.pop(3);
    void this.ctx.say('rt.rebus.sign', { sign: SIGN_NAMES[this.detNow.sound] });
  }

  /** A meaning-sign is the commit: the right one is stamped beside the sound-sign; a wrong one is one miss. */
  private async tapDet(i: number) {
    if (this.finished || this.busy || this.brief.id !== 'determinative') return;
    const pick = DET_SIGNS[i];
    const r = pickDeterminative(this.detNow, pick);
    if (r.result === 'none') return;
    this.pulse(this.detNodes[i]);
    const before = this.detNow;
    this.dets[this.cartIndex] = r.state;
    const epoch = this.epoch;
    this.busy = true;
    if (r.result === 'right') {
      sfx.sparkle();
      this.redrawDet();
      this.pulse(this.detCellNode);
      await this.ctx.say('rt.det.right', { sign: DET_NAMES[pick] });
      if (!this.live(epoch)) return;
      void this.nextDet();
      return;
    }
    sfx.boing();
    await this.ctx.say('rt.det.wrong', { sign: DET_NAMES[pick] });
    if (!this.live(epoch)) return;
    await this.sayDetSentence();
    if (!this.live(epoch)) return;
    if (r.state.glowing && !before.glowing) await this.ctx.say('rt.det.help');
    if (!this.live(epoch)) return;
    this.busy = false;
    if (this.relayout) this.build();
  }

  /** The next sentence, or the round is done. */
  private async nextDet() {
    if (this.cartIndex + 1 >= this.dets.length) {
      this.celebrate();
      return;
    }
    this.cartIndex++;
    this.busy = false;
    this.build();
    sfx.ratchet(3);
    await this.ctx.say('rt.history.det');
    if (!this.alive || this.finished) return;
    await this.sayDetSentence();
  }

  /** The glow points at the right meaning-sign. */
  private detGlowRect(): Rect | null {
    const l = this.layoutNow;
    const s = this.dets[this.cartIndex];
    if (!l?.dets || !s || s.done || !s.glowing) return null;
    return l.dets[DET_SIGNS.indexOf(determinativeHint(s))];
  }
  /** The pet's Help: the sentence's one hint if not yet spent, and what the glow points at. */
  askForHint() {
    if (this.finished || this.busy) return;
    if (this.brief.id === 'rebus') {
      if (this.rebusNow.done) return;
      this.rebuses[this.cartIndex] = askRebus(this.rebusNow);
      void this.sayRebusHelp();
      return;
    }
    if (this.detNow.done) return;
    this.dets[this.cartIndex] = askDeterminative(this.detNow);
    void this.ctx.say('rt.det.help');
  }

  update(dt: number) {
    this.clock += dt;
    if (this.relayout && !this.busy && !this.finished) this.build();
    this.glow.clear();
    if (this.finished || !this.layoutNow || this.busy) return;
    const r = 1 + 0.05 * Math.sin(this.clock * 5);
    const glowRect = this.brief.id === 'rebus' ? this.rebusGlowRect() : this.detGlowRect();
    if (glowRect)
      this.glow
        .roundRect(glowRect.x - 10 * r, glowRect.y - 10 * r, glowRect.w + 20 * r, glowRect.h + 20 * r, 28)
        .stroke({ width: 8, color: swatch.yellow.fill });
  }

  /** Guided first play points at the bot's next move: `autotouch` here only reads the board. */
  showMove(): TouchIntent | null {
    return this.autotouch();
  }

  /** The ghost finger: the glow's move every time (lift, place, Read; the right meaning-sign). Never a wrong answer. */
  autotouch(): TouchIntent | null {
    if (this.finished || this.busy || !this.layoutNow) return null;
    if (this.brief.id === 'rebus') {
      const s = this.rebusNow;
      if (s.done) return null;
      const h = rebusHint(s);
      const node =
        h.action === 'lift'
          ? this.slotNodes[h.slot]
          : h.action === 'place'
            ? this.trayNodes[s.tray.indexOf(h.sign)]
            : this.readNode;
      return node ? { tap: { on: node }, pause: 0.8 } : null;
    }
    const s = this.detNow;
    if (s.done) return null;
    const node = this.detNodes[DET_SIGNS.indexOf(determinativeHint(s))];
    return node ? { tap: { on: node }, pause: 0.8 } : null;
  }
}
