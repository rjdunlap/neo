// What both the listing (`index.ts`) and the gameplay (`game.ts`) draw or read, so neither imports the other.

export const line = (color: number, width = 6) => ({
  width,
  color,
  join: 'round' as const,
  cap: 'round' as const,
});
