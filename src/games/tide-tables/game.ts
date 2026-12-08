import { Container, Graphics, Rectangle } from 'pixi.js';
import { cream, ink, swatch } from '../../art/palette';
import { sfx } from '../../audio/sfx';
import { voice } from '../../audio/voice';
import type { LineId } from '../../content/voice-script';
import { onTap } from '../../engine/input';
import type { View } from '../../engine/view';
import { hinted, missEvery, newTally, tally } from '../../progress/coach';
import { label } from '../../ui/text';
import { jobArt } from '../tide-line/art';
import type { Game, GameContext, GameModule, TouchIntent } from '../types';
import { tableLayout } from './layout';
import {
  BOAT_MIN,
  HARBORS,
  MAX_CHANGES,
  HARBOR_NAMES,
  SHELLS,
  boardFor,
  changesFrom,
  check,
  checkWeek,
  emptyFor,
  harborHintFor,
  harborSolutions,
  heightsOf,
  hintFor,
  jobsOf,
  rowsOf,
  metres,
  place,
  solutions,
  weekSolutions,
  type Draft,
  type Harbor,
  type HarborHint,
  type Job,
  type Row,
  type Verdict,
  type WeekVerdict,
} from './logic';

const NAMES = ['Rock-pool sketch', 'Toy-boat float', 'Terrace picnic', 'Shell walk'];
const SHORT = ['Sketch', 'Toy boat', 'Picnic', 'Shells'];
const COLORS = [swatch.teal, swatch.blue, swatch.peach, swatch.pink];
const ACTIONS = ['Undo', 'Help', 'Check'];
const STATUS = 'Select a job, then a time.';

const ART = ['shows', 'boat', 'picnic'] as const;

/** A job's picture: Tide Line's art for the first three, a scallop shell on wet sand for the shell walk. */
function drawJob(g: Graphics, job: Job, x: number, y: number, s: number) {
  if (job !== SHELLS) return jobArt(g, ART[job], x, y, s);
  const c = swatch.pink;
  g.ellipse(x, y + 30 * s, 46 * s, 10 * s).fill(swatch.peach.light);
  g.moveTo(x - 30 * s, y + 18 * s)
    .quadraticCurveTo(x - 34 * s, y - 22 * s, x, y - 26 * s)
    .quadraticCurveTo(x + 34 * s, y - 22 * s, x + 30 * s, y + 18 * s)
    .closePath()
    .fill(c.fill)
    .stroke({ color: c.line, width: 4 * s });
  for (const dx of [-16, 0, 16])
    g.moveTo(x, y + 18 * s)
      .lineTo(x + dx * s * 1.2, y - 18 * s)
      .stroke({ color: c.line, width: 3 * s, cap: 'round' });
  g.roundRect(x - 10 * s, y + 16 * s, 20 * s, 10 * s, 4 * s)
    .fill(c.fill)
    .stroke({ color: c.line, width: 3 * s });
}

/** Paper cut-out harbor badge: a gull for Gull Point (0), a reed tuft for Reed Bay (1). */
function drawHarborIcon(g: Graphics, harbor: Harbor, x: number, y: number, s: number) {
  if (harbor === 0) {
    g.moveTo(x - 24 * s, y + 4 * s)
      .quadraticCurveTo(x - 12 * s, y - 18 * s, x, y - 2 * s)
      .quadraticCurveTo(x + 12 * s, y - 18 * s, x + 24 * s, y + 4 * s)
      .quadraticCurveTo(x + 10 * s, y - 4 * s, x, y + 6 * s)
      .quadraticCurveTo(x - 10 * s, y - 4 * s, x - 24 * s, y + 4 * s)
      .closePath()
      .fill(swatch.white.fill)
      .stroke({ color: swatch.teal.line, width: 3 * s, join: 'round' });
    g.circle(x + 6 * s, y + 3 * s, 3 * s).fill(swatch.orange.fill);
    return;
  }
  for (const [dx, top, tilt] of [
    [-7, -18, -3],
    [6, -13, 4],
  ] as const) {
    g.moveTo(x + dx * s, y + 16 * s)
      .lineTo(x + (dx + tilt) * s, y + top * s)
      .stroke({ color: swatch.green.line, width: 3.5 * s, cap: 'round' });
    g.roundRect(x + (dx + tilt - 4) * s, y + (top - 8) * s, 8 * s, 16 * s, 4 * s)
      .fill(swatch.brown.fill)
      .stroke({ color: swatch.brown.line, width: 2.5 * s });
  }
  g.moveTo(x - 2 * s, y + 16 * s)
    .quadraticCurveTo(x - 18 * s, y + 2 * s, x - 16 * s, y - 6 * s)
    .quadraticCurveTo(x - 8 * s, y + 4 * s, x - 2 * s, y + 16 * s)
    .closePath()
    .fill(swatch.green.fill)
    .stroke({ color: swatch.green.line, width: 2.5 * s });
}

