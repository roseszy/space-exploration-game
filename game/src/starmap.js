// The star map for EMBERFALL. One job: show the Veyra system whole, plot
// a route to a clicked planet, and show its fuel and time cost BEFORE the
// player commits — a route is a decision, not a surprise.
import { TRAVEL } from './config.js';
import { addLog } from './log.js';

/** Fuel and hours a straight-line trip between two world points costs. */
export function routeCost(fromX, fromY, toX, toY) {
  const dist = Math.hypot(toX - fromX, toY - fromY);
  return {
    dist,
    fuel: Math.ceil(TRAVEL.fuelBase + dist * TRAVEL.fuelPerPx),
    hours: Math.max(1, Math.round(TRAVEL.hoursBase + dist * TRAVEL.hoursPerPx)),
  };
}

export function plotRoute(state, planet) {
  const cost = routeCost(state.ship.x, state.ship.y, planet.x, planet.y);
  state.route = { target: planet, cost };
  return state.route;
}

export function canAffordRoute(state) {
  return state.route && state.ship.fuel >= state.route.cost.fuel;
}

/**
 * Fly the plotted route. Fuel and hours are paid up front, the ship warps
 * to just outside the target planet, and the log records the trip.
 */
export function confirmTravel(state) {
  const route = state.route;
  if (!route) return false;
  if (state.ship.fuel < route.cost.fuel) return false;
  state.ship.fuel -= route.cost.fuel;
  state.elapsedHours += route.cost.hours;
  const p = route.target;
  const a = Math.atan2(state.ship.y - p.y, state.ship.x - p.x);
  const stop = p.radius + 130;
  state.ship.x = p.x + Math.cos(a) * stop;
  state.ship.y = p.y + Math.sin(a) * stop;
  state.ship.vx = 0;
  state.ship.vy = 0;
  state.warp = { t: 0, dur: 1.1 };
  state.route = null;
  state.screen = 'play';
  addLog(state, `Arrived at ${p.name} — ${route.cost.fuel} fuel, ${route.cost.hours}h. ${p.blurb}`, 'travel');
  return true;
}

/** Step the warp flash after a jump. */
export function stepWarp(state, dt) {
  if (!state.warp) return;
  state.warp.t += dt;
  if (state.warp.t >= state.warp.dur) state.warp = null;
}

/** Is the ship close enough to a planet for its name to show on the map? */
export function planetScreenPos(planet, camera, scale) {
  return {
    x: (planet.x - camera.x) * scale + 640,
    y: (planet.y - camera.y) * scale + 360,
    r: Math.max(4, planet.radius * scale),
  };
}
