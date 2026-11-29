import { DIAMOND, HEART, MONSTER, NO_CAP, PlanOutcome, Sim, Step, deathPlan, enumeratePlans, kind, val } from "./engine";
import { Rng, seededRng } from "../src/game/shuffle";

/** Weights of the greedy evaluation (tuned by tune.ts). */
export interface Params {
  /** Value of weapon damage reduction still available against unseen monsters. */
  A: number;
  /** Penalty per point of a monster left in the room. */
  B: number;
  /** Value per point of healing a heart left in the room can still give. */
  C: number;
  /** Value per point a leftover weapon would upgrade the current one. */
  D: number;
  /** Cost of running (you lose the next run and the cards come back). */
  R: number;
  /** Extra penalty per point of health below 10 (low health is riskier than linear). */
  H: number;
}

export const DEFAULT_PARAMS: Params = { A: 1.5, B: 0.8, C: 0.2, D: 1.2, R: 0, H: 0.1 };

export type Decision = { run: true } | { run: false; plan: Step[] };

/** Average damage the weapon absorbs per monster still to come (+ an extra monster in the room). */
function weaponValue(s: Sim, w: number, cap: number, extra: number): number {
  if (w === 0) return 0;
  let sum = 0;
  let total = extra ? 1 : 0;
  for (let v = 2; v <= 14; v++) total += s.deckMon[v];
  if (total === 0) return 0;
  const top = Math.min(cap, 14);
  for (let v = 2; v <= top; v++) {
    const n = s.deckMon[v] + (extra === v ? 1 : 0);
    if (n) sum += n * Math.min(w, v);
  }
  return sum / total;
}

export function evaluate(s: Sim, o: PlanOutcome, p: Params): number {
  if (s.deck.length === 0) return o.hp; // final room: surviving is all that matters
  const left = o.left >= 0 ? s.room[o.left] : -1;
  const lk = left >= 0 ? kind(left) : -1;
  const lv = left >= 0 ? val(left) : 0;
  let e = o.hp - p.H * Math.max(0, 10 - o.hp) + p.A * weaponValue(s, o.w, o.cap, lk === MONSTER ? lv : 0);
  if (lk === MONSTER) e -= p.B * lv;
  else if (lk === HEART) e += p.C * Math.min(lv, s.rules.maxHp - o.hp);
  else if (lk === DIAMOND) e += p.D * Math.max(0, lv - o.w);
  return e;
}

function runValue(s: Sim, p: Params): number {
  return s.hp - p.H * Math.max(0, 10 - s.hp) + p.A * weaponValue(s, s.w, s.cap, 0) - p.R;
}

export interface Ranked {
  outcome: PlanOutcome;
  score: number;
}

export function rankPlans(s: Sim, p: Params): Ranked[] {
  const plans = enumeratePlans(s);
  const r = plans.map((o) => ({ outcome: o, score: evaluate(s, o, p) }));
  r.sort((a, b) => b.score - a.score);
  return r;
}

/** One-room lookahead with a hand-tuned evaluation. */
export function greedy(s: Sim, p: Params): Decision {
  const ranked = rankPlans(s, p);
  if (s.canRun) {
    if (ranked.length === 0 || runValue(s, p) > ranked[0].score) return { run: true };
  }
  if (ranked.length === 0) return { run: false, plan: deathPlan(s) };
  return { run: false, plan: ranked[0].outcome.plan };
}

export function playOut(s: Sim, p: Params): void {
  while (s.status === "playing") {
    const d = greedy(s, p);
    if (d.run) s.run();
    else s.playPlan(d.plan);
  }
}

/**
 * Flat Monte Carlo on top of greedy: for the best few plans (and running), sample orderings of the
 * unseen cards, finish each game with the greedy player and keep the option that wins most.
 * Uses only information a player has (cards seen so far; run cards go to the bottom in known order).
 */
export function monteCarlo(s: Sim, p: Params, rng: Rng, opts = { top: Number(process.env.MC_TOP ?? 6), rollouts: Number(process.env.MC_ROLLOUTS ?? 48) }): Decision {
  const ranked = rankPlans(s, p);
  const canRun = s.canRun;
  if (ranked.length === 0) return canRun ? { run: true } : { run: false, plan: deathPlan(s) };
  if (s.deck.length === 0) return { run: false, plan: ranked[0].outcome.plan }; // fully known
  const cands: (Step[] | null)[] = ranked.slice(0, opts.top).map((r) => r.outcome.plan);
  if (canRun) cands.push(null);
  if (cands.length === 1) return { run: false, plan: cands[0]! };

  const seeds: number[] = [];
  for (let i = 0; i < opts.rollouts; i++) seeds.push(Math.floor(rng() * 2 ** 32));
  let best = -1;
  let bestScore = -Infinity;
  for (let c = 0; c < cands.length; c++) {
    let score = 0;
    for (let i = 0; i < opts.rollouts; i++) {
      const t = s.clone();
      t.determinise(seededRng(seeds[i])); // common random numbers across candidates
      const plan = cands[c];
      if (plan === null) t.run();
      else t.playPlan(plan);
      playOut(t, p);
      score += t.status === "won" ? 1 + t.hp / 1000 : 0;
    }
    // tie-break toward the greedy order
    score -= c * 1e-6;
    if (score > bestScore) {
      bestScore = score;
      best = c;
    }
  }
  const plan = cands[best];
  return plan === null ? { run: true } : { run: false, plan };
}

export { NO_CAP };
