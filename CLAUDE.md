# Territoria

A 2D online multiplayer turn-based board game in the style of Risk. It runs in **web browsers and as an iOS/Android app**. A match has 2–10 players. The map has 100 territories, which are split as evenly as possible among the players at the start.

The current scope and milestones are in `MVP_PLAN.md`. Read it before starting feature work.

## Repository layout (npm workspaces)

```
package.json        Root workspace: shared, backend, frontend. Holds the single lockfile.
shared/             @territoria/shared: code used by both apps
  src/types.ts        GameState, Player, Territory, Action
  src/map.ts          Map definition: territory ids, grid coords, adjacency, areAdjacent()
  src/events.ts       Socket.IO ClientToServerEvents / ServerToClientEvents
backend/            Node + TypeScript, Express + Socket.IO (authoritative server)
  src/engine/         Pure game logic: gameEngine.ts (processAction), mapUtils.ts (setup, draft math)
  src/network/        Socket.IO handlers; in-memory lobbies and games
  tests/              Jest + ts-jest unit tests for the engine
frontend/           React 19 + Vite + PixiJS v8 hex map with MOCK data.
                    The platform choice (Expo or Capacitor) is pending; see MVP_PLAN.md M1.
```

**How `shared` is consumed:** the backend (CommonJS) loads the compiled `shared/dist` through the `require` export condition. Bundlers (Vite, and Metro later) load `shared/src` TypeScript directly through the `import` condition. As a result:
- The backend scripts (`dev`, `build`, `test`, `typecheck`) build `shared` first through `pre*` hooks.
- `shared/src` must compile under the frontend's strict settings. Use `import type` for type-only imports. Don't use enums or namespaces (`erasableSyntaxOnly`).

## Commands

Run all of these from the repo root:

| Command | What it does |
|---|---|
| `npm install` | Installs every workspace. Only ever install from the root. |
| `npm run dev` | Runs shared (tsc watch), backend (ts-node + `node --watch`, port 3000) and frontend (Vite) together |
| `npm run build` | Builds shared, then the backend (`backend/dist`), then the frontend |
| `npm test` | Backend Jest tests |
| `npm run lint` | Frontend ESLint |
| `npm run typecheck -w backend` | Type-checks the backend, tests included |
| `npm test -w backend -- -t "<name>"` | Runs a single test |
| `npm start -w backend` | Runs the compiled server (`node dist/index.js`) |

Add a dependency to a single workspace with `npm i <pkg> -w backend` (or `-w frontend`, `-w @territoria/shared`).

Before you call work done, run `npm run build && npm test && npm run lint`.

## Architecture rules

- **The server is authoritative.** The backend owns all game logic, dice rolls, state validation, turn order, and matchmaking. The client never computes outcomes.
- **The client only renders.** The frontend draws the `GameState` it receives and sends user *intents*, such as `{ type: 'ATTACK', source, target, troops }`. It must never apply moves optimistically.
- **Transport:** real-time over WebSockets (Socket.IO). Event names and payloads live in `shared/src/events.ts`. Change the contract there first.
- **The engine is pure.** `processAction(state, action) => newState` takes no I/O and does not mutate its input. Keep networking (`src/network/`) separate from the engine (`src/engine/`). Randomness should be injected so tests are deterministic.
- **Never trust the client.** Validate turn ownership, phase, territory ownership, adjacency, and troop counts on the server. The acting player's identity must come from the socket/session, **never from the action payload**.
- **Share code through `@territoria/shared`.** Never copy types, the map, or event names into an app.
- **Keep the HUD and the board separate.** The HUD and menus are ordinary UI components. Board drawing is its own module.

## Workflow for a feature

1. Define or extend the types and events in `shared` first.
2. Write the engine logic and its validation, with Jest tests. Test attack resolution and troop math especially.
3. Wire the change into the socket layer.
4. Update the frontend to render the new state and send the new intent.

## Known gotchas (current code)

- The map in `shared/src/map.ts` is a **10×10 square grid** with 4-neighbour adjacency. The frontend draws a **10×8 hex grid** of mock territories. They don't match yet. MVP_PLAN.md M2 fixes this.
- `socketHandler.ts` trusts `action.playerId` from the client. This is a known security hole, fixed in M3.
- Eliminated players are never marked `isAlive: false` and still get turns.
- The engine uses `Math.random()` directly, so attack tests can't be deterministic.
- PixiJS is **v8**. Use `.poly().fill().stroke()`, not the deprecated `beginFill`/`endFill`.
- State is in memory only. Restarting the server loses all lobbies and games.
- Jest pulls in `@parcel/watcher`, whose install script npm's allowScripts hasn't approved. If you see a warning about it, it's harmless.
