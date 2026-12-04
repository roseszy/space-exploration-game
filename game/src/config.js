// EMBERFALL: The Last Light of Veyra — tuning constants and world data.
// One job: every number and every place in the Veyra system lives here,
// so balancing the game means editing this file and no other.
export const VIEW = { width: 1280, height: 720 };
export const STEP = 1 / 60;
export const START_SEED = 1;
export const MAX_DAY = 12;
export const HOURS_PER_DAY = 24;
export const START_CREDITS = 200;
export const START_FUEL = 100;
export const START_HULL = 100;
export const START_SHIELD = 50;

// Flight tuning: thrust in px/s^2, drag keeps drift honest but controllable.
export const SHIP = {
  thrust: 260,
  maxSpeed: 340,
  drag: 0.35,
  turnRate: 5.2,
  fuelPerSecond: 1.1,
  bulletSpeed: 620,
  bulletDamage: 34,
  fireCooldown: 0.22,
  shieldRegen: 2.5,
  radius: 14,
};

// A trip's price in fuel and hours, from the straight-line distance.
export const TRAVEL = { fuelBase: 6, fuelPerPx: 1 / 130, hoursBase: 2, hoursPerPx: 1 / 420 };

// Trading: what a unit of ore sells for, what fuel and repairs cost.
export const PRICES = {
  fuelPerUnit: 1,
  repairPerHull: 1,
  ferrite: 6,
  cryo: 14,
  ember: 42,
  anomalyReward: 25,
};

// One-time upgrades sold at Haven and Hollow Ring.
export const UPGRADES = [
  { id: 'engine', name: 'Ion Engine Mk II', cost: 90, desc: '+40% thrust, +60 top speed' },
  { id: 'tank', name: 'Aux Fuel Tank', cost: 70, desc: '+60 max fuel' },
  { id: 'scanner', name: 'Deep Scanner Array', cost: 80, desc: 'Scan reveals sites from further away' },
  { id: 'shield', name: 'Aegis Shield Coil', cost: 85, desc: '+60 max shield, faster recharge' },
];

// The six worlds of the Veyra system, plus Haven, the last colony.
// angle is degrees around Veyra Prime; orbitR is the distance from the star.
export const PLANETS = [
  {
    id: 'haven', name: 'Haven', kind: 'colony', orbitR: 520, angle: 210, radius: 46,
    palette: ['#3f7d5a', '#7ec8a0', '#2c5f46', '#bfe3cf'],
    blurb: 'Last colony of the Veyra system. Trade, refuel, repair.',
    ore: 'ferrite', hasStation: true, shard: null,
  },
  {
    id: 'cinder', name: 'Cinder', kind: 'lava', orbitR: 760, angle: 25, radius: 52,
    palette: ['#8c1d0f', '#e25822', '#ffb347', '#3d0a06'],
    blurb: 'Lava world. An Ember Shard burns in its asteroid field.',
    ore: 'ember', hasStation: false, shard: { challenge: 'asteroids', hint: 'Fly through the rock field to the shard beacon.' },
  },
  {
    id: 'glacier', name: 'Glacier-9', kind: 'ice', orbitR: 1040, angle: 130, radius: 48,
    palette: ['#cfeef7', '#7fc7e8', '#3d7ea6', '#eefaff'],
    blurb: 'Ice world. Cryo veins hide a shard in the caves.',
    ore: 'cryo', hasStation: false, shard: { challenge: 'mining', hint: 'Mine both Cryo veins to crack the ice caves open.' },
  },
  {
    id: 'verdant', name: 'Verdant', kind: 'jungle', orbitR: 1320, angle: 265, radius: 56,
    palette: ['#1d5c2e', '#4da34d', '#a8d94e', '#0d3318'],
    blurb: 'Jungle world. Pirate drones guard a shard in the canopy.',
    ore: 'ferrite', hasStation: false, shard: { challenge: 'pirates', hint: 'Destroy the pirate nest drones, then take the shard.' },
  },
  {
    id: 'dune', name: 'Dune', kind: 'desert', orbitR: 1620, angle: 345, radius: 50,
    palette: ['#c98f3d', '#e8c07a', '#8a5a1d', '#f4e3b2'],
    blurb: 'Desert world. A shard waits inside the storm wall.',
    ore: 'ferrite', hasStation: false, shard: { challenge: 'storm', hint: 'Hold steady at the beacon through the storm gusts.' },
  },
  {
    id: 'hollow', name: 'Hollow Ring', kind: 'station', orbitR: 1920, angle: 85, radius: 44,
    palette: ['#6b7280', '#9ca3af', '#374151', '#d1d5db'],
    blurb: 'Derelict station. Scan its anomalies to find the last shard.',
    ore: 'ferrite', hasStation: true, shard: { challenge: 'anomalies', hint: 'Scan all three anomalies to triangulate the shard.' },
  },
  {
    id: 'bral', name: 'Bral', kind: 'gas', orbitR: 2240, angle: 175, radius: 92,
    palette: ['#b08d57', '#d9b380', '#7a5a33', '#e8d5a8'],
    blurb: 'Gas giant. Rich Cryo clouds, no shard — a trader\'s stop.',
    ore: 'cryo', hasStation: false, shard: null,
  },
];

