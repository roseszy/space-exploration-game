// EMBERFALL: The Last Light of Veyra — boot, screens and the fixed-step
// game loop. One job: own the game state, run every system once per
// 1/60 s step, and hand the state to the renderer every frame.
import { VIEW, STEP, START_SEED, MAX_DAY, STAR_LIFETIME_HOURS, STORM, PRICES } from './config.js';
import { mulberry32, randomRange } from './random.js';
import { createInput } from './input.js';
import { createAudio } from './audio.js';
import { createShip, stepShip, damageShip, shipDestroyed } from './ship.js';
import { createPlanets, nearPlanet, nearestSite, planetById } from './planets.js';
import { scanNearestPlanet, stepScanPing } from './scanner.js';
import { stepCombat, fireBlaster, spawnExplosion } from './combat.js';
import { plotRoute, confirmTravel, stepWarp } from './starmap.js';
import { sellAllOre, buyFuel, buyRepair, buyUpgrade } from './economy.js';
import { claimShard, shardBlocker, checkEndings, tryEvacuate, checkNestCleared, wakeNest, shardsCollected } from './story.js';
import { addLog, clockText } from './log.js';
import { drawGame } from './render.js';
import { stageShot } from './shots.js';

/** Build a fresh game state. The seed fixes every random choice. */
export function createGame(seed) {
  const rng = mulberry32(seed);
  const planets = createPlanets();
  const haven = planetById(planets, 'haven');
  const ship = createShip(haven.x + haven.radius + 150, haven.y - 60);
  const state = {
    seed,
    rng,
    screen: 'title',
    time: 0,
    elapsedHours: 6,
    starLifetimeHours: STAR_LIFETIME_HOURS,
    ship,
    planets,
    camera: { x: ship.x, y: ship.y },
    drones: [],
    bullets: [],
    particles: [],
    rocks: [],
    log: [],
    route: null,
    scanPing: null,
    warp: null,
    nearPlanet: null,
    nearSite: null,
    landedPlanet: null,
    landedSite: null,
    tradePlanet: null,
    mining: false,
    mineProgress: 0,
    stormHold: 0,
    stormWind: { x: 0, y: 0 },
    stormTimer: 0,
    rescueTimer: 0,
    message: '',
    messageTimer: 0,
    ending: null,
    stats: { oreMined: 0, dronesDown: 0, scans: 0, shards: 0 },
    stars: [],
    nebula: [],
  };
  // Seeded sky: stars and nebula clouds never move between runs.
  const skyRng = mulberry32(seed * 7919 + 13);
  for (let i = 0; i < 220; i += 1) {
    state.stars.push({
      x: skyRng() * 1400, y: skyRng() * 840,
      size: skyRng() < 0.85 ? 1 : 2,
      par: 0.2 + skyRng() * 0.5,
      twinkle: 0.5 + skyRng() * 0.5,
      tw: 0.5 + skyRng() * 2,
      color: skyRng() < 0.7 ? '#ffffff' : skyRng() < 0.5 ? '#ffd27a' : '#9fc8ff',
    });
  }
  const cloudColors = ['rgba(90,40,140,0.20)', 'rgba(180,60,40,0.14)', 'rgba(40,90,160,0.16)', 'rgba(140,40,90,0.12)'];
  for (let i = 0; i < 9; i += 1) {
    state.nebula.push({
      x: skyRng() * 1600, y: skyRng() * 1000,
      r: 180 + skyRng() * 260,
      par: 0.1 + skyRng() * 0.2,
      color: cloudColors[i % cloudColors.length],
    });
  }
  addLog(state, 'Nara Voss, SS Kestrel: Veyra Prime dies in 12 days.', 'info');
  addLog(state, 'Find 5 Ember Shards. Open the Ark Gate on Haven.', 'info');
  addLog(state, 'First stop: scan Cinder — press M for the star map.', 'info');
  return state;
}

function showMessage(state, text, seconds) {
  state.message = text;
  state.messageTimer = seconds || 3;
}

/** Screen-space mouse position converted to world coordinates. */
export function screenToWorld(state, sx, sy) {
  return { x: sx - VIEW.width / 2 + state.camera.x, y: sy - VIEW.height / 2 + state.camera.y };
}

function updateCamera(state, dt) {
  const k = 1 - Math.exp(-4 * dt);
  state.camera.x += (state.ship.x - state.camera.x) * k;
  state.camera.y += (state.ship.y - state.camera.y) * k;
}

