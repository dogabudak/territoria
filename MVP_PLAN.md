# Territoria — MVP Plan

## MVP goal

2–10 people play one full match of Territoria together, from the lobby to a winner. They can play from a **web browser** or from **the iOS/Android app**, and players on different platforms can share the same room. A dropped connection should not ruin the game.

That is the whole bar. Anything that doesn't serve "a full match with friends on phone or browser" is out of scope.

### In scope
- **One frontend codebase** that runs on web (desktop and mobile browsers), iOS and Android. See M1.
- Create or join a room by code, see who is in the lobby, and the host starts the game.
- One fixed map: 100 hex territories, with the same map definition on the server and the client (`shared`).
- The full turn loop: **Draft → Attack → Fortify → next player**, plus elimination and a win condition.
- An authoritative server with validated actions and server-side dice.
- Attack feedback: the dice rolled and the losses on each side.
- Reconnecting after a refresh, a network drop, or the app going to the background (rejoin the same seat).
- One deployed server. The web build is hosted, and installable test builds exist for iOS and Android.

### Out of scope (post-MVP)
- User accounts, auth, persistence (PostgreSQL), Redis, leaderboards, and match history.
- Public matchmaking (rooms only, joined by code).
- **Public App Store / Play Store release.** MVP builds are internal test builds only (TestFlight / internal track).
- Push notifications ("your turn").
- Risk cards, continent bonuses, alliances, chat, AI bots, and spectators.
- Turn timers. This is a *stretch* item in M5 because idle players can stall 10-player games.

---

## Where we are today

| Area | State |
|---|---|
| Monorepo | npm workspaces: `shared`, `backend`, `frontend`. From the root, `npm run build`, `npm test` and `npm run lint` all pass. |
| Shared (`shared/`) | Game types, the map definition (still the old square grid), and the socket event types. The backend uses the built CommonJS copy in `dist/`; bundlers use the TypeScript source. |
| Engine (`backend/src/engine`) | Draft, attack, fortify, and end-phase work. 5 Jest tests pass. |
| Socket layer | `join_lobby`, `start_game`, `action`, `disconnect`, typed with the shared events. State is in memory. |
| Backend build | `tsc` compiles to `dist/`. `npm start` runs the compiled server, and `npm run dev` runs ts-node with watch. |
| Frontend | React + Vite + PixiJS hex map with **mock** data. No socket client, lobby, or HUD flow. Web only, and the stack is under review in M1. |

### Gaps found in the existing code (must fix for the MVP)
1. **Security:** the server trusts `action.playerId` from the client, so anyone can act as anyone.
2. **Map mismatch:** the shared map is a 10×10 square grid with 4 neighbours, but the frontend draws a 10×8 hex grid of mock data.
3. **Elimination:** `isAlive` is never updated, and dead players still get turns and draft troops.
4. **Non-deterministic engine:** `Math.random()` inside `handleAttack` makes combat untestable.
5. **Combat result is not exposed:** the client can't show the dice or the losses.
6. **Lobby holes:**
   - Anyone can start the game, and can start it more than once.
   - Players can join after the game has started.
   - `socket.join` runs before the "lobby full" check.
   - The same socket can join twice.
   - Disconnecting removes the player from the lobby but not from the active game.
7. **Weak test:** the test "ATTACK throws if not adjacent" can pass for the wrong reason, because `t0` may not belong to p1.
8. **Initial troops:** every territory starts with 1 troop. `INITIAL_TROOPS_PER_PLAYER` is unused, so the opening turns are flat.

---

## Milestones

### M1 — Frontend platform decision: mobile + browser
The game has to run on phones *and* in browsers. Choose the stack now. The current frontend is a 185-line mock, so switching is almost free today and gets expensive after M4.

