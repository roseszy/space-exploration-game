// The SS Kestrel's flight model for EMBERFALL. One job: Newtonian thrust
// and drift — the ship keeps its velocity, the engines only add to it —
// plus fuel burn, shield recharge and hull damage.
import { SHIP, START_CREDITS } from './config.js';

export function createShip(startX, startY) {
  return {
    x: startX, y: startY, vx: 0, vy: 0, angle: -Math.PI / 2,
    fuel: 100, maxFuel: 100,
    hull: 100, maxHull: 100,
    shield: 50, maxShield: 50,
    credits: START_CREDITS,
    ore: { ferrite: 0, cryo: 0, ember: 0 },
    upgrades: { engine: false, tank: false, scanner: false, shield: false },
    thrusting: false, fireCooldown: 0,
  };
}

export function engineThrust(ship) {
  return SHIP.thrust * (ship.upgrades.engine ? 1.4 : 1);
}

export function maxSpeed(ship) {
  return SHIP.maxSpeed * (ship.upgrades.engine ? 1.18 : 1);
}

/** One fixed step of flight: thrust from the keys, drag, fuel burn. */
export function stepShip(ship, input, dt) {
  let ax = 0;
  let ay = 0;
  const thrust = engineThrust(ship);
  if (input.isDown('up')) ay -= thrust;
  if (input.isDown('down')) ay += thrust;
  if (input.isDown('left')) ax -= thrust;
  if (input.isDown('right')) ax += thrust;
  ship.thrusting = (ax !== 0 || ay !== 0) && ship.fuel > 0;
  if (ship.thrusting) {
    const len = Math.hypot(ax, ay);
    ship.vx += (ax / len) * thrust * dt;
    ship.vy += (ay / len) * thrust * dt;
    ship.fuel = Math.max(0, ship.fuel - SHIP.fuelPerSecond * dt);
    const moving = Math.hypot(ship.vx, ship.vy);
    if (moving > 0.01) ship.angle = Math.atan2(ship.vy, ship.vx);
  }
  const drag = Math.exp(-SHIP.drag * dt);
  ship.vx *= drag;
  ship.vy *= drag;
  const speed = Math.hypot(ship.vx, ship.vy);
  const cap = maxSpeed(ship);
  if (speed > cap) {
    ship.vx = (ship.vx / speed) * cap;
    ship.vy = (ship.vy / speed) * cap;
  }
  ship.x += ship.vx * dt;
  ship.y += ship.vy * dt;
  // The system edge pushes back gently instead of ending the game.
  const r = Math.hypot(ship.x, ship.y);
  const edge = 2600;
  if (r > edge) {
    ship.x *= edge / r;
    ship.y *= edge / r;
    ship.vx *= -0.3;
    ship.vy *= -0.3;
  }
  ship.fireCooldown = Math.max(0, ship.fireCooldown - dt);
  const regen = SHIP.shieldRegen * (ship.upgrades.shield ? 1.8 : 1);
  ship.shield = Math.min(ship.maxShield, ship.shield + regen * dt);
}

/** Damage first eats the shield, then the hull. Returns hull damage dealt. */
export function damageShip(ship, amount) {
  let left = amount;
  if (ship.shield > 0) {
    const absorbed = Math.min(ship.shield, left);
    ship.shield -= absorbed;
    left -= absorbed;
  }
  if (left > 0) ship.hull = Math.max(0, ship.hull - left);
  return left;
}

export function shipDestroyed(ship) {
  return ship.hull <= 0;
}

export function fuelFraction(ship) {
  return ship.maxFuel > 0 ? ship.fuel / ship.maxFuel : 0;
}
