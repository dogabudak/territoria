// Static map definition, identical on server and client.
// NOTE: currently a 10x10 square grid with 4-neighbour adjacency (pre-M1 behaviour).
// MVP_PLAN.md M1 replaces this with a 6-neighbour hex grid.

export const MAP_COLUMNS = 10;
export const MAP_ROWS = 10;
export const TERRITORY_COUNT = MAP_COLUMNS * MAP_ROWS;

export interface TerritoryDefinition {
  id: string;
  col: number;
  row: number;
  neighbors: string[];
}

export function territoryId(index: number): string {
  return `t${index}`;
}

function buildMap(): TerritoryDefinition[] {
  const territories: TerritoryDefinition[] = [];
  for (let i = 0; i < TERRITORY_COUNT; i++) {
    const col = i % MAP_COLUMNS;
    const row = Math.floor(i / MAP_COLUMNS);
    const neighbors: string[] = [];
    if (row > 0) neighbors.push(territoryId(i - MAP_COLUMNS));
    if (row < MAP_ROWS - 1) neighbors.push(territoryId(i + MAP_COLUMNS));
    if (col > 0) neighbors.push(territoryId(i - 1));
    if (col < MAP_COLUMNS - 1) neighbors.push(territoryId(i + 1));
    territories.push({ id: territoryId(i), col, row, neighbors });
  }
  return territories;
}

export const MAP_TERRITORIES: readonly TerritoryDefinition[] = buildMap();

export const ADJACENCY_MAP: Readonly<Record<string, readonly string[]>> = Object.fromEntries(
  MAP_TERRITORIES.map((t) => [t.id, t.neighbors]),
);

export function areAdjacent(id1: string, id2: string): boolean {
  return ADJACENCY_MAP[id1]?.includes(id2) ?? false;
}