| | **A. Expo (React Native + react-native-web)** — *proposed* | **B. Keep React + Vite + PixiJS, wrap with Capacitor** |
|---|---|---|
| Targets | iOS, Android, and web from one codebase | Web first. iOS and Android run the web app inside a WebView |
| Board rendering | `react-native-svg`: one `<Path>` per hex, which is light for 100 hexes and gives tap handling for free. Upgrade path: `@shopify/react-native-skia` if we need animation-heavy effects | PixiJS (WebGL), which already exists |
| Native feel | Real native screens, gestures, safe areas, and app lifecycle (background/foreground drives reconnect) | Web UI in a WebView, fine but less native |
| Web quality | Good for UI and SVG. Skia on web would need a ~3 MB wasm download | Best |
| Cost now | Rewrite the mock map (small) and learn Metro and Expo tooling | Lowest: add Capacitor in M5 |
| Store builds | EAS Build (cloud) | Xcode / Android Studio through Capacitor |

**Proposal: A (Expo).** Mobile is a first-class target. A turn-based board of 100 hexes doesn't need WebGL, and SVG works the same on every platform. The existing Pixi code is only a mock. **Confirm before starting M4.** If web turns out to be the main audience, B is the cheaper path.

If A is chosen:
- [ ] Replace `frontend/` with an Expo app (TypeScript, Expo Router), and keep it in the npm workspace.
- [ ] Make Metro resolve `@territoria/shared` from the monorepo. Recent Expo SDKs auto-detect workspaces; check that the `exports` conditions resolve.
- [ ] Draw a static hex grid with `react-native-svg` that runs in Expo Go (iOS and Android) and in `expo start --web`.
- [ ] Move the root `dev`, `build` and `lint` scripts to the Expo equivalents: `expo start`, `expo export -p web`, and `expo lint`/ESLint.
- [ ] Update CLAUDE.md (stack, commands, rendering rules).

**Done when:** the same hex grid renders and responds to taps on an iPhone, an Android phone, and a desktop browser.

### M2 — Engine correctness
- [ ] **Hex map in `shared`:** 100 territories as a 10×10 offset hex grid with 6-neighbour adjacency. The client renders this exact map.
- [ ] Inject the RNG: `processAction(state, action, rng = Math.random)`. Tests pass a seeded or stubbed RNG.
- [ ] Attack returns a `lastCombat` on the state: `{ attackerDice, defenderDice, attackerLosses, defenderLosses, conquered }`.
- [ ] After a conquest, move *at least* the surviving attacking dice into the new territory. For the MVP that is all of them, with no follow-up move prompt.
- [ ] Elimination: a player with 0 territories gets `isAlive = false`. Turn rotation skips dead players. The winner is the last player alive.
- [ ] Opening setup: spread `INITIAL_TROOPS_PER_PLAYER` (scaled by player count) at random across each player's territories, or give the first player a larger first draft. Pick one and document it here.
- [ ] Tests:
  - attack resolution with fixed dice (win, lose, tie goes to the defender)
  - conquest
  - elimination and turn skipping
  - win condition
  - fortify validation
  - draft math
  - every validation error path

**Done when:** the engine tests cover every action type and every error path, run deterministically, and a scripted full game in a test reaches `GAME_OVER`.

### M3 — Server, lobby, and protocol
- [ ] Replace the event contract in `shared/src/events.ts` with the target contract below. The server derives `playerId` from the session and ignores any id in the payload.
- [ ] Room lifecycle:
  - Create a room and get a short code.
  - Join by code. Reject when the room is full (10 players), when the game has started, or when the socket is already in the room.
  - The host is the first player, and only the host can start.
  - Starting needs 2 or more players and can happen only once.
- [ ] Sessions: on join, the server issues a `sessionToken`. The client stores it in `localStorage` on web and in AsyncStorage/SecureStore on native. Reconnecting with the token puts the player back in the same seat and sends the current state.
- [ ] In-game disconnects mark the player `connected: false` (shown in the UI). Disconnected players are not removed from the game. Expect frequent disconnects on mobile, because apps get backgrounded.
- [ ] Error replies use typed codes (`NOT_YOUR_TURN`, `INVALID_TARGET`, …) instead of free-text strings.
- [ ] Clean up: delete a room when everyone has been gone for N minutes or when the game ends.
- [ ] Integration test with `socket.io-client`: two clients join, start, and exchange a few actions.

**Done when:** two scripted clients can play a game through the socket API, and a client that reconnects rejoins its seat.