// Landing sites, in local offsets from each planet's centre.
export const SITES = {
  cinder: [
    { id: 'cinder-vein', kind: 'vein', ore: 'ember', x: -150, y: 60, amount: 4 },
    { id: 'cinder-shard', kind: 'shard', x: 170, y: -90 },
  ],
  glacier: [
    { id: 'glacier-vein-1', kind: 'vein', ore: 'cryo', x: -140, y: 80, amount: 4 },
    { id: 'glacier-vein-2', kind: 'vein', ore: 'cryo', x: 150, y: 70, amount: 4 },
    { id: 'glacier-shard', kind: 'shard', x: 0, y: -160 },
  ],
  verdant: [
    { id: 'verdant-nest', kind: 'nest', x: -120, y: -60 },
    { id: 'verdant-vein', kind: 'vein', ore: 'ferrite', x: 160, y: 90, amount: 5 },
    { id: 'verdant-shard', kind: 'shard', x: 40, y: -170 },
  ],
  dune: [
    { id: 'dune-vein', kind: 'vein', ore: 'ferrite', x: -160, y: 40, amount: 5 },
    { id: 'dune-anomaly', kind: 'anomaly', x: 120, y: -110 },
    { id: 'dune-shard', kind: 'shard', x: 0, y: -170 },
  ],
  hollow: [
    { id: 'hollow-anomaly-1', kind: 'anomaly', x: -150, y: -40 },
    { id: 'hollow-anomaly-2', kind: 'anomaly', x: 140, y: 60 },
    { id: 'hollow-anomaly-3', kind: 'anomaly', x: 10, y: -150 },
    { id: 'hollow-vein', kind: 'vein', ore: 'ferrite', x: -60, y: 150, amount: 4 },
    { id: 'hollow-shard', kind: 'shard', x: 170, y: -140 },
  ],
  bral: [
    { id: 'bral-vein', kind: 'vein', ore: 'cryo', x: -170, y: 30, amount: 6 },
    { id: 'bral-anomaly-1', kind: 'anomaly', x: 150, y: -90 },
    { id: 'bral-anomaly-2', kind: 'anomaly', x: 60, y: 160 },
  ],
  haven: [],
};

// How many pirate drones each nest throws at the player.
export const PIRATES = { nestCount: 3, droneHull: 40, droneSpeed: 120, droneFireEvery: 2.2 };

// Storm gusts on Dune: push strength and how often the wind changes.
export const STORM = { push: 110, changeEvery: 1.4, holdSeconds: 3 };

// The star's death clock, in hours from launch. Day 12, hour 24 is the end.
export const STAR_LIFETIME_HOURS = MAX_DAY * HOURS_PER_DAY;
