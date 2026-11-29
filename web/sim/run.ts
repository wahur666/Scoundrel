/**
 * Scoundrel balance simulator.
 *   npm run sim -- validate            check the fast engine against GameState
 *   npm run sim -- tune                grid-search the greedy weights
 *   npm run sim -- eval [games] [mc]   win rates for every rule variant
 */
import { Worker, isMainThread, parentPort, workerData } from "node:worker_threads";
import { availableParallelism } from "node:os";
import { fileURLToPath } from "node:url";
import { writeFileSync } from "node:fs";
import { shuffleWithOpeningWeapon } from "../src/game/board";
import { seededRng } from "../src/game/shuffle";
import { GameState } from "../src/game/gameState";
import { Rules, Sim, encode } from "./engine";
import { DEFAULT_PARAMS, Params, greedy, monteCarlo } from "./policy";

type PolicyName = "greedy" | "mc";

interface Task {
  rules: Rules;
  policy: PolicyName;
  params: Params;
  seedFrom: number;
  count: number;
}

interface Stats {
  games: number;
  wins: number;
  hpOnWin: number;
  runs: number;
  wastedHeal: number;
  overHeal: number;
  score: number;
  /** Losses by number of cards faced before dying (0..44). */
  deathAt: number[];
  /** Wins by final health. */
  winHp: number[];
}

function emptyStats(): Stats {
  return { games: 0, wins: 0, hpOnWin: 0, runs: 0, wastedHeal: 0, overHeal: 0, score: 0, deathAt: Array(45).fill(0), winHp: Array(31).fill(0) };
}

function merge(a: Stats, b: Stats): Stats {
  const r = { ...a };
  for (const k of ["games", "wins", "hpOnWin", "runs", "wastedHeal", "overHeal", "score"] as const) r[k] = a[k] + b[k];
  r.deathAt = a.deathAt.map((x, i) => x + b.deathAt[i]);
  r.winHp = a.winHp.map((x, i) => x + b.winHp[i]);
  return r;
}

function deckFor(seed: number): number[] {
  return shuffleWithOpeningWeapon(seededRng(seed)).map(encode);
}

function playGame(task: Task, seed: number): Sim {
  const s = new Sim(task.rules, deckFor(seed));
  const rng = seededRng(seed ^ 0x9e3779b9);
  while (s.status === "playing") {
    const d = task.policy === "mc" ? monteCarlo(s, task.params, rng) : greedy(s, task.params);
    if (d.run) s.run();
    else s.playPlan(d.plan);
  }
  return s;
}

function runTask(task: Task): Stats {
  const st = emptyStats();
  for (let i = 0; i < task.count; i++) {
    const s = playGame(task, task.seedFrom + i);
    st.games++;
    st.runs += s.runs;
    st.wastedHeal += s.wastedHeal;
    st.overHeal += s.overHeal;
    st.score += s.score;
    if (s.status === "won") {
      st.wins++;
      st.hpOnWin += s.hp;
      st.winHp[s.hp]++;
    } else st.deathAt[s.cardsFaced]++;
  }
  return st;
}

// ---------- worker pool ----------
const THREADS = Math.max(1, availableParallelism() - 1);
const self = fileURLToPath(import.meta.url);

function pool(tasks: Task[]): Promise<Stats[]> {
  return new Promise((resolve, reject) => {
    const results: Stats[] = Array(tasks.length);
    let next = 0;
    let done = 0;
    const start = () => {
      if (next >= tasks.length) return;
      const id = next++;
      const w = new Worker(self, { workerData: tasks[id] });
      w.once("message", (m: Stats) => {
        results[id] = m;
        done++;
        w.terminate();
        if (done === tasks.length) resolve(results);
        else start();
      });
      w.once("error", reject);
    };
    for (let i = 0; i < Math.min(THREADS, tasks.length); i++) start();
  });
}

/** Split `games` into chunks over the pool. Same seeds for every configuration (paired comparison). */
async function simulate(rules: Rules, policy: PolicyName, params: Params, games: number, seedBase = 1): Promise<Stats> {
  const chunks = THREADS * 4;
  const per = Math.ceil(games / chunks);
  const tasks: Task[] = [];
  for (let i = 0; i < games; i += per) tasks.push({ rules, policy, params, seedFrom: seedBase + i, count: Math.min(per, games - i) });
  return (await pool(tasks)).reduce(merge, emptyStats());
}

const pct = (x: number) => (100 * x).toFixed(2) + "%";
const ci = (p: number, n: number) => 1.96 * Math.sqrt((p * (1 - p)) / n);

function summary(label: string, st: Stats) {
  const p = st.wins / st.games;
  return {
    label,
    games: st.games,
    winRate: p,
    ci95: ci(p, st.games),
    avgHpOnWin: st.wins ? st.hpOnWin / st.wins : 0,
    avgRuns: st.runs / st.games,
    avgWastedHeal: st.wastedHeal / st.games,
    avgOverHeal: st.overHeal / st.games,
    avgScore: st.score / st.games,
    deathAt: st.deathAt,
    winHp: st.winHp,
  };
}

