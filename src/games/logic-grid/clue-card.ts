/** Mystery Grid's clue cards, the sizes they share with the board, and the wording of its written clues. */
import { Container, Graphics, Rectangle } from 'pixi.js';
import type { CritterName } from '../../art/critter';
import { cream, ink, swatch } from '../../art/palette';
import { SCRIPT, type LineId } from '../../content/voice-script';
import { label } from '../../ui/text';
import { HATS, isTime, type Board, type Clue, type Time } from './logic';
import { friendArt } from './common';
import { card, HAT_NAME, hatArt, itemArt, placeArt, SQ } from './art';

export const CARD_W = 220;
/**
 * Level 5's narrower clue cards, so five fit in one row under the two blocks, and level 6's, two wide beside the 4 by 4 (the
 * written clue shows in the caption below them).
 */
export const CARD_S = 128;
/** A case-file square on a phone, which a written clue's card matches in height. */
export const PHONE_CELL = 88;
/** A written clue's card in the case file's list: 212 by 64, so the column fits beside the L at 1024 across. */
export const LINE_H = 64;

export const nameOf = (f: CritterName) => f[0].toUpperCase() + f.slice(1);

/** How a time is said in a clue: "at dawn", "in the morning". */
export const WHEN: Record<Time, string> = {
  dawn: 'at dawn',
  morning: 'in the morning',
  noon: 'at noon',
  afternoon: 'in the afternoon',
  evening: 'in the evening',
};

/** Levels 5–6 use the narrow cards and print the written clue under them; level 7 lists its written clues. */
export const narrow = (b: Board) => !!b.items || b.friends.length > 3;
/** Levels 5–6: the written clue in a caption under the cards (level 7's cards are the written clues). */
export const captioned = (b: Board) => narrow(b) && !b.case;

/** Fills a line's slots, for the written clue under the narrow cards. */
export const written = (id: LineId, vars: Record<string, string>) =>
  SCRIPT[id][0].replace(/\{(\w+)\}/g, (_, k: string) => vars[k] ?? k);

/**
 * Level 7's written clues, in the past tense of a case file: places ("Cat was at the pond"), snacks ("Cat brought the pear"),
 * snack and place ("The pear was at the pond"; "The friend at the pond did not bring the pear"), by hat, and this-or-that.
 */
export function caseLine(c: Clue, b: Board): [LineId, Record<string, string>] {
  const friend = (f: number, hat?: true): Record<string, string> =>
    hat && b.hats ? { hat: HAT_NAME[HATS[b.hats[f]].color] } : { friend: nameOf(b.friends[f]) };
  if (c.kind === 'apart') return ['lg.case.without', { place: b.places[c.place], item: b.items![c.item] }];
  if (b.times || c.kind === 'order' || c.kind === 'pair' || c.kind === 'next' || c.kind === 'between')
    return timeLine(c, b, friend);
  const has = c.block === 1;
  const what = (i: number) => (has ? b.items![i] : b.places[i]);
  const by = (hat?: true) => (hat && b.hats ? 'hat.' : '');
  if (c.kind === 'neither')
    return [
      has ? 'lg.case.neither.has' : 'lg.case.neither',
      {
        friend: nameOf(b.friends[c.friend]),
        nor: nameOf(b.friends[c.nor]),
        [has ? 'item' : 'place']: what(c.place),
      },
    ];
  if (c.kind === 'either')
    return [
      `lg.case.${by(c.hat)}either${has ? '.has' : ''}` as LineId,
      { ...friend(c.friend, c.hat), [has ? 'item' : 'place']: what(c.place), or: what(c.or) },
    ];
  if (c.block === 2)
    return [
      c.kind === 'direct' ? 'lg.case.with' : 'lg.case.without',
      { item: b.items![c.friend], place: b.places[c.place] },
    ];
  const kind = has ? (c.kind === 'direct' ? 'has' : 'hasnot') : c.kind;
  return [
    `lg.case.${by(c.hat)}${kind}` as LineId,
    { ...friend(c.friend, c.hat), [has ? 'item' : 'place']: what(c.place) },
  ];
}

