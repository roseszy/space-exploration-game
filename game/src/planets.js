// Planets and landing sites for EMBERFALL. One job: turn the static world
// data in config.js into live planets with positions, discovered sites and
// mining progress, and answer "where can the ship land, and what is there?"
import { PLANETS, SITES } from './config.js';

export function planetPosition(planet) {
  const rad = (planet.angle * Math.PI) / 180;
  return { x: Math.cos(rad) * planet.orbitR, y: Math.sin(rad) * planet.orbitR };
}

export function createPlanets() {
  return PLANETS.map((def) => {
    const pos = planetPosition(def);
    const sites = (SITES[def.id] || []).map((s) => ({
      ...s,
      worldX: pos.x + s.x,
      worldY: pos.y + s.y,
      discovered: s.kind === 'shard' ? false : false,
      done: false,
      progress: 0,
      mined: 0,
    }));
    return { ...def, x: pos.x, y: pos.y, sites, scanned: false };
  });
}

export function planetById(planets, id) {
  return planets.find((p) => p.id === id) || null;
}

export function distanceToPlanet(ship, planet) {
  return Math.hypot(ship.x - planet.x, ship.y - planet.y);
}

/** The planet the ship is close enough to land on or trade with, if any. */
export function nearPlanet(state) {
  let best = null;
  let bestDist = Infinity;
  for (const planet of state.planets) {
    const d = distanceToPlanet(state.ship, planet) - planet.radius;
    if (d < 200 && d < bestDist) {
      best = planet;
      bestDist = d;
    }
  }
  return best;
}

export function siteById(planet, id) {
  return planet.sites.find((s) => s.id === id) || null;
}

/** Sites the scanner has revealed on this planet. */
export function visibleSites(planet) {
  return planet.sites.filter((s) => s.discovered && !s.done);
}

/** The nearest revealed, unfinished site within reach of the ship. */
export function nearestSite(state, planet, maxDist) {
  let best = null;
  let bestDist = Infinity;
  for (const site of planet.sites) {
    if (!site.discovered || site.done) continue;
    const d = Math.hypot(state.ship.x - site.worldX, state.ship.y - site.worldY);
    if (d < maxDist && d < bestDist) {
      best = site;
      bestDist = d;
    }
  }
  return best ? { site: best, dist: bestDist } : null;
}

/** How far a site sits from its planet, for the landed view layout. */
export function siteAngle(site, planet) {
  return Math.atan2(site.worldY - planet.y, site.worldX - planet.x);
}