// ---------- validation against the real GameState ----------
function validate(n: number) {
  let mismatches = 0;
  for (let seed = 1; seed <= n; seed++) {
    const g = new GameState(seed);
    const s = new Sim({ maxHp: 20, multiHeal: false }, deckFor(seed));
    const check = (where: string) => {
      const room = g.board.room.map((c) => (c ? encode(c) : -1));
      const ok =
        g.health === s.hp &&
        g.status === s.status &&
        g.board.remaining === s.remaining &&
        room.every((c, i) => c === s.room[i]) &&
        (g.board.weapon?.value ?? 0) === s.w &&
        g.canRun === s.canRun &&
        g.score === s.score;
      if (!ok) {
        mismatches++;
        throw new Error(`seed ${seed} mismatch at ${where}: real hp ${g.health} ${g.status}, sim hp ${s.hp} ${s.status}`);
      }
    };
    check("start");
    while (s.status === "playing") {
      const d = greedy(s, DEFAULT_PARAMS);
      if (d.run) {
        s.run();
        g.run();
        check("run");
        continue;
      }
      for (const step of d.plan) {
        const a = g.actionsFor(step.slot);
        if (a.heal) g.heal(step.slot);
        else if (a.equip) g.equip(step.slot);
        else if (step.attack && a.attack) g.attack(step.slot);
        else g.tank(step.slot);
        s.act(step.slot, step.attack);
        check(`act ${step.slot}`);
        if (s.status !== "playing") break;
      }
      if (s.status === "playing" && s.activeCount === 1 && s.remaining > 0) {
        s.deal();
        g.deal();
        check("deal");
      }
    }
  }
  console.log(`validated ${n} games, ${mismatches} mismatches`);
}

// ---------- modes ----------
/** Coordinate descent on the greedy weights, same seeds for every candidate. */
async function tune(games: number, rules: Rules = { maxHp: 20, multiHeal: false }, from: Params = DEFAULT_PARAMS) {
  const steps: Record<keyof Params, number[]> = {
    A: [-1.5, -0.75, -0.3, 0.3, 0.75, 1.5],
    B: [-0.3, -0.15, 0.15, 0.3],
    C: [-0.2, -0.1, 0.1, 0.2],
    D: [-0.3, 0.3],
    R: [-1, -0.5, 0.5, 1, 2],
    H: [-0.2, -0.1, 0.1, 0.2, 0.4],
  };
  const win = async (ps: Params[]) => {
    const res = await pool(ps.map((params) => ({ rules, policy: "greedy" as const, params, seedFrom: 1_000_000, count: games })));
    return res.map((r) => r.wins / r.games);
  };
  let best = { ...from };
  let bestWin = (await win([best]))[0];
  console.log("start", JSON.stringify(best), pct(bestWin));
  for (let round = 0; round < 6; round++) {
    let improved = false;
    for (const k of Object.keys(steps) as (keyof Params)[]) {
      const cands = steps[k].map((d) => ({ ...best, [k]: Math.max(0, +(best[k] + d).toFixed(3)) }));
      const ws = await win(cands);
      const i = ws.indexOf(Math.max(...ws));
      if (ws[i] > bestWin) {
        best = cands[i];
        bestWin = ws[i];
        improved = true;
        console.log("round", round, k, JSON.stringify(best), pct(bestWin));
      }
    }
    if (!improved) break;
  }
  console.log("best", JSON.stringify(best), pct(bestWin));
  return best;
}

async function evalAll(games: number, mcGames: number, params: Params, out: string) {
  const results: unknown[] = [];
  for (const multiHeal of [false, true]) {
    for (const maxHp of [20, 21, 22, 23, 24, 25]) {
      const rules = { maxHp, multiHeal };
      const label = `hp${maxHp}${multiHeal ? " multi-heal" : ""}`;
      const t0 = Date.now();
      const g = summary(label, await simulate(rules, "greedy", params, games));
      const m = mcGames > 0 ? summary(label, await simulate(rules, "mc", params, mcGames)) : null;
      results.push({ rules, greedy: g, mc: m });
      console.log(
        label.padEnd(16),
        "greedy",
        pct(g.winRate),
        "±" + pct(g.ci95),
        m ? `| mc ${pct(m.winRate)} ±${pct(m.ci95)}` : "",
        `(${((Date.now() - t0) / 1000).toFixed(0)}s)`,
      );
      writeFileSync(out, JSON.stringify({ params, games, mcGames, results }, null, 1));
    }
  }
}

if (isMainThread) {
  const [mode = "eval", a, b, c] = process.argv.slice(2);
  if (mode === "validate") validate(Number(a ?? 5000));
  else if (mode === "tune") tune(Number(a ?? 20000), { maxHp: Number(b ?? 20), multiHeal: c === "1" });
  else if (mode === "eval") {
    const params = c ? (JSON.parse(c) as Params) : DEFAULT_PARAMS;
    evalAll(Number(a ?? 100000), Number(b ?? 2000), params, "sim-results.json");
  } else if (mode === "one") {
    // quick single config: one <maxHp> <multi 0/1> <policy> <games>
    const [hp, multi, pol, n] = process.argv.slice(3);
    simulate({ maxHp: Number(hp), multiHeal: multi === "1" }, pol as PolicyName, DEFAULT_PARAMS, Number(n)).then((s) =>
      console.log(JSON.stringify(summary("one", s), (k, v) => (k === "deathAt" || k === "winHp" ? undefined : v))),
    );
  }
} else {
  parentPort!.postMessage(runTask(workerData as Task));
}
