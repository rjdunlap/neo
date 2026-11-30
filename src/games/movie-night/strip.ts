/**
 * The accounting Movie Night's strip rounds share (levels 4–8: `CutRound` in `cut.ts`, `FrameRound` in `frame.ts`): an
 * Undo history of snapshots, one playback at a time, and only a completed, judged Premiere counting. The first failed
 * Premiere is free; from the second each counts a miss, and the second also turns on the automatic hint (one hint).
 * Watch, auditions and edits never miss. A round's own edits, Help and judging live in its subclass.
 */
export type RunKind = 'watch' | 'premiere' | 'audition';

export abstract class StripRound<Snapshot> {
  readonly history: Snapshot[] = [];
  misses = 0;
  hints = 0;
  failures = 0;
  automaticHint = false;
  qualified = false;
  finished = false;
  destroyed = false;
  private run: { kind: RunKind; snapshot: Snapshot } | null = null;

  /** A copy of the editable state, for Undo and for judging a run. */
  protected abstract snapshot(): Snapshot;
  protected abstract restore(s: Snapshot): void;
  /** Premiere needs every slot full; Watch needs something to show. */
  protected abstract canPremiere(): boolean;
  protected abstract canWatch(): boolean;

  get busy() {
    return this.run !== null;
  }
  protected get locked() {
    return this.busy || this.finished || this.destroyed;
  }
  /** Record an Undo step before an edit; any edit needs a new Premiere. */
  protected save() {
    this.history.push(this.snapshot());
    this.qualified = false;
  }
  undo() {
    if (this.locked || !this.history.length) return false;
    this.restore(this.history.pop()!);
    this.qualified = false;
    return true;
  }
  /** Watch is free for any nonempty strip; Premiere is offered only when every slot is full. */
  begin(kind: RunKind) {
    if (this.locked) return false;
    if (kind === 'premiere' && !this.canPremiere()) return false;
    if (kind === 'watch' && !this.canWatch()) return false;
    this.run = { kind, snapshot: this.snapshot() };
    return true;
  }
  /** End the run in progress and return what it played, or null when none was playing. */
  protected endRun() {
    const run = this.run;
    if (!run || this.destroyed) return null;
    this.run = null;
    return run;
  }
  /** Count a judged Premiere. */
  protected judged(ok: boolean) {
    this.qualified = ok;
    if (ok) return;
    this.failures++;
    if (this.failures >= 2) this.misses++;
    if (this.failures === 2) {
      this.hints++;
      this.automaticHint = true;
    }
  }
  stop() {
    this.run = null;
  }
  bow() {
    if (this.busy || !this.qualified || this.finished || this.destroyed) return null;
    this.finished = true;
    return { misses: this.misses, hints: this.hints };
  }
  destroy() {
    this.destroyed = true;
    this.stop();
  }
}
