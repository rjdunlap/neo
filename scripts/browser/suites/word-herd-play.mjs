import assert from 'node:assert/strict';

/**
 * Word Herd by touch: level 1 with a bell tapped before a call is spelled (free), a letter that does not come next
 * (one miss), a bell with the fence right there (free), a walk and the back arrow undoing it (free), a shown hint, then
 * the round's own next moves into the barn; level 3 on a phone held upright: the round's next moves, a WAIT among them,
 * into the barn (no miss, no hint); level 4 (grown-up) on the phone: two herds, a WAIT keeping its tiles, both herds
 * home (no miss, no hint).
 */
export function createSuite({ page, launch, finished, screenshot }) {
  async function wordHerdPlay() {
    const state = () => page.evaluate(() => neo.scene.game.state);
    const ready = () =>
      page.waitForFunction(() => !neo.scene.game?.state.busy || neo.scene.game.state.finished, null, {
        timeout: 20000,
      });
    const tapNode = async (m) => {
      await ready();
      await page.evaluate((m) => {
        const g = neo.scene.game;
        const n =
          'tile' in m
            ? g.tiles[m.tile]
            : 'side' in m
              ? g.bells.get(m.side)
              : 'stump' in m
                ? g.stumps.get(m.stump)
                : g.backBtn;
        kit.tapOn(n);
      }, m);
      await page.waitForTimeout(200);
    };
    const spell = async (word) => {
      for (const letter of word) {
        const i = await page.evaluate((letter) => {
          const r = neo.scene.game.round;
          return r.board.rack.findIndex((l, j) => l === letter && !r.tray.includes(j));
        }, letter);
        await tapNode({ tile: i });
      }
    };
    /** Follows the round's own next moves (as the hint would) until the herd is in the barn. */
    const playOut = async (seen) => {
      for (let k = 0; k < 80; k++) {
        await ready();
        const s = await state();
        if (s.finished) return;
        if (!s.next) throw new Error('no next move: ' + JSON.stringify(s));
        if (seen) await seen(s);
        await tapNode(s.next);
      }
      throw new Error('the herd never reached the barn');
    };
    const score = () =>
      page.evaluate(() => {
        const r = kit.store.stats('word-herd').history.at(-1);
        return [r.misses, r.hints];
      });
    await page.evaluate(() => {
      kit.store.data.settings.howToCards = false;
    });

    // Level 1: CALL only.
    await launch('word-herd', 1, 'Mia', 'school');
    let s = await state();
    assert.equal(s.level, 1);
    assert.deepEqual(s.calls, ['CALL']);
    const start = s.herd;
    await tapNode({ side: 'up' });
    assert.equal((await state()).herd, start, 'a bell with no call spelled only nudges');
    assert.ok(s.wrong !== null, 'a letter that does not start CALL');
    await tapNode({ tile: s.wrong });
    s = await state();
    assert.equal(s.misses, 1, 'a letter that does not come next is one miss');
    assert.equal(s.spelled, '', 'and stays on the rack');
    await spell('CALL');
    assert.equal((await state()).spelled, 'CALL');
    await screenshot('word-herd-1-call');
    // The herd starts in a bottom corner: the fence is right there below it.
    await tapNode({ side: 'down' });
    s = await state();
    assert.equal(s.herd, start, 'the fence right there moves nothing');
    assert.equal(s.spelled, 'CALL', 'and the call stays in the tray');
    await tapNode({ side: 'up' });
    await ready();
    s = await state();
    assert.notEqual(s.herd, start, 'the herd walked toward the bell');
    assert.equal(s.moves, 1);
    await tapNode({ back: true });
    await ready();
    s = await state();
    assert.equal(s.herd, start, 'the back arrow walks it back');
    assert.equal(s.misses, 1, 'walking and undoing are free');
    await page.evaluate(() => neo.scene.game.askForHint());
    assert.equal((await state()).hints, 1, 'Show a hint counts one');
    await playOut();
    await finished('word-herd');
    assert.deepEqual(await score(), [1, 1], 'level 1 saved 1 miss, 1 hint');

    // Level 3 on a phone held upright.
    await page.setViewportSize({ width: 390, height: 844 });
    await page.waitForTimeout(600);
    await launch('word-herd', 3, 'Mia', 'school');
    s = await state();
    assert.equal(s.level, 3);
    assert.deepEqual(s.calls, ['CALL', 'WAIT']);
    await screenshot('word-herd-3-start-phone');
    let waited = false;
    let shot = false;
    await playOut(async (now) => {
      if (now.waits.length) waited = true;
      if (waited && !shot) {
        shot = true;
        await screenshot('word-herd-3-wait-phone');
      }
    });
    assert.ok(waited, 'a WAIT stood on a stump on the way');
    await finished('word-herd');
    assert.deepEqual(await score(), [0, 0], 'level 3 saved no miss, no hint');
    assert.equal(await page.evaluate(() => kit.store.stats('word-herd').history.length), 2);

    // Level 4 (grown-up) on the phone: two herds; a standing WAIT keeps its four tiles; the round's next moves bring
    // both herds into the barn, one before the other (no miss, no hint).
    await launch('word-herd', 4, 'Sam', 'grownup');
    s = await state();
    assert.equal(s.level, 4);
    assert.equal(s.herds.length, 2, 'two herds');
    assert.equal(s.rack.length, 8);
    await screenshot('word-herd-4-start-phone');
    let kept = false;
    let oneHome = false;
    let shot4 = false;
    await playOut(async (now) => {
      if (now.kept.length) {
        assert.equal(now.kept.length, 4, 'a standing WAIT keeps four tiles');
        kept = true;
        if (!shot4) {
          shot4 = true;
          await screenshot('word-herd-4-wait-phone');
        }
      }
      if (now.herds.filter((h) => h === now.shelter).length === 1) oneHome = true;
    });
    assert.ok(kept, 'a WAIT kept its letters on the way');
    assert.ok(oneHome, 'one herd went in before the other');
    await finished('word-herd');
    assert.deepEqual(await score(), [0, 0], 'level 4 saved no miss, no hint');
  }
  return { wordHerdPlay };
}
