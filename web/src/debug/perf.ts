/**
 * Performance panel and soak test. Off unless the page is opened with ?debug
 * (works in production builds too, so it can be used on a phone).
 *
 *   ?debug          show the panel (top-left)
 *   __perf.sample() current numbers as an object
 *   __perf.soak(20) autoplay 20 games at high speed and log a line per game
 */
import Phaser from "phaser";
import type { GameState } from "../game/gameState";
import type { ActionName } from "../ui/CardView";

export const DEBUG = new URLSearchParams(location.search).has("debug");

/** The parts of LevelScene the soak test drives. */
interface Driven extends Phaser.Scene {
  state: GameState;
  busy: boolean;
  play(index: number, action: ActionName): Promise<void>;
  run(): Promise<void>;
  newGame(): Promise<void>;
}

export interface Sample {
  fps: number;
  /** Average CPU time per frame (update + render), ms. */
  frameMs: number;
  /** Worst frame in the last second, ms. */
  worstMs: number;
  objects: number;
  interactive: number;
  tweens: number;
  timers: number;
  textures: number;
  glTextures: number;
  canvases: number;
  heapMB: number | null;
  listeners: number;
}

function countObjects(list: Phaser.GameObjects.GameObject[]): number {
  let n = 0;
  for (const o of list) {
    n++;
    if (o instanceof Phaser.GameObjects.Container) n += countObjects(o.list);
  }
  return n;
}

export function installPerf(game: Phaser.Game): void {
  if (!DEBUG) return;
  let stepStart = 0;
  let frames = 0;
  let cpu = 0;
  let worst = 0;
  let last: Sample | null = null;

  game.events.on(Phaser.Core.Events.PRE_STEP, () => (stepStart = performance.now()));
  game.events.on(Phaser.Core.Events.POST_RENDER, () => {
    const ms = performance.now() - stepStart;
    frames++;
    cpu += ms;
    if (ms > worst) worst = ms;
  });

  const scene = () => game.scene.getScene("level") as Driven | null;

  const sample = (): Sample => {
    // Count whichever screen is showing (menu or table).
    const s = game.scene.getScenes(true)[0] as Driven | undefined;
    const renderer = game.renderer as Phaser.Renderer.WebGL.WebGLRenderer;
    const mem = (performance as unknown as { memory?: { usedJSHeapSize: number } }).memory;
    const input = s?.input as unknown as { _list?: unknown[] } | undefined;
    const time = s?.time as unknown as { _active?: unknown[]; _pendingInsertion?: unknown[] } | undefined;
    return {
      fps: Math.round(game.loop.actualFps),
      frameMs: last?.frameMs ?? 0,
      worstMs: last?.worstMs ?? 0,
      objects: s ? countObjects(s.children.list) : 0,
      interactive: input?._list?.length ?? 0,
      tweens: s?.tweens.getTweens().length ?? 0,
      timers: (time?._active?.length ?? 0) + (time?._pendingInsertion?.length ?? 0),
      textures: Object.keys(game.textures.list).length,
      glTextures: renderer.glTextureWrappers?.length ?? 0,
      canvases: Phaser.Display.Canvas.CanvasPool.total(),
      heapMB: mem ? Math.round(mem.usedJSHeapSize / 1048576) : null,
      listeners: s ? s.events.eventNames().reduce((n, e) => n + s.events.listenerCount(e), 0) : 0,
    };
  };

  const panel = document.createElement("pre");
  panel.style.cssText =
    "position:fixed;left:4px;top:4px;z-index:9;margin:0;padding:6px 8px;font:11px/1.35 monospace;" +
    "color:#d8ffd8;background:rgba(0,0,0,.65);border-radius:4px;pointer-events:none;white-space:pre";
  document.body.appendChild(panel);

  setInterval(() => {
    last = { ...sample(), frameMs: frames ? +(cpu / frames).toFixed(2) : 0, worstMs: +worst.toFixed(1) };
    frames = 0;
    cpu = 0;
    worst = 0;
    const l = last;
    panel.textContent =
      `fps ${l.fps}  cpu ${l.frameMs}ms  worst ${l.worstMs}ms\n` +
      `objects ${l.objects}  interactive ${l.interactive}\n` +
      `tweens ${l.tweens}  timers ${l.timers}  listeners ${l.listeners}\n` +
      `textures ${l.textures}  gl ${l.glTextures}  canvases ${l.canvases}\n` +
      `heap ${l.heapMB ?? "n/a"} MB`;
  }, 1000);

  const idle = async (s: Driven) => {
    while (s.busy) await new Promise((r) => setTimeout(r, 5));
  };

  /** Autoplay `games` games (with runs) at `speed`x and log resource counts after each one. */
  const soak = async (games = 20, speed = 8) => {
    const s = scene();
    if (!s || !s.state) throw new Error("start a game first (press Play), then run the soak");
    s.tweens.timeScale = speed;
    s.time.timeScale = speed;
    const rows: (Sample & { game: number; result: string })[] = [];
    try {
      for (let g = 1; g <= games; g++) {
        await idle(s);
        await s.newGame();
        while (s.state.status === "playing") {
          await idle(s);
          const st = s.state;
          if (st.canDeal) {
            // with auto-deal off the player has to deal
            await (s as unknown as { deal(): Promise<void> }).deal();
            continue;
          }
          if (st.canRun && Math.random() < 0.35) {
            await s.run();
            continue;
          }
          const i = st.board.room.findIndex((c, k) => c && Object.values(st.actionsFor(k)).some(Boolean));
          if (i < 0) break;
          const a = st.actionsFor(i);
          const action: ActionName = a.attack ? "attack" : a.heal ? "heal" : a.equip ? "equip" : "tank";
          await s.play(i, action);
        }
        await idle(s);
        const row = { game: g, result: s.state.status, ...sample(), frameMs: last?.frameMs ?? 0, worstMs: last?.worstMs ?? 0 };
        rows.push(row);
        console.log(
          `[soak] game ${g} ${row.result}: objects ${row.objects}, interactive ${row.interactive}, tweens ${row.tweens}, ` +
            `timers ${row.timers}, textures ${row.textures}, gl ${row.glTextures}, canvases ${row.canvases}, heap ${row.heapMB} MB, cpu ${row.frameMs} ms`,
        );
      }
    } finally {
      s.tweens.timeScale = 1;
      s.time.timeScale = 1;
    }
    return rows;
  };

  (window as unknown as { __perf: unknown }).__perf = { game, sample, soak };
}
