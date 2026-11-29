# Scoundrel (web)

Phaser 3 + TypeScript port of the Godot version in the repo root.

```sh
npm install
npm run dev      # dev server
npm test         # game-rule tests (Vitest)
npm run build    # static build in dist/
```

- `src/game/` holds the rules as pure TypeScript (`Board` ports `Board.cs`, `GameState` holds what lived in `Level.cs`/`ActiveCard.cs`).
- `src/scenes/LevelScene.ts` handles layout and input. Coordinates come from `scenes/level.tscn` (720×1280).
- `public/assets/` holds copies of the Godot card art.
- Add `?seed=123` to the URL for a reproducible deck.

Rules follow the rulebook (`Scoundrel.pdf`). Differences from the Godot version:
- A used weapon can hit monsters of **equal or lower** value than the last one it slew (Godot used strictly lower).
- You win after facing every card in the dungeon, and you get the rulebook score.
- Deal and Run are disabled once the deck is empty, and the final leftover card counts as a new turn, so a potion heals again.
- The opening room always contains a weapon.
