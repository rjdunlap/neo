import assert from 'node:assert/strict';

export function createSuite({ page, errors, log, ready, scene, pickFirst, tap, screenshot }) {
  async function dressFlow() {
    // RW06 slice 1: Friends → Dress → crown, scarf, then a sun hat that takes the crown's place → back, with the look kept everywhere.
    await page.evaluate(() => {
      kit.store.data.creatures = {
        owned: [
          {
            id: 'pip0',
            species: 'sprout',
            name: 'Clover',
            look: { color: 'pink', worn: [] },
            metAt: 'start',
          },
          {
            id: 'riv0',
            species: 'river',
            name: 'Pebble',
            look: { color: 'blue', worn: [] },
            metAt: 'dev:river',
          },
        ],
        companion: 'pip0',
        forms: [],
      };
      kit.store.data.settings.howToCards = false;
      kit.store.save();
      kit.store.flush();
      neo.go.start();
    });
    await pickFirst();
    await scene('HomeScene');
    await page.evaluate(() => neo.go.room());
    await scene('PlayScene');
    await tap('neo.scene.basket');
    await scene('FriendsScene');
    await tap('neo.scene.dress');
    await scene('DressScene');
    const card = (item) => `neo.scene.cards.children.find((c) => c.item === '${item}')`;
    assert.equal(
      await page.evaluate(() => neo.scene.cards.children.length),
      7,
      'the sprout wears seven items',
    );
    await tap(card('crown'));
    await page.waitForTimeout(300);
    await tap(card('scarf'));
    await page.waitForTimeout(300);
    assert.deepEqual(
      await page.evaluate(() => ({ saved: kit.store.companion.look.worn, shown: neo.scene.friend.worn })),
      { saved: ['crown', 'scarf'], shown: ['crown', 'scarf'] },
    );
    await tap(card('sunhat'));
    await page.waitForTimeout(500);
    assert.deepEqual(
      await page.evaluate(() => ({ saved: kit.store.companion.look.worn, shown: neo.scene.friend.worn })),
      { saved: ['scarf', 'sunhat'], shown: ['scarf', 'sunhat'] },
    );
    await screenshot('dress-landscape');
    await page.setViewportSize({ width: 768, height: 1024 });
    await page.waitForTimeout(600);
    await screenshot('dress-portrait');
    await page.setViewportSize({ width: 1024, height: 768 });
    await page.waitForTimeout(300);
    // RW11 slice 1: once the profile has grown the sprout's blossoms, Dress offers the original look and each blossom.
    await tap('neo.scene.back');
    await scene('FriendsScene');
    await page.evaluate(() => kit.growForm());
    await tap('neo.scene.dress');
    await scene('DressScene');
    assert.equal(
      await page.evaluate(() => neo.scene.cards.children.length),
      10,
      'the original look, two blossoms and seven items',
    );
    const form = (id) => `neo.scene.cards.children.find((c) => c.form === ${id})`;
    await tap(form("'sprout:moon'"));
    await page.waitForTimeout(500);
    assert.deepEqual(
      await page.evaluate(() => ({
        form: kit.store.companion.look.form,
        worn: kit.store.companion.look.worn,
        shown: neo.scene.friend.form,
      })),
      { form: 'sprout:moon', worn: ['scarf'], shown: 'sprout:moon' },
      'a blossom takes the sun hat off and keeps the scarf',
    );
    await screenshot('dress-blossom-landscape');
    await page.setViewportSize({ width: 768, height: 1024 });
    await page.waitForTimeout(600);
    await screenshot('dress-blossom-portrait');
    await page.setViewportSize({ width: 1024, height: 768 });
    await page.waitForTimeout(300);
    await tap(card('sunhat'));
    await page.waitForTimeout(400);
    assert.deepEqual(
      await page.evaluate(() => ({ form: kit.store.companion.look.form, worn: neo.scene.friend.worn })),
      { form: null, worn: ['scarf', 'sunhat'] },
      'a hat takes the blossom off',
    );
    // Back to Friends with Clover still on the stage; then Pebble: her own six items, and her look untouched.
    await tap('neo.scene.back');
    await scene('FriendsScene');
    assert.deepEqual(
      await page.evaluate(() => ({ previewed: neo.scene.previewed, worn: neo.scene.stageFriend.worn })),
      { previewed: 'pip0', worn: ['scarf', 'sunhat'] },
    );
    await tap('neo.scene.cards.children[1]');
    await page.waitForTimeout(300);
    await tap('neo.scene.dress');
    await scene('DressScene');
    assert.equal(await page.evaluate(() => neo.scene.cards.children.length), 6, 'the river wears six items');
    await tap('neo.scene.back');
    await scene('FriendsScene');
    assert.deepEqual(
      await page.evaluate(() => ({
        previewed: neo.scene.previewed,
        pebble: kit.store.data.creatures.owned[1].look.worn,
      })),
      { previewed: 'riv0', pebble: [] },
    );
    // Her friend in creature play wears it; dressing is not a round.
    await tap('neo.scene.back');
    await scene('PlayScene');
    assert.deepEqual(await page.evaluate(() => neo.scene.pet.worn), ['scarf', 'sunhat']);
    assert.deepEqual(
      await page.evaluate(() => ({
        stickers: kit.store.data.stickers.length,
        plays: Object.values(kit.store.data.games).reduce((n, g) => n + g.plays, 0),
      })),
      { stickers: 0, plays: 0 },
    );
    // Reload: still dressed, and a guide-only game's guide wears it.
    await page.waitForTimeout(400);
    await page.reload();
    await ready();
    await scene('ChooserScene');
    await pickFirst();
    await scene('HomeScene');
    assert.deepEqual(await page.evaluate(() => kit.store.companion.look.worn), ['scarf', 'sunhat']);
    await page.evaluate(() => {
      kit.store.data.settings.howToCards = false;
      neo.go.game('bubble-pop');
    });
    await scene('GameScene');
    assert.deepEqual(await page.evaluate(() => neo.scene.pet.worn), ['scarf', 'sunhat']);
    // Another profile's companion is undressed.
    await page.evaluate(async () => {
      const { selectPlayer } = await import('/src/app/players.ts');
      await selectPlayer(kit.store.addProfile());
      kit.store.meet('sprout', 'Mochi', 'teal', 'start');
      kit.store.data.settings.howToCards = false;
      neo.go.game('bubble-pop');
    });
    await scene('GameScene');
    assert.deepEqual(
      await page.evaluate(() => ({ saved: kit.store.companion.look.worn, guide: neo.scene.pet.worn })),
      { saved: [], guide: [] },
    );
    assert.equal(errors.length, 0, errors.join('\n'));
    log(
      'Dress: put on, a slot swap, back to Friends, creature play, reload, the guide, another profile undressed',
    );
  }

  return { dressFlow };
}
