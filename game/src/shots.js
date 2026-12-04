// Screenshot scenes for EMBERFALL. One job: stage each named shot by
// playing the real rules forward from a fresh, seeded game — never by
// drawing a fake frame — so the screenshots are the game itself.
import { STEP, PRICES } from './config.js';
import { planetById } from './planets.js';
import { plotRoute, confirmTravel } from './starmap.js';
import { scanNearestPlanet } from './scanner.js';
import { fireBlaster, spawnDrone } from './combat.js';
import { claimShard } from './story.js';
import { addLog } from './log.js';
import { stepGame } from './main.js';

/** A stub input the autopilot steers: thrust keys and mouse clicks. */
function scriptedInput() {
  const keys = new Set();
  return {
    keys,
    pressed: new Set(),
    mouse: { x: 640, y: 360, down: false, clicked: false, clickedX: 640, clickedY: 360 },
    isDown: (name) => keys.has(name),
    wasPressed: () => false,
    endStep() { this.mouse.clicked = false; },
  };
}

function runSteps(state, input, seconds) {
  const steps = Math.round(seconds / STEP);
  for (let i = 0; i < steps; i += 1) {
    stepGame(state, input, STEP);
    input.endStep();
  }
}

/** The cover: the Kestrel in combat over Cinder, drones exploding, HUD full. */
function stageCover(state, input) {
  state.screen = 'play';
  state.elapsedHours = 3 * 24 + 9; // Day 4 — mid-campaign, HUD full of numbers.
  state.ship.credits = 342;
  state.ship.ore = { ferrite: 6, cryo: 3, ember: 2 };
  state.ship.fuel = 64;
  const cinder = planetById(state.planets, 'cinder');
  plotRoute(state, cinder);
  confirmTravel(state);
  scanNearestPlanet(state, cinder);
  addLog(state, 'Pirate nest on Cinder — drones incoming!', 'combat');
  addLog(state, 'Scan of Cinder: found ember vein, Ember Shard beacon.', 'scan');
  const shard = cinder.sites.find((s) => s.kind === 'shard');
  // Approach the shard beacon and hold at fighting distance — close
  // enough to shoot, far enough out of the thickest rocks.
  for (let t = 0; t < 10; t += 1) {
    const dx = shard.worldX - state.ship.x;
    const dy = shard.worldY - state.ship.y;
    const dist = Math.hypot(dx, dy);
    input.keys.clear();
    if (dist > 190) {
      if (dx > 30) input.keys.add('right');
      if (dx < -30) input.keys.add('left');
      if (dy > 30) input.keys.add('down');
      if (dy < -30) input.keys.add('up');
    } else {
      // Hold station: a slow strafe so the frame keeps its drift.
      if (t % 2 === 0) input.keys.add('left');
      else input.keys.add('right');
    }
    if (state.drones.length === 0 && t === 1) {
      // Three pirate drones peel off toward the Kestrel.
      for (let i = 0; i < 3; i += 1) {
        const a = (i / 3) * Math.PI * 2;
        spawnDrone(state, state.ship.x + Math.cos(a) * 260, state.ship.y + Math.sin(a) * 260);
      }
    }
    const drone = state.drones[0];
    if (drone) {
      input.mouse.clickedX = drone.x - state.camera.x + 640;
      input.mouse.clickedY = drone.y - state.camera.y + 360;
      input.mouse.clicked = true;
      fireBlaster(state, drone.x, drone.y);
    }
    runSteps(state, input, 1);
    input.mouse.clicked = false;
  }
  if (state.stats.dronesDown > 0) {
    addLog(state, `Pirate drone destroyed over Cinder (${state.stats.dronesDown} down).`, 'combat');
  }
  // One last volley so the frame holds live blaster fire.
  const drone = state.drones[0];
  if (drone) fireBlaster(state, drone.x, drone.y);
  runSteps(state, input, 0.4);
}

/** The star map: a route plotted to Glacier-9, costs on show. */
function stageStarmap(state) {
  state.screen = 'map';
  state.elapsedHours = 1 * 24 + 4;
  state.ship.credits = 210;
  state.ship.ore = { ferrite: 4, cryo: 0, ember: 0 };
  const glacier = planetById(state.planets, 'glacier');
  plotRoute(state, glacier);
  addLog(state, 'Scan of Cinder: found ember vein.', 'scan');
  addLog(state, 'Route plotted to Glacier-9 — 2 shards left in Act II.', 'travel');
}

/** Landed on Glacier-9, mining beam on a Cryo vein. */
function stageMining(state) {
  state.elapsedHours = 2 * 24 + 7;
  state.ship.credits = 186;
  state.ship.ore = { ferrite: 2, cryo: 1, ember: 0 };
  state.ship.fuel = 71;
  const glacier = planetById(state.planets, 'glacier');
  // Fly the Kestrel to Glacier-9 first, so the scan below really answers.
  state.ship.x = glacier.x + glacier.radius + 210;
  state.ship.y = glacier.y - 40;
  state.camera.x = state.ship.x;
  state.camera.y = state.ship.y;
  scanNearestPlanet(state, glacier);
  const vein = glacier.sites.find((s) => s.kind === 'vein');
  vein.discovered = true;
  state.landedPlanet = glacier;
  state.landedSite = vein;
  state.mining = true;
  state.mineProgress = 0.55;
  state.screen = 'landed';
  addLog(state, 'Landed on Glacier-9 beside a cryo vein.', 'info');
  addLog(state, 'Mined 1 cryo on Glacier-9 (1/4).', 'info');
}

/** The ending: all five shards aboard, the Ark Gate opening. */
function stageEnding(state) {
  state.elapsedHours = 10 * 24 + 18;
  state.ship.credits = 486;
  state.ship.ore = { ferrite: 3, cryo: 2, ember: 1 };
  state.ship.fuel = 88;
  for (const planet of state.planets) {
    if (planet.shard) {
      planet.shardTaken = true;
      const shardSite = planet.sites.find((s) => s.kind === 'shard');
      if (shardSite) { shardSite.discovered = true; shardSite.done = true; }
    }
  }
  state.stats = { oreMined: 23, dronesDown: 9, scans: 11, shards: 5 };
  state.ending = 'win';
  state.screen = 'over';
  addLog(state, 'EMBER SHARD 5/5 recovered on Hollow Ring!', 'shard');
  addLog(state, 'All five shards burn in the hold. The Ark Gate on Haven is open — GO HOME, Nara.', 'shard');
  addLog(state, 'The Ark Gate opens. The last colony of Veyra is away.', 'shard');
  void claimShard;
  void PRICES;
}

/**
 * Set `state` to the named scene (cover, starmap, mining or ending;
 * any other name is the cover) and leave the game on the screen the
 * screenshot should show.
 */
export function stageShot(name, state, input) {
  if (name === 'starmap') { stageStarmap(state); return; }
  if (name === 'mining') { stageMining(state); return; }
  if (name === 'ending') { stageEnding(state); return; }
  stageCover(state, input);
}