/** Asteroid rocks drift around Cinder's shard beacon while the ship is near. */
function updateRocks(state, dt) {
  const cinder = planetById(state.planets, 'cinder');
  const shard = cinder.sites.find((s) => s.kind === 'shard');
  const dist = Math.hypot(state.ship.x - shard.worldX, state.ship.y - shard.worldY);
  if (dist < 600 && state.rocks.length === 0 && !shard.done) {
    for (let i = 0; i < 14; i += 1) {
      const a = state.rng() * Math.PI * 2;
      const r = 90 + state.rng() * 260;
      state.rocks.push({
        x: shard.worldX + Math.cos(a) * r,
        y: shard.worldY + Math.sin(a) * r,
        vx: randomRange(state.rng, -24, 24),
        vy: randomRange(state.rng, -24, 24),
        r: 10 + state.rng() * 18,
      });
    }
  }
  if (dist > 900) state.rocks.length = 0;
  for (const rock of state.rocks) {
    rock.x += rock.vx * dt;
    rock.y += rock.vy * dt;
    rock.cool = Math.max(0, (rock.cool || 0) - dt);
    const d = Math.hypot(state.ship.x - rock.x, state.ship.y - rock.y);
    if (d < rock.r + 14 && rock.cool <= 0) {
      rock.cool = 0.6;
      damageShip(state.ship, 6);
      spawnExplosion(state, rock.x, rock.y, false);
      const push = Math.atan2(state.ship.y - rock.y, state.ship.x - rock.x);
      state.ship.vx += Math.cos(push) * 120;
      state.ship.vy += Math.sin(push) * 120;
      rock.vx = -rock.vx;
      rock.vy = -rock.vy;
      if (state.time - (state.lastScrapeAt || -99) > 2) {
        state.lastScrapeAt = state.time;
        addLog(state, 'Hull scraped an asteroid in the Cinder field.', 'combat');
      }
    }
  }
}

/** Dune's storm: gusts shove the ship while it holds at the shard beacon. */
function updateStorm(state, dt) {
  const dune = planetById(state.planets, 'dune');
  const shard = dune.sites.find((s) => s.kind === 'shard');
  const dist = Math.hypot(state.ship.x - shard.worldX, state.ship.y - shard.worldY);
  if (dist < 260 && !shard.done) {
    state.stormTimer -= dt;
    if (state.stormTimer <= 0) {
      state.stormTimer = STORM.changeEvery;
      const a = state.rng() * Math.PI * 2;
      state.stormWind = { x: Math.cos(a) * STORM.push, y: Math.sin(a) * STORM.push };
    }
    state.ship.vx += state.stormWind.x * dt;
    state.ship.vy += state.stormWind.y * dt;
    if (dist < 110) {
      state.stormHold += dt;
    } else {
      state.stormHold = Math.max(0, state.stormHold - dt * 0.2);
    }
  } else {
    state.stormHold = 0;
  }
}

/** Out of fuel, adrift: a rescue tug tows the Kestrel home for a day. */
function updateRescue(state, dt) {
  if (state.ship.fuel > 0) {
    state.rescueTimer = 0;
    return;
  }
  const speed = Math.hypot(state.ship.vx, state.ship.vy);
  if (speed > 25 || state.nearPlanet) {
    state.rescueTimer = 0;
    return;
  }
  state.rescueTimer += dt;
  if (state.rescueTimer > 4) {
    state.rescueTimer = 0;
    const haven = planetById(state.planets, 'haven');
    state.ship.x = haven.x + haven.radius + 190;
    state.ship.y = haven.y;
    state.ship.vx = 0;
    state.ship.vy = 0;
    state.ship.fuel = 30;
    state.ship.credits = Math.max(0, state.ship.credits - 20);
    state.elapsedHours += 24;
    addLog(state, 'OUT OF FUEL — rescue tug towed the Kestrel to Haven. Lost a day, 20 CR.', 'combat');
  }
}

function interactWithSite(state) {
  const site = state.nearSite;
  const planet = state.nearPlanet;
  if (!site || !planet) return;
  if (site.kind === 'vein') {
    state.landedPlanet = planet;
    state.landedSite = site;
    state.mineProgress = 0;
    state.screen = 'landed';
    state.elapsedHours += 0.5;
    addLog(state, `Landed on ${planet.name} beside a ${site.ore} vein.`, 'info');
    return;
  }
  if (site.kind === 'shard') {
    const result = claimShard(state, planet, site);
    if (result === 'taken') {
      state.audio.play('shard');
      spawnExplosion(state, site.worldX, site.worldY, true);
    } else if (result === 'blocked') {
      showMessage(state, shardBlocker(state, planet), 3.5);
      state.audio.play('error');
    }
    return;
  }
  if (site.kind === 'anomaly') {
    site.done = true;
    state.ship.credits += PRICES.anomalyReward;
    state.elapsedHours += 0.5;
    state.audio.play('pickup');
    addLog(state, `Anomaly on ${planet.name}: old survey beacon, +${PRICES.anomalyReward} CR salvage.`, 'scan');
  }
}