### M4 — Playable frontend (all platforms)
- [ ] Socket client module (`socket.io-client` works in React Native and on web), plus a state store (Zustand or `useReducer` + context) that mirrors the server `GameState`.
- [ ] Reconnect when the app comes back to the foreground (`AppState`) and when the browser tab becomes visible again.
- [ ] Screens: **Home** (enter a name, create or join a room) → **Lobby** (player list, room code with a native share sheet, Start button for the host) → **Game** → **Game Over**.
- [ ] Board: render the `shared` hex map from server state, with owner colours, troop counts on each hex, and highlights for the selected territory and its valid targets. Support pan and zoom on small screens.
- [ ] Interaction per phase:
  - **Draft:** tap an owned hex, choose an amount, confirm.
  - **Attack:** tap an owned source with more than 1 troop, tap an adjacent enemy hex, choose 1–3 dice, attack. A button ends the attack phase.
  - **Fortify:** tap source, then adjacent owned target, choose an amount. Or skip.
- [ ] HUD (kept separate from the board renderer):
  - whose turn it is, and the phase
  - troops left to draft
  - player list with colours, territory counts, alive/connected status
  - an End Phase button
- [ ] Combat feedback: a small dice panel driven by `lastCombat`.
- [ ] Error toasts mapped from the error codes. A "Reconnecting…" banner while the socket is down.
- [ ] Layout: phone portrait first (HUD as a bottom sheet), plus a desktop browser layout. Respect safe areas.

**Done when:** a desktop browser, an iPhone, and an Android phone play a full match together to a winner.

### M5 — Ship
- [ ] Deploy the backend (Socket.IO) to one small host (Fly.io, Render, or Railway). Tighten CORS to the web origin.
- [ ] Config through env (`PORT`, `CLIENT_ORIGIN`), and set the server URL in the app config (`EXPO_PUBLIC_SERVER_URL` if Expo).
- [ ] Host the web build. Either the backend serves the static export, or it goes on a static host.
- [ ] Internal mobile builds (TestFlight, Play internal testing; EAS Build if Expo).
- [ ] Basic logging for room created, game started, game over, and errors.
- [ ] Manual smoke-test checklist (below) run against the deployed server.
- [ ] *Stretch:* a turn timer that auto-ends the phase when the current player is idle or disconnected for more than 60 s.

---

## Socket event contract (target, M3)

Client → server:
| Event | Payload |
|---|---|
| `create_room` | `{ playerName }` |
| `join_room` | `{ roomCode, playerName }` |
| `resume` | `{ sessionToken }` |
| `start_game` | `{}` |
| `action` | `DraftIntent \| AttackIntent \| FortifyIntent \| EndPhaseIntent` (no `playerId`) |

Server → client:
| Event | Payload |
|---|---|
| `session` | `{ sessionToken, playerId, roomCode }` |
| `lobby_update` | `{ roomCode, hostId, players }` |
| `game_state` | `GameState` (full snapshot; diffs are a post-MVP optimisation) |
| `game_over` | `{ winnerId }` |
| `error` | `{ code, message }` |

For 100 territories and 10 players, sending the full state on every action is cheap enough. Don't optimise this yet.

---

## Smoke-test checklist (MVP acceptance)
- [ ] The host creates a room in a browser. One player joins from an iPhone and one from an Android phone, by code.
- [ ] A non-host can't start. Starting with 1 player is rejected.
- [ ] Territories are split as evenly as possible, and each player sees the same map.
- [ ] Out-of-turn, non-adjacent, and over-limit actions are rejected with a visible error.
- [ ] Attacks show the dice and update troop counts for all clients.
- [ ] Taking a player's last territory eliminates them, and their turn is skipped.
- [ ] Refreshing the browser, or backgrounding the app for 30 s, resumes the same seat with the current state.
- [ ] The last player standing sees a win screen, and everyone else sees game over.

## Open decisions
- **Frontend platform: Expo (proposed) or React + Vite + Capacitor** (M1). This blocks M4.
- Opening troop setup: random spread or a larger first draft (M2).
- Store library: Zustand or plain React context (M4).
- Hosting provider (M5).