/** Paper cut-out torn calendar page for the Last week column (level 5). */
function drawCalendar(g: Graphics, x: number, y: number, s: number) {
  const c = swatch.blue;
  g.moveTo(x - 14 * s, y - 12 * s)
    .lineTo(x + 14 * s, y - 12 * s)
    .lineTo(x + 14 * s, y + 10 * s)
    .lineTo(x + 7 * s, y + 14 * s)
    .lineTo(x, y + 9 * s)
    .lineTo(x - 7 * s, y + 14 * s)
    .lineTo(x - 14 * s, y + 10 * s)
    .closePath()
    .fill(swatch.white.fill)
    .stroke({ color: c.line, width: 2.5 * s, join: 'round' });
  g.rect(x - 14 * s, y - 12 * s, 28 * s, 7 * s).fill(c.fill);
  for (const dx of [-7, 0, 7]) g.circle(x + dx * s, y + 3 * s, 2 * s).fill(c.line);
}

function button(root: Container, run: () => void) {
  const node = new Container();
  const panel = new Graphics();
  const art = new Graphics();
  const main = label('', 30);
  const detail = label('', 25, ink, '500');
  const extra = label('', 25, ink, '500');
  const aside = label('', 25);
  const mark = label('', 23);
  for (const child of [panel, art, main, detail, extra, aside, mark]) child.eventMode = 'none';
  node.addChild(panel, art, main, detail, extra, aside, mark);
  onTap(node, run);
  root.addChild(node);
  return { node, panel, art, main, detail, extra, aside, mark };
}

type Button = ReturnType<typeof button>;
type Box = { x: number; y: number; w: number; h: number };

function drawPanel({ node, panel, art }: Button, box: Box, fill: number, border: number, weight = 2) {
  const { x, y, w, h } = box;
  node.position.set(x, y);
  node.hitArea = new Rectangle(-w / 2, -h / 2, w, h);
  panel
    .clear()
    .roundRect(-w / 2 + 4, -h / 2 + 4, w - 8, h - 8, 17)
    .fill(fill)
    .stroke({ color: border, width: weight });
  art.clear();
}

class Round implements Game {
  private readonly root = new Container();
  private readonly backdrop = new Graphics();
  private readonly columnFrame = new Graphics();
  private readonly heading = label('Fictional harbor', 40);
  private readonly columns = ['Time', 'Height', 'Job'].map((name) => label(name, 27));
  private readonly status = label(STATUS, 26);
  /** Level 5's Last week / Today column headers (not tappable) and the changes counter. */
  private readonly headerArt = new Graphics();
  private readonly headers = ['Last week', 'Today'].map((name) => label(name, 24));
  private readonly counter = label('', 24, ink, '500');
  private readonly harbors: Button[];
  private readonly rows: Button[];
  private readonly jobs: Button[];
  private readonly actions = [
    button(this.root, () => this.undo()),
    button(this.root, () => this.askForHint()),
    button(this.root, () => this.submit()),
  ];
  private readonly board;
  private readonly plans;
  private readonly harborPlans;
  private readonly history: { draft: Draft; harbor: Harbor }[] = [];
  private readonly rejected = new Set<string>();
  private readonly counts = newTally();
  private harbor: Harbor = 0;
  private draft: Draft;
  private selected: Job | null = 0;
  private readRow: Row | null = null;
  private hint: ReturnType<typeof hintFor> = null;
  private hintHarbor: Harbor | null = null;
  private hintedDraft: string | null = null;
  private activeRow: Row | null = null;
  private completed: Row[] = [];
  private running = false;
  private view: View;

