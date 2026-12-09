import { describe, expect, it } from 'vitest';
import { computeView, NO_INSETS } from '../../engine/view';
import { captionPlace } from '../../ui/caption-layout';
import { uprightProblems, UPRIGHT_SCREENS, UPRIGHT_VIEWS, type Target } from '../upright-check';
import { HOW_TO } from './howto';
import { safariLayout, STAMPS, WINDOWS, type Box } from './logic';
import { VOICE } from './voice';

const t = (what: string, b: Box): Target => ({ what, ...b });

const upright = { ...UPRIGHT_VIEWS, ipad: computeView(768, 1024, NO_INSETS, true) };
const sideways = {
  landscape: computeView(1024, 768),
  phone: computeView(844, 390),
  notch: computeView(844, 390, { top: 0, right: 47, bottom: 21, left: 47 }),
  wide: computeView(1366, 768),
};

function targets(
  fix: boolean,
  l: NonNullable<ReturnType<typeof safariLayout>>,
  sidewaysPhase?: 'look' | 'stamp' | 'twice',
) {
  const out: Target[] = l.cards.map((c, i) => t(`card ${i}`, c));
  if (fix) return [...out, ...l.chips.map((c, i) => t(`chip ${i}`, c))];
  out.push(t('claim', l.claim));
  // Sideways, the windows and the stamps take turns in one column.
  if (!sidewaysPhase || sidewaysPhase === 'look') out.push(...WINDOWS.map((w) => t(w, l.windows[w])));
  if (!sidewaysPhase || sidewaysPhase === 'stamp') out.push(...STAMPS.map((s) => t(s, l.stamps[s])));
  return out;
}

describe.each(Object.entries(upright))('Sample Safari upright on %s', (_, v) => {
  it.each([false, true])('fix step %s: every target fits, apart, clear of Home and the guide', (fix) => {
    const l = safariLayout(v, fix);
    expect(l).not.toBeNull();
    expect(l!.upright).toBe(true);
    expect(uprightProblems(v, targets(fix, l!))).toEqual([]);
  });
});

describe.each(Object.entries(sideways))('Sample Safari sideways on %s', (_, v) => {
  it.each(['look', 'stamp', 'twice', 'fix'] as const)(
    '%s: every target fits, apart, clear of Home and the guide',
    (phase) => {
      const fix = phase === 'fix';
      const l = safariLayout(v, fix);
      expect(l).not.toBeNull();
      expect(l!.upright).toBe(false);
      expect(uprightProblems(v, targets(fix, l!, fix ? undefined : phase))).toEqual([]);
    },
  );
});

describe.each(Object.entries({ ...UPRIGHT_SCREENS, ...sideways }))(
  'Sample Safari with caption on %s',
  (_, raw) => {
    it.each([false, true])(
      'fix step %s: every target is at least 100 units, apart, in view and clear of chrome',
      (fix) => {
        const caption = captionPlace(raw, true);
        const v = caption.game;
        const l = safariLayout(v, fix);
        expect(l).not.toBeNull();
        const t = l!.upright ? targets(fix, l!) : targets(fix, l!, fix ? undefined : 'look');
        expect(uprightProblems(v, t)).toEqual([]);
        if (!l!.upright && !fix) {
          expect(uprightProblems(v, targets(false, l!, 'stamp'))).toEqual([]);
        }
        if (v.upright && caption.mode === 'bubble' && caption.band) {
          const bottom = Math.max(...t.map((b) => b.y + b.h / 2));
          expect(bottom).toBeLessThanOrEqual(caption.band.y);
        }
      },
    );
  },
);

describe('Sample Safari words', () => {
  it('no line uses chance words', () => {
    for (const [id, lines] of Object.entries(VOICE))
      for (const line of lines) expect(line, id).not.toMatch(/\b(probably|likely|chance|random)\b/i);
  });
  it('every claim has its spoken line', async () => {
    const { CLAIM_IDS } = await import('./logic');
    for (const id of CLAIM_IDS) expect(VOICE).toHaveProperty(`sample.claim.${id}`);
  });
  it('how-to steps sit inside the school window', () => {
    for (const s of HOW_TO.steps)
      if (typeof s !== 'string') expect((s.from ?? 1) >= 1 && (s.to ?? 6) <= 6).toBe(true);
  });
  it('level 4 has its how-to step, description and new lines', async () => {
    const { describeLevel, LEVELS } = await import('./logic');
    expect(LEVELS.school).toEqual({ min: 1, max: 6 });
    expect(describeLevel(4)).toMatch(/counted twice/);
    expect(HOW_TO.steps.some((s) => typeof s !== 'string' && s.from === 4 && s.to === 4)).toBe(true);
    for (const id of [
      'sample.instruct.4',
      'sample.report.twice',
      'sample.miss.everywhere',
      'sample.twice.ask',
      'sample.twice.offpath',
      'sample.twice.othermark',
      'sample.twice.found',
      'sample.done.twice',
    ])
      expect(VOICE).toHaveProperty(id);
  });
  it('level 5 has its how-to step, description and new lines, none sounding like chance', async () => {
    const { describeLevel } = await import('./logic');
    expect(describeLevel(5)).toMatch(/turns out true/);
    expect(HOW_TO.steps.some((s) => typeof s !== 'string' && s.from === 5 && s.to === 5)).toBe(true);
    for (const id of [
      'sample.instruct.5',
      'sample.report.path',
      'sample.miss.path',
      'sample.miss.notyet',
      'sample.miss.half',
      'sample.miss.seenall',
      'sample.done.right',
    ] as const) {
      expect(VOICE).toHaveProperty(id);
      for (const line of VOICE[id]) expect(line, id).not.toMatch(/\b(lucky|guess|happened to)\b/i);
    }
  });
  it('level 6 has its how-to step, description and new lines, none sounding like chance', async () => {
    const { describeLevel } = await import('./logic');
    expect(describeLevel(6)).toMatch(/look again once the whole side shows/);
    expect(HOW_TO.steps.some((s) => typeof s !== 'string' && s.from === 6 && s.to === 6)).toBe(true);
    for (const id of [
      'sample.instruct.6',
      'sample.report.branch',
      'sample.miss.branch',
      'sample.cant.branch',
      'sample.branch.gone',
      'sample.miss.hidtwo',
      'sample.done.window',
    ] as const) {
      expect(VOICE).toHaveProperty(id);
      for (const line of VOICE[id]) expect(line, id).not.toMatch(/\b(probably|likely|chance|random)\b/i);
    }
  });
});