/**
 * Level 8's written clues: places as level 7's, times with "came" ("Cat came at noon"; "Whoever was at the pond came in the
 * evening"), order ("Bear came before Duck"; "Pig came right after Cat"; "Pig came two steps after Cat") and the unaligned
 * pair ("Of Cat and the friend at the pond, one came at dawn and one at noon").
 */
export function timeLine(
  c: Exclude<Clue, { kind: 'apart' }>,
  b: Board,
  friend: (f: number, hat?: true) => Record<string, string>,
): [LineId, Record<string, string>] {
  const when = (t: number) => WHEN[b.items![t] as Time];
  const name = (f: number) => nameOf(b.friends[f]);
  const by = (hat?: true) => (hat && b.hats ? 'hat.' : '');
  if (c.kind === 'order') {
    if (!c.by) return ['lg.case.before', { friend: name(c.friend), later: name(c.later) }];
    return [
      c.by === 1 ? 'lg.case.after1' : 'lg.case.after2',
      { friend: name(c.friend), later: name(c.later) },
    ];
  }
  if (c.kind === 'next') return ['lg.case.next', { friend: name(c.friend), other: name(c.other) }];
  if (c.kind === 'between')
    return ['lg.case.between', { friend: name(c.friend), a: name(c.a), b: name(c.b) }];
  if (c.kind === 'pair')
    return [
      'lg.case.pair',
      { friend: name(c.friend), place: b.places[c.place], when: when(c.time), or: when(c.or) },
    ];
  if (c.kind === 'neither') {
    if (c.block === 1)
      return ['lg.case.neither.came', { friend: name(c.friend), nor: name(c.nor), when: when(c.place) }];
    return ['lg.case.neither', { friend: name(c.friend), nor: name(c.nor), place: b.places[c.place] }];
  }
  if (c.kind === 'either') {
    if (c.block === 1)
      return [
        `lg.case.${by(c.hat)}either.came` as LineId,
        { ...friend(c.friend, c.hat), when: when(c.place), or: when(c.or) },
      ];
    return [
      `lg.case.${by(c.hat)}either` as LineId,
      { ...friend(c.friend, c.hat), place: b.places[c.place], or: b.places[c.or] },
    ];
  }
  if (c.block === 2)
    return [
      c.kind === 'direct' ? 'lg.case.whenat' : 'lg.case.whenatnot',
      { when: when(c.friend), place: b.places[c.place] },
    ];
  if (c.block === 1)
    return [
      `lg.case.${by(c.hat)}${c.kind === 'direct' ? 'came' : 'camenot'}` as LineId,
      { ...friend(c.friend, c.hat), when: when(c.place) },
    ];
  return [
    `lg.case.${by(c.hat)}${c.kind}` as LineId,
    { ...friend(c.friend, c.hat), place: b.places[c.place] },
  ];
}

/**
 * A clue's picture card: the friend (or just their hat), a green check or a red cross, and the place or item. Level 5's
 * different-person card shows the place, a red cross and the item. Level 6's either-or card shows the friend and their two
 * places with a small "or" between; its neither-nor card shows both friends, a red cross and the place. Levels 5–6's cards are
 * narrower (`CARD_S`), drawn at 0.66.
 */
