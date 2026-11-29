import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { bindNoteAutoSave, INPUT_SAVE_MS } from './playtest-sheet';

function fakeDoc(hidden = false) {
  const target = new EventTarget();
  return Object.assign(target, { hidden }) as unknown as EventTarget &
    Pick<Document, 'addEventListener' | 'removeEventListener'> & { hidden: boolean };
}

describe('bindNoteAutoSave (G1)', () => {
  beforeEach(() => vi.useFakeTimers());
  afterEach(() => vi.useRealTimers());

  it('debounces rapid input events into one save after INPUT_SAVE_MS', () => {
    const save = vi.fn();
    const doc = fakeDoc(false);
    const win = new EventTarget();
    const auto = bindNoteAutoSave(save, INPUT_SAVE_MS, doc, win as unknown as Window);

    auto.schedule();
    vi.advanceTimersByTime(INPUT_SAVE_MS - 50);
    auto.schedule();
    vi.advanceTimersByTime(INPUT_SAVE_MS - 50);
    expect(save).not.toHaveBeenCalled();

    vi.advanceTimersByTime(50);
    expect(save).toHaveBeenCalledTimes(1);
    auto.dispose();
  });

  it('flushes immediately when the tab hides or pagehide fires, and cancels pending debounce', () => {
    const save = vi.fn();
    const doc = fakeDoc(false);
    const win = new EventTarget();
    const auto = bindNoteAutoSave(save, INPUT_SAVE_MS, doc, win as unknown as Window);

    auto.schedule();
    doc.hidden = false;
    doc.dispatchEvent(new Event('visibilitychange'));
    expect(save).not.toHaveBeenCalled();

    doc.hidden = true;
    doc.dispatchEvent(new Event('visibilitychange'));
    expect(save).toHaveBeenCalledTimes(1);

    vi.advanceTimersByTime(INPUT_SAVE_MS);
    expect(save).toHaveBeenCalledTimes(1);

    win.dispatchEvent(new Event('pagehide'));
    expect(save).toHaveBeenCalledTimes(2);
    auto.dispose();
  });

  it('clears timers and detaches listeners on dispose()', () => {
    const save = vi.fn();
    const doc = fakeDoc(true);
    const win = new EventTarget();
    const auto = bindNoteAutoSave(save, INPUT_SAVE_MS, doc, win as unknown as Window);

    auto.schedule();
    auto.dispose();

    vi.advanceTimersByTime(INPUT_SAVE_MS * 2);
    doc.dispatchEvent(new Event('visibilitychange'));
    win.dispatchEvent(new Event('pagehide'));
    expect(save).not.toHaveBeenCalled();
  });
});
