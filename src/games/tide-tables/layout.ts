import type { View } from '../../engine/view';

type Box = { x: number; y: number; w: number; h: number };

/**
 * The table, job cards and actions. Levels 1–2 have four rows and three jobs; level 3 six rows and four jobs, with the
 * rows closer together and (sideways) the jobs in two rows of two; level 4 adds two harbor buttons above the table.
 * Level 5 (`weeks`) keeps level 4's two-column table with short Last week / Today headers that are not tappable, and a
 * changes counter between the table and the job cards (upright) or under the table (sideways).
 */
export function tableLayout(
  { w, h, upright }: Pick<View, 'w' | 'h' | 'upright'>,
  rowCount = 4,
  jobCount = 3,
  harborCount = 1,
  weeks = false,
) {
  const box = (x: number, y: number, width: number, height: number): Box => ({ x, y, w: width, h: height });
  const rowIds = Array.from({ length: rowCount }, (_, i) => i);
  const jobIds = Array.from({ length: jobCount }, (_, i) => i);
  const actionIds = [0, 1, 2];
  const twoHarbors = harborCount > 1 || weeks;
  const compact = rowCount > 4 || twoHarbors;
  if (upright) {
    const top = compact
      ? Math.min(200, 116 + Math.max(0, (h - 1300) / 3))
      : Math.min(200, 124 + Math.max(0, (h - 1230) / 3));
    // Six rows and the two-harbor table sit closer, and the cards and actions are shorter, so all of it clears the caption bubble on the shortest phone.
    const pitch = compact ? 70 : 102;
    const rowH = compact ? 66 : 96;
    const jobH = compact ? 100 : 112;
    const actionH = compact ? 80 : 96;
    const harborH = weeks ? 40 : 80;
    const counterH = weeks ? 36 : 0;
    const rowStart = twoHarbors ? top + 56 + harborH / 2 + 12 + rowH / 2 : top + 56;
    const tableEnd = rowStart + (rowCount - 1) * pitch + rowH / 2;
    const jobY = compact ? tableEnd + 12 + counterH + jobH / 2 : top + 480;
    const actionY = compact ? jobY + jobH / 2 + 12 + actionH / 2 : jobY + 124;
    const jobPitch = jobCount > 3 ? 178 : 224;
    const jobW = jobCount > 3 ? 170 : 212;
    const rowX = w / 2 + 40;
    const columns = twoHarbors
      ? [box(rowX - 80, top + 56, 156, harborH), box(rowX + 84, top + 56, 156, harborH)]
      : [];
    return {
      heading: { x: w / 2 + 34, y: top - 48 },
      harbors: weeks ? [] : columns,
      headers: weeks ? columns : [],
      counter: weeks ? box(w / 2, tableEnd + 6 + counterH / 2, 420, counterH) : null,
      rows: rowIds.map((row) => box(rowX, rowStart + row * pitch, 584, rowH)),
      jobs: jobIds.map((job) => box(w / 2 + (job - (jobCount - 1) / 2) * jobPitch, jobY, jobW, jobH)),
      actions: actionIds.map((i) => box(w / 2 + (i - 1) * 224, actionY, 212, actionH)),
      status: { x: w / 2, y: actionY + actionH / 2 + 27 },
    };
  }
  const base = (w - 1024) / 2;
  // Keep job cards and actions high on the left of the caption bubble. The time rows sit to its right.
  if (rowCount > 4) {
    return {
      heading: { x: base + 810, y: 89 },
      harbors: [] as Box[],
      headers: [] as Box[],
      counter: null,
      // Jobs two by two on the left above the caption bubble; Undo, Help and Check under the table on the right.
      rows: rowIds.map((row) => box(base + 810, 176 + row * 78, 340, 72)),
      jobs: jobIds.map((job) => box(base + 298 + (job % 2) * 168, 160 + Math.floor(job / 2) * 112, 158, 104)),
      actions: actionIds.map((i) => box(base + 810 + (i - 1) * 114, 690, 108, 80)),
      status: { x: base + 810, y: 628 },
    };
  }
  if (twoHarbors) {
    return {
      heading: { x: base + 820, y: 54 },
      harbors: weeks ? [] : [box(base + 731, 126, 174, 72), box(base + 909, 126, 174, 72)],
      headers: weeks ? [box(base + 731, 146, 174, 40), box(base + 909, 146, 174, 40)] : [],
      counter: weeks ? box(base + 820, 576, 356, 36) : null,
      rows: rowIds.map((row) => box(base + 820, 214 + row * 94, 356, 86)),
      jobs: jobIds.map((job) => box(base + 214 + job * 168, 168, 158, 112)),
      actions: actionIds.map((i) => box(base + 214 + i * 168, 282, 158, 96)),
      status: { x: base + 382, y: 365 },
    };
  }
  return {
    heading: { x: base + 810, y: 89 },
    harbors: [] as Box[],
    headers: [] as Box[],
    counter: null,
    rows: rowIds.map((row) => box(base + 810, 196 + row * 103, 340, 96)),
    jobs: jobIds.map((job) => box(base + 214 + job * 168, 168, 158, 112)),
    actions: actionIds.map((i) => box(base + 214 + i * 168, 282, 158, 96)),
    status: { x: base + 382, y: 365 },
  };
}
