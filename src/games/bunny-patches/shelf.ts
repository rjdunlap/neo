import { Container, Rectangle } from 'pixi.js';
import { meadowHintCount, meadowSelection, type FinishedMeadows } from '../../content/finished-meadows';
import { onTap } from '../../engine/input';
import type { View } from '../../engine/view';
import { label } from '../../ui/text';
import { tile } from '../shared';
import type { TouchIntent } from '../types';
import { SHELF_BUTTON, SHELF_CARD, SHELF_NAV, shelfLayout } from './layout';
import type { ParMeadow } from './par-meadows';
import { meadowPreview } from './patch-art';

export class MeadowShelf {
  readonly root = new Container();
  private readonly next;
  private readonly finished;
  private browsing: boolean;
  private page = 0;
  private primary: Container | null = null;

  constructor(
    private readonly best: FinishedMeadows,
    private readonly open: (meadow: ParMeadow) => void,
    private readonly announce: (browsing: boolean) => void,
    view: View,
  ) {
    const { next, finished } = meadowSelection(best);
    this.next = next;
    this.finished = finished;
    this.browsing = !next;
    this.resize(view);
  }

  get hasNext() {
    return !!this.next;
  }

  resize(view: View) {
    if (!this.root.visible) return;
    this.root.removeChildren().forEach((node) => node.destroy({ children: true }));
    const layout = shelfLayout(view);
    const title = label(this.browsing ? 'Finished meadows' : 'Big meadow par', 39);
    title.position.set(layout.x, layout.title);
    this.root.addChild(title);
    const button = (text: string, x: number, y: number, action: () => void, size = SHELF_BUTTON) => {
      const b = this.target(x, y, size, action);
      b.addChild(label(text, 24));
      return b;
    };
    if (!this.browsing && this.next) {
      const next = this.next;
      this.primary = button('Next meadow', layout.x, layout.menu[0], () => this.open(next));
      button('Finished meadows', layout.x, layout.menu[1], () => {
        this.browsing = true;
        this.resize(view);
        this.announce(true);
      });
      return;
    }
    const offset = this.page * 4;
    this.primary = null;
    this.finished.slice(offset, offset + 4).forEach((meadow, i) => {
      const { x, y } = layout.cards[i];
      const card = this.target(x, y, SHELF_CARD, () => this.open(meadow));
      const title = label(`Meadow ${meadow.id}`, 24);
      title.position.set(0, -68);
      const preview = meadowPreview(meadow.board);
      preview.y = 5;
      const tally = label(`Best ${meadowHintCount(this.best[meadow.id]!)} · par ${meadow.par}`, 20);
      tally.position.set(0, 77);
      card.addChild(preview, title, tally);
      this.primary ??= card;
    });
    if (this.hasNext)
      button(
        'Back',
        layout.x,
        layout.footer,
        () => {
          this.browsing = false;
          this.page = 0;
          this.resize(view);
          this.announce(false);
        },
        SHELF_NAV,
      );
    if (this.page > 0)
      button(
        'Previous',
        layout.x - layout.navOffset,
        layout.footer,
        () => {
          this.page--;
          this.resize(view);
        },
        SHELF_NAV,
      );
    if (offset + 4 < this.finished.length)
      button(
        'Next',
        layout.x + layout.navOffset,
        layout.footer,
        () => {
          this.page++;
          this.resize(view);
        },
        SHELF_NAV,
      );
  }

  private target(x: number, y: number, { w, h }: { w: number; h: number }, action: () => void) {
    const node = new Container();
    node.position.set(x, y);
    node.addChild(tile(w, h, 'white'));
    node.hitArea = new Rectangle(-w / 2, -h / 2, w, h);
    onTap(node, action);
    this.root.addChild(node);
    return node;
  }

  autoTouch(): TouchIntent | null {
    return this.primary ? { tap: { on: this.primary }, pause: 0.4 } : null;
  }

  destroy() {
    this.root.destroy({ children: true });
  }
}
