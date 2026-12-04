// Seeded randomness for EMBERFALL. One job: every random choice in the
// game comes from a mulberry32 stream, so the same seed always plays the
// same game — screenshots and playtests are reproducible.
export function mulberry32(seed) {
  let a = seed >>> 0;
  return function next() {
    a |= 0;
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/** A random number in [min, max) from a stream. */
export function randomRange(rng, min, max) {
  return min + rng() * (max - min);
}

/** A random integer in [min, max] from a stream. */
export function randomInt(rng, min, max) {
  return min + Math.floor(rng() * (max - min + 1));
}

/** Pick one element of an array from a stream. */
export function randomPick(rng, items) {
  return items[Math.floor(rng() * items.length)];
}