  constructor(private readonly ctx: GameContext) {
    this.board = boardFor(ctx.level, ctx.rng);
    this.plans = weekSolutions(this.board);
    this.harborPlans = harborSolutions(this.board);
    this.draft = this.board.lastWeek ? [...this.board.lastWeek.plan] : emptyFor(this.board);
    this.harbors = this.board.harbors
      ? HARBORS.map((h) => button(this.root, () => this.chooseHarbor(h)))
      : [];
    this.rows = rowsOf(this.board).map((row) => button(this.root, () => this.tapRow(row)));
    this.jobs = jobsOf(this.board).map((job) => button(this.root, () => this.select(job)));
    this.view = ctx.view;
    this.backdrop.eventMode = 'none';
    this.columnFrame.eventMode = 'none';
    this.headerArt.eventMode = 'none';
    for (const text of [...this.headers, this.counter]) text.eventMode = 'none';
    this.root.addChildAt(this.backdrop, 0);
    this.root.addChild(
      this.columnFrame,
      this.headerArt,
      this.heading,
      ...this.columns,
      ...this.headers,
      this.counter,
      this.status,
    );
    ctx.stage.addChild(this.root);
    this.render();
  }

  start() {
    if (this.board.lastWeek) {
      void this.ctx.instruct('tideweek.start');
      return;
    }
    if (this.ctx.level === 4) {
      void this.ctx.instruct('tideharbors.start', { left: HARBOR_NAMES[0], right: HARBOR_NAMES[1] });
      return;
    }
    void this.ctx.instruct(
      this.ctx.level === 1 ? 'tides.start.1' : this.ctx.level === 2 ? 'tides.start.2' : 'tideshells.start',
    );
  }

  private condition(job: Job) {
    if (job === 0) return `At most ${metres(this.board.sketchMax)} m`;
    if (job === 1) return `At least ${metres(BOAT_MIN)} m`;
    if (job === SHELLS) return 'Falling tide';
    if (this.board.order === 'between') return 'After boat,\nbefore shells';
    if (this.board.order === 'before') return 'Before sketch';
    if (this.board.order === 'after') return 'After toy boat';
    return 'Any free time';
  }

  private sayJob(job: Job) {
    if (job === 0) void this.ctx.say('tides.sketch', { height: metres(this.board.sketchMax) });
    else if (job === 1) void this.ctx.say('tides.boat');
    else if (job === SHELLS) void this.ctx.say('tideshells.job');
    else if (this.board.order === 'between') void this.ctx.say('tideshells.picnic');
    else void this.ctx.say(`tides.picnic.${this.board.order}`);
  }

  private select(job: Job) {
    if (this.running) return;
    this.selected = this.selected === job ? null : job;
    this.readRow = null;
    this.status.text = this.selected === null ? STATUS : `Choose a time for ${SHORT[job].toLowerCase()}.`;
    this.render();
    if (this.selected !== null) this.sayJob(job);
  }

  private chooseHarbor(harbor: Harbor) {
    if (this.running || harbor === this.harbor) return;
    this.history.push({ draft: this.draft, harbor: this.harbor });
    this.harbor = harbor;
    this.edit(this.draft, `${HARBOR_NAMES[harbor]} chosen.`);
    void this.ctx.say('tideharbors.harbor', {
      harbor: HARBOR_NAMES[harbor],
      side: harbor === 0 ? 'left' : 'right',
    });
  }

