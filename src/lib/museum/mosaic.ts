/** A small, untimed puzzle. This local state cannot grant XP or write to the collection. */
export type Tiles = readonly [number, number, number, number];
export const opening: Tiles = [1, 3, 2, 1];
export function restored(tiles: Tiles) {
  return tiles.every((value) => value % 4 === 0);
}
export function quarterTurn(tiles: Tiles, index: number): Tiles {
  if (
    !Number.isInteger(index) ||
    index < 0 ||
    index >= tiles.length ||
    restored(tiles)
  )
    return tiles;
  const next: [number, number, number, number] = [...tiles];
  next[index]++;
  return next;
}
