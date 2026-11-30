# Scoundrel (web)

Phaser 3 + TypeScript port of the Godot version in the repo root.

```sh
npm install
npm run dev      # dev server
npm test         # game-rule tests (Vitest)
npm run build    # static build in dist/ (includes the service worker)
npm run preview  # serve dist/ locally to test the PWA
npm run deploy   # build ../scoundrel-deploy.tar.gz for a server (see ../deploy/README.md)
```

- `src/game/` holds the rules as pure TypeScript (`Board` ports `Board.cs`, `GameState` holds what lived in `Level.cs`/`ActiveCard.cs`).
- `src/scenes/LevelScene.ts` handles layout and input. Portrait coordinates come from `scenes/level.tscn` (720×1280).
- `public/assets/` holds copies of the Godot card art.
- **Menu**: the game opens on a title screen with Continue (when a game is in progress), New Game, How to Play, Options and, when the browser offers it, Install app. The bottom line shows whether you're online and whether the game is saved for offline play. The table's Menu button (and the one on the game-over panel) returns there and keeps the game for Continue.
- **Landscape**: on a sideways phone or a wide window the game switches to a 1440×810 table (room and weapon row on the left; deck, health and buttons in a right-hand column) and the menu puts the art beside the buttons. It follows `matchMedia("(orientation: landscape)")` and re-lays out live when you rotate, keeping the game. Both layouts are in `src/ui/theme.ts` (`PORTRAIT`, `LANDSCAPE`). CSS media queries in `index.html` fit Options (two columns), How to Play (cards beside the text) and the loading screen on short landscape screens. The installed app is no longer locked to portrait.
- **Language**: English and Hungarian. The first visit follows the browser language; switch with the button in the menu's top-right corner or Options → Language (saved in the browser, applies instantly, even mid-game). All text lives in `src/i18n.ts`; HTML elements get theirs via `data-i18n` attributes. Long labels shrink to fit their buttons.
- **How to Play**: a 7-page guide (in `index.html`, driven by `src/ui/tutorial.ts`) covering rooms, monsters, weapons, potions, running and score. The menu marks it "New here? Start here" until it has been opened once.
- **Options** (menu or table, saved in the browser): auto-deal the next room, a fixed seed (a number or any word) to replay or share a deal, and **Easy mode**, where every potion heals instead of only the first one in a room (takes effect from the next game). The current seed, and "Easy" when it's on, are shown in the bottom-left corner. The **App** section offers **Install app** when the browser supports it (with Share → Add to Home Screen instructions on iPhone/iPad), and shows whether the game is saved on the device for offline play.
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
