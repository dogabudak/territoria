# Territoria - Gemini AI Instructions

This file contains foundational mandates for Gemini CLI when working on the `Territoria` project.

## Project Context
- **Name:** Territoria
- **Type:** 2D online multiplayer turn-based board game (Risk-like).
- **Platforms:** Mobile (iOS/Android) and Web Browser.
- **Players:** Up to 10 players per match.
- **Map:** 100 territories, distributed equally among players at the start.

## Architectural Boundaries
- **Backend:** Authoritative server responsible for all game logic, dice rolls, state validation, and matchmaking.
- **Frontend:** Dumb client responsible for rendering the game state received from the server and capturing user inputs to send as intents.
- **Communication:** Real-time via WebSockets.

## Coding Standards
1. **TypeScript Everywhere:** If using a JS ecosystem, strictly enforce TypeScript for both frontend and backend to share types (e.g., `GameState`, `Player`, `Territory` interfaces).
2. **Modular Logic:** Separate networking code (sockets, routes) from the core game engine logic. The game engine should be pure functions that take a state and an action, returning a new state.
3. **Security:** Never trust client input. The backend must validate adjacency, troop counts, and turn ownership before processing an attack.
4. **Testing:** Write unit tests for the core game logic (especially the attack resolution and troop distribution math) before integrating with the network layer.

## Development Workflow
When asked to implement a feature:
1. Always check these instructions first.
2. Define the data structures and types before writing implementation logic.
3. Write the backend validation and state update logic.
4. Update the frontend to reflect the new state and send the necessary intents.