export class ClueCard extends Container {
  readonly glow = new Graphics();
  private written?: { face: Graphics; text: ReturnType<typeof label>; width: number; height: number };
  constructor(
    readonly clue: Clue,
    b: Board,
    text?: string,
    width = 0,
  ) {
    super();
    if (text !== undefined) {
      // Level 7: a written clue on a plain strip, spoken again when tapped.
      this.glow.visible = false;
      const t = label(text, 16, ink, '500');
      t.style.wordWrap = true;
      t.style.align = 'left';
      t.anchor.set(0, 0.5);
      t.eventMode = 'none';
      const face = new Graphics();
      this.written = { face, text: t, width: 0, height: 0 };
      this.addChild(this.glow, face, t);
      this.setWrittenSize(width, LINE_H);
      return;
    }
    const w = narrow(b) ? CARD_S : CARD_W;
    const small = w < CARD_W;
    /** The three pictures' centres, and the scale of the pictures beside the full-size card's. */
    const [x0, x1, x2] = small ? [32, 66, 100] : [48, 110, 170];
    const k = small ? 0.66 : 1;
    this.glow.roundRect(-12, -12, w + 24, SQ + 24, 28).fill({ color: 0xfff3a0, alpha: 0.95 });
    this.glow.visible = false;
    this.addChild(this.glow, card({ fill: cream, line: swatch.purple.line }, w, SQ));
    this.hitArea = new Rectangle(0, 0, w, SQ);
    if (clue.kind === 'either' || clue.kind === 'neither') {
      this.drawThisOrThat(clue, b, k);
      return;
    }
    // Level 10's before/after card: the earlier friend left, an arc from a low sun to a setting sun, the later friend right.
    if (clue.kind === 'order' && b.timeCols) {
      this.drawOrder(clue, b, k);
      return;
    }
    // Level 8's order and pair clues and level 9's next and between are only ever written (the text path above).
    if (clue.kind === 'order' || clue.kind === 'pair' || clue.kind === 'next' || clue.kind === 'between')
      return;
    let who: Container;
    if (clue.kind === 'apart') {
      who = placeArt(b.places[clue.place]);
      who.scale.set(0.8 * k);
      who.position.set(x0, 50 - 4 * k);
    } else if (clue.hat && b.hats) {
      who = hatArt(b.hats[clue.friend]);
      who.scale.set(0.36 * k);
      who.position.set(x0, 46 + 100 * k);
    } else {
      const f = friendArt(b.friends[clue.friend], 0.32 * k);
      f.alive = false;
      f.position.set(x0, small ? 82 : 92);
      who = f;
    }
    const sign = new Graphics();
    if (clue.kind === 'direct')
      sign
        .circle(0, 0, 20)
        .fill(swatch.green.fill)
        .moveTo(-9, 0)
        .lineTo(-2, 8)
        .lineTo(10, -8)
        .stroke({ width: 6, color: 0xffffff, cap: 'round', join: 'round' });
    else
      sign
        .circle(0, 0, 20)
        .fill(swatch.red.fill)
        .moveTo(-8, -8)
        .lineTo(8, 8)
        .moveTo(8, -8)
        .lineTo(-8, 8)
        .stroke({ width: 6, color: 0xffffff, cap: 'round' });
    sign.scale.set(small ? 0.75 : 1);
    sign.position.set(x1, 50);
    let what: Container;
    const item = clue.kind === 'apart' ? clue.item : clue.block ? clue.place : -1;
    if (item >= 0) {
      what = itemArt(b.items![item]);
      what.scale.set(what.scale.x * k);
      what.position.set(x2, 50);
    } else {
      what = placeArt(b.places[clue.place]);
      // Level 10's time picture is a little larger, so the small sun reads on the narrow card.
      const time = isTime(b.places[clue.place]);
      what.scale.set((time ? 0.84 : 0.8) * k);
      what.position.set(time ? x2 + 3 : x2, time ? 52 : 46);
    }
    for (const x of [who, sign, what]) x.eventMode = 'none';
    this.addChild(who, sign, what);
  }

  setWrittenSize(width: number, height: number) {
    const written = this.written;
    if (!written || (written.width === width && written.height === height)) return;
    written.width = width;
    written.height = height;
    this.glow
      .clear()
      .roundRect(-6, -6, width + 12, height + 12, 16)
      .fill({ color: 0xfff3a0, alpha: 0.95 });
    written.face
      .clear()
      .roundRect(0, 0, width, height, 12)
      .fill(cream)
      .stroke({ width: 4, color: swatch.purple.line });
    const { text } = written;
    text.style.wordWrapWidth = width - 20;
    text.style.fontSize = height === PHONE_CELL && width >= 240 ? 20 : 16;
    text.style.lineHeight = text.style.fontSize + 3;
    text.position.set(10, height / 2);
    text.scale.set(1);
    if (height === PHONE_CELL && text.height > height - 8) text.scale.set((height - 8) / text.height);
    this.hitArea = new Rectangle(0, 0, width, height);
  }

