// The economy of the Veyra system for EMBERFALL. One job: credits, ore,
// fuel, repairs and upgrades — every number that makes a route a decision.
import { PRICES, UPGRADES } from './config.js';

export function oreValue(state) {
  const o = state.ship.ore;
  return o.ferrite * PRICES.ferrite + o.cryo * PRICES.cryo + o.ember * PRICES.ember;
}

export function totalOre(state) {
  const o = state.ship.ore;
  return o.ferrite + o.cryo + o.ember;
}

/** Sell every unit of ore at the station's prices. Returns credits earned. */
export function sellAllOre(state) {
  const value = oreValue(state);
  if (value <= 0) return 0;
  state.ship.ore.ferrite = 0;
  state.ship.ore.cryo = 0;
  state.ship.ore.ember = 0;
  state.ship.credits += value;
  return value;
}

export function fuelCostToFill(ship) {
  return Math.ceil((ship.maxFuel - ship.fuel) * PRICES.fuelPerUnit);
}

/** Fill the tank, paying per unit — or as much as the credits cover. Returns credits spent, or -1 if broke. */
export function buyFuel(state) {
  const needed = state.ship.maxFuel - state.ship.fuel;
  if (needed <= 0) return 0;
  const affordable = Math.floor(state.ship.credits / PRICES.fuelPerUnit);
  const units = Math.min(needed, affordable);
  if (units <= 0) return -1;
  const cost = Math.ceil(units * PRICES.fuelPerUnit);
  state.ship.credits -= cost;
  state.ship.fuel = Math.min(state.ship.maxFuel, state.ship.fuel + units);
  return cost;
}

export function repairCost(ship) {
  return Math.ceil((ship.maxHull - ship.hull) * PRICES.repairPerHull);
}

/** Patch the hull back to full. Returns credits spent, or -1 if unaffordable. */
export function buyRepair(state) {
  const cost = repairCost(state.ship);
  if (cost <= 0) return 0;
  if (state.ship.credits < cost) return -1;
  state.ship.credits -= cost;
  state.ship.hull = state.ship.maxHull;
  return cost;
}

export function upgradeById(id) {
  return UPGRADES.find((u) => u.id === id) || null;
}

/** Buy an upgrade once. Returns the upgrade, or null when it cannot be bought. */
export function buyUpgrade(state, id) {
  const upgrade = upgradeById(id);
  if (!upgrade || state.ship.upgrades[id]) return null;
  if (state.ship.credits < upgrade.cost) return null;
  state.ship.credits -= upgrade.cost;
  state.ship.upgrades[id] = true;
  if (id === 'tank') {
    state.ship.maxFuel += 60;
    state.ship.fuel += 60;
  }
  if (id === 'shield') {
    state.ship.maxShield += 60;
    state.ship.shield += 60;
  }
  return upgrade;
}

/** What the trade panel shows: prices, the hold, and what can be bought. */
export function tradeSummary(state) {
  const ship = state.ship;
  return {
    credits: ship.credits,
    ore: { ...ship.ore },
    oreValue: oreValue(state),
    fuel: Math.floor(ship.fuel),
    maxFuel: ship.maxFuel,
    fuelCost: fuelCostToFill(ship),
    hull: Math.floor(ship.hull),
    maxHull: ship.maxHull,
    repairCost: repairCost(ship),
    upgrades: UPGRADES.map((u) => ({
      ...u,
      owned: !!ship.upgrades[u.id],
      affordable: ship.credits >= u.cost && !ship.upgrades[u.id],
    })),
  };
}
