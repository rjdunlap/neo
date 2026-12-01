/**
 * The shut jar's weight, in toy block units (docs/definitions/seesaw-weigh-it.md, after Melt and Freeze's sealed jar):
 * `jarWeight = containerWeight + contentsWeight`. Nothing goes in or out while the lid is shut, so the contents weigh the
 * same as ice and as water. A reading comes from this total alone, never from a guess or from how tall the contents are
 * drawn. Shared by Melt and Freeze level 9 and Seesaw Balance level 18.
 */
export const JAR = { container: 2, contents: { ice: 2, water: 2 }, reference: 4 } as const;

/** The whole shut jar: the glass and lid plus what is inside. */
export const sealedJarWeight = (container: number, contents: number) => container + contents;