  private tapRow(row: Row) {
    if (this.running) return;
    const found = this.draft.indexOf(row);
    const occupant = found < 0 ? undefined : found;
    const time = this.board.times[row];
    const height = metres(heightsOf(this.board, this.harbor)[row]);
    if (this.selected === null) {
      this.readRow = row;
      this.selected = occupant ?? null;
      if (this.board.lastWeek) {
        const last = metres(this.board.lastWeek.heights[row]);
        this.status.text =
          occupant === undefined
            ? `${time} · ${last} → ${height} m`
            : `${NAMES[occupant]} · ${this.condition(occupant)}`;
        this.render();
        if (occupant === undefined) void this.ctx.say('tideweek.row', { time, last, today: height });
        else
          void this.ctx.say('tideweek.row.assigned', {
            time,
            last,
            today: height,
            job: NAMES[occupant],
            rule: this.condition(occupant).replace(/ m$/, ' metres'),
          });
        return;
      }
      if (this.board.harbors) {
        const gull = metres(this.board.harbors[0][row]);
        const reed = metres(this.board.harbors[1][row]);
        this.status.text =
          occupant === undefined
            ? `${time} · ${gull} / ${reed} m`
            : `${NAMES[occupant]} · ${this.condition(occupant)}`;
        this.render();
        if (occupant === undefined) void this.ctx.say('tideharbors.row', { time, gull, reed });
        else
          void this.ctx.say('tideharbors.row.assigned', {
            time,
            gull,
            reed,
            job: NAMES[occupant],
            rule: this.condition(occupant).replace(/ m$/, ' metres'),
          });
        return;
      }
      this.status.text =
        occupant === undefined ? `${time} · ${height} m` : `${NAMES[occupant]} · ${this.condition(occupant)}`;
      this.render();
      if (occupant === undefined) void this.ctx.say('tides.row', { time, height });
      else
        void this.ctx.say('tides.row.assigned', {
          time,
          height,
          job: NAMES[occupant],
          rule: this.condition(occupant).replace(/ m$/, ' metres'),
        });
      return;
    }
    const job = this.selected;
    const next = place(this.draft, job, row);
    if (next === this.draft) return;
    this.history.push({ draft: this.draft, harbor: this.harbor });
    this.edit(next, `${SHORT[job]} at ${time}.`);
    if (occupant === undefined) void this.ctx.say('tides.place', { job: NAMES[job], time });
    else void this.ctx.say('tides.displace', { job: NAMES[job], time, lifted: NAMES[occupant] });
  }

  private draftKey() {
    return this.board.harbors ? `${this.harbor}:${this.draft.join(',')}` : this.draft.join(',');
  }

  private edit(draft: Draft, message: string) {
    this.draft = draft;
    this.selected = null;
    this.readRow = null;
    this.hint = null;
    this.hintHarbor = null;
    this.hintedDraft = null;
    this.status.text = message;
    this.render();
  }

  private undo() {
    if (this.running) return;
    const previous = this.history.pop();
    if (!previous) {
      void this.ctx.say('tides.no-undo');
      return;
    }
    this.harbor = previous.harbor;
    this.edit(previous.draft, 'Previous plan restored.');
    void this.ctx.say('tides.undo');
  }

  askForHint() {
    if (this.running) return;
    const hint = this.showHint();
    if (!hint) {
      this.status.text = 'All jobs fit. Tap Check.';
      void this.ctx.say('tides.hint.done');
      return;
    }
    this.status.text =
      hint.kind === 'harbor'
        ? `Try ${HARBOR_NAMES[hint.harbor]}.`
        : `Try ${SHORT[hint.job].toLowerCase()} at ${this.board.times[hint.row]}.`;
    const { line, vars } = this.hintSpeech(hint);
    if (this.board.lastWeek) void this.ctx.say('tideweek.hint', { move: voice.line(line, vars) });
    else void this.ctx.say(line, vars);
  }

  private showHint(): HarborHint | null {
    const next: HarborHint | null = this.board.harbors
      ? harborHintFor(this.harborPlans, this.harbor, this.draft)
      : (() => {
          const move = hintFor(this.plans, this.draft);
          return move ? { kind: 'move', ...move } : null;
        })();
    if (!next) {
      this.hint = null;
      this.hintHarbor = null;
      return null;
    }
    const key = this.draftKey();
    if (this.hintedDraft !== key) {
      hinted(this.counts);
      this.hintedDraft = key;
    }
    if (next.kind === 'harbor') {
      this.hint = null;
      this.hintHarbor = next.harbor;
      this.selected = null;
    } else {
      this.hintHarbor = null;
      this.hint = { job: next.job, row: next.row };
      this.selected = next.job;
    }
    this.render();
    return next;
  }

  private hintSpeech(next: HarborHint) {
    if (next.kind === 'harbor') {
      const line: LineId = next.harbor === 1 ? 'tideharbors.hint.low' : 'tideharbors.hint.deep';
      return { line, vars: { harbor: HARBOR_NAMES[next.harbor] } };
    }
    const { job, row } = next;
    const { order } = this.board;
    const line: LineId =
      job === 0
        ? 'tides.hint.sketch'
        : job === 1
          ? 'tides.hint.boat'
          : job === SHELLS
            ? 'tideshells.hint.shells'
            : order === 'between'
              ? 'tideshells.hint.picnic'
              : `tides.hint.picnic.${order}`;
    return { line, vars: this.rowVars(row) };
  }

