export type Rng = () => number;

/** Fisher–Yates shuffle (port of ShuffleExtension.Shuffle2). Returns a new array. */
export function shuffle<T>(source: readonly T[], rng: Rng = Math.random): T[] {
  const list = [...source];
  for (let n = list.length - 1; n > 0; n--) {
    const k = Math.floor(rng() * (n + 1));
    [list[k], list[n]] = [list[n], list[k]];
  }
  return list;
}

/** Small deterministic PRNG (mulberry32), handy for tests and replays. */
export function seededRng(seed: number): Rng {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}
