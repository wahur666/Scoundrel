/**
 * Fast, parameterised copy of the rules in src/game (Board + GameState), for simulations.
 * validate.ts checks it against the real GameState move by move.
 *
 * Cards are small ints: kind * 16 + value, kind 0 = heart, 1 = diamond, 2 = monster.
 */
import { Card, Suit } from "../src/game/cards";
import { Rng } from "../src/game/shuffle";

export const HEART = 0;
export const DIAMOND = 1;
export const MONSTER = 2;
export const EMPTY = -1;
export const NO_CAP = 15;

export const kind = (c: number) => c >> 4;
export const val = (c: number) => c & 15;

export function encode(card: Card): number {
  const k = card.suit === Suit.Heart ? HEART : card.suit === Suit.Diamond ? DIAMOND : MONSTER;
  return (k << 4) | card.value;
}

export interface Rules {
  maxHp: number;
  /** false = the web port's rule (only the first heart in a room heals). */
  multiHeal: boolean;
}

/** One step of a room plan: which slot, and whether to use the weapon on a monster. */
export interface Step {
  slot: number;
  attack: boolean;
}

export class Sim {
  hp: number;
  w = 0;
  cap = NO_CAP;
  room: number[] = [EMPTY, EMPTY, EMPTY, EMPTY];
  deck: number[];
  /** Cards at the top of the deck whose order the player does not know (run cards go to the bottom, known). */
  unknown: number;
  ran = false;
  healed = false;
  status: "playing" | "won" | "lost" = "playing";
  /** Monster counts by value still in the deck (not in the room). */
  deckMon = new Int8Array(16);
  // stats
  runs = 0;
  wastedHeal = 0;
  overHeal = 0;
  score = 0;
  cardsFaced = 0;

  constructor(
    readonly rules: Rules,
    deck: number[],
  ) {
    this.hp = rules.maxHp;
    this.deck = deck;
    this.unknown = deck.length;
    for (const c of deck) if (kind(c) === MONSTER) this.deckMon[val(c)]++;
    this.deal();
  }

  clone(): Sim {
    const s = Object.create(Sim.prototype) as Sim;
    Object.assign(s, this);
    s.room = this.room.slice();
    s.deck = this.deck.slice();
    s.deckMon = this.deckMon.slice();
    return s;
  }

  get remaining(): number {
    return this.deck.length;
  }

  get activeCount(): number {
    let n = 0;
    for (const c of this.room) if (c !== EMPTY) n++;
    return n;
  }

  get canRun(): boolean {
    return this.status === "playing" && !this.ran && this.activeCount === 4 && this.deck.length > 0;
  }

  /** Cards to face this room: 3 of 4, or all of them once the deck is empty. */
  get toFace(): number {
    const a = this.activeCount;
    return this.deck.length > 0 ? Math.max(a - 1, 0) : a;
  }

  deal(): void {
    for (let i = 0; i < 4 && this.deck.length > 0; i++) {
      if (this.room[i] !== EMPTY) continue;
      const c = this.deck.shift()!;
      if (kind(c) === MONSTER) this.deckMon[val(c)]--;
      if (this.unknown > 0) this.unknown--;
      this.room[i] = c;
    }
  }

  run(): void {
    this.ran = true;
    this.runs++;
    for (let i = 0; i < 4; i++) {
      const c = this.room[i];
      if (c === EMPTY) continue;
      this.deck.push(c);
      if (kind(c) === MONSTER) this.deckMon[val(c)]++;
      this.room[i] = EMPTY;
    }
    this.deal();
  }

  /** Face one card. Mirrors GameState.heal/equip/attack/tank + afterAction. */
  act(slot: number, attack: boolean): void {
    const c = this.room[slot];
    const v = val(c);
    this.room[slot] = EMPTY;
    this.cardsFaced++;
    switch (kind(c)) {
      case HEART:
        this.score += 12 - v;
        if (this.healed && !this.rules.multiHeal) {
          this.wastedHeal += v;
        } else {
          const gain = Math.min(v, this.rules.maxHp - this.hp);
          this.overHeal += v - gain;
          this.hp += gain;
        }
        this.healed = true;
        break;
      case DIAMOND:
        this.score += 12 - v;
        this.w = v;
        this.cap = NO_CAP;
        break;
      default:
        this.score += v;
        if (attack && this.w > 0 && v <= this.cap) {
          this.hp -= Math.max(v - this.w, 0);
          this.cap = v;
        } else {
          this.hp -= v;
        }
    }
    if (this.hp <= 0) {
      this.hp = 0;
      this.status = "lost";
      return;
    }
    const active = this.activeCount;
    if (this.deck.length === 0 && active === 0) {
      this.status = "won";
      return;
    }
    if (active === 1) {
      this.ran = false;
      this.healed = false;
    }
  }

