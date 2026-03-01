# Territoria Backend

This directory contains the server-side code for Territoria, a 2D online multiplayer turn-based board game.

## Architecture Advice

1. **Real-time Communication:** Since it's a multiplayer turn-based game, use WebSockets (e.g., `Socket.io` with Node.js or `gorilla/websocket` with Go) for low-latency state updates between players.
2. **Game State Management:** 
   - Store active game states in memory or a fast key-value store like **Redis**.
   - Use a relational database like **PostgreSQL** for user accounts, match history, and leaderboards.
3. **Lobby & Matchmaking:** Implement a lobby system where up to 10 players can join a room before a game starts.
4. **Authoritative Server:** The server must validate all moves. Never trust the client. If a player claims an attack, the server calculates the dice rolls/outcomes and broadcasts the new state.

## TODOs

- [ ] Choose a backend framework (Recommended: Node.js with TypeScript & Express, or Go).
- [ ] Set up the WebSocket server and define basic event types (`join_lobby`, `start_game`, `attack`, `end_turn`).
- [ ] Define the core `GameState` schema (players, territories, troops, current turn index, phase).
- [ ] Implement the map generation logic (assigning 100 territories equally to up to 10 players).
- [ ] Implement the core game loop logic:
  - **Draft Phase:** Distributing new troops at the start of a turn.
  - **Attack Phase:** Resolving territory battles between neighbors.
  - **Fortify Phase:** Moving troops between adjacent owned territories.
- [ ] Build the lobby/matchmaking API.
- [ ] Integrate a database for user authentication and stats.
- [ ] Add disconnect/reconnect handling (allow players to rejoin if their connection drops).
