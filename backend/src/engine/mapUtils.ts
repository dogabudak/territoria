import { GameState, Player, Territory } from '../types';

export const INITIAL_TERRITORY_COUNT = 100;
export const INITIAL_TROOPS_PER_PLAYER = 40; // Total troops available at start (depends on rules, simplifed here)

export const ADJACENCY_MAP: Record<string, string[]> = generateAdjacencyMap();

// For a simple mock, a grid or linear map.
// Let's assume a 10x10 grid for adjacency.
function generateAdjacencyMap(): Record<string, string[]> {
  const map: Record<string, string[]> = {};
  for (let i = 0; i < INITIAL_TERRITORY_COUNT; i++) {
    const id = `t${i}`;
    map[id] = [];
    // Up
    if (i >= 10) map[id].push(`t${i - 10}`);
    // Down
    if (i < 90) map[id].push(`t${i + 10}`);
    // Left
    if (i % 10 !== 0) map[id].push(`t${i - 1}`);
    // Right
    if ((i + 1) % 10 !== 0) map[id].push(`t${i + 1}`);
  }
  return map;
}

export function areAdjacent(id1: string, id2: string): boolean {
  return ADJACENCY_MAP[id1]?.includes(id2) ?? false;
}

export function generateInitialGameState(players: Player[]): GameState {
  const territories: Record<string, Territory> = {};
  
  // Create territories
  for (let i = 0; i < INITIAL_TERRITORY_COUNT; i++) {
    territories[`t${i}`] = {
      id: `t${i}`,
      ownerId: null,
      troops: 1 // Start with 1 troop
    };
  }

  // Shuffle territory IDs for random distribution
  const territoryIds = Object.keys(territories);
  for (let i = territoryIds.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [territoryIds[i], territoryIds[j]] = [territoryIds[j], territoryIds[i]];
  }

  // Distribute equally
  const count = territoryIds.length;
  const numPlayers = players.length;
  if (numPlayers > 0) {
    for (let i = 0; i < count; i++) {
      const owner = players[i % numPlayers];
      territories[territoryIds[i]].ownerId = owner.id;
    }
  }

  return {
    id: `game_${Date.now()}`,
    players: players,
    territories,
    currentTurnIndex: 0,
    phase: "DRAFT",
    troopsToDraft: calculateDraftTroops(territories, players[0]?.id),
    winnerId: null
  };
}

export function calculateDraftTroops(territories: Record<string, Territory>, playerId: string): number {
  if (!playerId) return 0;
  let ownedCount = 0;
  for (const t of Object.values(territories)) {
    if (t.ownerId === playerId) {
      ownedCount++;
    }
  }
  // Standard Risk rules: territories / 3, minimum 3
  return Math.max(3, Math.floor(ownedCount / 3));
}
