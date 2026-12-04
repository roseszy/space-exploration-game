// The quest chain for EMBERFALL. One job: the five Ember Shards, one per
// world, each behind a different challenge — and the two endings, the Ark
// Gate evacuation and the death of the star.
import { MAX_DAY } from './config.js';
import { addLog, hoursLeft } from './log.js';
import { spawnNest } from './combat.js';

export function shardsCollected(state) {
  return state.planets.filter((p) => p.shard && p.shardTaken).length;
}

export function allShardsCollected(state) {
  return shardsCollected(state) >= 5;
}

/** Which act of the story the player is in. */
export function currentAct(state) {
  const n = shardsCollected(state);
  if (n === 0) return 1;
  if (n < 4) return 2;
  return 3;
}

export function actTitle(state) {
  const act = currentAct(state);
  if (act === 1) return 'ACT I — LEARN TO FLY';
  if (act === 2) return 'ACT II — THE HUNT';
  return 'ACT III — THE LAST SHARD';
}

/** What still blocks this planet's shard, or null when it can be taken. */
export function shardBlocker(state, planet) {
  if (!planet.shard || planet.shardTaken) return null;
  const challenge = planet.shard.challenge;
  if (challenge === 'mining') {
    const veins = planet.sites.filter((s) => s.kind === 'vein');
    const mined = veins.filter((s) => s.done).length;
    if (mined < veins.length) return `Mine ${veins.length - mined} more Cryo vein${veins.length - mined > 1 ? 's' : ''} first.`;
  }
  if (challenge === 'pirates') {
    const nest = planet.sites.find((s) => s.kind === 'nest');
    if (nest && !nest.done) return 'Clear the pirate nest first — destroy its drones.';
  }
  if (challenge === 'anomalies') {
    const anomalies = planet.sites.filter((s) => s.kind === 'anomaly');
    const scanned = anomalies.filter((s) => s.done).length;
    if (scanned < anomalies.length) return `Scan ${anomalies.length - scanned} more anomal${anomalies.length - scanned > 1 ? 'ies' : 'y'} first.`;
  }
  if (challenge === 'storm') {
    if (!state.stormHold || state.stormHold < 3) return 'Hold steady at the beacon through the storm.';
  }
  return null;
}

/**
 * Try to take the shard at a site. Returns 'taken', 'blocked' or 'none'.
 * Taking a shard costs an hour — the story's clock is always ticking.
 */
export function claimShard(state, planet, site) {
  if (!planet.shard || planet.shardTaken || site.kind !== 'shard') return 'none';
  const blocker = shardBlocker(state, planet);
  if (blocker) return 'blocked';
  planet.shardTaken = true;
  site.done = true;
  state.elapsedHours += 1;
  state.stats.shards = shardsCollected(state);
  addLog(state, `EMBER SHARD ${state.stats.shards}/5 recovered on ${planet.name}!`, 'shard');
  if (allShardsCollected(state)) {
    addLog(state, 'All five shards burn in the hold. The Ark Gate on Haven is open — GO HOME, Nara.', 'shard');
  }
  return 'taken';
}

/** A pirate nest wakes its drones the first time the ship comes near. */
export function wakeNest(state, planet, site) {
  if (site.kind !== 'nest' || site.done || site.woken) return;
  site.woken = true;
  spawnNest(state, site);
  addLog(state, `Pirate nest on ${planet.name} — drones incoming!`, 'combat');
}

/** When the last drone of a nest dies, the nest is cleared. */
export function checkNestCleared(state, planet) {
  const nest = planet.sites.find((s) => s.kind === 'nest');
  if (nest && nest.woken && !nest.done && state.drones.length === 0) {
    nest.done = true;
    addLog(state, `Pirate nest on ${planet.name} cleared. The shard beacon is unguarded.`, 'combat');
  }
}

/** The Ark Gate opens once all five shards are aboard, at Haven. */
export function arkGateOpen(state) {
  return allShardsCollected(state);
}

/** The win: fly to Haven with all shards and open the gate. */
export function tryEvacuate(state, planet) {
  if (planet.id !== 'haven' || !arkGateOpen(state)) return false;
  state.ending = 'win';
  state.screen = 'over';
  addLog(state, 'The Ark Gate opens. The last colony of Veyra is away.', 'shard');
  return true;
}

/** The lose: the star dies at the end of day 12, or the hull gives out. */
export function checkEndings(state) {
  if (state.ending) return state.ending;
  if (state.ship.hull <= 0) {
    state.ending = 'lose-hull';
    state.screen = 'over';
    addLog(state, 'The Kestrel broke apart. Veyra keeps its dead.', 'combat');
    return state.ending;
  }
  if (hoursLeft(state) <= 0 || Math.floor(state.elapsedHours / 24) + 1 > MAX_DAY) {
    state.ending = 'lose-star';
    state.screen = 'over';
    addLog(state, 'Veyra Prime went supernova. The light took the system.', 'info');
    return state.ending;
  }
  return null;
}
