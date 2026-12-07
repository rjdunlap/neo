import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { createTestContext } from '../test-browser.mjs';
import { publicSave, waitForSave } from './storage.mjs';

export async function meadowsOffline(browser) {
  const context = await createTestContext(browser, { viewport: { width: 1024, height: 768 } });
  const page = await context.newPage();
  const { read, write } = publicSave(page);
  const errors = [];
  page.on('pageerror', (error) => errors.push(error.message));
  const expected = { '01': 0, 12: 9_999 };
  try {
    await page.goto(new URL('/', process.env.GAME_URL || 'http://localhost:4173').href);
    await page.locator('.chooser__add').waitFor();
    await page.waitForFunction(() => !!navigator.serviceWorker.controller);
    await write({
      version: 3,
      profile: { name: 'Offline Mia', band: 'grownup' },
      settings: { speech: false, music: false },
      finishedMeadows: expected,
      stickers: [{ game: 'bunny-patches', seed: 7, at: 1 }],
    });
    await context.setOffline(true);
    await page.reload({ waitUntil: 'domcontentloaded' });
    const gear = page.locator('.gear:not(.gear--inline)');
    await gear.waitFor();
    const { x, y, width, height } = await gear.boundingBox();
    await page.mouse.move(x + width / 2, y + height / 2);
    await page.mouse.down();
    await page.locator('.parent').waitFor();
    await page.mouse.up();
    assert.deepEqual((await read()).finishedMeadows, expected, 'the original shelf survives a reload');
    const [download] = await Promise.all([
      page.waitForEvent('download'),
      page.getByRole('button', { name: 'Save a backup of everyone' }).click(),
    ]);
    const backup = await readFile(await download.path());
    const owner = JSON.parse(backup.toString()).profiles.find((p) => p.save.profile.name === 'Offline Mia');
    assert.deepEqual(owner?.save.finishedMeadows, expected);

    const accepted = (type, prefix) => {
      page.once('dialog', async (dialog) => {
        const matches = dialog.type() === type && dialog.message().startsWith(prefix);
        if (matches) await dialog.accept();
        else {
          errors.push(dialog.message());
          await dialog.dismiss();
        }
      });
    };
    accepted('confirm', 'Clear all game progress');
    await page.getByRole('button', { name: 'Reset progress' }).click();
    await waitForSave(
      read,
      (save) => save?.stickers?.length === 0 && Object.keys(save?.finishedMeadows ?? {}).length === 0,
      'Reset must clear the meadow shelf',
    );
    accepted('alert', 'Backup restored');
    await page
      .locator('[data-file]')
      .setInputFiles({ name: 'meadows.json', mimeType: 'application/json', buffer: backup });
    await waitForSave(
      read,
      (save) => save?.finishedMeadows?.['01'] === 0 && save?.stickers?.[0]?.seed === 7,
      'Restoring the backup must put the shelf and sticker back',
    );
    await page.reload({ waitUntil: 'domcontentloaded' });
    await page.locator('.chooser__play').first().waitFor();
    assert.deepEqual((await read()).finishedMeadows, expected);
    assert.equal(await page.evaluate(() => typeof window.neo), 'undefined');
    assert.deepEqual(errors, []);
    console.log(
      'PASS: production offline export, reset, restore and reload preserve the finished meadow shelf.',
    );
  } finally {
    await context.close();
  }
}
