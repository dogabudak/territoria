import { GameState, MAP_TERRITORIES, Player, Territory } from '@territoria/shared';

export const INITIAL_TROOPS_PER_PLAYER = 40; // Total troops available at start (depends on rules, simplifed here)

export function generateInitialGameState(players: Player[]): GameState {
  const territories: Record<string, Territory> = {};
  
  // Create territories from the shared map definition
  for (const { id } of MAP_TERRITORIES) {
    territories[id] = {
      id,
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