function scanHere(state) {
  const planet = state.nearPlanet;
  if (!planet) {
    showMessage(state, 'No planet in range — fly closer, then scan.', 2.5);
    return;
  }
  state.audio.play('scan');
  scanNearestPlanet(state, planet);
}

function openTrade(state) {
  const planet = state.nearPlanet;
  if (!planet || !planet.hasStation) {
    showMessage(state, 'No station in range — trade at Haven or Hollow Ring.', 2.5);
    return;
  }
  state.tradePlanet = planet;
  state.screen = 'trade';
}

function stepPlay(state, input, dt) {
  stepShip(state.ship, input, dt);
  state.audio.setThrust(state.ship.thrusting);
  stepCombat(state, dt);
  stepScanPing(state, dt);
  stepWarp(state, dt);
  updateCamera(state, dt);
  updateRocks(state, dt);
  updateStorm(state, dt);

  state.nearPlanet = nearPlanet(state);
  state.nearSite = state.nearPlanet ? (nearestSite(state, state.nearPlanet, 110) || {}).site || null : null;
  // A pirate nest wakes its drones when the Kestrel closes in — the
  // pirates come to the ship, not the other way round.
  if (state.nearPlanet) {
    for (const site of state.nearPlanet.sites) {
      if (site.kind === 'nest' && !site.done && !site.woken) {
        const d = Math.hypot(state.ship.x - site.worldX, state.ship.y - site.worldY);
        if (d < 260) wakeNest(state, state.nearPlanet, site);
      }
    }
    checkNestCleared(state, state.nearPlanet);
  }

  // Mouse: click to shoot toward the cursor.
  if (input.mouse.clicked) {
    const w = screenToWorld(state, input.mouse.clickedX, input.mouse.clickedY);
    if (fireBlaster(state, w.x, w.y)) state.audio.play('shot');
  }

  if (input.wasPressed('map')) { state.screen = 'map'; state.route = null; return; }
  if (input.wasPressed('scan')) scanHere(state);
  if (input.wasPressed('interact')) interactWithSite(state);
  if (input.wasPressed('trade')) openTrade(state);
  if (input.wasPressed('gate') && state.nearPlanet && state.nearPlanet.id === 'haven') {
    if (tryEvacuate(state, state.nearPlanet)) state.audio.play('shard');
    else showMessage(state, 'The Ark Gate needs all 5 Ember Shards first.', 3);
  }
  if (input.wasPressed('pause')) { state.screen = 'paused'; state.audio.setThrust(false); return; }

  updateRescue(state, dt);
  if (shipDestroyed(state.ship) || state.elapsedHours >= STAR_LIFETIME_HOURS) {
    state.audio.setThrust(false);
    checkEndings(state);
  }
  if (state.messageTimer > 0) {
    state.messageTimer -= dt;
    if (state.messageTimer <= 0) state.message = '';
  }
}

function stepLanded(state, input, dt) {
  const site = state.landedSite;
  state.mining = false;
  if (site && site.kind === 'vein' && !site.done && input.isDown('mine')) {
    state.mining = true;
    state.mineProgress += dt / 4;
    if (state.mineProgress >= 1) {
      state.mineProgress = 0;
      site.mined += 1;
      state.ship.ore[site.ore] += 1;
      state.stats.oreMined += 1;
      state.elapsedHours += 0.5;
      state.audio.play('pickup');
      addLog(state, `Mined 1 ${site.ore} on ${state.landedPlanet.name} (${site.mined}/${site.amount}).`, 'info');
      if (site.mined >= site.amount) {
        site.done = true;
        addLog(state, `Vein on ${state.landedPlanet.name} is tapped out.`, 'info');
      }
    }
  }
  if (input.wasPressed('launch')) {
    const planet = state.landedPlanet;
    state.ship.x = planet.x + Math.cos(-0.6) * (planet.radius + 150);
    state.ship.y = planet.y + Math.sin(-0.6) * (planet.radius + 150);
    state.ship.vx = 0;
    state.ship.vy = 0;
    state.landedPlanet = null;
    state.landedSite = null;
    state.screen = 'play';
    state.audio.play('land');
  }
}

function stepMap(state, input, dt) {
  void dt;
  if (input.wasPressed('escape') || input.wasPressed('map')) { state.screen = 'play'; state.route = null; return; }
  if (input.mouse.clicked) {
    const scale = 0.115;
    const wx = (input.mouse.clickedX - 640) / scale;
    const wy = (input.mouse.clickedY - 400) / scale;
    let best = null;
    let bestDist = Infinity;
    for (const planet of state.planets) {
      const d = Math.hypot(wx - planet.x, wy - planet.y);
      if (d < planet.radius + 60 && d < bestDist) { best = planet; bestDist = d; }
    }
    if (best) {
      plotRoute(state, best);
      state.audio.play('scan');
    }
  }
  if (input.wasPressed('confirm') && state.route) {
    if (confirmTravel(state)) state.audio.play('travel');
    else showMessage(state, 'Not enough fuel for that route.', 3);
  }
}

