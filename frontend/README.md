# Territoria Frontend

This directory contains the client-side code for Territoria. The game needs to be playable on both mobile phones and web browsers.

## Architecture Advice

1. **Cross-Platform Framework:** Consider using **React Native with Expo** (which supports iOS, Android, and Web) or a modern web stack (React/Vite) wrapped in a PWA for mobile access.
2. **Rendering the Board:** For a 2D map with 100 territories, you have a few options:
   - **SVG:** Great for interactive, stylized maps where each territory is an `<path>` element. Easy to handle clicks and styling (colors for different players).
   - **Canvas / WebGL (PixiJS):** Better if you plan to add complex animations, particle effects, or have a very high territory count later.
3. **State Management:** Use a robust state manager (like **Zustand** or **Redux Toolkit**) to handle the complex game state received from the WebSocket.
4. **UI Separation:** Keep the HUD (Heads Up Display showing turns, troops, player lists) strictly separate from the map rendering logic.

## TODOs

- [ ] Initialize the project (e.g., `npx create-expo-app` or `npm create vite@latest`).
- [ ] Set up a WebSocket client to connect to the backend server.
- [ ] Implement state management to mirror the server's `GameState`.
- [ ] Design and render the game board (generate a grid or load an SVG map of 100 territories).
- [ ] Build the Main Menu and Lobby UI (create room, join room, ready up).
- [ ] Implement map interactivity:
  - Tap/Click to select a source territory.
  - Tap/Click an adjacent enemy territory to attack.
- [ ] Build the Game HUD (current turn indicator, troop count, phase indicator).
- [ ] Add animations/feedback for attacks (e.g., dice roll popups, visual troop reduction).
- [ ] Handle network edge cases (show "Reconnecting..." UI when the socket drops).
