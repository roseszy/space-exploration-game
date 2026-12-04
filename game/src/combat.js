// Combat for EMBERFALL. One job: pirate drones, the blaster, and the
// explosions between them — everything that makes a rich site dangerous.
import { SHIP, PIRATES } from './config.js';
import { damageShip } from './ship.js';

export function spawnDrone(state, x, y) {
  const drone = {
    x, y, vx: 0, vy: 0,
    hull: PIRATES.droneHull, fireTimer: 1 + state.rng() * 1.5,
    wobble: state.rng() * Math.PI * 2,
  };
  state.drones.push(drone);
  return drone;
}

/** A pirate nest wakes: three drones peel off toward the Kestrel. */
export function spawnNest(state, site) {
  for (let i = 0; i < PIRATES.nestCount; i += 1) {
    const a = (i / PIRATES.nestCount) * Math.PI * 2;
    spawnDrone(state, site.worldX + Math.cos(a) * 90, site.worldY + Math.sin(a) * 90);
  }
}

/** Fire one blaster bolt from the ship toward a world point. */
export function fireBlaster(state, targetX, targetY) {
  const ship = state.ship;
  if (ship.fireCooldown > 0 || ship.fuel <= 0) return false;
  ship.fireCooldown = SHIP.fireCooldown;
  const angle = Math.atan2(targetY - ship.y, targetX - ship.x);
  state.bullets.push({
    x: ship.x + Math.cos(angle) * 20,
    y: ship.y + Math.sin(angle) * 20,
    vx: Math.cos(angle) * SHIP.bulletSpeed + ship.vx * 0.4,
    vy: Math.sin(angle) * SHIP.bulletSpeed + ship.vy * 0.4,
    friendly: true, life: 1.6, damage: SHIP.bulletDamage,
  });
  return true;
}

export function spawnExplosion(state, x, y, big) {
  const count = big ? 26 : 12;
  for (let i = 0; i < count; i += 1) {
    const a = state.rng() * Math.PI * 2;
    const speed = 40 + state.rng() * (big ? 220 : 120);
    state.particles.push({
      x, y, vx: Math.cos(a) * speed, vy: Math.sin(a) * speed,
      life: 0.5 + state.rng() * 0.5, maxLife: 1,
      size: 2 + state.rng() * (big ? 5 : 3),
      color: state.rng() < 0.5 ? '#ffb347' : '#e25822',
    });
  }
}

/** One fixed step for drones, bullets and particles. */
export function stepCombat(state, dt) {
  const ship = state.ship;
  for (const drone of state.drones) {
    drone.wobble += dt * 2;
    const dx = ship.x - drone.x;
    const dy = ship.y - drone.y;
    const dist = Math.hypot(dx, dy) || 1;
    const chase = PIRATES.droneSpeed * (dist > 260 ? 1 : 0.4);
    drone.vx += (dx / dist) * chase * dt * 2;
    drone.vy += (dy / dist) * chase * dt * 2;
    drone.vx += Math.cos(drone.wobble) * 30 * dt;
    drone.vy += Math.sin(drone.wobble) * 30 * dt;
    drone.vx *= Math.exp(-0.8 * dt);
    drone.vy *= Math.exp(-0.8 * dt);
    drone.x += drone.vx * dt;
    drone.y += drone.vy * dt;
    drone.fireTimer -= dt;
    if (drone.fireTimer <= 0 && dist < 520) {
      drone.fireTimer = PIRATES.droneFireEvery;
      const a = Math.atan2(dy, dx);
      state.bullets.push({
        x: drone.x, y: drone.y,
        vx: Math.cos(a) * 300, vy: Math.sin(a) * 300,
        friendly: false, life: 2.2, damage: 9,
      });
    }
  }

  for (let i = state.bullets.length - 1; i >= 0; i -= 1) {
    const b = state.bullets[i];
    b.x += b.vx * dt;
    b.y += b.vy * dt;
    b.life -= dt;
    let dead = b.life <= 0;
    if (!dead && b.friendly) {
      for (let j = state.drones.length - 1; j >= 0; j -= 1) {
        const d = state.drones[j];
        if (Math.hypot(b.x - d.x, b.y - d.y) < 18) {
          d.hull -= b.damage;
          dead = true;
          spawnExplosion(state, b.x, b.y, false);
          if (d.hull <= 0) {
            spawnExplosion(state, d.x, d.y, true);
            state.drones.splice(j, 1);
            state.stats.dronesDown += 1;
          }
          break;
        }
      }
    } else if (!dead && !b.friendly) {
      if (Math.hypot(b.x - ship.x, b.y - ship.y) < SHIP.radius + 4) {
        damageShip(ship, b.damage);
        spawnExplosion(state, b.x, b.y, false);
        dead = true;
      }
    }
    if (dead) state.bullets.splice(i, 1);
  }

  // A drone that rams the hull hurts both.
  for (let j = state.drones.length - 1; j >= 0; j -= 1) {
    const d = state.drones[j];
    if (Math.hypot(d.x - ship.x, d.y - ship.y) < SHIP.radius + 12) {
      damageShip(ship, 12);
      spawnExplosion(state, d.x, d.y, true);
      state.drones.splice(j, 1);
      state.stats.dronesDown += 1;
    }
  }

  for (let i = state.particles.length - 1; i >= 0; i -= 1) {
    const p = state.particles[i];
    p.x += p.vx * dt;
    p.y += p.vy * dt;
    p.vx *= Math.exp(-1.5 * dt);
    p.vy *= Math.exp(-1.5 * dt);
    p.life -= dt;
    if (p.life <= 0) state.particles.splice(i, 1);
  }
}
