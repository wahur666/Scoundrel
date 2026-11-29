export enum Suit {
  Heart = "hearts",
  Diamond = "diamonds",
  Spade = "spades",
  Club = "clubs",
}

export interface Card {
  readonly suit: Suit;
  /** 2–10, J=11, Q=12, K=13, A=14 */
  readonly value: number;
  /** Texture key, matches the file name in public/assets/cards without extension. */
  readonly key: string;
}

export const CARD_BACK = "card_back";

const RANKS: Record<number, string> = { 11: "J", 12: "Q", 13: "K", 14: "A" };

function rankName(value: number): string {
  return RANKS[value] ?? String(value).padStart(2, "0");
}

export function makeCard(suit: Suit, value: number): Card {
  return { suit, value, key: `card_${suit}_${rankName(value)}` };
}

function range(from: number, to: number): number[] {
  return Array.from({ length: to - from + 1 }, (_, i) => from + i);
}

/** 44 cards: red suits 2–10 (no faces or aces), black suits 2–A. */
export const FULL_DECK: readonly Card[] = [
  ...range(2, 10).map((v) => makeCard(Suit.Heart, v)),
  ...range(2, 10).map((v) => makeCard(Suit.Diamond, v)),
  ...range(2, 14).map((v) => makeCard(Suit.Spade, v)),
  ...range(2, 14).map((v) => makeCard(Suit.Club, v)),
];

export function isMonster(card: Card): boolean {
  return card.suit === Suit.Spade || card.suit === Suit.Club;
}

/**
 * Score for a card once it has been dealt with. Monsters are worth their value;
 * red cards (2-10) count in reverse, so using a weak potion or weapon earns more.
 */
export function cardPoints(card: Card): number {
  return isMonster(card) ? card.value : 12 - card.value;
}

/** Every card dealt with: 26 monsters (208) + 18 red cards (108). */
export const MAX_SCORE = FULL_DECK.reduce((sum, c) => sum + cardPoints(c), 0);