  /** A hint's spoken move; level 5 leads with its own reminder to change as few jobs as possible. */
  private moveText(move: { line: LineId; vars: Record<string, string> }) {
    const text = voice.line(move.line, move.vars);
    return this.board.lastWeek ? voice.line('tideweek.hint', { move: text }) : text;
  }

  private rowVars(row: Row) {
    const heights = heightsOf(this.board, this.harbor);
    return {
      time: this.board.times[row],
      height: metres(heights[row]),
      before: row > 0 ? metres(heights[row - 1]) : '',
      limit: metres(this.board.sketchMax),
    };
  }

  private submit() {
    if (this.running) return;
    const verdict: WeekVerdict = this.board.lastWeek
      ? checkWeek(this.board, this.draft)
      : check(this.board, this.draft, this.harbor);
    if (verdict.kind === 'missing') {
      this.status.text = `Give ${SHORT[verdict.job].toLowerCase()} a time first.`;
      void this.ctx.say('tides.missing', { job: NAMES[verdict.job] });
      return;
    }
    if (verdict.kind === 'ready') {
      void this.replay(verdict.plan);
      return;
    }
    const key = this.draftKey();
    const first = !this.rejected.has(key);
    this.rejected.add(key);
    const due = first && missEvery(this.counts);
    if (first) sfx.boing();
    const hint = due ? this.showHint() : null;
    if (verdict.kind === 'changes') {
      this.status.text = `This changes all ${verdict.changes} jobs. Two are enough.`;
      this.speakMiss('tideweek.miss.changes', {}, hint);
      return;
    }
    const lastWeek = this.board.lastWeek;
    if (lastWeek && changesFrom(lastWeek.plan, this.draft) === 0) {
      const { row } = verdict;
      this.status.text = `${this.board.times[row]} is ${metres(this.board.heights[row])} m today.`;
      this.speakMiss(
        'tideweek.miss.unchanged',
        { ...this.rowVars(row), before: metres(lastWeek.heights[row]) },
        hint,
      );
      return;
    }
    this.explain(verdict, hint);
  }

  /** Level 5's own misses: the explanation alone, or with the hint's move after it. */
  private speakMiss(line: LineId, vars: Record<string, string>, hint: HarborHint | null) {
    if (!hint) {
      void this.ctx.say(line, vars);
      return;
    }
    const move = this.hintSpeech(hint);
    void this.ctx.say('tides.auto.assist', {
      error: voice.line(line, vars),
      move: this.moveText(move),
    });
  }

  private explain(verdict: Extract<Verdict, { row: Row }>, hint: HarborHint | null) {
    const { row, kind } = verdict;
    const time = this.board.times[row];
    const noPlan = Boolean(this.board.harbors) && solutions(this.board, this.harbor).length === 0;
    const harborName = HARBOR_NAMES[this.harbor];
    const otherName = HARBOR_NAMES[this.harbor === 0 ? 1 : 0];
    this.status.text = noPlan
      ? `No plan fits at ${harborName}. Compare ${otherName}.`
      : {
          sketch: 'The sketch needs lower water.',
          boat: 'The boat needs higher water.',
          shells: 'The shell walk needs a falling tide.',
          before: `Set up the picnic before ${time}.`,
          after: `Set up the picnic after ${time}.`,
          until: `Set up the picnic before ${time}.`,
        }[kind];
    const line: LineId = this.board.harbors
      ? (`tideharbors.miss.${kind}` as LineId)
      : kind === 'shells'
        ? row > 0
          ? 'tideshells.miss.shells'
          : 'tideshells.miss.first'
        : kind === 'until'
          ? 'tideshells.miss.until'
          : `tides.miss.${kind}`;
    const vars = this.board.harbors ? { ...this.rowVars(row), harbor: harborName } : this.rowVars(row);
    const errorText = noPlan
      ? voice.line('tideharbors.no-plan', {
          error: voice.line(line, vars),
          harbor: harborName,
          other: otherName,
        })
      : voice.line(line, vars);
    if (!hint) {
      if (noPlan)
        void this.ctx.say('tideharbors.no-plan', {
          error: voice.line(line, vars),
          harbor: harborName,
          other: otherName,
        });
      else void this.ctx.say(line, vars);
      return;
    }
    const move = this.hintSpeech(hint);
    void this.ctx.say('tides.auto.assist', {
      error: errorText,
      move: this.moveText(move),
    });
  }

