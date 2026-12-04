import { describe, expect, it } from 'vitest';
import { uprightProblems, UPRIGHT_VIEWS, type Target } from '../upright-check';
import { R, workshopLayout, type Rect } from './logic';

/**
 * Puppet Workshop held upright (docs/definitions/puppet-workshop.md): the request card across the top, the box in the
 * middle and Take a bow at the bottom, on every upright view, at every level. The cam's target is its swept circle.
 */
const box = (what: string, r: Rect): Target => ({ what, x: r.x + r.w / 2, y: r.y + r.h / 2, w: r.w, h: r.h });

describe.each(Object.entries(UPRIGHT_VIEWS))('Puppet Workshop upright on %s', (_, v) => {
  it.each([1, 2, 3, 4, 5])(
    'level %i: the handwheel, cam, pictures and Take a bow fit and are clear',
    (level) => {
      const l = workshopLayout(v, level);
      expect(l).not.toBeNull();
      if (!l) return;
      expect(l.mirror).toBe(false);
      expect(l.handwheel.w).toBeGreaterThanOrEqual(150);
      expect(l.cam.w).toBeGreaterThanOrEqual(130);
      expect(2 * R * l.s).toBeGreaterThanOrEqual(100);
      const targets = [box('the handwheel', l.handwheel), box('the cam', l.cam), box('Take a bow', l.bow)];
      if (level >= 3) {
        expect(l.cam2!.w).toBeGreaterThanOrEqual(130);
        targets.push(box('the second cam', l.cam2!));
      }
      (l.pictures ?? []).forEach((p, i) => targets.push(box(`picture ${i + 1}`, p)));
      expect(uprightProblems(v, targets)).toEqual([]);
    },
  );
});
