import { describe, expect, it } from "vitest";
import { FULL_DECK, MAX_SCORE, Suit, cardPoints, isMonster, makeCard } from "../src/game/cards";
import { GameState, parseSeed } from "../src/game/gameState";
import { seededRng, shuffle } from "../src/game/shuffle";

const H = (v: number) => makeCard(Suit.Heart, v);
const D = (v: number) => makeCard(Suit.Diamond, v);
const S = (v: number) => makeCard(Suit.Spade, v);
const C = (v: number) => makeCard(Suit.Club, v);

/** A game with a hand-picked room and draw pile. */
function setup(room: ReturnType<typeof makeCard>[], deck = [S(2), S(3), S(4), S(5)], easy = false) {
  const g = new GameState(1, easy);
  g.board.room = [...room];
  g.board.setDeck(deck);
  return g;
}

describe("deck", () => {
  it("has 44 cards with 26 monsters and unique keys", () => {
    expect(FULL_DECK).toHaveLength(44);
    expect(FULL_DECK.filter(isMonster)).toHaveLength(26);
    expect(new Set(FULL_DECK.map((c) => c.key)).size).toBe(44);
    expect(FULL_DECK.some((c) => c.suit === Suit.Heart && c.value > 10)).toBe(false);
  });

  it("shuffle keeps every card and is deterministic with a seed", () => {
    const a = shuffle(FULL_DECK, seededRng(42));
    const b = shuffle(FULL_DECK, seededRng(42));
    expect(a).toEqual(b);
    expect([...a].sort((x, y) => x.key.localeCompare(y.key))).toEqual(
      [...FULL_DECK].sort((x, y) => x.key.localeCompare(y.key)),
    );
  });
});

describe("new game", () => {
  it("deals 4 cards, 40 remain, full health", () => {
    const g = new GameState(7);
    expect(g.board.activeCount).toBe(4);
    expect(g.board.remaining).toBe(40);
    expect(g.health).toBe(20);
    expect(g.canRun).toBe(true);
    expect(g.canDeal).toBe(false);
  });
});

describe("healing", () => {
  it("heals up to the max of 20", () => {
    const g = setup([H(5), S(2), S(3), S(4)]);
    g.health = 18;
    g.heal(0);
    expect(g.health).toBe(20);
  });

  it("only the first heart in a room heals", () => {
    const g = setup([H(5), H(7), S(2), S(3)]);
    g.health = 5;
    g.heal(0);
    g.heal(1);
    expect(g.health).toBe(10);
    expect(g.board.discarded).toBe(2);
  });

  it("heal is available again after the next deal", () => {
    const g = setup([H(5), H(7), H(2), S(3)], [H(4), S(6), S(7)]);
    g.health = 1;
    g.heal(0); // 6
    g.heal(1); // no effect
    g.heal(2); // no effect, one card left -> new room prepared
    expect(g.health).toBe(6);
    expect(g.awaitingDeal).toBe(true);
    g.deal();
    g.heal(g.board.room.findIndex((c) => c?.key === H(4).key));
    expect(g.health).toBe(10);
  });
});

describe("easy mode", () => {
  it("every heart in a room heals", () => {
    const g = setup([H(5), H(7), S(2), S(3)], undefined, true);
    g.health = 5;
    expect(g.preview(1, "heal")).toBe(7);
    g.heal(0);
    expect(g.preview(1, "heal")).toBe(7);
    g.heal(1);
    expect(g.health).toBe(17);
  });

  it("still caps health at 20", () => {
    const g = setup([H(5), H(7), S(2), S(3)], undefined, true);
    g.health = 15;
    g.heal(0);
    g.heal(1);
    expect(g.health).toBe(20);
  });

  it("is kept for the next game unless changed, and normal mode is the default", () => {
    expect(new GameState(1).easy).toBe(false);
    const g = new GameState(1, true);
    expect(g.board.multiHeal).toBe(true);
    g.newGame(2);
    expect(g.easy).toBe(true);
    g.newGame(3, false);
    expect(g.board.multiHeal).toBe(false);
  });
});

describe("combat", () => {
  it("tanking takes full damage", () => {
    const g = setup([S(9), H(2), H(3), H(4)]);
    g.tank(0);
    expect(g.health).toBe(11);
  });

  it("attack needs a weapon", () => {
    const g = setup([S(9), D(5), H(3), H(4)]);
    expect(g.actionsFor(0)).toMatchObject({ attack: false, tank: true });
    g.equip(1);
    expect(g.actionsFor(0)).toMatchObject({ attack: true, tank: true });
  });

  it("weapon reduces damage, never below zero", () => {
    const g = setup([D(5), S(9), C(3), H(4)]);
    g.equip(0);
    g.attack(1);
    expect(g.health).toBe(16);
    expect(g.board.lastSlain?.key).toBe(S(9).key);
    expect(g.preview(2, "attack")).toBe(0); // 3 - 5 < 0
  });

  it("weapon only hits monsters of lower or equal value than the last one slain", () => {
    const g = setup([D(5), S(9), C(10), C(9)], [H(2), H(3)]);
    g.equip(0);
    g.attack(1);
    expect(g.board.canAttack(C(10))).toBe(false); // stronger
    expect(g.board.canAttack(C(9))).toBe(true); // equal
    expect(g.board.canAttack(C(3))).toBe(true); // weaker
  });

  it("keeps the stack of monsters slain by the current weapon", () => {
    const g = setup([D(5), S(9), C(4), H(3)], [H(2)]);
    g.equip(0);
    g.attack(1);
    g.attack(2);
    expect(g.board.slain.map((c) => c.value)).toEqual([9, 4]);
  });

  it("equipping a new weapon resets the last slain monster", () => {
    const g = setup([D(5), S(9), D(3), C(10)], []);
    g.equip(0);
    g.attack(1);
    expect(g.board.canAttack(C(10))).toBe(false);
    g.equip(2);
    expect(g.board.lastSlain).toBeNull();
    expect(g.actionsFor(3).attack).toBe(true);
  });

  it("dying ends the game", () => {
    const g = setup([C(14), H(2), H(3), H(4)]);
    g.health = 10;
    g.tank(0);
    expect(g.health).toBe(0);
    expect(g.status).toBe("lost");
    expect(g.actionsFor(1)).toMatchObject({ heal: false });
    expect(g.canRun).toBe(false);
  });
});

