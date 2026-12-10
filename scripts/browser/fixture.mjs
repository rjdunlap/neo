import { createTestContext } from '../test-browser.mjs';
import assert from 'node:assert/strict';
import { mkdir } from 'node:fs/promises';
// One page since RW08's cutover (2026-11-28): every suite drives the root. (`classic/` used to be the island game.)
const islandUrl = (url) => url;

export async function createFixture(browser, suite) {
  const output = `test-results/browser/${suite}`;
  await mkdir(output, { recursive: true });
  const context = await createTestContext(browser, {
    viewport: { width: 1024, height: 768 },
    reducedMotion: 'reduce',
    ...(suite === 'tidetables' ||
    suite === 'truthbridge' ||
    suite === 'wardrobe12' ||
    suite === 'shadowplay' ||
    suite === 'fencethefield' ||
    suite === 'lastpebble' ||
    suite === 'keyitout' ||
    suite === 'keyitout5' ||
    suite === 'jarclues' ||
    suite === 'countballots' ||
    suite === 'harbororders' ||
    suite === 'boxbalance' ||
    suite === 'mixingroom' ||
    suite === 'workshopdetective' ||
    suite === 'outcropdetective' ||
    suite === 'dominopond' ||
    suite === 'campsite' ||
    suite === 'sillyscene' ||
    suite === 'orbitgarden' ||
    suite === 'pollinator' ||
    suite === 'foodweb' ||
    (suite === 'forecastdetective' && process.env.FORECAST_LEVEL === '6') ||
    (suite === 'batch' && ['19', '20'].some((l) => process.env.SAFARI_LEVELS?.split(',').includes(l))) ||
    (suite === 'circuitgarden' && process.env.CIRCUIT_LEVELS === '4') ||
    (suite === 'swingpals' && (process.env.SWING_LEVELS === '9' || process.env.SWING_LEVELS === '10')) ||
    (suite === 'gardenrows' && ['bee', 'bee4'].includes(process.env.GARDEN_ROWS_ONLY)) ||
    (suite === 'boltboards' && process.env.BOLT_BOARDS_CASE === 'lap') ||
    (suite === 'logicgrid' && process.env.LOGICGRID_PHONE === '1') ||
    (suite === 'comeback' && process.env.COMEBACK_PHONE === '1') ||
    // COMEBACK_ONLY=5 plays Species Comeback level 5 upright on a 390 × 844 touch phone.
    (suite === 'comeback' && process.env.COMEBACK_ONLY === '5') ||
    (suite === 'woods' && process.env.WOODS_ONLY === 'shop' && process.env.FROM_LEVEL === '13') ||
    (suite === 'woods' && process.env.WOODS_ONLY === 'grow' && Number(process.env.FROM_LEVEL) >= 12) ||
    (suite === 'movienight' && process.env.MOVIE_PHONE === '1') ||
    (suite === 'mossypath' && process.env.MOSSY_ONLY === 'upright') ||
    (suite === 'raingarden' && Number(process.env.FROM_LEVEL) >= 5) ||
    (suite === 'bunnypatches' && ['upright', 'par'].includes(process.env.BUNNY_ONLY)) ||
    (suite === 'sumcrates' && ['upright', 'little', 'twoways'].includes(process.env.SUMCRATES_ONLY)) ||
    (suite === 'conductor' && process.env.CONDUCTOR_UPRIGHT === '1') ||
    (suite === 'originals' &&
      (process.env.ORIGINALS_ONLY === 'jellysets' ||
        (process.env.ORIGINALS_ONLY === 'ducks' && process.env.DUCK_LEVELS === '19'))) ||
    (suite === 'sandtable' &&
      (process.env.SAND_TABLE_PHONE === '1' || ['5', '6', '7'].includes(process.env.SAND_TABLE_ONLY))) ||
    (suite === 'thoughtbubbles' &&
      (process.env.THOUGHT_BUBBLES_PHONE === '1' ||
        ['two', 'tell'].includes(process.env.THOUGHT_BUBBLES_ONLY))) ||
    (suite === 'wordglue' &&
      ['kind', 'reversed', 'name', 'doer', 'ending'].includes(process.env.WORDGLUE_ONLY)) ||
    (suite === 'villageplanner' && process.env.VILLAGE_PLANNER_PHONE === '1') ||
    (suite === 'woods' && process.env.CLOCK_UPRIGHT === '1') ||
    (suite === 'fourth' && process.env.FOURTH_ONLY === 'song14') ||
    (suite === 'villagevote' && ['tie', 'access', 'funding'].includes(process.env.VILLAGE_VOTE_ONLY)) ||
    (suite === 'robot' && ['1', '17'].includes(process.env.DRIVE_ONLY)) ||
    (suite === 'shortlist' && process.env.SHORTLIST_ONLY === 'tower' && process.env.FROM_LEVEL === '9') ||
    (suite === 'memory' && process.env.MEMORY_LEVELS === '10') ||
    (suite === 'crossword' && process.env.FROM_LEVEL === '6') ||
    (suite === 'expansion' && ['storygrow', 'storywatch'].includes(process.env.EXPANSION_ONLY)) ||
    (suite === 'twotablets' && ['3', '5', '6'].includes(process.env.TABLETS_LEVELS)) ||
    (suite === 'fruitsums' && process.env.FROM_LEVEL === '8') ||
    (suite === 'meadow' && process.env.MEADOW_LEVELS === '8') ||
    (suite === 'paintmixer' && process.env.PAINT_LEVELS === '9') ||
    (suite === 'orchard' && ['10', '11'].includes(process.env.ORCHARD_LEVELS)) ||
    (suite === 'sealift' && process.env.SEALIFT_LEVELS === '6') ||
    (suite === 'memorydesk' && ['4', '5'].includes(process.env.MEMORY_DESK_LEVELS)) ||
    (suite === 'measuringpost' && ['5', '6'].includes(process.env.MEASURING_LEVELS)) ||
    (suite === 'bondbeads' && process.env.BOND_LEVELS === '8') ||
    // Story Steps' Which comes first? (17) and Neighbor Visits (18) are played upright on a 390 × 844 touch phone.
    (suite === 'storytheater' && ['17', '18'].includes(process.env.THEATER_LEVELS)) ||
    (suite === 'circuitgarden' && ['4', '6'].includes(process.env.CIRCUIT_LEVELS)) ||
    // Monster Munch's Lunch boxes (level 14) is played upright on a 390 × 844 touch phone.
    (suite === 'third' && process.env.MUNCH_LEVELS === '14') ||
    // A touch phone, so an upright-ready level lays out on the upright 768 × 1024 area.
    (suite === 'woods' && process.env.WOODS_TOUCH === '1') ||
    // Pixel Pictures level 15 (Bead cups) is played on a touch phone.
    (suite === 'woods' && process.env.WOODS_ONLY === 'beads') ||
    // Roll Table's level 3 is played upright on a touch phone.
    suite === 'rolltable' ||
    // Observatory Files plays upright on a touch phone.
    suite === 'observatory' ||
    // Workshop Cases plays upright on a touch phone.
    suite === 'workshopcases' ||
    // The Water Commissioner plays upright on a touch phone.
    suite === 'watercommissioner' ||
    // Relay Woods levels 12 and 13 are played upright on a 390 × 844 touch phone.
    (suite === 'relaywoods' && ['paths', 'locks'].includes(process.env.RELAY_PART)) ||
    // Timeline Trail's long line (level 8) is checked upright on a touch phone.
    suite === 'timelinetraillong' ||
    // Water Road levels 6, 7 and 8 are played upright on a 390 × 844 touch phone.
    (suite === 'waterflow' && ['6', '7', '8'].includes(process.env.WATER_LEVELS)) ||
    // Lift Rounds plays upright on a 390 × 844 touch phone.
    suite === 'liftrounds' ||
    // FROM_LEVEL=4 or 5 plays Recipe Workshop's school levels upright on a 390 × 844 touch phone.
    (suite === 'recipeworkshop' && ['4', '5'].includes(process.env.FROM_LEVEL)) ||
    // MARKET_PHONE=1 plays Market Days level 4 upright on a 390 × 844 touch phone.
    (suite === 'marketdays' && process.env.MARKET_PHONE === '1') ||
    // Bubble Cannon plays upright on a 390 × 844 touch phone.
    suite === 'bubblecannon' ||
    suite === 'rowtogether' ||
    (suite === 'driftcards' && ['4', '5', '6', '7'].includes(process.env.DRIFT_LEVELS)) ||
    // Filtered Drop's Journey plays in a touch-phone context.
    (suite === 'dropsjourney' && ['4', '5', '6'].includes(process.env.DROPS_LEVELS)) ||
    // Island Bridges level 8 (Molecule seas) is played upright on a 390 × 844 touch phone.
    (suite === 'bridgestouch' && process.env.BRIDGES_ONLY === '8') ||
    // The Mixed-Up Invitations is checked on a touch phone, upright and short, as well as turned.
    suite === 'invitations'
      ? { hasTouch: true, isMobile: true }
      : {}),
  });
  try {
    const page = await context.newPage();
    const errors = [];
    page.on('pageerror', (error) => {
      errors.push(error.message);
      console.error('PAGE ERROR', error.stack?.split('\n').slice(0, 7).join('\n'));
    });
    const log = (message) => console.log(new Date().toISOString(), message);
    // Every suite but `howto` plays games straight away; the first-visit how-to card is that suite's subject (a reload brings the setting back, so it is set after each).
    const frame = () =>
      page.evaluate(
        () => new Promise((resolve) => requestAnimationFrame(() => requestAnimationFrame(resolve))),
      );
    const ready = async () => {
      await page.waitForFunction(() => window.neo?.scene && !neo.switching && window.kit);
      await page.evaluate(() => {
        kit.store.data.settings.howToCards = false;
      });
      await frame();
    };
    /** Waits for a scene by class name; a subclass counts (at the root a land is a `LocationScene`, which is a `LandScene`). */
    const scene = async (name) => {
      await page.waitForFunction((name) => {
        if (neo.switching) return false;
        for (
          let p = Object.getPrototypeOf(neo.scene);
          p && p !== Object.prototype;
          p = Object.getPrototypeOf(p)
        )
          if (p.constructor.name === name) return true;
        return false;
      }, name);
      await frame();
    };
    /** The first card on "Who's playing?": a tap opens the island as that person. */
    const pickFirst = () => page.locator('.chooser__play').first().click();
    /** A brand-new device: Add a player fills in the one blank profile (born in January last year, so the lap band). */
    const addFirstPlayer = async (name = 'Mia') => {
      await scene('ChooserScene');
      await page.locator('.chooser__add').click();
      await page.fill('#add-name', name);
      await page.selectOption('#add-month', '1');
      await page.fill('#add-year', String(new Date().getFullYear() - 1));
      await page.locator('.parent button[type=submit]').click();
    };
    /**
     * Into couch play from "Who's playing?", leaving the child's save untouched. Family play's one way in is the yard's
     * picnic blanket (2026-11-29; home-flow and profiles tap it); the couch suites open the same route with no origin, so
     * its Back still returns to "Who's playing?". A new scene ignores input for 0.35 s, so wait that out first.
     */
    const chooserEnter = async () => {
      await scene('ChooserScene');
      await page.waitForTimeout(500);
      await page.evaluate(() => neo.go.couch());
    };
    const tap = async (expression) => {
      await page.evaluate((expression) => {
        const obj = Function(`return (${expression})`)();
        kit.tapOn(obj);
      }, expression);
      await page.waitForTimeout(180);
    };
    const screenshot = (name) => page.screenshot({ path: `${output}/${name}.png` });
    /** A full land shows a page at a time: tap its arrows until the game stands on the page (back to the first, then on). */
    async function turnToGame(id) {
      // A place made of scenes has no arrows: its edges walk to the next scene, so turn its pages directly.
      if (await page.evaluate(() => !!neo.scene.scenes)) {
        await page.evaluate((id) => {
          const at = neo.scene.pages.findIndex((p) => p.some((m) => m.mod.id === id));
          if (at >= 0 && at !== neo.scene.page) neo.scene.turnPage(at > neo.scene.page ? 1 : -1);
        }, id);
        while (
          await page.evaluate(
            (id) =>
              !neo.scene.showing.some((m) => m.mod.id === id) && neo.scene.page < neo.scene.pages.length - 1,
            id,
          )
        ) {
          await page.evaluate(() => neo.scene.turnPage(1));
          await page.waitForTimeout(350);
        }
        return;
      }
      while (await page.evaluate(() => neo.scene.prevArrow?.visible)) {
        await tap('neo.scene.prevArrow');
        await page.waitForTimeout(350);
      }
      while (
        await page.evaluate(
          (id) => !neo.scene.showing.some((m) => m.mod.id === id) && neo.scene.nextArrow?.visible,
          id,
        )
      ) {
        await tap('neo.scene.nextArrow');
        await page.waitForTimeout(350);
      }
    }
    async function launch(id, level, childName = 'Mia', playBand) {
      await ready();
      await page.evaluate(
        async ({ id, level, childName, playBand }) => {
          const { gameById } = await import('/src/games/registry.ts');
          const { levelsInOrder } = await import('/src/progress/difficulty.ts');
          const mod = gameById(id);
          if (!mod) throw new Error(`Unknown game: ${id}`);
          // A band's levels are the ones in its order (which may skip IDs), not everything from min to max.
          const band =
            playBand ?? mod.bands.find((candidate) => levelsInOrder(mod.levels(candidate)).includes(level));
          if (!band || !levelsInOrder(mod.levels(band)).includes(level))
            throw new Error(`${id}: unavailable level ${level}`);
          kit.store.entry.birth = null;
          kit.store.entry.startBand = band;
          kit.store.data.profile.band = band;
          kit.store.data.profile.name = childName;
          kit.store.stats(id).pinned = level;
          neo.go.game(id, band);
        },
        { id, level, childName, playBand },
      );
      await page.waitForFunction(
        ({ id, level }) =>
          !neo.switching && neo.scene.mod?.id === id && neo.scene.level === level && !neo.scene.finished,
        { id, level },
      );
      await frame();
    }
    async function finished(id) {
      await page.waitForFunction(() => neo.scene.finished === true, null, { timeout: 30000 });
      assert.equal(await page.evaluate((id) => kit.store.data.stickers.at(-1).game, id), id);
      assert.equal(errors.length, 0, errors.join('\n'));
    }
    return {
      page,
      browser,
      context,
      errors,
      output,
      islandUrl,
      log,
      ready,
      scene,
      pickFirst,
      addFirstPlayer,
      chooserEnter,
      tap,
      screenshot,
      turnToGame,
      launch,
      finished,
    };
  } catch (error) {
    await context.close();
    throw error;
  }
}
