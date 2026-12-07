import { describe, expect, it } from 'vitest';
import { SCRIPT } from '../../content/voice-script';
import { howToFor } from '../../content/howto';
import { Rng } from '../../engine/random';
import { storySteps } from './index';
import { NEIGHBOR_LEVEL } from './logic';
import {
  canFinishVisit,
  canWatchVisit,
  EMPTY_VISIT,
  NEIGHBOR_NAME,
  nextVisitAction,
  visitLines,
  visitRound,
  VISIT_FAREWELLS,
  VISIT_RESPONSE_TEXT,
  VISIT_RESPONSES,
  VISIT_SCENARIOS,
  type VisitDraft,
  type VisitShow,
} from './theater-logic';
import { visitPicture } from './visit-art';

const every: VisitShow[] = VISIT_RESPONSES.flatMap((response) =>
  VISIT_FAREWELLS.map((farewell) => ({ response, farewell })),
);

describe('Story Theater level 18: Neighbor Visits', () => {
  it('draws every host, visitor and scenario, never the same species twice, and shuffles the cards without loss', () => {
    const hosts = new Set<string>(),
      visitors = new Set<string>(),
      scenarios = new Set<string>(),
      firstResponses = new Set<string>(),
      firstFarewells = new Set<string>();
    for (let seed = 1; seed <= 200; seed++) {
      const r = visitRound(new Rng(seed));
      hosts.add(r.host);
      visitors.add(r.visitor);
      scenarios.add(r.scenario);
      firstResponses.add(r.responses[0]);
      firstFarewells.add(r.farewells[0]);
      expect(r.host).not.toBe(r.visitor);
      expect([...r.responses].sort()).toEqual([...VISIT_RESPONSES].sort());
      expect([...r.farewells].sort()).toEqual([...VISIT_FAREWELLS].sort());
    }
    expect(hosts.size).toBe(2);
    expect(visitors.size).toBe(3);
    expect(scenarios.size).toBe(3);
    expect(firstResponses.size).toBe(3);
    expect(firstFarewells.size).toBe(2);
  });
  it('accepts all eighteen stories once heard, and bows only on the visit just watched', () => {
    for (const scenario of VISIT_SCENARIOS)
      for (const show of every) {
        expect(VISIT_RESPONSE_TEXT[scenario][show.response]).toBeTruthy();
        expect(visitPicture(scenario, show.response)).toBeTruthy();
        expect(canWatchVisit(false, show)).toBe(false);
        expect(canWatchVisit(true, show)).toBe(true);
        expect(canFinishVisit(true, show, [])).toBe(false);
        expect(canFinishVisit(true, show, [show])).toBe(true);
        expect(canFinishVisit(false, show, [show])).toBe(false);
        for (const other of every.filter(
          (o) => o.response !== show.response || o.farewell !== show.farewell,
        )) {
          expect(canFinishVisit(true, show, [other])).toBe(false);
          // Comparing is optional: a later watch of this visit is what counts.
          expect(canFinishVisit(true, show, [other, show])).toBe(true);
        }
      }
    expect(canWatchVisit(true, { response: 'decline', farewell: null })).toBe(false);
  });
  it('helps by hearing first and filling only empty choices, reaching a bow within five steps', () => {
    expect(nextVisitAction(false, { response: 'decline', farewell: 'note' }, [])).toEqual({ kind: 'hear' });
    for (const start of [
      EMPTY_VISIT,
      { response: 'alternate', farewell: null },
      { response: 'decline', farewell: null },
      { response: null, farewell: 'note' },
      { response: 'decline', farewell: 'note' },
    ] as VisitDraft[]) {
      let heard = false;
      let draft = start;
      const watched: VisitShow[] = [];
      let steps = 0;
      for (; steps < 8; steps++) {
        const a = nextVisitAction(heard, draft, watched);
        if (a.kind === 'finish') break;
        if (a.kind === 'hear') heard = true;
        else if (a.kind === 'choose') {
          expect(draft[a.field]).toBeNull();
          draft = { ...draft, [a.field]: a.value };
        } else watched.push({ response: draft.response!, farewell: draft.farewell! });
      }
      expect(steps).toBeLessThanOrEqual(5);
      if (start.response) expect(draft.response).toBe(start.response);
      if (start.farewell) expect(draft.farewell).toBe(start.farewell);
      expect(canFinishVisit(heard, draft, watched)).toBe(true);
    }
  });
  it('adds level 18 to school only, with its own how-to card and every spoken line', () => {
    expect(NEIGHBOR_LEVEL).toBe(18);
    const school = storySteps.levels('school');
    expect(school.order?.at(-1)).toBe(18);
    expect(school.max).toBe(18);
    for (const band of ['lap', 'toddler', 'preschool', 'prek'] as const)
      expect(storySteps.levels(band).max).toBeLessThan(18);
    expect(storySteps.describeLevel(18)).toBe(NEIGHBOR_NAME);
    const card = howToFor(storySteps, 18)!;
    expect(card.steps.join(' ')).toContain('not today');
    expect(card.steps.join(' ')).not.toMatch(/drag|swap|both friends/i);
    expect(card.finish).toContain('no misses');
    for (const level of [12, 13, 14, 17])
      expect(howToFor(storySteps, level)!.steps.join(' ')).not.toContain('neighbor');
    const ids = [
      'visit.start',
      'visit.hearfirst',
      'visit.pickfirst',
      'visit.pick.decline',
      'visit.pick.wave',
      'visit.pick.note',
      'visit.scene.arrive',
      'visit.scene.decline',
      'visit.farewell.wave',
      'visit.farewell.note',
      'visit.ready',
      'visit.bowfirst',
      'visit.undo',
      'visit.help.hear',
      'visit.help.choose',
      'visit.help.show',
      'visit.help.bow',
      'visit.done',
      ...VISIT_SCENARIOS.flatMap((s) => visitLines(s)),
    ];
    for (const id of ids) expect(SCRIPT[id as keyof typeof SCRIPT]?.length, id).toBeGreaterThan(0);
  });
});
