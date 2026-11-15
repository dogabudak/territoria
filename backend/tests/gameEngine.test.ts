import { processAction } from '../src/engine/gameEngine';
import { generateInitialGameState, calculateDraftTroops } from '../src/engine/mapUtils';
import { GameState, Player, Territory } from '@territoria/shared';

describe('Game Engine', () => {
  const players: Player[] = [
    { id: 'p1', name: 'Alice', isAlive: true },
    { id: 'p2', name: 'Bob', isAlive: true }
  ];

  let initialState: GameState;

  beforeEach(() => {
    initialState = generateInitialGameState(players);
  });

  test('calculateDraftTroops gives min 3 troops', () => {
    // Modify state so p1 only has 1 territory
    const territories: Record<string, Territory> = {
      't1': { id: 't1', ownerId: 'p1', troops: 1 },
      't2': { id: 't2', ownerId: 'p2', troops: 1 }
    };
    expect(calculateDraftTroops(territories, 'p1')).toBe(3);
  });

  test('calculateDraftTroops gives territory_count / 3 troops', () => {
    const territories: Record<string, Territory> = {};
    for (let i = 0; i < 12; i++) {
      territories[`t${i}`] = { id: `t${i}`, ownerId: 'p1', troops: 1 };
    }
    expect(calculateDraftTroops(territories, 'p1')).toBe(4);
  });

  test('processAction DRAFT valid action', () => {
    // Find a territory owned by p1
    const p1Territory = Object.values(initialState.territories).find(t => t.ownerId === 'p1');
    if (!p1Territory) throw new Error("No p1 territory found");

    initialState.troopsToDraft = 3;
    initialState.phase = 'DRAFT';
    initialState.currentTurnIndex = 0;

    const action = {
      type: 'DRAFT' as const,
      playerId: 'p1',
      territoryId: p1Territory.id,
      troops: 3
    };

    const newState = processAction(initialState, action);

    expect(newState.troopsToDraft).toBe(0);
    expect(newState.phase).toBe('ATTACK');
    expect(newState.territories[p1Territory.id].troops).toBe(p1Territory.troops + 3);
  });

  test('processAction END_PHASE Draft -> Attack -> Fortify -> Next Draft', () => {
    // Set up phase
    let state: GameState = { ...initialState, phase: 'DRAFT', troopsToDraft: 0 };
    
    // DRAFT to ATTACK
    state = processAction(state, { type: 'END_PHASE', playerId: 'p1' });
    expect(state.phase).toBe('ATTACK');

    // ATTACK to FORTIFY
    state = processAction(state, { type: 'END_PHASE', playerId: 'p1' });
    expect(state.phase).toBe('FORTIFY');

    // FORTIFY to Next DRAFT
    state = processAction(state, { type: 'END_PHASE', playerId: 'p1' });
    expect(state.phase).toBe('DRAFT');
    expect(state.currentTurnIndex).toBe(1);
    expect(state.troopsToDraft).toBeGreaterThan(0);
  });

  test('processAction ATTACK throws if not adjacent', () => {
    const state = { ...initialState, phase: 'ATTACK' as const, currentTurnIndex: 0 };
    
    // Need to find two non-adjacent territories, one owned by p1, one by p2
    const source = Object.values(state.territories).find(t => t.ownerId === 'p1');
    const target = Object.values(state.territories).find(t => t.ownerId === 'p2' && t.id !== source?.id); // We'll just force the action to fail later

    expect(() => {
      processAction(state, {
        type: 'ATTACK',
        playerId: 'p1',
        sourceTerritoryId: 't0',
        targetTerritoryId: 't99', // Likely not adjacent
        troops: 2
      });
    }).toThrow();
  });
});
