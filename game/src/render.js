// Canvas drawing for EMBERFALL. One job: everything the player sees —
// the nebula, the dying star, the six worlds, the Kestrel, the HUD and
// the log — drawn from the live game state, never from an image file.
import { VIEW } from './config.js';
import { clockText, starCountdownText } from './log.js';
import { shardsCollected, currentAct, arkGateOpen } from './story.js';
import { planetScreenPos } from './starmap.js';
import { tradeSummary } from './economy.js';

const FONT = '14px "Segoe UI", system-ui, sans-serif';
const FONT_BIG = 'bold 28px "Segoe UI", system-ui, sans-serif';
const FONT_TITLE = 'bold 64px "Segoe UI", system-ui, sans-serif';
const FONT_HUD = 'bold 15px "Segoe UI", system-ui, sans-serif';

function bar(ctx, x, y, w, h, frac, fill, bg) {
  ctx.fillStyle = bg || 'rgba(0,0,0,0.55)';
  ctx.fillRect(x, y, w, h);
  ctx.fillStyle = fill;
  ctx.fillRect(x, y, w * Math.max(0, Math.min(1, frac)), h);
  ctx.strokeStyle = 'rgba(255,255,255,0.35)';
  ctx.strokeRect(x + 0.5, y + 0.5, w, h);
}

function text(ctx, str, x, y, opts) {
  const o = opts || {};
  ctx.font = o.font || FONT;
  ctx.fillStyle = o.color || '#e8eef4';
  ctx.textAlign = o.align || 'left';
  ctx.textBaseline = o.baseline || 'alphabetic';
  ctx.fillText(str, x, y);
}

function drawNebula(ctx, state) {
  const g = ctx.createLinearGradient(0, 0, 0, VIEW.height);
  g.addColorStop(0, '#0a0618');
  g.addColorStop(0.55, '#120a24');
  g.addColorStop(1, '#1a0b12');
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, VIEW.width, VIEW.height);
  // Slow nebula clouds, fixed by the seed so every run paints the same sky.
  for (const cloud of state.nebula) {
    const sx = ((cloud.x - state.camera.x * cloud.par) % 1600 + 1600) % 1600 - 160;
    const sy = ((cloud.y - state.camera.y * cloud.par) % 1000 + 1000) % 1000 - 140;
    const rg = ctx.createRadialGradient(sx, sy, 0, sx, sy, cloud.r);
    rg.addColorStop(0, cloud.color);
    rg.addColorStop(1, 'rgba(0,0,0,0)');
    ctx.fillStyle = rg;
    ctx.fillRect(sx - cloud.r, sy - cloud.r, cloud.r * 2, cloud.r * 2);
  }
  // Parallax starfield, also seeded.
  for (const star of state.stars) {
    const sx = ((star.x - state.camera.x * star.par) % 1400 + 1400) % 1400 - 60;
    const sy = ((star.y - state.camera.y * star.par) % 840 + 840) % 840 - 60;
    ctx.globalAlpha = star.twinkle * (0.6 + 0.4 * Math.sin(state.time * star.tw + star.x));
    ctx.fillStyle = star.color;
    ctx.fillRect(sx, sy, star.size, star.size);
  }
  ctx.globalAlpha = 1;
}

function worldToScreen(state, x, y) {
  return { x: x - state.camera.x + VIEW.width / 2, y: y - state.camera.y + VIEW.height / 2 };
}

function drawStar(ctx, state) {
  const p = worldToScreen(state, 0, 0);
  const pulse = 1 + 0.03 * Math.sin(state.time * 0.8);
  const r = 150 * pulse;
  const g = ctx.createRadialGradient(p.x, p.y, r * 0.2, p.x, p.y, r * 2.4);
  g.addColorStop(0, 'rgba(255,120,40,0.85)');
  g.addColorStop(0.35, 'rgba(220,60,20,0.35)');
  g.addColorStop(1, 'rgba(120,10,10,0)');
  ctx.fillStyle = g;
  ctx.beginPath();
  ctx.arc(p.x, p.y, r * 2.4, 0, Math.PI * 2);
  ctx.fill();
  const body = ctx.createRadialGradient(p.x - r * 0.3, p.y - r * 0.3, r * 0.1, p.x, p.y, r);
  body.addColorStop(0, '#ffd27a');
  body.addColorStop(0.5, '#ff7a2a');
  body.addColorStop(1, '#a01808');
  ctx.fillStyle = body;
  ctx.beginPath();
  ctx.arc(p.x, p.y, r, 0, Math.PI * 2);
  ctx.fill();
  text(ctx, 'VEYRA PRIME — DYING STAR', p.x, p.y - r - 14, { align: 'center', color: '#ffb347', font: 'bold 12px "Segoe UI", system-ui, sans-serif' });
}

