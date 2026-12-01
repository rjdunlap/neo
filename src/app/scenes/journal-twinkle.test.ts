import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
// Text can't be measured without a canvas; a card's name pill only needs a place.
vi.mock('../../ui/text', async (real) => {
  const { Container } = await import('pixi.js');
  return { ...(await real<object>()), label: () => new Container(), namePill: () => new Container() };
});
import { computeView } from '../../engine/view';
import { defaults } from '../../progress/save';
import { store } from '../../progress/store';
import { sceneFixture } from '../../test-support/scenes';
import { LibraryScene } from './LibraryScene';
import { PlayScene } from './PlayScene';

const keep = sceneFixture();

function fakeApp() {
  return {
    go: {
      hub: vi.fn(),
      room: vi.fn(),
      library: vi.fn(),
      journal: vi.fn(),
      friends: vi.fn(),
      picnic: vi.fn(),
      woodland: vi.fn(),
      melody: vi.fn(),
      invitations: vi.fn(),
      book: vi.fn(),
    },
    view: computeView(1024, 768),
    creatureWorld: true,
    scene: null as unknown,
    paused: false,
  };
}

describe('the journal new-find twinkle at the root', () => {
  beforeEach(() => {
    vi.stubGlobal('window', Object.assign(new EventTarget(), { setTimeout, clearTimeout }));
    vi.stubGlobal('document', new EventTarget());
    store.data = defaults();
    store.data.profile.band = 'preschool';
  });

  afterEach(async () => {
    await keep.cleanup();
    vi.unstubAllGlobals();
    vi.restoreAllMocks();
  });

  it('twinkles creature play books and only the Library Journal card while journal.seen is behind finds', () => {
    const app = fakeApp();

    const emptyPlay = keep(new PlayScene(app as never));
    emptyPlay.init();
    expect(emptyPlay.booksSparkle).toBeNull();

    const emptyLibrary = keep(new LibraryScene(app as never));
    emptyLibrary.init();
    expect(emptyLibrary.cards.some((c) => c.sparkle !== null)).toBe(false);

    store.data.journal = { found: ['sink-float:cork'], seen: 0 };

    const unseenPlay = keep(new PlayScene(app as never));
    unseenPlay.init();
    expect(unseenPlay.booksSparkle).not.toBeNull();
    expect(unseenPlay.booksSparkle?.parent).toBe(unseenPlay.books);
    expect(unseenPlay.booksSparkle?.eventMode).toBe('none');
    const playRot = unseenPlay.booksSparkle!.rotation;
    unseenPlay.update(0.25);
    expect(unseenPlay.booksSparkle!.rotation).not.toBe(playRot);

    const unseenLibrary = keep(new LibraryScene(app as never));
    unseenLibrary.init();
    expect(unseenLibrary.cards.filter((c) => c.sparkle !== null).map((c) => c.book)).toEqual(['journal']);
    const journalCard = unseenLibrary.cards.find((c) => c.book === 'journal')!;
    expect(journalCard.sparkle?.parent).toBe(journalCard.node);
    expect(journalCard.sparkle?.eventMode).toBe('none');
    const libRot = journalCard.sparkle!.rotation;
    unseenLibrary.update(0.25);
    expect(journalCard.sparkle!.rotation).not.toBe(libRot);

    store.openJournal();

    const seenPlay = keep(new PlayScene(app as never));
    seenPlay.init();
    expect(seenPlay.booksSparkle).toBeNull();

    const seenLibrary = keep(new LibraryScene(app as never));
    seenLibrary.init();
    expect(seenLibrary.cards.some((c) => c.sparkle !== null)).toBe(false);
  });
});
