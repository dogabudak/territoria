export type Phase = "DRAFT" | "ATTACK" | "FORTIFY" | "GAME_OVER";

export interface Player {
  id: string;
  name: string;
  isAlive: boolean;
}

export interface Territory {
  id: string;
  ownerId: string | null;
  troops: number;
}

export interface GameState {
  id: string;
  players: Player[];
  territories: Record<string, Territory>;
  currentTurnIndex: number;
  phase: Phase;
  troopsToDraft: number; // Troops available to place in the current DRAFT phase
  winnerId: string | null;
}

// Actions
export interface DraftAction {
  type: "DRAFT";
  playerId: string;
  territoryId: string;
  troops: number;
}

export interface AttackAction {
  type: "ATTACK";
  playerId: string;
  sourceTerritoryId: string;
  targetTerritoryId: string;
  troops: number;
}

export interface FortifyAction {
  type: "FORTIFY";
  playerId: string;
  sourceTerritoryId: string;
  targetTerritoryId: string;
  troops: number;
}

export interface EndPhaseAction {
  type: "END_PHASE";
  playerId: string;
}

export type Action = DraftAction | AttackAction | FortifyAction | EndPhaseAction;
