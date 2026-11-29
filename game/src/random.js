// A tiny seeded random generator (mulberry32). The match logic never uses
// Math.random, so a fight driven by one seed replays identically, which is
// what makes CPU-vs-CPU matches testable and the staged screenshots stable.

export function makeRandom(seed) {
  let state = (seed >>> 0) || 1;
  return function random() {
    state |= 0;
    state = (state + 0x6d2b79f5) | 0;
    let t = Math.imul(state ^ (state >>> 15), 1 | state);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}
