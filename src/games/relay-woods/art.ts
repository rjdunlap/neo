import { Container, Graphics } from 'pixi.js';
import { cream, ink, swatch, wood } from '../../art/palette';
import type { PixelPictureCreation } from '../../content/creations';
import { label } from '../../ui/text';
import type { Piece } from './logic';
export function mosaic(p: PixelPictureCreation, size = 64): Container {
  const n = new Container(),
    g = new Graphics();
  g.roundRect(-size / 2 - 6, -size / 2 - 6, size + 12, size + 12, 8)
    .fill(0xffffff)
    .stroke({ width: 3, color: wood.line });
  const cell = size / 6;
  for (const c of p.pixels) {
    g.rect(-size / 2 + c.x * cell, -size / 2 + c.y * cell, cell, cell).fill(swatch[c.color].fill);
    if (c.color === 'white') g.stroke({ width: Math.max(1, cell * 0.05), color: 0xd8d8e2 });
  }
  n.addChild(g);
  n.eventMode = 'none';
  return n;
}
export function resetArt() {
  const n = new Container(),
    g = new Graphics();
  g.arc(0, -6, 22, 0.3, 5.7)
    .stroke({ width: 6, color: swatch.blue.line })
    .moveTo(23, -20)
    .lineTo(23, 0)
    .lineTo(6, -6)
    .stroke({ width: 6, color: swatch.blue.line });
  n.addChild(g);
  return n;
}
export function helpArt() {
  const n = new Container();
  n.addChild(
    new Graphics()
      .circle(0, -9, 19)
      .fill(swatch.yellow.fill)
      .stroke({ width: 3, color: ink })
      .moveTo(-11, 17)
      .lineTo(11, 17)
      .stroke({ width: 6, color: ink }),
  );
  return n;
}
export function stump() {
  return new Graphics()
    .roundRect(-54, 17, 108, 42, 17)
    .fill(wood.fill)
    .stroke({ width: 4, color: wood.line })
    .ellipse(0, 18, 54, 18)
    .fill(cream)
    .stroke({ width: 4, color: wood.line });
}
/** A piece's cells drawn `cell` units each, centered on (0, 0). */
export function pieceCells(p: Piece, cell: number): Graphics {
  const g = new Graphics(),
    x0 = (-p.w * cell) / 2,
    y0 = (-p.h * cell) / 2;
  for (const c of p.cells) {
    g.rect(x0 + c.x * cell, y0 + c.y * cell, cell, cell).fill(swatch[c.color].fill);
    if (c.color === 'white') g.stroke({ width: Math.max(1, cell * 0.05), color: 0xd8d8e2 });
  }
  g.eventMode = 'none';
  return g;
}
/** A numbered piece card, `size` units square: the big number above the piece's own cells. */
export function pieceCard(p: Piece, size = 110): Container {
  const n = new Container();
  n.addChild(
    new Graphics()
      .roundRect(-size / 2, -size / 2, size, size, size * 0.14)
      .fill(0xffffff)
      .stroke({ width: 4, color: wood.line }),
  );
  const cells = pieceCells(p, (size * 0.8) / p.w);
  cells.y = size * 0.2;
  const num = label(String(p.n), size * 0.4);
  num.y = -size * 0.22;
  n.addChild(cells, num);
  return n;
}
/** One space of the frame, 300 × 100: its number while empty, the piece at full size once filled. */
export function frameSpace(n: number, piece: Piece | null): Container {
  const c = new Container();
  c.addChild(
    new Graphics()
      .rect(-150, -50, 300, 100)
      .fill(piece ? 0xffffff : cream)
      .stroke({ width: 4, color: wood.line }),
  );
  if (piece) c.addChild(pieceCells(piece, 50));
  else {
    const t = label(String(n), 46, wood.line);
    c.addChild(t);
  }
  c.eventMode = 'none';
  return c;
}
/** Level 6's pond between the two arms, where the bumped piece lands. Takes no input. */
export function pond(): Graphics {
  const g = new Graphics()
    .ellipse(0, 0, 62, 26)
    .fill(swatch.blue.fill)
    .stroke({ width: 4, color: swatch.blue.line })
    .ellipse(-18, -6, 16, 5)
    .fill(0xffffff);
  g.alpha = 0.9;
  g.eventMode = 'none';
  return g;
}
/** The friendly passing bird that bumps one piece at level 6: a small round body and two wing strokes. */
export function bird(): Graphics {
  const g = new Graphics()
    .circle(0, 0, 11)
    .fill(swatch.yellow.fill)
    .stroke({ width: 3, color: ink })
    .moveTo(-6, -4)
    .quadraticCurveTo(-20, -22, -30, -8)
    .moveTo(6, -4)
    .quadraticCurveTo(20, -22, 30, -8)
    .stroke({ width: 4, color: ink })
    .moveTo(10, 1)
    .lineTo(18, 3)
    .lineTo(10, 6)
    .fill(swatch.orange.fill);
  g.eventMode = 'none';
  return g;
}
/** The ring of droplets a splash leaves on the pond. */
export function splash(): Graphics {
  const g = new Graphics();
  for (let i = 0; i < 6; i++) {
    const a = -Math.PI + (i * Math.PI) / 5;
    g.circle(Math.cos(a) * 34, Math.sin(a) * 22 - 8, 6).fill(swatch.blue.line);
  }
  g.eventMode = 'none';
  return g;
}
