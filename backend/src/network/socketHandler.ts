import { Server, Socket } from 'socket.io';
import { ClientToServerEvents, GameState, Player, ServerToClientEvents } from '@territoria/shared';
import { generateInitialGameState } from '../engine/mapUtils';
import { processAction } from '../engine/gameEngine';

// Simple in-memory storage for lobbies and active games
const lobbies: Record<string, Player[]> = {};
const activeGames: Record<string, GameState> = {};

type GameServer = Server<ClientToServerEvents, ServerToClientEvents>;
type GameSocket = Socket<ClientToServerEvents, ServerToClientEvents>;

export function setupSocketHandlers(io: GameServer) {
  io.on('connection', (socket: GameSocket) => {
    console.log(`Player connected: ${socket.id}`);

    // Allow players to join a lobby
    socket.on('join_lobby', ({ lobbyId, playerName }) => {
      socket.join(lobbyId);
      
      if (!lobbies[lobbyId]) {
        lobbies[lobbyId] = [];
      }
      
      // Ensure max 10 players as per rules
      if (lobbies[lobbyId].length >= 10) {
        socket.emit('error', 'Lobby is full');
        return;
      }

      const player: Player = { id: socket.id, name: playerName, isAlive: true };
      lobbies[lobbyId].push(player);

      console.log(`${playerName} joined lobby ${lobbyId}`);
      io.to(lobbyId).emit('lobby_update', lobbies[lobbyId]);
    });

    // Start a game from a lobby
    socket.on('start_game', ({ lobbyId }) => {
      const players = lobbies[lobbyId];
      if (!players || players.length < 2) {
        socket.emit('error', 'Not enough players to start (minimum 2)');
        return;
      }

      const gameState = generateInitialGameState(players);
      activeGames[lobbyId] = gameState;
      
      console.log(`Game started for lobby ${lobbyId}`);
      io.to(lobbyId).emit('game_started', gameState);
    });

    // Handle incoming actions from clients
    socket.on('action', ({ lobbyId, action }) => {
      const state = activeGames[lobbyId];
      if (!state) {
        socket.emit('error', 'Game not found');
        return;
      }

      try {
        const newState = processAction(state, action);
        activeGames[lobbyId] = newState;
        io.to(lobbyId).emit('game_update', newState);
        
        if (newState.winnerId) {
          io.to(lobbyId).emit('game_over', { winnerId: newState.winnerId });
        }
      } catch (error: any) {
        // Send error back to the player who attempted the invalid action
        socket.emit('error', error.message);
      }
    });

    socket.on('disconnect', () => {
      console.log(`Player disconnected: ${socket.id}`);
      // In a real app, handle reconnects or mark player as disconnected in active games
      for (const [lobbyId, players] of Object.entries(lobbies)) {
        const index = players.findIndex(p => p.id === socket.id);
        if (index !== -1) {
          players.splice(index, 1);
          io.to(lobbyId).emit('lobby_update', players);
        }
      }
    });
  });
}