  /**
   * Level 10: both wordings draw one picture, earlier friend on the left, so "after" reads as "before" said the other way
   * round. The friend the sentence names first wears a soft ring.
   */
  private drawOrder(clue: Extract<Clue, { kind: 'order' }>, b: Board, k: number) {
    const parts: Container[] = [];
    const xs = [30, 98];
    [clue.friend, clue.later].forEach((f, i) => {
      const c = friendArt(b.friends[f], 0.28 * k);
      c.alive = false;
      c.position.set(xs[i], 90);
      parts.push(c);
    });
    const ring = new Graphics()
      .circle(xs[clue.said === 'after' ? 1 : 0], 68, 27)
      .stroke({ width: 4, color: swatch.purple.line, alpha: 0.75 });
    const arc = new Graphics()
      .moveTo(28, 20)
      .quadraticCurveTo(64, -12, 98, 18)
      .stroke({ width: 4, color: swatch.brown.line, cap: 'round' })
      .moveTo(88, 19)
      .lineTo(99, 19)
      .lineTo(97, 8)
      .stroke({ width: 4, color: swatch.brown.line, cap: 'round', join: 'round' });
    // A low morning sun at the arc's start, a setting sun (half under the hill line) at its end.
    const suns = new Graphics()
      .circle(16, 24, 9)
      .fill(swatch.yellow.fill)
      .stroke({ width: 3, color: swatch.yellow.line })
      .circle(112, 26, 9)
      .fill(swatch.orange.fill)
      .stroke({ width: 3, color: swatch.orange.line })
      .roundRect(100, 28, 26, 7, 3)
      .fill(swatch.green.fill);
    parts.unshift(ring);
    parts.push(arc, suns);
    for (const x of parts) x.eventMode = 'none';
    this.addChild(...parts);
  }

  private drawThisOrThat(clue: Extract<Clue, { kind: 'either' | 'neither' }>, b: Board, k: number) {
    const parts: Container[] = [];
    const place = (p: number, x: number, y: number) => {
      const a = placeArt(b.places[p]);
      a.scale.set(0.55 * k);
      a.position.set(x, y);
      parts.push(a);
    };
    const friend = (f: number, x: number) => {
      const c = friendArt(b.friends[f], 0.26 * k);
      c.alive = false;
      c.position.set(x, 84);
      parts.push(c);
    };
    if (clue.kind === 'either') {
      if (clue.hat && b.hats) {
        const h = hatArt(b.hats[clue.friend]);
        // The dome sits about 260 above the hat's origin, so this centres it on the card.
        h.scale.set(0.4 * k);
        h.position.set(32, 50 + 104 * k);
        parts.push(h);
      } else friend(clue.friend, 26);
      place(clue.place, 76, 22);
      place(clue.or, 76, 70);
      const or = label('or', 18, ink);
      or.position.set(112, 50);
      parts.push(or);
    } else {
      friend(clue.friend, 24);
      friend(clue.nor, 62);
      const sign = new Graphics()
        .circle(0, 0, 20)
        .fill(swatch.red.fill)
        .moveTo(-8, -8)
        .lineTo(8, 8)
        .moveTo(8, -8)
        .lineTo(-8, 8)
        .stroke({ width: 6, color: 0xffffff, cap: 'round' });
      sign.scale.set(0.6);
      sign.position.set(102, 24);
      parts.push(sign);
      place(clue.place, 102, 60);
    }
    for (const x of parts) x.eventMode = 'none';
    this.addChild(...parts);
  }
}
