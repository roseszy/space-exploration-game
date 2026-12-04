// Scanning for EMBERFALL. One job: a scan answers. Ping a planet and its
// hidden sites and anomalies appear on the map and in the log — a better
// scanner reaches further and sees more.
import { addLog } from './log.js';

/** Scan radius in world pixels; the Deep Scanner Array doubles it. */
export function scanRadius(state) {
  return state.ship.upgrades.scanner ? 520 : 300;
}

/**
 * Scan the planet nearest the ship. Reveals every undiscovered site inside
 * the scan radius — and always the nearest undiscovered site beyond it, so
 * a scan never comes back empty-handed while the planet still hides
 * something. Costs one hour, and always answers in the log.
 */
export function scanNearestPlanet(state, planet) {
  if (!planet) return { found: [], planet: null };
  const radius = scanRadius(state);
  const found = [];
  let nearest = null;
  let nearestDist = Infinity;
  for (const site of planet.sites) {
    if (site.discovered) continue;
    const d = Math.hypot(site.worldX - state.ship.x, site.worldY - state.ship.y);
    if (d <= radius + planet.radius) {
      site.discovered = true;
      found.push(site);
    } else if (d < nearestDist) {
      nearest = site;
      nearestDist = d;
    }
  }
  // The strongest signal always gets through, however far the site is.
  if (found.length === 0 && nearest) {
    nearest.discovered = true;
    found.push(nearest);
  }
  planet.scanned = true;
  state.scanPing = { x: planet.x, y: planet.y, r: 10, maxR: radius + planet.radius, life: 1 };
  state.elapsedHours += 1;
  state.stats.scans += 1;
  if (found.length > 0) {
    const names = found.map((s) => siteLabel(s)).join(', ');
    addLog(state, `Scan of ${planet.name}: found ${names}.`, 'scan');
  } else {
    addLog(state, `Scan of ${planet.name}: no new sites in range. Move closer.`, 'scan');
  }
  return { found, planet };
}

export function siteLabel(site) {
  if (site.kind === 'vein') return `${site.ore} vein`;
  if (site.kind === 'shard') return 'Ember Shard beacon';
  if (site.kind === 'nest') return 'pirate nest';
  if (site.kind === 'anomaly') return 'anomaly';
  return site.kind;
}

/** Step the expanding scan-ping ring. */
export function stepScanPing(state, dt) {
  if (!state.scanPing) return;
  state.scanPing.life -= dt * 0.8;
  state.scanPing.r += dt * 420;
  if (state.scanPing.life <= 0) state.scanPing = null;
}
