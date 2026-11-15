// Socket.IO event contract (current protocol).
// MVP_PLAN.md M2 replaces this with the room/session-based contract.
import type { Action, GameState, Player } from './types';

export interface ClientToServerEvents {
  join_lobby: (payload: { lobbyId: string; playerName: string }) => void;
  start_game: (payload: { lobbyId: string }) => void;
  action: (payload: { lobbyId: string; action: Action }) => void;
}

export interface ServerToClientEvents {
  lobby_update: (players: Player[]) => void;
  game_started: (state: GameState) => void;
  game_update: (state: GameState) => void;
  game_over: (payload: { winnerId: string }) => void;
  error: (message: string) => void;
}