  private async replay(plan: Extract<Verdict, { kind: 'ready' }>['plan']) {
    this.running = true;
    this.selected = this.readRow = this.hint = this.hintHarbor = null;
    this.render();
    for (const row of rowsOf(this.board)) {
      const job = plan.indexOf(row);
      if (job < 0) continue;
      const time = this.board.times[row];
      this.activeRow = row;
      this.status.text = `${time} · ${NAMES[job]}`;
      this.render();
      sfx.marimba(4 + row * 2);
      await Promise.all([this.ctx.say('tides.replay', { job: NAMES[job], time }), this.ctx.tw.wait(0.54)]);
      if (!this.ctx.alive) return;
      this.completed.push(row);
    }
    this.activeRow = null;
    this.status.text = this.jobs.length === 4 ? 'All four jobs done!' : 'All three jobs done!';
    this.render();
    await this.ctx.say('tides.done');
    if (this.ctx.alive) this.ctx.finish(tally(this.counts));
  }

  private render() {
    const week = this.board.lastWeek;
    const twoHarbors = Boolean(this.board.harbors || week);
    const layout = tableLayout(
      this.view,
      this.rows.length,
      this.jobs.length,
      twoHarbors ? 2 : 1,
      Boolean(week),
    );
    const { w, h, upright } = this.view;
    this.backdrop
      .clear()
      .rect(0, 0, w, h)
      .fill(swatch.teal.light)
      .moveTo(0, h - 142)
      .quadraticCurveTo(w * 0.48, h - 224, w, h - 160)
      .lineTo(w, h)
      .lineTo(0, h)
      .closePath()
      .fill(cream);
    this.heading.text = week ? "Last week's plan" : twoHarbors ? 'Two harbors' : 'Fictional harbor';
    this.heading.position.copyFrom(layout.heading);
    const rowBox = layout.rows[0];
    if (twoHarbors) {
      this.columns[0].visible = Boolean(upright);
      this.columns[1].visible = false;
      this.columns[2].visible = Boolean(upright);
      const top = (layout.harbors[0] ?? layout.headers[0]).y;
      if (upright) {
        this.columns[0].position.set(rowBox.x - 222, top);
        this.columns[2].position.set(rowBox.x + 225, top);
      }
      for (const harbor of this.harbors.length ? HARBORS : []) {
        const control = this.harbors[harbor];
        const box = layout.harbors[harbor];
        const chosen = this.harbor === harbor;
        const pointing = this.hintHarbor === harbor;
        const color = pointing ? swatch.yellow : swatch.teal;
        drawPanel(
          control,
          box,
          pointing || chosen ? color.light : swatch.white.fill,
          pointing || chosen ? color.line : swatch.white.line,
          pointing || chosen ? 6 : 2,
        );
        control.node.alpha = pointing || chosen ? 1 : 0.88;
        drawHarborIcon(control.art, harbor, -box.w / 2 + 24, -9, upright ? 0.54 : 0.48);
        control.main.text = HARBOR_NAMES[harbor];
        control.main.style.fontSize = upright ? 22 : 21;
        control.main.position.set(14, -10);
        control.mark.text = chosen ? '✓ Today' : '';
        control.mark.style.fontSize = 20;
        control.mark.position.set(0, 19);
      }
      const framed: Harbor = week ? 1 : this.harbor;
      const frameAt = (column: Harbor) =>
        rowBox.x + (upright ? (column === 0 ? -80 : 84) : column === 0 ? -44 : 48);
      const frameW = upright ? 152 : 88;
      const topY = layout.rows[0].y - layout.rows[0].h / 2 + 2;
      const botY = layout.rows[this.rows.length - 1].y + layout.rows[this.rows.length - 1].h / 2 - 2;
      this.columnFrame.clear();
      if (week)
        this.columnFrame
          .roundRect(frameAt(0) - frameW / 2, topY, frameW, botY - topY, 14)
          .fill({ color: swatch.white.fill, alpha: 0.3 })
          .stroke({ color: swatch.blue.line, width: 2, alpha: 0.5 });
      this.columnFrame
        .roundRect(frameAt(framed) - frameW / 2, topY, frameW, botY - topY, 14)
        .fill({ color: swatch.teal.light, alpha: 0.18 })
        .stroke({ color: this.running ? swatch.green.line : swatch.teal.line, width: 5 });
    } else {
      this.columnFrame.clear();
      const columnX = [-0.32, -0.01, upright ? 0.3 : 0.32];
      this.columns.forEach((column, i) => {
        column.visible = true;
        column.position.set(rowBox.x + rowBox.w * columnX[i], layout.heading.y + 43);
      });
    }
    this.status.position.copyFrom(layout.status);
    this.headerArt.clear();
    this.headers.forEach((text, i) => {
      const box = layout.headers[i];
      text.visible = Boolean(box);
      if (!box) return;
      text.style.fontSize = upright ? 22 : 20;
      text.alpha = i === 0 ? 0.75 : 1;
      text.position.set(box.x + (i === 0 ? 18 : 0), box.y);
      if (i === 0) drawCalendar(this.headerArt, box.x - box.w / 2 + 16, box.y, upright ? 0.9 : 0.8);
    });
    this.counter.visible = Boolean(week && layout.counter);
    if (week && layout.counter) {
      this.counter.text = `Changed: ${changesFrom(week.plan, this.draft)} of ${MAX_CHANGES}`;
      this.counter.position.set(layout.counter.x, layout.counter.y);
    }

    const columnX = [-0.32, -0.01, upright ? 0.3 : 0.32];
    for (const row of rowsOf(this.board)) {
      const control = this.rows[row];
      const box = layout.rows[row];
      const found = this.draft.indexOf(row);
      const occupant = found < 0 ? undefined : found;
      const active = this.activeRow === row;
      const done = this.completed.includes(row);
      const pointing = this.hint?.row === row;
      const inspect = this.readRow === row;
      const color = pointing ? swatch.yellow : active || done ? swatch.green : swatch.teal;
      drawPanel(
        control,
        box,
        pointing || active || done || inspect ? color.light : swatch.white.fill,
        color.line,
        pointing || active || inspect ? 6 : 2,
      );
      control.main.text = this.board.times[row];
      control.main.style.fontSize = twoHarbors && !upright ? 24 : 30;
      control.main.position.set(twoHarbors ? (upright ? -222 : -130) : box.w * columnX[0], 0);
      const columnsOf = this.board.harbors ?? (week ? [week.heights, this.board.heights] : null);
      if (columnsOf) {
        control.detail.text = `${metres(columnsOf[0][row])} m`;
        control.detail.style.fontSize = upright ? 25 : 21;
        control.detail.alpha = !week && this.harbor === 0 ? 1 : 0.62;
        control.detail.position.set(upright ? -80 : -44, 0);
        control.extra.text = `${metres(columnsOf[1][row])} m`;
        control.extra.style.fontSize = upright ? 25 : 21;
        control.extra.alpha = week || this.harbor === 1 ? 1 : 0.62;
        control.extra.position.set(upright ? 84 : 48, 0);
      } else {
        control.detail.text = `${metres(this.board.heights[row])} m`;
        control.detail.style.fontSize = 25;
        control.detail.alpha = 1;
        control.detail.position.set(box.w * columnX[1], 0);
        control.extra.text = '';
      }
      control.aside.text = occupant === undefined ? '—' : done ? '✓' : upright ? SHORT[occupant] : '';
      control.aside.style.fontSize = twoHarbors && upright ? 22 : 25;
      control.aside.position.set(twoHarbors ? (upright ? box.w * 0.405 : box.w * 0.44) : box.w * 0.38, 0);
      if (occupant !== undefined)
        drawJob(
          control.art,
          occupant,
          twoHarbors ? (upright ? 162 : 132) : box.w * (upright ? 0.22 : 0.32),
          0,
          box.h < 90 ? 0.44 : 0.54,
        );
    }

    for (const job of jobsOf(this.board)) {
      const control = this.jobs[job];
      const pointing = this.hint?.job === job;
      const selected = this.selected === job;
      const color = pointing ? swatch.yellow : COLORS[job];
      drawPanel(
        control,
        layout.jobs[job],
        pointing || selected ? color.light : swatch.white.fill,
        color.line,
        pointing || selected ? 6 : 2,
      );
      const assigned = this.draft[job];
      const compactCard = layout.jobs[job].h < 108;
      drawJob(control.art, job, -30, -30, 0.59);
      control.aside.text = assigned === null ? '—' : this.board.times[assigned];
      control.aside.position.set(33, -28);
      control.main.text = SHORT[job];
      control.main.position.set(0, compactCard ? 2 : 7);
      control.detail.text = this.condition(job);
      control.detail.position.set(0, compactCard ? 30 : 36);
      // Shorter or narrower cards use smaller condition words so they stay clear of the bottom border.
      control.detail.style.fontSize = this.jobs.length > 3 ? 21 : compactCard ? 23 : 25;
      control.mark.text = selected ? '✓' : '';
      control.mark.position.set(-layout.jobs[job].w / 2 + 17, -34);
      control.extra.text = '';
      if (job === 2 && this.board.order === 'between') {
        control.art.clear();
        drawJob(control.art, job, -34, -30, 0.42);
        control.main.y = 0;
        control.detail.y = 30;
        control.detail.style.fontSize = 18;
      } else if (job === 2 && this.board.order !== 'any') {
        jobArt(
          control.art,
          this.board.order === 'before' ? 'shows' : 'boat',
          layout.jobs[job].w / 2 - 18,
          compactCard ? 30 : 36,
          0.23,
        );
        control.detail.x = -10;
        control.detail.style.fontSize = upright ? (compactCard ? 23 : 25) : 21;
      }
      if (week) this.drawWeekCard(control, job, layout.jobs[job], week.plan[job], upright);
    }

    for (const i of [0, 1, 2]) {
      const control = this.actions[i];
      const color = i === 2 ? swatch.teal : swatch.white;
      drawPanel(control, layout.actions[i], color.light, color.line, i === 2 ? 4 : 2);
      control.main.text = ACTIONS[i];
      control.node.alpha = this.running ? 0.55 : 1;
    }
  }