function drawPlanet(ctx, state, planet) {
  const p = worldToScreen(state, planet.x, planet.y);
  const r = planet.radius;
  if (p.x < -r * 2 || p.x > VIEW.width + r * 2 || p.y < -r * 2 || p.y > VIEW.height + r * 2) return;
  const g = ctx.createRadialGradient(p.x - r * 0.35, p.y - r * 0.35, r * 0.1, p.x, p.y, r);
  g.addColorStop(0, planet.palette[3]);
  g.addColorStop(0.45, planet.palette[1]);
  g.addColorStop(0.8, planet.palette[0]);
  g.addColorStop(1, planet.palette[2]);
  ctx.fillStyle = g;
  ctx.beginPath();
  ctx.arc(p.x, p.y, r, 0, Math.PI * 2);
  ctx.fill();
  // Surface bands and craters, seeded per planet so they never move.
  ctx.save();
  ctx.beginPath();
  ctx.arc(p.x, p.y, r, 0, Math.PI * 2);
  ctx.clip();
  ctx.strokeStyle = planet.palette[2];
  ctx.globalAlpha = 0.5;
  ctx.lineWidth = 3;
  for (let i = 0; i < 3; i += 1) {
    ctx.beginPath();
    ctx.arc(p.x, p.y + (i - 1) * r * 0.55, r * (0.7 + i * 0.12), 0.3, Math.PI - 0.3);
    ctx.stroke();
  }
  ctx.globalAlpha = 1;
  ctx.restore();
  if (planet.kind === 'gas') {
    ctx.strokeStyle = 'rgba(232,213,168,0.7)';
    ctx.lineWidth = 5;
    ctx.beginPath();
    ctx.ellipse(p.x, p.y, r * 1.7, r * 0.28, -0.25, 0, Math.PI * 2);
    ctx.stroke();
  }
  if (planet.kind === 'station') {
    ctx.strokeStyle = '#d1d5db';
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.arc(p.x, p.y, r + 14, 0, Math.PI * 2);
    ctx.stroke();
    ctx.fillStyle = '#9ca3af';
    ctx.fillRect(p.x - 4, p.y - r - 22, 8, 10);
  }
  ctx.strokeStyle = 'rgba(255,255,255,0.25)';
  ctx.lineWidth = 1;
  ctx.beginPath();
  ctx.arc(p.x, p.y, r, 0, Math.PI * 2);
  ctx.stroke();
  const label = planet.shardTaken ? `${planet.name} ✓ SHARD` : planet.name;
  text(ctx, label.toUpperCase(), p.x, p.y + r + 18, { align: 'center', color: '#ffffff', font: 'bold 13px "Segoe UI", system-ui, sans-serif' });
  if (planet.shard && !planet.shardTaken) {
    text(ctx, '◆ EMBER SHARD', p.x, p.y + r + 34, { align: 'center', color: '#ffb347', font: '12px "Segoe UI", system-ui, sans-serif' });
  }
  // Discovered sites: small markers the scanner revealed.
  for (const site of planet.sites) {
    if (!site.discovered || site.done) continue;
    const sp = worldToScreen(state, site.worldX, site.worldY);
    ctx.save();
    ctx.translate(sp.x, sp.y);
    if (site.kind === 'vein') {
      ctx.fillStyle = site.ore === 'ember' ? '#ff7a2a' : site.ore === 'cryo' ? '#7fc7e8' : '#a8d94e';
      ctx.beginPath();
      ctx.moveTo(0, -9); ctx.lineTo(7, 5); ctx.lineTo(-7, 5); ctx.closePath();
      ctx.fill();
    } else if (site.kind === 'shard') {
      ctx.fillStyle = '#ffb347';
      ctx.beginPath();
      ctx.arc(0, 0, 9, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#1a0b12';
      ctx.font = 'bold 11px "Segoe UI", sans-serif';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText('◆', 0, 1);
    } else if (site.kind === 'anomaly') {
      ctx.strokeStyle = '#c084fc';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.arc(0, 0, 8, 0, Math.PI * 2);
      ctx.stroke();
      ctx.fillStyle = '#c084fc';
      ctx.fillText('?', 0, 0);
    } else if (site.kind === 'nest') {
      ctx.fillStyle = '#ef4444';
      ctx.beginPath();
      ctx.arc(0, 0, 8, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#fff';
      ctx.font = 'bold 10px "Segoe UI", sans-serif';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText('!', 0, 0);
    }
    ctx.restore();
  }
}

function drawShip(ctx, state) {
  const ship = state.ship;
  const p = worldToScreen(state, ship.x, ship.y);
  ctx.save();
  ctx.translate(p.x, p.y);
  ctx.rotate(ship.angle);
  if (ship.thrusting) {
    const flame = 14 + 8 * Math.sin(state.time * 30);
    const fg = ctx.createLinearGradient(-12, 0, -12 - flame, 0);
    fg.addColorStop(0, 'rgba(255,200,80,0.95)');
    fg.addColorStop(1, 'rgba(255,90,20,0)');
    ctx.fillStyle = fg;
    ctx.beginPath();
    ctx.moveTo(-12, -5);
    ctx.lineTo(-12 - flame, 0);
    ctx.lineTo(-12, 5);
    ctx.closePath();
    ctx.fill();
  }
  // SS Kestrel: swept-wing silhouette, amber engine glow.
  ctx.fillStyle = '#dfe7ee';
  ctx.beginPath();
  ctx.moveTo(20, 0);
  ctx.lineTo(-10, -14);
  ctx.lineTo(-6, -4);
  ctx.lineTo(-14, -4);
  ctx.lineTo(-14, 4);
  ctx.lineTo(-6, 4);
  ctx.lineTo(-10, 14);
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle = '#ffb347';
  ctx.beginPath();
  ctx.arc(6, 0, 3.5, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = 'rgba(255,179,71,0.5)';
  ctx.lineWidth = 1.5;
  ctx.beginPath();
  ctx.arc(0, 0, 18, 0, Math.PI * 2);
  ctx.stroke();
  ctx.restore();
  if (ship.shield < ship.maxShield) {
    ctx.strokeStyle = `rgba(120,200,255,${0.25 + 0.35 * (ship.shield / ship.maxShield)})`;
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.arc(p.x, p.y, 24, 0, Math.PI * 2);
    ctx.stroke();
  }
}

function drawCombat(ctx, state) {
  for (const rock of state.rocks) {
    const p = worldToScreen(state, rock.x, rock.y);
    ctx.fillStyle = '#8a7a68';
    ctx.beginPath();
    ctx.arc(p.x, p.y, rock.r, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = '#5d5245';
    ctx.lineWidth = 2;
    ctx.stroke();
  }
  for (const drone of state.drones) {
    const p = worldToScreen(state, drone.x, drone.y);
    ctx.save();
    ctx.translate(p.x, p.y);
    ctx.rotate(Math.atan2(state.ship.y - drone.y, state.ship.x - drone.x));
    ctx.fillStyle = '#1f2937';
    ctx.beginPath();
    ctx.moveTo(12, 0); ctx.lineTo(-8, -9); ctx.lineTo(-4, 0); ctx.lineTo(-8, 9);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = '#ef4444';
    ctx.beginPath();
    ctx.arc(4, 0, 3, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
    bar(ctx, p.x - 12, p.y - 20, 24, 4, drone.hull / 40, '#ef4444');
  }
  for (const b of state.bullets) {
    const p = worldToScreen(state, b.x, b.y);
    ctx.fillStyle = b.friendly ? '#ffd27a' : '#ff5a5a';
    ctx.beginPath();
    ctx.arc(p.x, p.y, b.friendly ? 4 : 3.5, 0, Math.PI * 2);
    ctx.fill();
  }
  for (const part of state.particles) {
    const p = worldToScreen(state, part.x, part.y);
    ctx.globalAlpha = Math.max(0, part.life / part.maxLife);
    ctx.fillStyle = part.color;
    ctx.beginPath();
    ctx.arc(p.x, p.y, part.size, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.globalAlpha = 1;
  if (state.scanPing) {
    const p = worldToScreen(state, state.scanPing.x, state.scanPing.y);
    ctx.strokeStyle = `rgba(127,199,232,${Math.max(0, state.scanPing.life)})`;
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.arc(p.x, p.y, state.scanPing.r, 0, Math.PI * 2);
    ctx.stroke();
  }
  if (state.warp) {
    ctx.fillStyle = `rgba(180,220,255,${0.25 * (1 - state.warp.t / state.warp.dur)})`;
    ctx.fillRect(0, 0, VIEW.width, VIEW.height);
  }
}

function drawHUD(ctx, state) {
  const ship = state.ship;
  ctx.fillStyle = 'rgba(6,10,18,0.78)';
  ctx.fillRect(0, 0, VIEW.width, 46);
  ctx.fillStyle = '#ffb347';
  ctx.font = 'bold 17px "Segoe UI", system-ui, sans-serif';
  ctx.textAlign = 'left';
  ctx.textBaseline = 'middle';
  ctx.fillText('EMBERFALL', 14, 24);
  let x = 150;
  text(ctx, 'FUEL', x, 24, { font: FONT_HUD, color: '#9fb3c8' });
  bar(ctx, x + 48, 14, 110, 16, ship.fuel / ship.maxFuel, ship.fuel < 20 ? '#ef4444' : '#f59e0b');
  text(ctx, `${Math.floor(ship.fuel)}/${ship.maxFuel}`, x + 164, 24, { font: FONT, color: '#e8eef4' });
  x = 386;
  text(ctx, `◈ ${ship.credits} CR`, x, 24, { font: FONT_HUD, color: '#ffd27a' });
  x = 500;
  text(ctx, `ORE  F:${ship.ore.ferrite}  C:${ship.ore.cryo}  E:${ship.ore.ember}`, x, 24, { font: FONT_HUD, color: '#a8d94e' });
  x = 688;
  text(ctx, clockText(state), x, 24, { font: FONT_HUD, color: '#e8eef4' });
  x = 808;
  const left = starCountdownText(state);
  text(ctx, `★ DIES IN ${left}`, x, 24, { font: FONT_HUD, color: left.startsWith('0d') ? '#ef4444' : '#ff8a5a' });
  x = 988;
  text(ctx, `◆ SHARDS ${shardsCollected(state)}/5`, x, 24, { font: FONT_HUD, color: '#ffb347' });
  text(ctx, `HULL ${Math.floor(ship.hull)}  SHIELD ${Math.floor(ship.shield)}`, 1266, 24, { font: '13px "Segoe UI", sans-serif', color: '#9fb3c8', align: 'right' });
  // Discovery log, always visible on the right.
  const logX = 1000;
  const logY = 56;
  ctx.fillStyle = 'rgba(6,10,18,0.66)';
  ctx.fillRect(logX, logY, 266, 236);
  ctx.strokeStyle = 'rgba(255,255,255,0.18)';
  ctx.strokeRect(logX + 0.5, logY + 0.5, 266, 236);
  text(ctx, 'DISCOVERY LOG', logX + 10, logY + 18, { font: 'bold 12px "Segoe UI", sans-serif', color: '#ffb347' });
  const entries = state.log.slice(-9);
  entries.forEach((entry, i) => {
    const color = entry.kind === 'shard' ? '#ffb347' : entry.kind === 'combat' ? '#ff8a8a' : entry.kind === 'scan' ? '#7fc7e8' : '#c8d4de';
    text(ctx, entry.time, logX + 10, logY + 38 + i * 24, { font: '11px "Segoe UI", sans-serif', color: '#7d8ea0' });
    const line = entry.text.length > 34 ? `${entry.text.slice(0, 34)}…` : entry.text;
    text(ctx, line, logX + 10, logY + 52 + i * 24, { font: '12px "Segoe UI", sans-serif', color });
  });
}

function drawHints(ctx, state) {
  const hints = [];
  if (state.screen === 'play') {
    hints.push('WASD thrust · CLICK shoot · M star map · E scan');
    const near = state.nearPlanet;
    if (near) {
      if (near.hasStation) hints.push(`Near ${near.name} — T trade · refuel · repair`);
      const site = state.nearSite;
      if (site) {
        if (site.kind === 'vein') hints.push(`F — land and mine the ${site.ore} vein`);
        if (site.kind === 'shard') hints.push('F — take the Ember Shard');
        if (site.kind === 'anomaly') hints.push('F — investigate the anomaly');
        if (site.kind === 'nest') hints.push('Pirate nest — destroy its drones!');
      }
      if (!site) hints.push(`Near ${near.name} — E to scan for sites`);
    }
    if (arkGateOpen(state) && state.nearPlanet && state.nearPlanet.id === 'haven') {
      hints.push('THE ARK GATE IS OPEN — press G to evacuate!');
    }
    if (state.ship.fuel < 20) hints.push('FUEL LOW — reach Haven or Hollow Ring!');
  }
  if (state.message) hints.push(state.message);
  ctx.fillStyle = 'rgba(6,10,18,0.7)';
  const w = 720;
  ctx.fillRect((VIEW.width - w) / 2, VIEW.height - 34, w, 26);
  text(ctx, hints.join('   ·   '), VIEW.width / 2, VIEW.height - 16, { align: 'center', color: '#e8eef4', font: '13px "Segoe UI", sans-serif' });
}

function drawMap(ctx, state) {
  ctx.fillStyle = 'rgba(4,6,12,0.92)';
  ctx.fillRect(0, 0, VIEW.width, VIEW.height);
  text(ctx, 'STAR MAP — VEYRA SYSTEM', 40, 44, { font: FONT_BIG, color: '#ffb347' });
  text(ctx, 'Click a planet to plot a route. Fuel and time are shown before you commit.', 40, 70, { color: '#9fb3c8' });
  const scale = 0.115;
  const cx = 640;
  const cy = 400;
  const starR = 150 * scale;
  const g = ctx.createRadialGradient(cx, cy, 0, cx, cy, 90);
  g.addColorStop(0, '#ffd27a');
  g.addColorStop(0.5, '#ff7a2a');
  g.addColorStop(1, 'rgba(160,24,8,0)');
  ctx.fillStyle = g;
  ctx.beginPath();
  ctx.arc(cx, cy, 90, 0, Math.PI * 2);
  ctx.fill();
  text(ctx, 'VEYRA PRIME', cx, cy - 100, { align: 'center', color: '#ffb347', font: 'bold 12px "Segoe UI", sans-serif' });
  // Orbit rings.
  ctx.strokeStyle = 'rgba(255,255,255,0.12)';
  for (const planet of state.planets) {
    ctx.beginPath();
    ctx.arc(cx, cy, planet.orbitR * scale, 0, Math.PI * 2);
    ctx.stroke();
  }
  // Route line.
  if (state.route) {
    const from = planetScreenPos(state.ship, { x: 0, y: 0 }, 1);
    const shipPos = { x: cx + state.ship.x * scale, y: cy + state.ship.y * scale };
    const target = { x: cx + state.route.target.x * scale, y: cy + state.route.target.y * scale };
    ctx.strokeStyle = '#ffb347';
    ctx.lineWidth = 2;
    ctx.setLineDash([8, 6]);
    ctx.beginPath();
    ctx.moveTo(shipPos.x, shipPos.y);
    ctx.lineTo(target.x, target.y);
    ctx.stroke();
    ctx.setLineDash([]);
    void from;
  }
  for (const planet of state.planets) {
    const px = cx + planet.x * scale;
    const py = cy + planet.y * scale;
    const r = Math.max(7, planet.radius * scale * 1.6);
    ctx.fillStyle = planet.palette[1];
    ctx.beginPath();
    ctx.arc(px, py, r, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = state.route && state.route.target.id === planet.id ? '#ffb347' : 'rgba(255,255,255,0.4)';
    ctx.lineWidth = state.route && state.route.target.id === planet.id ? 3 : 1;
    ctx.stroke();
    text(ctx, planet.name.toUpperCase(), px, py + r + 14, { align: 'center', color: '#fff', font: 'bold 12px "Segoe UI", sans-serif' });
    if (planet.shard && !planet.shardTaken) text(ctx, '◆ shard', px, py + r + 28, { align: 'center', color: '#ffb347', font: '11px "Segoe UI", sans-serif' });
    if (planet.id === 'haven') text(ctx, 'ARK GATE', px, py + r + 28, { align: 'center', color: arkGateOpen(state) ? '#4ade80' : '#7d8ea0', font: 'bold 11px "Segoe UI", sans-serif' });
  }
  // The Kestrel's own dot.
  const sx = cx + state.ship.x * scale;
  const sy = cy + state.ship.y * scale;
  ctx.fillStyle = '#fff';
  ctx.beginPath();
  ctx.arc(sx, sy, 5, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = '#ffb347';
  ctx.beginPath();
  ctx.arc(sx, sy, 9, 0, Math.PI * 2);
  ctx.stroke();
  text(ctx, 'SS KESTREL', sx + 12, sy - 8, { color: '#ffb347', font: 'bold 11px "Segoe UI", sans-serif' });
  // Route cost panel.
  if (state.route) {
    const t = state.route.target;
    const c = state.route.cost;
    ctx.fillStyle = 'rgba(6,10,18,0.85)';
    ctx.fillRect(40, 560, 420, 110);
    ctx.strokeStyle = '#ffb347';
    ctx.strokeRect(40.5, 560.5, 420, 110);
    text(ctx, `ROUTE → ${t.name.toUpperCase()}`, 56, 588, { font: FONT_HUD, color: '#ffb347' });
    text(ctx, t.blurb, 56, 610, { color: '#c8d4de' });
    const afford = state.ship.fuel >= c.fuel;
    text(ctx, `Fuel ${c.fuel} (have ${Math.floor(state.ship.fuel)}) · Time ${c.hours}h · ${t.shard && !t.shardTaken ? 'Ember Shard here' : 'No shard'}`, 56, 634, { color: afford ? '#a8d94e' : '#ef4444' });
    text(ctx, afford ? 'ENTER — jump    ·    ESC — close map' : 'NOT ENOUGH FUEL — refuel first', 56, 656, { color: afford ? '#e8eef4' : '#ef4444', font: 'bold 13px "Segoe UI", sans-serif' });
  } else {
    text(ctx, 'Click a planet to see its route cost.   ESC — close map', 40, 620, { color: '#9fb3c8' });
  }
  text(ctx, `Fuel ${Math.floor(state.ship.fuel)}/${state.ship.maxFuel}   ·   ${clockText(state)}   ·   Star dies in ${starCountdownText(state)}`, 40, 690, { color: '#e8eef4' });
}

function drawTrade(ctx, state) {
  ctx.fillStyle = 'rgba(4,6,12,0.88)';
  ctx.fillRect(0, 0, VIEW.width, VIEW.height);
  const s = tradeSummary(state);
  const station = state.tradePlanet ? state.tradePlanet.name : 'Station';
  text(ctx, `${station.toUpperCase()} — TRADE & SUPPLY`, 320, 90, { font: FONT_BIG, color: '#ffb347' });
  text(ctx, `Credits: ${s.credits} CR`, 320, 122, { font: FONT_HUD, color: '#ffd27a' });
  const rows = [
    `1 — Sell all ore (${s.ore.ferrite + s.ore.cryo + s.ore.ember} units) for ${s.oreValue} CR`,
    `2 — Refuel to full: ${s.fuelCost} CR (fuel ${s.fuel}/${s.maxFuel})`,
    `3 — Repair hull to full: ${s.repairCost} CR (hull ${s.hull}/${s.maxHull})`,
  ];
  s.upgrades.forEach((u, i) => {
    rows.push(`${4 + i} — ${u.name}: ${u.cost} CR — ${u.owned ? 'OWNED' : u.desc}`);
  });
  rows.forEach((row, i) => {
    text(ctx, row, 320, 170 + i * 34, { font: '16px "Segoe UI", sans-serif', color: '#e8eef4' });
  });
  text(ctx, 'Press the number key to buy.  ESC — back to space', 320, 170 + rows.length * 34 + 16, { color: '#9fb3c8' });
}

function drawLanded(ctx, state) {
  const planet = state.landedPlanet;
  const g = ctx.createLinearGradient(0, 0, 0, VIEW.height);
  g.addColorStop(0, planet.palette[2]);
  g.addColorStop(0.6, planet.palette[0]);
  g.addColorStop(1, planet.palette[1]);
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, VIEW.width, VIEW.height);
  // The dying star hangs low over the horizon.
  const sg = ctx.createRadialGradient(1080, 120, 0, 1080, 120, 130);
  sg.addColorStop(0, 'rgba(255,150,60,0.9)');
  sg.addColorStop(1, 'rgba(255,80,20,0)');
  ctx.fillStyle = sg;
  ctx.beginPath();
  ctx.arc(1080, 120, 130, 0, Math.PI * 2);
  ctx.fill();
  // Ground.
  ctx.fillStyle = planet.palette[2];
  ctx.fillRect(0, 520, VIEW.width, 200);
  ctx.fillStyle = planet.palette[0];
  ctx.fillRect(0, 520, VIEW.width, 10);
  // The landed Kestrel.
  ctx.save();
  ctx.translate(300, 500);
  ctx.fillStyle = '#dfe7ee';
  ctx.beginPath();
  ctx.moveTo(60, -6); ctx.lineTo(-40, -26); ctx.lineTo(-30, -6); ctx.lineTo(-46, -6); ctx.lineTo(-46, 6); ctx.lineTo(-30, 6); ctx.lineTo(-40, 26); ctx.lineTo(60, 6);
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle = '#ffb347';
  ctx.beginPath();
  ctx.arc(30, 0, 8, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = '#5d5245';
  ctx.lineWidth = 4;
  ctx.beginPath();
  ctx.moveTo(-30, 8); ctx.lineTo(-38, 26);
  ctx.moveTo(30, 8); ctx.lineTo(38, 26);
  ctx.stroke();
  ctx.restore();
  // Veins as glowing crystal clusters.
  const site = state.landedSite;
  const veinX = 800;
  const veinY = 470;
  if (site && site.kind === 'vein' && !site.done) {
    const oreColor = site.ore === 'ember' ? '#ff7a2a' : site.ore === 'cryo' ? '#7fc7e8' : '#a8d94e';
    for (let i = 0; i < 5; i += 1) {
      const cx = veinX + (i - 2) * 26;
      const h = 40 + ((i * 37) % 30);
      ctx.fillStyle = oreColor;
      ctx.beginPath();
      ctx.moveTo(cx - 12, veinY + 50);
      ctx.lineTo(cx, veinY + 50 - h);
      ctx.lineTo(cx + 12, veinY + 50);
      ctx.closePath();
      ctx.fill();
    }
    if (state.mining) {
      ctx.strokeStyle = '#ffd27a';
      ctx.lineWidth = 4;
      ctx.beginPath();
      ctx.moveTo(360, 500);
      ctx.lineTo(veinX, veinY + 20);
      ctx.stroke();
      ctx.fillStyle = 'rgba(255,210,122,0.25)';
      ctx.beginPath();
      ctx.arc(veinX, veinY + 20, 26 + 6 * Math.sin(state.time * 20), 0, Math.PI * 2);
      ctx.fill();
    }
    text(ctx, `${site.ore.toUpperCase()} VEIN — ${site.amount - site.mined} units left`, veinX, veinY - 30, { align: 'center', color: '#fff', font: FONT_HUD });
    bar(ctx, veinX - 90, veinY - 16, 180, 12, state.mineProgress, '#ffd27a');
  }
  text(ctx, `LANDED ON ${planet.name.toUpperCase()}`, 60, 90, { font: FONT_BIG, color: '#fff' });
  text(ctx, planet.blurb, 60, 122, { color: '#e8eef4' });
  text(ctx, 'Hold SPACE to mine the vein.   B — launch back to orbit', 60, 660, { color: '#e8eef4', font: FONT_HUD });
  drawHUD(ctx, state);
}

function drawTitle(ctx, state) {
  drawNebula(ctx, state);
  ctx.fillStyle = 'rgba(4,6,12,0.45)';
  ctx.fillRect(0, 0, VIEW.width, VIEW.height);
  text(ctx, 'EMBERFALL', 640, 190, { align: 'center', font: FONT_TITLE, color: '#ffb347' });
  text(ctx, 'THE LAST LIGHT OF VEYRA', 640, 232, { align: 'center', font: 'bold 22px "Segoe UI", sans-serif', color: '#e8eef4' });
  const story = [
    'Veyra Prime is dying. In 12 days it goes supernova —',
    'and the last colony on Haven burns with it.',
    'Pilot Nara Voss. Ship: the SS Kestrel. Mission: recover',
    '5 Ember Shards, open the Ark Gate, and get everyone home.',
  ];
  story.forEach((line, i) => text(ctx, line, 640, 300 + i * 26, { align: 'center', color: '#c8d4de', font: '17px "Segoe UI", sans-serif' }));
  text(ctx, 'WASD thrust · CLICK shoot · M star map · E scan · F land / take shard · T trade', 640, 470, { align: 'center', color: '#9fb3c8' });
  const blink = 0.6 + 0.4 * Math.sin(state.time * 3);
  ctx.globalAlpha = blink;
  text(ctx, 'PRESS ENTER TO LAUNCH', 640, 530, { align: 'center', font: 'bold 24px "Segoe UI", sans-serif', color: '#ffb347' });
  ctx.globalAlpha = 1;
  text(ctx, '5 shards · 6 worlds · 12 days · one dying star', 640, 580, { align: 'center', color: '#7d8ea0' });
}

function drawOver(ctx, state) {
  ctx.fillStyle = state.ending === 'win' ? 'rgba(8,24,12,0.9)' : 'rgba(24,6,6,0.92)';
  ctx.fillRect(0, 0, VIEW.width, VIEW.height);
  if (state.ending === 'win') {
    text(ctx, 'THE ARK GATE OPENS', 640, 180, { align: 'center', font: FONT_TITLE, color: '#4ade80' });
    text(ctx, 'Nara Voss flew the last colony of Veyra through the gate.', 640, 240, { align: 'center', color: '#e8eef4', font: '19px "Segoe UI", sans-serif' });
    text(ctx, 'Five shards. Twelve days. One light that did not go out.', 640, 272, { align: 'center', color: '#c8d4de', font: '17px "Segoe UI", sans-serif' });
  } else if (state.ending === 'lose-star') {
    text(ctx, 'VEYRA PRIME IS GONE', 640, 180, { align: 'center', font: FONT_TITLE, color: '#ef4444' });
    text(ctx, 'The star went supernova with the colony still on Haven.', 640, 240, { align: 'center', color: '#e8eef4', font: '19px "Segoe UI", sans-serif' });
  } else {
    text(ctx, 'THE KESTREL IS LOST', 640, 180, { align: 'center', font: FONT_TITLE, color: '#ef4444' });
    text(ctx, 'Nara\'s ship broke apart in the dark between worlds.', 640, 240, { align: 'center', color: '#e8eef4', font: '19px "Segoe UI", sans-serif' });
  }
  const stats = [
    `Ember Shards: ${shardsCollected(state)} / 5`,
    `Days survived: ${Math.min(12, Math.floor(state.elapsedHours / 24) + 1)} / 12`,
    `Credits: ${state.ship.credits} CR   ·   Ore mined: ${state.stats.oreMined}   ·   Drones destroyed: ${state.stats.dronesDown}   ·   Scans: ${state.stats.scans}`,
  ];
  stats.forEach((line, i) => text(ctx, line, 640, 340 + i * 30, { align: 'center', color: '#e8eef4', font: '17px "Segoe UI", sans-serif' }));
  const blink = 0.6 + 0.4 * Math.sin(state.time * 3);
  ctx.globalAlpha = blink;
  text(ctx, 'PRESS R TO FLY AGAIN', 640, 480, { align: 'center', font: 'bold 22px "Segoe UI", sans-serif', color: '#ffb347' });
  ctx.globalAlpha = 1;
}

/** The one entry point the game loop calls every frame. */
export function drawGame(ctx, state) {
  ctx.clearRect(0, 0, VIEW.width, VIEW.height);
  if (state.screen === 'title') {
    drawTitle(ctx, state);
    return;
  }
  if (state.screen === 'over') {
    drawOver(ctx, state);
    return;
  }
  if (state.screen === 'landed') {
    drawLanded(ctx, state);
    return;
  }
  if (state.screen === 'map') {
    drawMap(ctx, state);
    return;
  }
  // Play, trade and paused all draw the space view underneath.
  drawNebula(ctx, state);
  drawStar(ctx, state);
  for (const planet of state.planets) drawPlanet(ctx, state, planet);
  drawCombat(ctx, state);
  drawShip(ctx, state);
  drawHUD(ctx, state);
  drawHints(ctx, state);
  if (state.screen === 'trade') drawTrade(ctx, state);
  if (state.screen === 'paused') {
    ctx.fillStyle = 'rgba(4,6,12,0.7)';
    ctx.fillRect(0, 0, VIEW.width, VIEW.height);
    text(ctx, 'PAUSED', 640, 340, { align: 'center', font: FONT_TITLE, color: '#e8eef4' });
    text(ctx, 'P — resume', 640, 400, { align: 'center', color: '#9fb3c8' });
  }
  if (state.screen === 'play' && state.nearPlanet) {
    const p = worldToScreen(state, state.nearPlanet.x, state.nearPlanet.y);
    ctx.strokeStyle = 'rgba(255,179,71,0.6)';
    ctx.lineWidth = 2;
    ctx.setLineDash([6, 6]);
    ctx.beginPath();
    ctx.arc(p.x, p.y, state.nearPlanet.radius + 26, 0, Math.PI * 2);
    ctx.stroke();
    ctx.setLineDash([]);
  }
}
