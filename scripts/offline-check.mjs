import { launchTestBrowser } from './test-browser.mjs';
import { selectNames } from './browser/selection.mjs';
import { rootOffline } from './offline/root.mjs';
import { meadowsOffline } from './offline/meadows.mjs';

const requested = process.env.OFFLINE_SUITE ?? 'all';
const available = { root: rootOffline, meadows: meadowsOffline };
const suites =
  requested === 'all'
    ? Object.keys(available)
    : selectNames(requested, Object.keys(available), 'OFFLINE_SUITE');
const browser = await launchTestBrowser();
try {
  for (const suite of suites) {
    await available[suite](browser);
    if (process.exitCode) break;
  }
} finally {
  await browser.close();
}
