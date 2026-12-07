import { Container, Graphics } from 'pixi.js';
import { swatch } from '../../art/palette';
import { label } from '../../ui/text';
import { badgeArt, dropArt, placeIcon, sunArt } from './art';
import { SUNSET_CARDS, type CardId, type Shelf } from './sunset-logic';

export const SHELF_NAME: Record<Shelf, string> = { moves: 'Moves on', stays: 'Still here' };
export const SHELF_COLOR = { moves: 'blue', stays: 'purple' } as const;

export function shelfMark(shelf: Shelf): Graphics {
  const color = swatch[SHELF_COLOR[shelf]];
  const icon = new Graphics().circle(0, 0, 13).fill(color.light).stroke({ width: 3, color: color.line });
  if (shelf === 'stays') return icon.circle(0, 2, 5).fill(color.line);
  return icon
    .moveTo(0, 0)
    .lineTo(25, 0)
    .lineTo(18, -7)
    .moveTo(25, 0)
    .lineTo(18, 7)
    .stroke({ width: 4, color: color.line, cap: 'round', join: 'round' });
}

export class SunsetPicture extends Container {
  private readonly trace = new Graphics();
  private readonly marker;
  private readonly startPoint: { x: number; y: number };
  private readonly end: { x: number; y: number };
  private readonly bend: number;
  private readonly leaves: boolean;

  constructor(id: CardId) {
    super();
    this.eventMode = 'none';
    const { place, shelf } = SUNSET_CARDS[id];
    const landscape = placeIcon(place, 95);
    const detail = new Graphics();
    let x = 0;
    let y = 0;
    let dx = 7;
    let dy = 2;
    let bend = 0;
    switch (id) {
      case 'rain-cloud':
        for (const rainX of [-28, -14, 17, 30]) detail.moveTo(rainX, 19).lineTo(rainX - 4, 32);
        detail.stroke({ width: 3, color: swatch.blue.line, cap: 'round' });
        y = 4;
        dy = 35;
        break;
      case 'river-mouth':
        detail
          .roundRect(25, 9, 36, 26, 8)
          .fill(swatch.blue.light)
          .moveTo(34, 9)
          .lineTo(34, 33)
          .stroke({ width: 3, color: swatch.blue.line });
        x = 18;
        y = 20;
        dx = 33;
        break;
      case 'cold-snow':
      case 'thawing-snow': {
        const thaw = id === 'thawing-snow';
        const weather = badgeArt(thaw ? 'warm' : 'cold', 26);
        weather.position.set(40, -16);
        this.addChild(weather);
        y = -19;
        if (thaw) {
          x = 8;
          dx = 24;
          dy = 52;
          bend = -22;
          detail
            .moveTo(x, y)
            .quadraticCurveTo(x + dx / 2 + bend, y + dy / 2, x + dx, y + dy)
            .stroke({ width: 4, color: swatch.blue.line, cap: 'round' });
        } else {
          dx = 0;
          dy = 0;
        }
        break;
      }
      case 'deep-ground':
        y = 24;
        for (const [rx, ry] of [
          [-27, 11],
          [-15, 25],
          [16, 15],
          [25, 27],
        ])
          detail.ellipse(rx, ry, 4, 3).fill(swatch.brown.line);
        break;
      case 'deep-sea':
        detail.roundRect(-43, 9, 86, 26, 10).fill(swatch.blue.fill);
        y = 23;
        dx = 10;
        break;
    }
    this.startPoint = { x, y };
    this.end = { x: x + dx, y: y + dy };
    this.bend = bend;
    this.leaves = shelf === 'moves';
    this.marker = dropArt(id === 'cold-snow' ? 'ice' : 'liquid', 16);
    this.addChildAt(landscape, 0);
    this.addChild(detail, this.trace, this.marker);
    this.progress(0);
  }

  private point(t: number) {
    return {
      x: this.startPoint.x + (this.end.x - this.startPoint.x) * t + 2 * this.bend * t * (1 - t),
      y: this.startPoint.y + (this.end.y - this.startPoint.y) * t,
    };
  }

  progress(t: number) {
    const { x: ox, y: oy } = this.startPoint;
    const { x, y } = this.point(t);
    this.marker.position.set(x, y);
    this.trace.clear();
    if (t > 0 && this.leaves) {
      this.trace.moveTo(ox, oy);
      const segments = this.bend ? 6 : 1;
      for (let step = 1; step <= segments; step++) {
        const point = this.point((t * step) / segments);
        this.trace.lineTo(point.x, point.y);
      }
      const here = this.point(t * 0.98);
      const angle = Math.atan2(y - here.y, x - here.x);
      this.trace
        .lineTo(x - 9 * Math.cos(angle - 0.64), y - 9 * Math.sin(angle - 0.64))
        .moveTo(x, y)
        .lineTo(x - 9 * Math.cos(angle + 0.64), y - 9 * Math.sin(angle + 0.64))
        .stroke({ width: 4, color: swatch.blue.line, cap: 'round', join: 'round' });
    }
    this.trace
      .circle(ox, oy, 13)
      .stroke({ width: 3, color: !this.leaves && t > 0 ? swatch.yellow.line : swatch.purple.line });
  }
}

export function sunsetClock() {
  const clock = new Container();
  clock.eventMode = 'none';
  const day = sunArt();
  day.scale.set(0.44);
  const horizon = new Graphics().roundRect(-38, 2, 76, 11, 5).fill(swatch.orange.line);
  const caption = label('By sunset', 24);
  caption.y = 31;
  clock.addChild(day, horizon, caption);
  return { clock, day };
}
