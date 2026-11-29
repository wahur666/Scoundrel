# Scoundrel (web)

Phaser 3 + TypeScript port of the Godot version in the repo root.

```sh
npm install
npm run dev      # dev server
npm test         # game-rule tests (Vitest)
npm run build    # static build in dist/ (includes the service worker)
npm run preview  # serve dist/ locally to test the PWA
```

- `src/game/` holds the rules as pure TypeScript (`Board` ports `Board.cs`, `GameState` holds what lived in `Level.cs`/`ActiveCard.cs`).
- `src/scenes/LevelScene.ts` handles layout and input. Coordinates come from `scenes/level.tscn` (720×1280).
- `public/assets/` holds copies of the Godot card art.
- **Options** (bottom-left button, saved in the browser): auto-deal the next room, a fixed seed (a number or any word) to replay or share a deal, and **Easy mode**, where every potion heals instead of only the first one in a room (takes effect from the next game). The current seed, and "Easy" when it's on, are shown in the bottom-left corner.
- **Performance check:** open the game with `?debug` (e.g. `https://<host>/?debug`, also on a phone) for a panel with FPS, CPU time per frame and counts of objects, tweens, textures and canvases. In the browser console, `__perf.soak(20)` autoplays 20 games at high speed and logs those counts after each game; numbers that keep rising mean a leak. Rounded shapes (buttons, card shadows, empty slots) are drawn once into cached textures (`src/ui/bake.ts`), because Phaser `Graphics` redraw every frame.
- `sim/` holds a balance simulator (`npm run sim -- eval`). With the rulebook rules a strong AI player wins about 58% of games; easy mode raises that to about 67%.

## Offline / PWA

`vite-plugin-pwa` generates a service worker that precaches the whole game (code, card art, fonts), so after the first visit it runs with no network. Browsers offer "Install app" / "Add to Home Screen", and it launches full-screen in portrait.
- Updates download in the background and apply on the next launch.
- The service worker only exists in production builds (`npm run build`), not in `npm run dev`.
- It needs HTTPS, or `localhost`, to install.
- Icons in `public/icons/` were generated from the card art.

Rules follow the rulebook (`Scoundrel.pdf`). Differences from the Godot version:
- A used weapon can hit monsters of **equal or lower** value than the last one it slew (Godot used strictly lower).
- You win after facing every card in the dungeon.
- **Score** (always positive): the total of every card you've dealt with. Monsters score their value; red cards score in reverse (`12 - value`, so a 2 of hearts is worth 10), which rewards using weaker potions and weapons. Clearing the whole dungeon scores 316.
- Deal and Run are disabled once the deck is empty, and the final leftover card counts as a new turn, so a potion heals again.
- The opening room always contains a weapon.
