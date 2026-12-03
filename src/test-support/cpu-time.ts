/**
 * Milliseconds of CPU time this test process has used, for speed budgets in
 * rule tests ("a hint search stays under 250 ms").
 *
 * Wall time (`performance.now()`) also counts the moments the process is not
 * running at all: under a full parallel `npm test`, or with a dev server and
 * browsers busy on the same machine, a 1 ms search can read as 900 ms because
 * the worker was waiting for a core. CPU time counts only the work the search
 * did, so the budget still catches a slow search and stops failing on a busy
 * machine. Falls back to wall time where `process` is missing (a browser).
 */
type CpuProcess = { cpuUsage(): { user: number; system: number } };

const proc = (globalThis as { process?: Partial<CpuProcess> }).process;

export function cpuNow(): number {
  if (typeof proc?.cpuUsage !== 'function') return performance.now();
  const { user, system } = proc.cpuUsage();
  return (user + system) / 1000;
}