  /** Play a whole room plan, then deal if the room is done. */
  playPlan(plan: Step[]): void {
    for (const s of plan) {
      this.act(s.slot, s.attack);
      if (this.status !== "playing") return;
    }
    if (this.activeCount === 1 && this.deck.length > 0) this.deal();
  }

  /** Shuffle the cards whose order is unknown to the player (a determinisation for rollouts). */
  determinise(rng: Rng): void {
    const d = this.deck;
    for (let n = this.unknown - 1; n > 0; n--) {
      const k = Math.floor(rng() * (n + 1));
      const t = d[k];
      d[k] = d[n];
      d[n] = t;
    }
  }
}

/** Result of playing a plan on a room, without touching the Sim. */
export interface PlanOutcome {
  plan: Step[];
  hp: number;
  w: number;
  cap: number;
  /** Slot left in the room, or -1 when the room is cleared. */
  left: number;
  alive: boolean;
  wasted: number;
}

/**
 * Every way to face the room: which cards, in which order, weapon or barehanded.
 * Equivalent outcomes are de-duplicated.
 */
export function enumeratePlans(s: Sim): PlanOutcome[] {
  const face = s.toFace;
  const out: PlanOutcome[] = [];
  const seen = new Set<number>();
  const steps: Step[] = [];
  const room = s.room;
  const multi = s.rules.multiHeal;
  const maxHp = s.rules.maxHp;

  const rec = (used: number, depth: number, hp: number, w: number, cap: number, healed: boolean, wasted: number, active: number) => {
    if (depth === face) {
      let left = -1;
      for (let i = 0; i < 4; i++) if (room[i] !== EMPTY && !(used & (1 << i))) left = i;
      const key = (((hp * 16 + w) * 16 + cap) * 8 + (left + 1)) * 64 + Math.min(wasted, 63);
      if (seen.has(key)) return;
      seen.add(key);
      out.push({ plan: steps.slice(), hp, w, cap, left, alive: true, wasted });
      return;
    }
    for (let i = 0; i < 4; i++) {
      const c = room[i];
      if (c === EMPTY || used & (1 << i)) continue;
      const v = val(c);
      const k = kind(c);
      const nextActive = active - 1;
      // GameState resets the per-room heal once one card is left (only matters for the final room).
      const reset = nextActive === 1;
      if (k === HEART) {
        let nhp = hp;
        let nw = wasted;
        if (healed && !multi) nw += v;
        else nhp = Math.min(hp + v, maxHp);
        steps.push({ slot: i, attack: false });
        rec(used | (1 << i), depth + 1, nhp, w, cap, reset ? false : true, nw, nextActive);
        steps.pop();
      } else if (k === DIAMOND) {
        steps.push({ slot: i, attack: false });
        rec(used | (1 << i), depth + 1, hp, v, NO_CAP, reset ? false : healed, wasted, nextActive);
        steps.pop();
      } else {
        const canAttack = w > 0 && v <= cap;
        if (canAttack) {
          const nhp = hp - Math.max(v - w, 0);
          if (nhp > 0) {
            steps.push({ slot: i, attack: true });
            rec(used | (1 << i), depth + 1, nhp, w, v, reset ? false : healed, wasted, nextActive);
            steps.pop();
          }
        }
        const nhp = hp - v;
        if (nhp > 0) {
          steps.push({ slot: i, attack: false });
          rec(used | (1 << i), depth + 1, nhp, w, cap, reset ? false : healed, wasted, nextActive);
          steps.pop();
        }
      }
    }
  };
  rec(0, 0, s.hp, s.w, s.cap, s.healed, 0, s.activeCount);
  return out;
}

/** A plan that dies, for when nothing survives: face the cards in slot order. */
export function deathPlan(s: Sim): Step[] {
  const plan: Step[] = [];
  for (let i = 0; i < 4 && plan.length < s.toFace; i++) if (s.room[i] !== EMPTY) plan.push({ slot: i, attack: true });
  return plan;
}
