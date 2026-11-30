import assert from 'node:assert/strict';

export function createSuite({ page, log, scene, screenshot, launch, finished }) {
  /**
   * The ghost finger's bot plays every touch game's demonstration to the end (the touch version of `couchgames`'s "the bot finishes
   * a round"): at the game's first and last level, within the time a demonstration gets before it replays (75 seconds for a finger), with no page error.
   * `FINGER_ONLY=bubble-pop,shape-sorter` picks games.
   */
  /** Ready for Adventure: level 1 (pack the requested prop, parade); level 5 on an upright phone (below); level 3 in portrait (an early pack, a requested hint with its assisted tap, the rest by drags). */
  async function readyForAdventurePlay() {
    const score = () =>
      page.evaluate(() => {
        const r = kit.store.stats('ready-for-adventure').history.at(-1);
        return [r.misses, r.hints];
      });
    const st = () =>
      page.evaluate(() => {
        const s = neo.scene.game.state;
        return { misses: s.misses, hints: s.hints, glow: s.glow, props: { ...s.props }, loose: [...s.loose] };
      });
    const objOf = (k) => `neo.scene.game.objs.find((o) => o.key === '${k}').node`;
    const drag = (k, to) =>
      page.evaluate(
        async ([k, to]) => {
          const g = neo.scene.game,
            node = g.objs.find((o) => o.key === k).node;
          const dest = to === 'bag' ? g.bagNode : g.objs.find((o) => o.key === to).node;
          const p = dest.getGlobalPosition();
          await kit.dragTo(node, { x: p.x, y: p.y + 40 * neo.view.scale }, 18);
        },
        [k, to],
      );
    await page.evaluate(() => {
      kit.store.data.settings.howToCards = false;
    });
    await launch('ready-for-adventure', 1);
    await page.waitForTimeout(800);
    const want = await page.evaluate(() => neo.scene.game.state.round.request[0]);
    await drag(`prop:${want}`, 'bag');
    await finished('ready-for-adventure');
    assert.deepEqual(await score(), [0, 0]);
    await launch('ready-for-adventure', 3);
    await page.setViewportSize({ width: 768, height: 1024 });
    await page.waitForTimeout(500);
    await screenshot('ready-for-adventure-3-portrait');
    await drag('prop:flag', 'bag');
    await page.waitForTimeout(700);
    let a = await st();
    assert.equal(a.misses, 1);
    assert.equal(a.props.flag, 'bare');
    await page.evaluate(() => neo.scene.game.askForHint());
    a = await st();
    assert.equal(a.hints, 1);
    assert.ok(a.glow);
    await page.evaluate((k) => kit.tapOn(eval(k)), objOf(a.glow === 'flag' ? 'part:ribbon' : 'part:beater'));
    await page.waitForTimeout(900);
    a = await st();
    assert.equal(a.props[a.glow ?? 'flag'] === 'bare', false);
    await page.waitForFunction(
      () => neo.scene.game.state.props.flag !== 'bare' || neo.scene.game.state.props.drum !== 'bare',
    );
    for (let i = 0; i < 4; i++) {
      const n = await page.evaluate(() => {
        const s = neo.scene.game.state;
        return { f: s.props.flag, d: s.props.drum };
      });
      if (n.f === 'bare') await drag('part:ribbon', 'prop:flag');
      else if (n.f === 'ready') await drag('prop:flag', 'bag');
      else if (n.d === 'bare') await drag('part:beater', 'prop:drum');
      else if (n.d === 'ready') await drag('prop:drum', 'bag');
      await page.waitForTimeout(700);
    }
    await finished('ready-for-adventure');
    assert.deepEqual(await score(), [1, 1]);
    await launch('ready-for-adventure', 4);
    await page.waitForTimeout(800);
    await screenshot('ready-for-adventure-4-portrait');
    const s4 = () =>
      page.evaluate(() => {
        const s = neo.scene.game.state;
        return {
          misses: s.misses,
          hints: s.hints,
          phase: s.phase,
          glow: s.glow,
          bag: [...s.bag],
          want: s.round.requests[s.phase - 1],
          first: s.round.requests[0],
        };
      });
    const pack4 = (p) =>
      page.evaluate(async (p) => {
        const g = neo.scene.game;
        const node = g.objs.find((o) => o.prop === p).node;
        const d = g.bagNode.getGlobalPosition();
        await kit.dragTo(node, { x: d.x, y: d.y + 40 * neo.view.scale }, 18);
      }, p);
    const tapProp = (p) =>
      page.evaluate((p) => kit.tapOn(neo.scene.game.objs.find((o) => o.prop === p).node), p);
    const checkTap = async () => {
      await page.evaluate(() => kit.tapOn(neo.scene.game.checkNode));
      await page.waitForTimeout(500);
    };
    // A Check on an empty bag is free.
    await checkTap();
    assert.equal((await s4()).misses, 0);
    // Pack the card plus one extra, Check twice: a miss, then a glow and a hint.
    const first = (await s4()).first;
    const extra = ['flag', 'drum', 'bell', 'ball'].find((p) => !first.includes(p));
    for (const p of [...first, extra]) {
      await pack4(p);
      await page.waitForTimeout(450);
    }
    await checkTap();
    let b = await s4();
    assert.equal(b.misses, 1);
    await checkTap();
    b = await s4();
    assert.deepEqual([b.misses, b.hints], [2, 1]);
    assert.deepEqual(b.glow, { prop: extra, edit: 'unpack' });
    // The lit prop comes out with one tap; Check passes and the card changes with the bag untouched.
    await tapProp(extra);
    await page.waitForTimeout(500);
    await checkTap();
    await page.waitForFunction(() => neo.scene.game.state.phase === 2);
    b = await s4();
    assert.deepEqual([...b.bag].sort(), [...b.first].sort());
    await page.waitForTimeout(3800);
    // Repair by following what is different: take out, put in, Check.
    for (let i = 0; i < 4; i++) {
      const t = await s4();
      const out = t.bag.find((p) => !t.want.includes(p));
      const inn = t.want.find((p) => !t.bag.includes(p));
      if (out) await tapProp(out);
      else if (inn) await pack4(inn);
      await page.waitForTimeout(600);
    }
    await checkTap();
    await finished('ready-for-adventure');
    assert.deepEqual(await score(), [2, 1]);
    // Level 5, One workbench, on an upright phone: place, the busy-bench nudge, a part on a shelf prop, park and return,
    // a loose part and an unready pack on one job (a glow and a hint), the assisted place and attach, finish.
    await launch('ready-for-adventure', 5);
    await page.setViewportSize({ width: 390, height: 844 });
    await page.waitForTimeout(800);
    await screenshot('ready-for-adventure-5-phone-start');
    const s5 = () =>
      page.evaluate(() => {
        const s = neo.scene.game.state;
        return {
          misses: s.misses,
          hints: s.hints,
          glow: s.glow,
          where: { ...s.where },
          on: [...s.on].sort(),
        };
      });
    const drag5 = (id, to) =>
      page.evaluate(
        async ([id, to]) => {
          const g = neo.scene.game;
          const find = (k) => g.objs.find((o) => o.prop === k || o.part === k);
          let p;
          if (to === 'bench') p = g.benchNode.toGlobal({ x: g.l.bench.w / 2, y: g.l.bench.h * 0.4 });
          else if (to === 'bag') p = g.bagNode.getGlobalPosition();
          else if (to === 'shelf') {
            const i = g.state.round.shelf.indexOf(id);
            p = g.shelfSpots[i].toGlobal({ x: 75, y: 75 });
          } else p = find(to).node.getGlobalPosition();
          await kit.dragTo(find(id).node, { x: p.x, y: p.y + 40 * neo.view.scale }, 18);
        },
        [id, to],
      );
    const step5 = async (id, to) => {
      await drag5(id, to);
      await page.waitForTimeout(650);
      return s5();
    };
    let c = await step5('flag', 'bench');
    assert.equal(c.where.flag, 'bench');
    c = await step5('drum', 'bench');
    assert.deepEqual([c.where.drum, c.misses, c.hints], ['shelf', 0, 0]);
    c = await step5('strap', 'drum');
    assert.deepEqual([c.on, c.misses], [[], 0]);
    c = await step5('ribbon', 'flag');
    assert.deepEqual(c.on, ['ribbon']);
    c = await step5('flag', 'shelf');
    assert.deepEqual([c.where.flag, c.on], ['shelf', ['ribbon']]);
    await screenshot('ready-for-adventure-5-phone-parked');
    await step5('drum', 'bench');
    await step5('beater', 'drum');
    await step5('strap', 'bench');
    c = await step5('drum', 'bag');
    assert.deepEqual([c.where.drum, c.misses], ['bag', 0]);
    c = await step5('star', 'bag');
    assert.deepEqual([c.misses, c.hints], [1, 0]);
    c = await step5('flag', 'bag');
    assert.deepEqual([c.misses, c.hints, c.glow], [2, 1, 'flag']);
    // The lit flag: a tap lets the companion place it, a tap on the lit star fits it.
    await page.evaluate(() => kit.tapOn(neo.scene.game.objs.find((o) => o.prop === 'flag').node));
    await page.waitForTimeout(700);
    assert.equal((await s5()).where.flag, 'bench');
    await page.evaluate(() => kit.tapOn(neo.scene.game.objs.find((o) => o.part === 'star').node));
    await page.waitForTimeout(800);
    c = await s5();
    assert.deepEqual([c.on.length, c.glow], [4, null]);
    await drag5('flag', 'bag');
    await page.waitForTimeout(450);
    await screenshot('ready-for-adventure-5-phone-zipped');
    await finished('ready-for-adventure');
    assert.deepEqual(await score(), [2, 1]);
    await page.setViewportSize({ width: 1024, height: 768 });
    log(
      'Ready for Adventure 5: place, busy-bench and part-first nudges free, park keeps parts, loose part and unready pack glow the flag, assisted place and attach, parade, upright phone, saved score [2, 1] passed',
    );
    log(
      'Ready for Adventure 1, 3 and 4: pack, early pack, requested hint with assist, drags, level 4 empty Check, bad Check twice with a glow, change and repair, parade, portrait, saved score passed',
    );
  }

  return { readyForAdventurePlay };
}
