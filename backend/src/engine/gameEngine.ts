import { Action, GameState, Territory } from '../types';
import { areAdjacent, calculateDraftTroops } from './mapUtils';

export function processAction(state: GameState, action: Action): GameState {
  if (state.winnerId) return state; // Game over
  
  const currentPlayer = state.players[state.currentTurnIndex];
  if (action.playerId !== currentPlayer.id) {
    throw new Error("Not player's turn");
  }

  switch (action.type) {
    case 'DRAFT':
      return handleDraft(state, action);
    case 'ATTACK':
      return handleAttack(state, action);
    case 'FORTIFY':
      return handleFortify(state, action);
    case 'END_PHASE':
      return handleEndPhase(state, action);
    default:
      return state;
  }
}

function handleDraft(state: GameState, action: Extract<Action, { type: 'DRAFT' }>): GameState {
  if (state.phase !== 'DRAFT') throw new Error("Not draft phase");
  if (action.troops <= 0) throw new Error("Invalid troops amount");
  if (action.troops > state.troopsToDraft) throw new Error("Not enough troops to draft");
  
  const target = state.territories[action.territoryId];
  if (!target || target.ownerId !== action.playerId) {
    throw new Error("Must draft to owned territory");
  }

  const newTerritories = {
    ...state.territories,
    [action.territoryId]: {
      ...target,
      troops: target.troops + action.troops
    }
  };

  const newTroopsToDraft = state.troopsToDraft - action.troops;
  const newPhase = newTroopsToDraft === 0 ? 'ATTACK' : 'DRAFT';

  return {
    ...state,
    territories: newTerritories,
    troopsToDraft: newTroopsToDraft,
    phase: newPhase
  };
}

function handleAttack(state: GameState, action: Extract<Action, { type: 'ATTACK' }>): GameState {
  if (state.phase !== 'ATTACK') throw new Error("Not attack phase");
  if (action.troops <= 0 || action.troops > 3) throw new Error("Invalid attack troops amount (max 3)");
  
  const source = state.territories[action.sourceTerritoryId];
  const target = state.territories[action.targetTerritoryId];

  if (!source || source.ownerId !== action.playerId) throw new Error("Invalid source territory");
  if (!target || target.ownerId === action.playerId) throw new Error("Invalid target territory");
  if (!areAdjacent(source.id, target.id)) throw new Error("Territories are not adjacent");
  if (source.troops <= action.troops) throw new Error("Not enough troops in source territory");

  // Simplified Attack Resolution (Dice Roll)
  const attackDice = Array.from({ length: action.troops }, () => Math.floor(Math.random() * 6) + 1).sort((a, b) => b - a);
  const defendTroops = Math.min(2, target.troops);
  const defendDice = Array.from({ length: defendTroops }, () => Math.floor(Math.random() * 6) + 1).sort((a, b) => b - a);

  let attackerLosses = 0;
  let defenderLosses = 0;

  for (let i = 0; i < Math.min(attackDice.length, defendDice.length); i++) {
    if (attackDice[i] > defendDice[i]) {
      defenderLosses++;
    } else {
      attackerLosses++;
    }
  }

  const newSourceTroops = source.troops - attackerLosses;
  const newTargetTroops = target.troops - defenderLosses;

  let newOwnerId = target.ownerId;
  let finalTargetTroops = newTargetTroops;
  let finalSourceTroops = newSourceTroops;

  if (newTargetTroops === 0) {
    // Territory conquered
    newOwnerId = action.playerId;
    // Move attacking troops to the conquered territory
    finalTargetTroops = action.troops - attackerLosses;
    finalSourceTroops = newSourceTroops - (action.troops - attackerLosses);
  }

  const newTerritories = {
    ...state.territories,
    [source.id]: { ...source, troops: finalSourceTroops },
    [target.id]: { ...target, ownerId: newOwnerId, troops: finalTargetTroops }
  };

  // Check win condition
  const winnerId = checkWinCondition(newTerritories, state.players);

  return {
    ...state,
    territories: newTerritories,
    winnerId: winnerId ? winnerId : state.winnerId,
    phase: winnerId ? "GAME_OVER" : state.phase
  };
}

function handleFortify(state: GameState, action: Extract<Action, { type: 'FORTIFY' }>): GameState {
  if (state.phase !== 'FORTIFY') throw new Error("Not fortify phase");
  if (action.troops <= 0) throw new Error("Invalid fortify troops amount");

  const source = state.territories[action.sourceTerritoryId];
  const target = state.territories[action.targetTerritoryId];

  if (!source || source.ownerId !== action.playerId) throw new Error("Invalid source territory");
  if (!target || target.ownerId !== action.playerId) throw new Error("Invalid target territory");
  if (!areAdjacent(source.id, target.id)) throw new Error("Territories are not adjacent");
  if (source.troops <= action.troops) throw new Error("Not enough troops to fortify");

  const newTerritories = {
    ...state.territories,
    [source.id]: { ...source, troops: source.troops - action.troops },
    [target.id]: { ...target, troops: target.troops + action.troops }
  };

  // After one fortify action, the turn ends.
  const nextPlayerIndex = (state.currentTurnIndex + 1) % state.players.length;
  const nextPlayerId = state.players[nextPlayerIndex].id;

  return {
    ...state,
    territories: newTerritories,
    phase: 'DRAFT',
    currentTurnIndex: nextPlayerIndex,
    troopsToDraft: calculateDraftTroops(newTerritories, nextPlayerId)
  };
}

function handleEndPhase(state: GameState, action: Extract<Action, { type: 'END_PHASE' }>): GameState {
  if (state.phase === 'DRAFT') {
    if (state.troopsToDraft > 0) throw new Error("Must draft all troops before ending phase");
    return { ...state, phase: 'ATTACK' };
  } else if (state.phase === 'ATTACK') {
    return { ...state, phase: 'FORTIFY' };
  } else if (state.phase === 'FORTIFY') {
    // End turn without fortifying
    const nextPlayerIndex = (state.currentTurnIndex + 1) % state.players.length;
    const nextPlayerId = state.players[nextPlayerIndex].id;
    return {
      ...state,
      phase: 'DRAFT',
      currentTurnIndex: nextPlayerIndex,
      troopsToDraft: calculateDraftTroops(state.territories, nextPlayerId)
    };
  }
  return state;
}

function checkWinCondition(territories: Record<string, Territory>, players: import('../types').Player[]): string | null {
  const allTerritories = Object.values(territories);
  if (allTerritories.length === 0) return null;
  const firstOwnerId = allTerritories[0].ownerId;
  if (!firstOwnerId) return null;

  const hasWon = allTerritories.every(t => t.ownerId === firstOwnerId);
  return hasWon ? firstOwnerId : null;
}