describe("running", () => {
  it("puts the room at the bottom of the deck and deals a new one", () => {
    const g = setup([S(10), S(11), S(12), S(13)], [H(2), H(3), H(4), H(5)]);
    g.run();
    expect(g.board.room.map((c) => c?.key)).toEqual([H(2), H(3), H(4), H(5)].map((c) => c.key));
    expect(g.board.remaining).toBe(4);
  });

  it("cannot run twice in a row", () => {
    const g = setup([S(10), S(11), S(12), S(13)], [H(2), H(3), H(4), H(5)]);
    g.run();
    expect(g.canRun).toBe(false);
  });

  it("cannot run after playing a card", () => {
    const g = setup([H(2), S(11), S(12), S(13)]);
    g.heal(0);
    expect(g.canRun).toBe(false);
  });
});

describe("dealing", () => {
  it("with one card left, card actions lock until you deal", () => {
    const g = setup([H(2), H(3), H(4), S(5)], [S(6), S(7), S(8), S(9)]);
    g.heal(0);
    g.heal(1);
    g.heal(2);
    expect(g.awaitingDeal).toBe(true);
    expect(g.actionsFor(3)).toMatchObject({ tank: false });
    expect(g.canDeal).toBe(true);
    g.deal();
    expect(g.board.activeCount).toBe(4);
    expect(g.board.room[3]?.key).toBe(S(5).key); // leftover card stays in place
    expect(g.canRun).toBe(true);
  });
});

describe("game end and score", () => {
  it("wins after clearing the whole dungeon", () => {
    const g = setup([], []);
    g.board.room = [S(2), D(3), null, null];
    g.tank(0);
    expect(g.status).toBe("playing"); // last card still to face
    g.equip(1);
    expect(g.status).toBe("won");
  });

  it("monsters score their value, red cards score in reverse", () => {
    const g = setup([S(9), H(2), D(10), C(3)], [S(4)]);
    g.tank(0); // 9
    g.heal(1); // 12 - 2 = 10
    g.equip(2); // 12 - 10 = 2
    expect(g.score).toBe(21);
    expect(cardPoints(H(10))).toBe(2);
    expect(cardPoints(D(2))).toBe(10);
    expect(cardPoints(C(14))).toBe(14);
  });

  it("score is kept when you die and is never negative", () => {
    const g = setup([S(3), C(14), H(2), H(4)], [S(10), D(2)]);
    g.health = 5;
    g.tank(0);
    g.tank(1);
    expect(g.status).toBe("lost");
    expect(g.score).toBe(17);
  });

  it("clearing every card scores the maximum", () => {
    expect(MAX_SCORE).toBe(316);
  });

  it("the discard count excludes the weapon stack on the table", () => {
    const g = setup([D(5), S(4), H(2), S(3)], [S(6)]);
    g.equip(0);
    g.attack(1);
    g.heal(2);
    expect(g.board.discarded).toBe(1);
  });
});

describe("seeds", () => {
  it("the same seed deals the same game", () => {
    const a = new GameState(1234);
    const b = new GameState(1234);
    expect(a.board.room).toEqual(b.board.room);
    expect(a.seed).toBe(1234);
  });

  it("parses numbers and hashes text", () => {
    expect(parseSeed(" 42 ")).toBe(42);
    expect(parseSeed("")).toBeNull();
    expect(parseSeed("goblin")).toBe(parseSeed("goblin"));
    expect(parseSeed("goblin")).not.toBe(parseSeed("goblins"));
  });
});

describe("opening room", () => {
  it("always contains a weapon", () => {
    for (let seed = 0; seed < 200; seed++) {
      const g = new GameState(seed);
      expect(g.board.room.some((c) => c?.suit === Suit.Diamond)).toBe(true);
    }
  });
});

describe("end of deck", () => {
  it("cannot deal or run with an empty deck", () => {
    const g = setup([H(2), H(3), S(4), S(5)], []);
    expect(g.canRun).toBe(false);
    g.heal(0);
    g.tank(2);
    g.tank(3);
    expect(g.canDeal).toBe(false);
    expect(g.actionsFor(1).heal).toBe(true); // last card is playable
  });

  it("the final leftover card gets a fresh potion", () => {
    const g = setup([H(2), S(3), S(4), H(5)], []);
    g.health = 10;
    g.heal(0);
    g.tank(1);
    g.tank(2);
    g.heal(3);
    expect(g.health).toBe(10 - 7 + 2 + 5);
  });
});
