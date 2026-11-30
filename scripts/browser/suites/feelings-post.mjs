import assert from 'node:assert/strict';

export function createSuite({ page, log, screenshot, launch, finished }) {
  /**
   * Picture post (level 14), upright on a phone: every picture message, a postcard tap that only repeats, two misses
   * and the glow, showing a grown-up a friendly picture with no miss, the scribble's second accepted answer, calm
   * endings and one sticker.
   */
  async function feelingsPost() {
    await page.setViewportSize({ width: 390, height: 844 });
    await launch('feelings-faces', 14);
    const before = await page.evaluate(() => kit.store.data.stickers.length);
    const seen = { redirect: false, scribbleGrownup: false };
    for (let round = 0; round < 4; round++) {
      const step = await page.evaluate(
        async ({ round, seen }) => {
          const { POST_CARDS, postOutcome } = await import('/src/games/feelings-faces/logic.ts');
          const g = neo.scene.game;
          const ready = () =>
            !g.busy &&
            g.q === round &&
            g.options.length === 3 &&
            g.options.every((o) => o.node.scale.x > 0.99);
          if (!(await kit.until(ready, 20000))) throw new Error(`Question ${round} did not open`);
          // A tap before the ask is heard says the ask; let it play out first.
          await kit.until(() => !g.unasked, 8000);
          const card = g.question.prompt;
          if (g.pet.currentMood !== POST_CARDS[card].mood)
            throw new Error(`${card}: pet shows ${g.pet.currentMood}`);
          for (const o of g.options) {
            const b = o.node.getBounds();
            // Targets are measured in logical units (the screen box over the view's scale).
            if (b.width / neo.view.scale < 100 || b.height / neo.view.scale < 100)
              throw new Error('Choice target too small');
          }
          const counts = () => [g.misses, g.hints, g.wrong, g.q];
          const start = JSON.stringify(counts());
          kit.tapOn(g.message);
          await kit.sleep(300);
          if (JSON.stringify(counts()) !== start || g.busy)
            throw new Error('Tapping the picture changed progress');
          const option = (value) => g.options.find((o) => o.value === value);
          if (round === 0) {
            const miss = g.options.find((o) => postOutcome(card, o.value) === 'miss');
            for (let retry = 1; retry <= 2; retry++) {
              kit.tapOn(miss.node);
              if (!(await kit.until(() => g.misses === retry, 3000))) throw new Error('Miss not counted');
              await kit.sleep(400);
            }
            if (g.hints !== 1 || !g.glow.context.instructions.length)
              throw new Error('No glow after two misses');
          }
          let redirected = false;
          if (!seen.redirect && postOutcome(card, 'grownup') === 'redirect-grownup') {
            const was = JSON.stringify(counts());
            kit.tapOn(option('grownup').node);
            await kit.sleep(400);
            if (JSON.stringify(counts()) !== was || g.busy)
              throw new Error('Showing a grown-up a friendly picture counted as a miss or answered');
            redirected = true;
          }
          return { card, redirected };
        },
        { round, seen },
      );
      if (step.redirected) seen.redirect = true;
      if (step.card === 'scribble') seen.scribbleGrownup = true;
      if (round === 0) await screenshot('feelings-faces-14-picture-post-portrait');
      await page.evaluate(async (round) => {
        const g = neo.scene.game;
        const card = g.question.prompt;
        const option = (value) => g.options.find((o) => o.value === value);
        const pick = card === 'scribble' ? 'grownup' : g.question.answer;
        kit.tapOn(option(pick).node);
        const ending = card === 'scribble' || card === 'mystery' ? 'calm' : 'happy';
        if (!(await kit.until(() => g.busy && g.pet.currentMood === ending, 3000)))
          throw new Error(`${card}: ${pick} did not reach the ${ending} ending`);
        if (pick === 'grownup' && !g.offered) throw new Error('Hazel did not come to the door');
        if (!(await kit.until(() => g.q > round || g.done, 20000))) throw new Error('Answer did not advance');
      }, round);
    }
    assert.ok(seen.redirect, 'a friendly picture was shown to a grown-up');
    assert.ok(seen.scribbleGrownup, 'the scribbled picture accepted showing a grown-up');
    await finished('feelings-faces');
    assert.equal(await page.evaluate(() => kit.store.data.stickers.length), before + 1);
    assert.deepEqual(
      await page.evaluate(() => {
        const r = kit.store.stats('feelings-faces').history.at(-1);
        return [r.level, r.misses, r.hints];
      }),
      [14, 2, 1],
    );
    log(
      'Picture post 14 upright: four picture messages, picture tap repeats only, two misses and glow, grown-up redirect with no miss, scribble accepts Hazel, calm endings and one sticker passed',
    );
  }

  return { feelingsPost };
}