function stepTrade(state, input) {
  const keys = ['1', '2', '3', '4', '5', '6', '7'];
  for (const key of keys) {
    if (!input.wasPressed(key)) continue;
    if (key === '1') {
      const earned = sellAllOre(state);
      if (earned > 0) { state.audio.play('coin'); addLog(state, `Sold ore for ${earned} CR at ${state.tradePlanet.name}.`, 'info'); }
      else showMessage(state, 'Hold is empty — nothing to sell.', 2.5);
    }
    if (key === '2') {
      const spent = buyFuel(state);
      if (spent > 0) { state.audio.play('coin'); addLog(state, `Refuelled at ${state.tradePlanet.name} for ${spent} CR.`, 'info'); }
      else if (spent === -1) showMessage(state, 'Not enough credits to refuel.', 2.5);
      else showMessage(state, 'Tank is already full.', 2.5);
    }
    if (key === '3') {
      const spent = buyRepair(state);
      if (spent > 0) { state.audio.play('coin'); addLog(state, `Hull repaired at ${state.tradePlanet.name} for ${spent} CR.`, 'info'); }
      else if (spent === -1) showMessage(state, 'Not enough credits for repairs.', 2.5);
      else showMessage(state, 'Hull is already at full.', 2.5);
    }
    const idx = Number(key) - 4;
    if (idx >= 0 && idx < 4) {
      const ids = ['engine', 'tank', 'scanner', 'shield'];
      const bought = buyUpgrade(state, ids[idx]);
      if (bought) { state.audio.play('coin'); addLog(state, `Installed ${bought.name} — ${bought.cost} CR.`, 'info'); }
      else showMessage(state, 'Cannot buy that upgrade.', 2.5);
    }
  }
  if (input.wasPressed('escape') || input.wasPressed('trade')) state.screen = 'play';
}

/** One fixed step of the whole game. */
export function stepGame(state, input, dt) {
  state.time += dt;
  if (state.screen === 'title') {
    if (input.wasPressed('confirm') || input.mouse.clicked) {
      state.screen = 'play';
      state.audio.play('travel');
    }
    return;
  }
  if (state.screen === 'over') {
    if (input.wasPressed('restart')) {
      const fresh = createGame(state.seed);
      fresh.audio = state.audio;
      Object.keys(fresh).forEach((k) => { state[k] = fresh[k]; });
      state.screen = 'play';
    }
    return;
  }
  if (state.screen === 'paused') {
    if (input.wasPressed('pause')) state.screen = 'play';
    return;
  }
  if (state.screen === 'map') { stepMap(state, input, dt); return; }
  if (state.screen === 'trade') { stepTrade(state, input); return; }
  if (state.screen === 'landed') { stepLanded(state, input, dt); return; }
  stepPlay(state, input, dt);
}

/** Boot the page: normal play, or a deterministic staged screenshot. */
export function bootGame(canvas) {
  const params = new URLSearchParams(window.location.search);
  const seed = Number(params.get('seed') || START_SEED) || START_SEED;
  const shot = params.get('shot');
  const state = createGame(seed);
  state.audio = createAudio();
  const input = createInput(canvas);
  const ctx = canvas.getContext('2d');

  if (shot) {
    stageShot(shot, state, input);
    // Paint twice so the frame settles, then signal the screenshot taker.
    drawGame(ctx, state);
    requestAnimationFrame(() => {
      drawGame(ctx, state);
      window.__shotReady = true;
    });
    window.__game = { state, input };
    return { state, input };
  }

  let last = performance.now();
  let acc = 0;
  function frame(now) {
    const elapsed = Math.min(0.25, (now - last) / 1000);
    last = now;
    acc += elapsed;
    while (acc >= STEP) {
      stepGame(state, input, STEP);
      input.endStep();
      acc -= STEP;
    }
    drawGame(ctx, state);
    requestAnimationFrame(frame);
  }
  requestAnimationFrame(frame);
  // A handle for automated playtests: the live state and input, nothing more.
  window.__game = { state, input };
  return { state, input };
}

// The page's own boot: the canvas fills the window, the game is 1280x720.
if (typeof window !== 'undefined' && typeof document !== 'undefined') {
  const canvas = document.getElementById('game');
  if (canvas) bootGame(canvas);
}