  /**
   * Level 5's job card: a smaller picture, the current time, last week's time small under it and a crayon "moved" tag
   * (text and outline) when the job left last week's row. The card's condition stays at the bottom.
   */
  private drawWeekCard(control: Button, job: Job, box: Box, last: Row, upright: boolean | undefined) {
    const assigned = this.draft[job];
    const moved = assigned !== null && assigned !== last;
    control.art.clear();
    drawJob(control.art, job, -box.w / 2 + 30, -30, 0.34);
    control.main.text = '';
    control.aside.text = assigned === null ? '—' : this.board.times[assigned];
    control.aside.position.set(upright ? 6 : 12, -30);
    const lastTime = this.board.times[last];
    control.extra.text = moved ? `moved · was ${lastTime}` : `was ${lastTime}`;
    control.extra.style.fontSize = upright ? 18 : 16;
    control.extra.position.set(upright ? 22 : 16, 0);
    if (moved) {
      const w = control.extra.width + 14;
      control.art
        .roundRect(control.extra.x - w / 2, -13, w, 26, 10)
        .fill({ color: swatch.orange.light, alpha: 0.6 })
        .stroke({ color: swatch.orange.line, width: 3 });
    }
    control.detail.x = 0;
    control.detail.y = 30;
    control.detail.style.fontSize = upright ? 23 : 20;
  }

  update() {}

  resize(view: View) {
    this.view = view;
    this.render();
  }

  /** Guided first play points at the bot's next move: `autotouch` here only reads the board. */
  showMove(): TouchIntent | null {
    return this.autotouch();
  }

  autotouch(): TouchIntent | null {
    if (this.running) return null;
    if (this.board.harbors) {
      const next = harborHintFor(this.harborPlans, this.harbor, this.draft);
      const node = !next
        ? this.actions[2].node
        : next.kind === 'harbor'
          ? this.harbors[next.harbor].node
          : this.selected === next.job
            ? this.rows[next.row].node
            : this.jobs[next.job].node;
      return { tap: { on: node } };
    }
    const next = hintFor(this.plans, this.draft);
    const node = !next
      ? this.actions[2].node
      : this.selected === next.job
        ? this.rows[next.row].node
        : this.jobs[next.job].node;
    return { tap: { on: node } };
  }

  destroy() {
    this.root.destroy({ children: true });
  }
}

/** The game itself, loaded when a round opens (`lazyCreate` in `index.ts`). */
export const create: GameModule['create'] = (ctx) => new Round(ctx);
