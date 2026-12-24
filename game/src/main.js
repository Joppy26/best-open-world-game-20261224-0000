// Emberfall Vale — The Lantern Road.
// A complete original open-world courier adventure in one seamless vale:
// walk or drive the steam Puffcart (or row the lake boat) between ten named
// landmarks, follow the golden route, gather five fallen star shards,
// deliver Elder Mira's parcel to the lighthouse, relight the Lantern Road
// and kindle the Frostpeak beacon. Keyboard + mouse, day-night cycle,
// wandering wildlife, a parchment map, generated sound, no network.
import {
  WORLD, LANDMARKS, ROADS, RIVER, LAKE, BRIDGE, DOCK, HOUSES, STALLS, NPCS,
  SHARDS, LANTERNS, BEACON, SCOOTER_HOME, BOAT_HOME, PLAYER_HOME,
  biomeAt, isWater, onBridge, onDock, distToRiver, generateDecor, rng,
} from './world.js';
import * as P from './render.js';
import { initAudio, sfx, setEngine, toggleMute, isMuted } from './audio.js';

const cv = document.getElementById('game');
const c = cv.getContext('2d');
const W = 1280, H = 720, TAU = Math.PI * 2;
const params = new URLSearchParams(location.search);
const seed = Number(params.get('seed') || 7);
const shot = params.get('shot');
const rand = rng(seed * 7919 + 3);
const decor = generateDecor(seed);
const groundDecor = decor.filter((d) => ['patch', 'tuft', 'flower', 'pebble'].includes(d.kind));
const tallDecor = decor.filter((d) => !groundDecor.includes(d));
const solids = tallDecor.filter((d) => d.solid);

// Water sparkle points, seeded once (lake, river and sea).
const sparkles = [];
for (let i = 0; i < 2600 && sparkles.length < 700; i++) {
  const x = rand() * WORLD.w, y = rand() * WORLD.h;
  if (isWater(x, y)) sparkles.push({ x, y, p: rand() * TAU });
}

// ------------------------------------------------------------------- state
const S = {
  started: false, mapOpen: false, helpOpen: false, victory: false,
  t: 0, dayT: 0.68, elapsed: 0, toast: null, dialogue: null,
  stage: 0, shardsGot: new Set(), lanternsLit: new Set(),
  player: { x: PLAYER_HOME.x, y: PLAYER_HOME.y, vx: 0, vy: 0, dir: 1, walk: 0, moving: false, mode: 'foot' },
  scooter: { x: SCOOTER_HOME.x, y: SCOOTER_HOME.y, angle: -0.12, vx: 0, vy: 0 },
  boat: { x: BOAT_HOME.x, y: BOAT_HOME.y, angle: 0.4, vx: 0, vy: 0 },
  cam: { x: 980, y: 2480, zoom: 0.94 },
  pin: null, mouse: { x: W / 2, y: H / 2 }, particles: [], stepAcc: 0,
  animals: [
    { kind: 'deer', x: 1620, y: 2140, hx: 1620, hy: 2140, tx: 1620, ty: 2140, wait: 0, dir: 1, walk: 0, moving: false },
    { kind: 'deer', x: 1280, y: 1760, hx: 1280, hy: 1760, tx: 1280, ty: 1760, wait: 2, dir: -1, walk: 0, moving: false },
    { kind: 'deer', x: 3050, y: 1180, hx: 3050, hy: 1180, tx: 3050, ty: 1180, wait: 1, dir: 1, walk: 0, moving: false },
    { kind: 'fox', x: 2100, y: 2820, hx: 2100, hy: 2820, tx: 2100, ty: 2820, wait: 0, dir: 1, walk: 0, moving: false },
    { kind: 'fox', x: 3480, y: 2260, hx: 3480, hy: 2260, tx: 3480, ty: 2260, wait: 3, dir: -1, walk: 0, moving: false },
  ],
  birds: Array.from({ length: 8 }, (_, i) => ({
    x: rand() * WORLD.w, y: 300 + rand() * 2400, vx: 46 + rand() * 40, v: i / 8,
  })),
};
const lanternState = LANTERNS.map((l) => ({ ...l, lit: false }));

// Quest chain: five stages across the whole vale.
function objective() {
  const p = S.player;
  switch (S.stage) {
    case 0: return { x: 905, y: 2545, title: 'Speak with Elder Mira', sub: 'Lantern Village green' };
    case 1: {
      const left = SHARDS.filter((s) => !S.shardsGot.has(s.id));
      left.sort((a, b) => Math.hypot(a.x - p.x, a.y - p.y) - Math.hypot(b.x - p.x, b.y - p.y));
      const s = left[0] || SHARDS[0];
      return { x: s.x, y: s.y, title: `Collect the fallen star shards (${S.shardsGot.size}/5)`, sub: `Nearest shard: ${s.place}` };
    }
    case 2: return { x: 4660, y: 1585, title: "Deliver Mira's parcel to Keeper Sella", sub: 'Gullwatch Lighthouse, far east coast' };
    case 3: {
      const left = lanternState.filter((l) => l.quest && !l.lit);
      left.sort((a, b) => Math.hypot(a.x - p.x, a.y - p.y) - Math.hypot(b.x - p.x, b.y - p.y));
      const l = left[0] || lanternState[2];
      return { x: l.x, y: l.y, title: `Light the Lantern Road lanterns (${S.lanternsLit.size}/3)`, sub: 'East of the Senn Stone Bridge — press E' };
    }
    case 4: return { x: BEACON.x, y: BEACON.y, title: 'Climb Frostpeak and light the summit beacon', sub: 'Trail north from Old Thornkeep — press E' };
    default: return { x: BEACON.x, y: BEACON.y, title: 'The vale is lit. Roam free, courier.', sub: 'Every road is yours now' };
  }
}
function toast(title, sub = '', secs = 4.2) { S.toast = { title, sub, until: S.t + secs }; }
function advance(stage, title, sub) {
  S.stage = stage; sfx.quest(); toast(title, sub, 5);
  burst(S.player.x, S.player.y - 50, 26, '#ffd98a');
}
function burst(x, y, n, color, spread = 130) {
  for (let i = 0; i < n; i++) {
    const a = rand() * TAU, sp = 30 + rand() * spread;
    S.particles.push({ x, y, vx: Math.cos(a) * sp, vy: Math.sin(a) * sp - 46,
      life: 0, max: 0.7 + rand() * 0.9, color, r: 2 + rand() * 3.4, grav: 130 });
  }
}

// ------------------------------------------------------------------- input
const keys = new Set();
addEventListener('keydown', (e) => {
  const k = e.key.toLowerCase();
  if (['tab', 'arrowup', 'arrowdown', 'arrowleft', 'arrowright', ' '].includes(k)) e.preventDefault();
  initAudio();
  if (!S.started && (k === 'enter' || k === ' ')) { startGame(); return; }
  if (S.victory && k === 'enter') { S.victory = false; return; }
  if (keys.has(k)) return;
  keys.add(k);
  if (!S.started) return;
  if (k === 'm' || k === 'tab') { S.mapOpen = !S.mapOpen; S.helpOpen = false; }
  else if (k === 'h') { S.helpOpen = !S.helpOpen; }
  else if (k === 'b') { toggleMute(); toast(isMuted() ? 'Sound muted' : 'Sound on', 'B toggles sound', 1.6); }
  else if (k === 'e') interact();
  else if (k === 'f') toggleVehicle();
  else if (k === 'escape') { S.mapOpen = false; S.helpOpen = false; S.dialogue = null; }
});
addEventListener('keyup', (e) => keys.delete(e.key.toLowerCase()));
cv.addEventListener('mousemove', (e) => {
  const r = cv.getBoundingClientRect();
  S.mouse.x = (e.clientX - r.left) / r.width * W;
  S.mouse.y = (e.clientY - r.top) / r.height * H;
});
cv.addEventListener('click', () => {
  initAudio();
  if (!S.started) { startGame(); return; }
  if (S.mapOpen || S.dialogue) return;
  const wp = screenToWorld(S.mouse.x, S.mouse.y);
  S.pin = { x: Math.max(40, Math.min(WORLD.w - 40, wp.x)), y: Math.max(40, Math.min(WORLD.h - 40, wp.y)) };
  sfx.pin();
  toast('Golden pin dropped', 'Follow it on the minimap, or press M for the full map', 2.2);
});
function screenToWorld(sx, sy) {
  return { x: S.cam.x + (sx - W / 2) / S.cam.zoom, y: S.cam.y + (sy - H / 2) / S.cam.zoom };
}
function startGame() {
  S.started = true; S.dayT = 0.42; S.elapsed = 0;
  S.player.x = PLAYER_HOME.x; S.player.y = PLAYER_HOME.y;
  toast('The Lantern Road', 'Elder Mira is waiting on the village green', 4.5);
  sfx.quest();
}

// ------------------------------------------------------------- interaction
function nearest(list, maxD) {
  let best = null, bd = maxD;
  for (const item of list) {
    const d = Math.hypot(item.x - S.player.x, item.y - S.player.y);
    if (d < bd) { bd = d; best = item; }
  }
  return best;
}
function interact() {
  if (S.mapOpen) return;
  if (S.dialogue) { // advance / finish the conversation
    const d = S.dialogue;
    d.i++;
    if (d.i >= d.npc.lines.length) {
      const id = d.npc.id; S.dialogue = null;
      if (id === 'mira' && S.stage === 0)
        advance(1, 'Quest: five fallen star shards', 'Follow the golden route — Puffcart is by the signpost (F)');
      else if (id === 'sella' && S.stage === 2)
        advance(3, 'Parcel delivered!', 'Now light the three lanterns on the Lantern Road');
    } else sfx.talk();
    return;
  }
  const p = S.player;
  if (p.mode !== 'foot') return;
  const npc = nearest(NPCS, 100);
  if (npc) { S.dialogue = { npc, i: 0 }; sfx.talk(); return; }
  const lamp = nearest(lanternState.filter((l) => !l.lit), 92);
  if (lamp) {
    lamp.lit = true; sfx.lantern();
    burst(lamp.x + 22, lamp.y - 55, 20, '#ffbe5a', 80);
    if (lamp.quest && S.stage === 3) {
      S.lanternsLit.add(lamp);
      if (S.lanternsLit.size >= 3) advance(4, 'The Lantern Road burns again', 'Climb Frostpeak and light the summit beacon');
      else toast(`Road lantern lit (${S.lanternsLit.size}/3)`, 'The golden route leads to the next', 3);
    } else toast('Lantern lit', 'The road remembers', 2);
    return;
  }
  if (Math.hypot(BEACON.x - p.x, BEACON.y - p.y) < 125) {
    if (S.stage === 4) {
      S.stage = 5; S.victory = true; sfx.beacon();
      for (let i = 0; i < 5; i++)
        burst(BEACON.x + (rand() - 0.5) * 260, BEACON.y - 130 - rand() * 120, 34,
              ['#ffd98a', '#8ad8ff', '#ff9ec4', '#b3f2a0'][i % 4], 190);
      toast('✦ THE VALE IS LIT ✦', 'Every lantern answers the beacon', 6);
    } else toast('The summit beacon', S.stage < 4 ? 'It waits for the road below to burn first' : 'It burns for the whole vale', 3);
  }
}
function toggleVehicle() {
  const p = S.player;
  if (p.mode === 'scooter') {
    p.mode = 'foot'; p.x = S.scooter.x + 44; p.y = S.scooter.y + 26;
    p.vx = p.vy = 0; setEngine(false); toast('Off the Puffcart', 'F to climb back in', 1.8);
    return;
  }
  if (p.mode === 'boat') {
    if (onDock(p.x, p.y) || Math.hypot(p.x - DOCK.x, p.y - DOCK.y) < 150) {
      p.mode = 'foot'; p.x = DOCK.x; p.y = DOCK.y + 70; p.vx = p.vy = 0;
      toast('Back on the dock', 'Mirror Lake keeps its secrets', 1.8);
    } else { // hop ashore if land is beside the boat
      for (const [dx, dy] of [[70, 0], [-70, 0], [0, 70], [0, -70]]) {
        if (!isWater(p.x + dx, p.y + dy) && canStand(p.x + dx, p.y + dy, 'foot')) {
          p.mode = 'foot'; p.x += dx; p.y += dy; p.vx = p.vy = 0; return;
        }
      }
      toast('Row to shore first', 'The boat only lets you off on land or the dock', 2.4);
    }
    return;
  }
  if (Math.hypot(S.scooter.x - p.x, S.scooter.y - p.y) < 105) {
    p.mode = 'scooter'; toast('Puffcart away!', 'WASD drives — she crosses the whole vale in a minute', 2.6);
    sfx.lantern(); return;
  }
  if (Math.hypot(S.boat.x - p.x, S.boat.y - p.y) < 120) {
    p.mode = 'boat'; p.x = S.boat.x; p.y = S.boat.y;
    toast('Rowboat launched', 'WASD rows across Mirror Lake — F to step ashore', 2.6);
    sfx.splash(); return;
  }
  toast('Nothing to ride here', 'The Puffcart waits in Lantern Village; a rowboat at Mirror Lake', 2.4);
}
function promptText() {
  const p = S.player;
  if (S.dialogue || S.mapOpen || !S.started || S.victory) return null;
  if (p.mode === 'scooter') return 'F — hop off the Puffcart';
  if (p.mode === 'boat') return 'F — step ashore';
  const npc = nearest(NPCS, 100);
  if (npc) return `E — talk to ${npc.name}`;
  if (nearest(lanternState.filter((l) => !l.lit), 92)) return 'E — light the lantern';
  if (Math.hypot(BEACON.x - p.x, BEACON.y - p.y) < 125) return 'E — kindle the summit beacon';
  if (Math.hypot(S.scooter.x - p.x, S.scooter.y - p.y) < 105) return 'F — ride the Puffcart';
  if (Math.hypot(S.boat.x - p.x, S.boat.y - p.y) < 120) return 'F — row the Mirror Lake boat';
  return null;
}

// ---------------------------------------------------------------- movement
const BUILDING_SOLIDS = [
  ...HOUSES.map((h) => ({ x: h.x, y: h.y + 8, r: Math.max(h.w, h.h) * 0.42 })),
  ...STALLS.map((s) => ({ x: s.x, y: s.y + 8, r: 33 })),
  { x: 900, y: 2620, r: 35 },                 // village well
  { x: 1120, y: 1520, r: 52 },                // windmill
  { x: 4720, y: 1500, r: 58 },                // lighthouse
  { x: 3560, y: 1660, r: 52 }, { x: 3700, y: 1580, r: 46 }, // Thornkeep towers
  { x: 3860 - 92, y: 2920, r: 40 }, { x: 3860 + 92, y: 2920, r: 40 }, // canyon arch feet
  { x: BEACON.x, y: BEACON.y + 6, r: 46 },
];
function canStand(x, y, mode) {
  if (x < 46 || y < 46 || x > WORLD.w - 46 || y > WORLD.h - 46) return false;
  const water = isWater(x, y);
  if (mode === 'boat') return water || onDock(x, y);
  if (water && !onBridge(x, y) && !onDock(x, y)) return false;
  for (const s of BUILDING_SOLIDS)
    if (Math.hypot(x - s.x, y - s.y) < s.r) return false;
  for (const d of solids)
    if (Math.abs(d.x - x) < 60 && Math.abs(d.y - y) < 60 &&
        Math.hypot(x - d.x, y - d.y) < d.solid * d.s + 12) return false;
  return true;
}
function moveActor(a, dt, mode) {
  const nx = a.x + a.vx * dt, ny = a.y + a.vy * dt;
  if (canStand(nx, a.y, mode)) a.x = nx; else { a.vx *= -0.18; if (mode !== 'foot') sfx.bump(); }
  if (canStand(a.x, ny, mode)) a.y = ny; else { a.vy *= -0.18; if (mode !== 'foot') sfx.bump(); }
}
function inputVector() {
  let x = 0, y = 0;
  if (keys.has('a') || keys.has('arrowleft')) x -= 1;
  if (keys.has('d') || keys.has('arrowright')) x += 1;
  if (keys.has('w') || keys.has('arrowup')) y -= 1;
  if (keys.has('s') || keys.has('arrowdown')) y += 1;
  const m = Math.hypot(x, y);
  return m ? { x: x / m, y: y / m } : { x: 0, y: 0 };
}

function update(dt) {
  S.t += dt;
  if (S.started && !S.victory) S.elapsed += dt;
  if (S.started) S.dayT = (S.dayT + dt / 540) % 1; // full day in 9 minutes
  const p = S.player;
  const frozen = !S.started || S.mapOpen || S.helpOpen || !!S.dialogue;
  const iv = frozen ? { x: 0, y: 0 } : inputVector();

  if (p.mode === 'foot') {
    const sprint = keys.has('shift');
    const speed = sprint ? 348 : 238;
    p.vx = iv.x * speed; p.vy = iv.y * speed;
    p.moving = !!(iv.x || iv.y);
    if (iv.x) p.dir = iv.x > 0 ? 1 : -1;
    if (p.moving) {
      p.walk += dt * (sprint ? 13.5 : 10.5);
      S.stepAcc += dt * speed;
      if (S.stepAcc > 92) { S.stepAcc = 0; sfx.step(); }
      if (sprint && rand() < 0.35)
        S.particles.push({ x: p.x - iv.x * 14, y: p.y + 2, vx: -iv.x * 26, vy: -12,
          life: 0, max: 0.5, color: 'rgba(230,220,195,.8)', r: 3.4, grav: -24 });
    }
    moveActor(p, dt, 'foot');
    setEngine(false);
  } else if (p.mode === 'scooter') {
    const sc = S.scooter;
    const ACCEL = 620, MAX = 585;
    sc.vx += iv.x * ACCEL * dt; sc.vy += iv.y * ACCEL * dt;
    const drag = Math.exp(-1.15 * dt);
    sc.vx *= drag; sc.vy *= drag;
    const sp = Math.hypot(sc.vx, sc.vy);
    if (sp > MAX) { sc.vx *= MAX / sp; sc.vy *= MAX / sp; }
    const holder = { x: sc.x, y: sc.y, vx: sc.vx, vy: sc.vy };
    moveActor(holder, dt, 'scooter');
    sc.x = holder.x; sc.y = holder.y; sc.vx = holder.vx; sc.vy = holder.vy;
    if (sp > 26) { // steer the nose toward travel, smoothly
      const want = Math.atan2(sc.vy, sc.vx);
      let d = want - sc.angle;
      while (d > Math.PI) d -= TAU;
      while (d < -Math.PI) d += TAU;
      sc.angle += d * Math.min(1, dt * 7);
      p.dir = Math.cos(sc.angle) >= 0 ? 1 : -1;
    }
    p.x = sc.x; p.y = sc.y; p.moving = sp > 30; p.walk += dt * 4;
    if (sp > 120 && rand() < 0.75) { // dust + steam puffs
      S.particles.push({ x: sc.x - Math.cos(sc.angle) * 40, y: sc.y + 8,
        vx: -sc.vx * 0.16 + (rand() - 0.5) * 30, vy: -26 - rand() * 26,
        life: 0, max: 0.8 + rand() * 0.5, color: 'rgba(238,230,214,.75)', r: 4 + rand() * 6, grav: -52 });
    }
    setEngine(S.started && !frozen, Math.min(1, sp / MAX));
  } else { // boat
    const b = S.boat;
    b.vx += iv.x * 330 * dt; b.vy += iv.y * 330 * dt;
    const drag = Math.exp(-1.5 * dt);
    b.vx *= drag; b.vy *= drag;
    const sp = Math.hypot(b.vx, b.vy);
    if (sp > 275) { b.vx *= 275 / sp; b.vy *= 275 / sp; }
    const holder = { x: b.x, y: b.y, vx: b.vx, vy: b.vy };
    moveActor(holder, dt, 'boat');
    b.x = holder.x; b.y = holder.y; b.vx = holder.vx; b.vy = holder.vy;
    if (sp > 22) {
      const want = Math.atan2(b.vy, b.vx);
      let d = want - b.angle;
      while (d > Math.PI) d -= TAU;
      while (d < -Math.PI) d += TAU;
      b.angle += d * Math.min(1, dt * 4);
      p.dir = Math.cos(b.angle) >= 0 ? 1 : -1;
      if (rand() < 0.5)
        S.particles.push({ x: b.x - Math.cos(b.angle) * 46, y: b.y - Math.sin(b.angle) * 20,
          vx: -b.vx * 0.2, vy: 8, life: 0, max: 0.9, color: 'rgba(220,245,255,.85)', r: 3.6, grav: 0 });
    }
    p.x = b.x; p.y = b.y; p.moving = sp > 26;
    setEngine(false);
  }

  // Star shards are gathered by touch.
  if (S.started && p.mode !== 'boat') {
    for (const s of SHARDS) {
      if (!S.shardsGot.has(s.id) && Math.hypot(s.x - p.x, s.y - p.y) < 52) {
        S.shardsGot.add(s.id); sfx.shard();
        burst(s.x, s.y - 34, 30, '#aee6ff', 150);
        if (S.stage === 1 && S.shardsGot.size >= 5)
          advance(2, 'All five star shards gathered!', "Take Mira's parcel east to Keeper Sella at Gullwatch Light");
        else toast(`Star shard gathered (${S.shardsGot.size}/5)`, s.place, 3);
      }
    }
  }

  // Wildlife wanders its home meadow, startled by a fast Puffcart.
  for (const a of S.animals) {
    const dPlayer = Math.hypot(a.x - p.x, a.y - p.y);
    if (dPlayer < 150 && p.mode === 'scooter') { a.tx = a.x + (a.x - p.x) * 2.4; a.ty = a.y + (a.y - p.y) * 2.4; a.wait = 0; }
    if (a.wait > 0) { a.wait -= dt; a.moving = false; }
    else {
      const dx = a.tx - a.x, dy = a.ty - a.y, d = Math.hypot(dx, dy);
      if (d < 14) {
        a.wait = 1.4 + rand() * 3.4;
        a.tx = a.hx + (rand() - 0.5) * 640; a.ty = a.hy + (rand() - 0.5) * 460;
        if (isWater(a.tx, a.ty)) { a.tx = a.hx; a.ty = a.hy; }
      } else {
        const sp = a.kind === 'fox' ? 86 : 62;
        a.x += dx / d * sp * dt; a.y += dy / d * sp * dt;
        a.dir = dx >= 0 ? 1 : -1; a.moving = true; a.walk += dt * 8.5;
      }
    }
  }
  for (const b of S.birds) {
    b.x += b.vx * dt; b.y += Math.sin(S.t * 0.7 + b.v * 9) * 14 * dt;
    if (b.x > WORLD.w + 80) { b.x = -80; b.y = 260 + rand() * 2600; }
  }
  // Particles (dust, sparkles, firework embers).
  for (const pt of S.particles) {
    pt.life += dt; pt.x += pt.vx * dt; pt.y += pt.vy * dt;
    pt.vy += (pt.grav || 0) * dt; pt.vx *= Math.exp(-1.6 * dt);
  }
  S.particles = S.particles.filter((pt) => pt.life < pt.max);
  // Ambient fireflies at dusk, drifting petals by day.
  const dark = darkness();
  if (S.started && rand() < 0.32) {
    const a = rand() * TAU, r = 160 + rand() * 560;
    S.particles.push({
      x: S.cam.x + Math.cos(a) * r, y: S.cam.y + Math.sin(a) * r * 0.62,
      vx: (rand() - 0.5) * 26, vy: -8 - rand() * 18, life: 0, max: 2.6 + rand() * 2,
      color: dark > 0.3 ? 'rgba(255,230,150,.95)' : 'rgba(255,205,220,.9)',
      r: dark > 0.3 ? 2.4 : 3.2, grav: -4, glowDot: dark > 0.3,
    });
  }

  // Camera: smooth follow with velocity lookahead, clamped to the vale.
  const look = p.mode === 'scooter' ? 0.34 : 0.16;
  const tx = p.x + (p.mode === 'scooter' ? S.scooter.vx : p.vx) * look;
  const ty = p.y + (p.mode === 'scooter' ? S.scooter.vy : p.vy) * look - 26;
  const k = 1 - Math.exp(-3.4 * dt);
  if (S.started && !shotLock) { S.cam.x += (tx - S.cam.x) * k; S.cam.y += (ty - S.cam.y) * k; }
  const hw = W / 2 / S.cam.zoom, hh = H / 2 / S.cam.zoom;
  S.cam.x = Math.max(hw - 260, Math.min(WORLD.w - hw + 260, S.cam.x));
  S.cam.y = Math.max(hh - 220, Math.min(WORLD.h - hh + 220, S.cam.y));
}

// Day-night model: dayT .5 is noon, .72 golden hour, .8 dusk, .93 deep night.
function darkness() {
  const d = Math.abs(S.dayT - 0.5);
  const x = Math.max(0, Math.min(1, (d - 0.235) / 0.155));
  return x * x * (3 - 2 * x) * 0.47; // deep enough for lanterns, never murk
}
function lampLit() { // windows and lanterns wake before full dark
  return Math.max(0, Math.min(1, darkness() * 1.9 + (S.dayT > 0.66 && S.dayT < 0.86 ? 0.45 : 0)));
}
function phaseName() {
  const t = S.dayT;
  if (t < 0.3) return 'Deep night'; if (t < 0.38) return 'Dawn';
  if (t < 0.6) return 'Morning'; if (t < 0.68) return 'Afternoon';
  if (t < 0.76) return 'Golden hour'; if (t < 0.84) return 'Dusk';
  return 'Night';
}

// ------------------------------------------------------------ world render
let shotLock = false; // screenshot states pin the camera for composition
const view = () => ({
  x0: S.cam.x - W / 2 / S.cam.zoom - 180, x1: S.cam.x + W / 2 / S.cam.zoom + 180,
  y0: S.cam.y - H / 2 / S.cam.zoom - 220, y1: S.cam.y + H / 2 / S.cam.zoom + 160,
});
const inView = (v, x, y, m = 0) => x > v.x0 - m && x < v.x1 + m && y > v.y0 - m && y < v.y1 + m;

function ellipse(x, y, rx, ry, color, rot = 0) {
  c.fillStyle = color; c.beginPath(); c.ellipse(x, y, rx, ry, rot, 0, TAU); c.fill();
}
function polyline(line, width, color, dash = null) {
  c.strokeStyle = color; c.lineWidth = width; c.lineCap = 'round'; c.lineJoin = 'round';
  c.setLineDash(dash || []);
  c.beginPath(); c.moveTo(line[0][0], line[0][1]);
  for (let i = 1; i < line.length; i++) c.lineTo(line[i][0], line[i][1]);
  c.stroke(); c.setLineDash([]);
}

function drawGround(v) {
  // Meadow base with a soft north-south light gradient.
  const g = c.createLinearGradient(0, v.y0, 0, v.y1);
  g.addColorStop(0, '#79b657'); g.addColorStop(0.55, '#69a84e'); g.addColorStop(1, '#5c9a47');
  c.fillStyle = g; c.fillRect(v.x0, v.y0, v.x1 - v.x0, v.y1 - v.y0);
  // Rolling hill shading.
  ellipse(700, 900, 900, 460, 'rgba(255,244,190,.10)');
  ellipse(3000, 3300, 1100, 520, 'rgba(30,80,40,.10)');
  ellipse(4300, 700, 800, 420, 'rgba(255,244,190,.08)');
  // Biome washes with feathered rims.
  const wash = (x, y, rx, ry, col, rim) => {
    ellipse(x, y, rx, ry, rim); ellipse(x, y, rx * 0.94, ry * 0.94, col);
  };
  wash(1820, 1760, 780, 640, '#4c8a4c', 'rgba(60,120,70,.45)');       // Pinewood
  wash(1960, 3000, 560, 440, '#55854e', 'rgba(70,130,80,.4)');         // Mushroom grove
  wash(1120, 1560, 430, 330, '#84bc5c', 'rgba(150,200,110,.4)');       // Windmill Hill
  wash(900, 2620, 520, 430, '#7ab558', 'rgba(160,205,120,.35)');       // village green
  // Desert: big warm sheet in the south-east.
  const dg = c.createLinearGradient(3100, 2200, 5200, 3800);
  dg.addColorStop(0, '#e3b96e'); dg.addColorStop(1, '#d99e52');
  c.fillStyle = dg;
  c.beginPath();
  c.moveTo(3180, 2280); c.quadraticCurveTo(4000, 2120, 5200, 2260);
  c.lineTo(5200, 3800); c.lineTo(2960, 3800);
  c.quadraticCurveTo(3020, 3000, 3180, 2280); c.fill();
  ellipse(3860, 2920, 760, 520, 'rgba(255,220,150,.28)');
  for (let i = 0; i < 7; i++) { // dune ripples
    c.strokeStyle = 'rgba(180,120,55,.35)'; c.lineWidth = 5;
    c.beginPath();
    c.moveTo(3300 + i * 60, 2560 + i * 150);
    c.quadraticCurveTo(3900, 2480 + i * 150, 4700, 2600 + i * 140);
    c.stroke();
  }
  // Frostpeak snowfield + mountain cone with contour rings.
  const sg = c.createLinearGradient(0, 0, 0, 1150);
  sg.addColorStop(0, '#eef6fd'); sg.addColorStop(1, '#cfe2f2');
  c.fillStyle = sg;
  c.beginPath();
  c.moveTo(2680, 0); c.lineTo(5200, 0); c.lineTo(5200, 760);
  c.quadraticCurveTo(4200, 1080, 3450, 1020);
  c.quadraticCurveTo(2850, 980, 2680, 620); c.closePath(); c.fill();
  for (let i = 5; i >= 1; i--) { // peak shading rings
    const rx = i * 118, ry = i * 84;
    ellipse(3320, 560, rx, ry, i % 2 ? 'rgba(190,215,240,.55)' : 'rgba(240,249,255,.75)');
  }
  c.fillStyle = 'rgba(150,185,220,.5)'; // shaded east face
  c.beginPath(); c.moveTo(3320, 300); c.lineTo(3860, 760); c.lineTo(3320, 830); c.closePath(); c.fill();
  ellipse(3320, 470, 210, 140, '#f7fbff');
  // Coast sand then the sea.
  c.fillStyle = '#ecd29a';
  c.beginPath(); c.moveTo(4620, -40);
  for (let y = -40; y <= 3840; y += 160) c.lineTo(4780 + Math.sin(y / 420) * 70, y);
  c.lineTo(5200, 3840); c.lineTo(5200, -40); c.closePath(); c.fill();
  const sea = c.createLinearGradient(4820, 0, 5200, 0);
  sea.addColorStop(0, '#3fa8c9'); sea.addColorStop(1, '#1f6d9e');
  c.fillStyle = sea;
  c.beginPath(); c.moveTo(4880 + Math.sin(-40 / 420) * 70, -40);
  for (let y = -40; y <= 3840; y += 160) c.lineTo(4880 + Math.sin(y / 420) * 70, y);
  c.lineTo(5200, 3840); c.lineTo(5200, -40); c.closePath(); c.fill();
  c.strokeStyle = 'rgba(255,255,255,.75)'; c.lineWidth = 5; // surf line
  c.beginPath();
  for (let y = -40; y <= 3840; y += 80) {
    const x = 4872 + Math.sin(y / 420) * 70 + Math.sin(S.t * 1.6 + y * 0.01) * 7;
    y === -40 ? c.moveTo(x, y) : c.lineTo(x, y);
  }
  c.stroke();
  // Mirror Lake.
  ellipse(LAKE.x, LAKE.y + 14, LAKE.rx + 26, LAKE.ry + 22, '#d9c48f');
  const lg = c.createRadialGradient(LAKE.x - 140, LAKE.y - 90, 60, LAKE.x, LAKE.y, LAKE.rx);
  lg.addColorStop(0, '#8fd4e8'); lg.addColorStop(0.6, '#4aa8c9'); lg.addColorStop(1, '#2e7ab8');
  c.fillStyle = lg;
  c.beginPath(); c.ellipse(LAKE.x, LAKE.y, LAKE.rx, LAKE.ry, 0, 0, TAU); c.fill();
  ellipse(LAKE.x - 150, LAKE.y - 100, 240, 90, 'rgba(255,255,255,.20)', -0.25); // sky sheen
  // River Senn.
  polyline(RIVER, 176, '#d9c48f');
  polyline(RIVER, 152, '#3f9ec4');
  polyline(RIVER, 104, '#57b4d4');
  polyline(RIVER.map(([x, y]) => [x - 26, y]), 16, 'rgba(255,255,255,.20)');
  // Ground texture decor.
  for (const d of groundDecor) {
    if (!inView(v, d.x, d.y, 140)) continue;
    const b = biomeAt(d.x, d.y);
    if (d.kind === 'patch') {
      const col = b === 'desert' ? 'rgba(255,226,160,.13)' : b === 'snow' ? 'rgba(255,255,255,.28)'
        : d.v > 0.5 ? 'rgba(46,110,52,.09)' : 'rgba(190,230,130,.08)';
      ellipse(d.x, d.y, d.s * 0.72, d.s * 0.4, col, d.a);
    } else if (d.kind === 'tuft') {
      c.strokeStyle = b === 'desert' ? '#c9a24e' : b === 'snow' ? '#bcd4e8' : '#4c9245';
      c.lineWidth = 2.6; c.lineCap = 'round';
      for (let i = -1; i <= 1; i++) {
        c.beginPath(); c.moveTo(d.x + i * 5 * d.s, d.y);
        c.quadraticCurveTo(d.x + i * 7 * d.s, d.y - 9 * d.s, d.x + (i * 9 + Math.sin(S.t * 2 + d.x) * 2) * d.s, d.y - 15 * d.s);
        c.stroke();
      }
    } else if (d.kind === 'flower') {
      const cols = ['#ff9ec4', '#ffd98a', '#ffffff', '#c9a0e8'];
      for (let i = 0; i < 4; i++) {
        const fx = d.x + Math.sin(i * 1.9 + d.v * 8) * 12, fy = d.y + Math.cos(i * 2.3) * 7;
        c.fillStyle = cols[(i + Math.floor(d.v * 4)) % 4];
        c.beginPath(); c.arc(fx, fy, 3.4 * d.s, 0, TAU); c.fill();
        c.fillStyle = '#e8a32e'; c.beginPath(); c.arc(fx, fy, 1.5 * d.s, 0, TAU); c.fill();
      }
    } else {
      ellipse(d.x, d.y, 7 * d.s, 4.4 * d.s, 'rgba(150,150,140,.55)');
    }
  }
  // Village plaza cobbles.
  ellipse(900, 2620, 205, 140, '#d8bd8e');
  ellipse(900, 2620, 178, 118, '#e2c99c');
  c.strokeStyle = 'rgba(160,128,84,.5)'; c.lineWidth = 3;
  for (const r of [58, 104, 150]) { c.beginPath(); c.ellipse(900, 2620, r * 1.25, r * 0.82, 0, 0, TAU); c.stroke(); }
  // The Lantern Road network: verge, packed earth, worn centre.
  for (const road of ROADS) polyline(road, 74, 'rgba(120,92,56,.55)');
  for (const road of ROADS) polyline(road, 62, '#dcbd8a');
  for (const road of ROADS) polyline(road, 44, '#e8cc9c');
  for (const road of ROADS) polyline(road, 5, 'rgba(170,135,88,.65)', [26, 34]);
  drawBridgeAndDock(v);
  // Water sparkle.
  for (const s of sparkles) {
    if (!inView(v, s.x, s.y)) continue;
    const a = 0.25 + 0.55 * Math.max(0, Math.sin(S.t * 2.4 + s.p));
    c.fillStyle = `rgba(255,255,255,${a})`;
    c.beginPath(); c.ellipse(s.x, s.y, 9, 2.6, 0, 0, TAU); c.fill();
  }
}

function drawBridgeAndDock(v) {
  if (inView(v, BRIDGE.x, BRIDGE.y, 320)) {
    const { x, y, w, h } = BRIDGE;
    c.fillStyle = 'rgba(24,60,84,.4)';
    c.beginPath(); c.ellipse(x, y + h / 2 + 16, w / 2, 22, 0, 0, TAU); c.fill();
    c.fillStyle = '#8a857c'; // arched stone deck, crowned in the middle
    c.beginPath(); c.moveTo(x - w / 2, y + h / 2);
    c.lineTo(x - w / 2, y - h / 2 + 14);
    c.quadraticCurveTo(x, y - h / 2 - 20, x + w / 2, y - h / 2 + 14);
    c.lineTo(x + w / 2, y + h / 2);
    c.quadraticCurveTo(x, y + h / 2 - 26, x - w / 2, y + h / 2);
    c.fill();
    c.fillStyle = '#b5aea2';
    c.beginPath(); c.moveTo(x - w / 2 + 8, y + h / 2 - 16);
    c.lineTo(x - w / 2 + 8, y - h / 2 + 18);
    c.quadraticCurveTo(x, y - h / 2 - 12, x + w / 2 - 8, y - h / 2 + 18);
    c.lineTo(x + w / 2 - 8, y + h / 2 - 16);
    c.quadraticCurveTo(x, y + h / 2 - 38, x - w / 2 + 8, y + h / 2 - 16);
    c.fill();
    c.strokeStyle = 'rgba(255,246,224,.5)'; c.lineWidth = 4; // worn centre line
    c.setLineDash([30, 26]);
    c.beginPath(); c.moveTo(x - w / 2 + 14, y - 4);
    c.quadraticCurveTo(x, y - 18, x + w / 2 - 14, y - 4); c.stroke();
    c.setLineDash([]);
    c.strokeStyle = 'rgba(110,106,98,.7)'; c.lineWidth = 3;
    for (let i = 1; i < 9; i++) {
      c.beginPath(); c.moveTo(x - w / 2 + i * w / 9, y - h / 2); c.lineTo(x - w / 2 + i * w / 9, y + h / 2); c.stroke();
    }
    c.beginPath(); c.moveTo(x - w / 2, y); c.lineTo(x + w / 2, y); c.stroke();
    for (const side of [-1, 1]) { // parapets with lantern caps
      c.fillStyle = '#7e7a72'; c.fillRect(x - w / 2, y + side * h / 2 - 9, w, 18);
      c.fillStyle = '#8f8a82'; c.fillRect(x - w / 2, y + side * h / 2 - 13, w, 7);
      for (const dx of [-w / 2 + 16, 0, w / 2 - 16]) {
        c.fillStyle = '#6e6a62'; c.fillRect(x + dx - 9, y + side * h / 2 - 26, 18, 20);
        const lit = lampLit();
        c.fillStyle = lit > 0.2 ? '#ffd98a' : '#aebac2';
        c.beginPath(); c.arc(x + dx, y + side * h / 2 - 32, 7, 0, TAU); c.fill();
        if (lit > 0.2) P.glow(c, x + dx, y + side * h / 2 - 32, 58, '255,200,110', 0.5 * lit);
      }
    }
    // arch shadow under the deck
    c.fillStyle = 'rgba(20,50,74,.5)';
    c.beginPath(); c.ellipse(x, y + h / 2 + 4, 96, 30, 0, 0, Math.PI); c.fill();
  }
  if (inView(v, DOCK.x, DOCK.y, 260)) {
    c.fillStyle = '#8a6a44'; c.fillRect(DOCK.x - DOCK.w / 2, DOCK.y - DOCK.h / 2, DOCK.w, DOCK.h);
    c.strokeStyle = 'rgba(90,64,38,.8)'; c.lineWidth = 3;
    for (let i = 0; i < 8; i++) {
      c.beginPath(); c.moveTo(DOCK.x - DOCK.w / 2, DOCK.y - DOCK.h / 2 + i * 22);
      c.lineTo(DOCK.x + DOCK.w / 2, DOCK.y - DOCK.h / 2 + i * 22); c.stroke();
    }
    for (const [dx, dy] of [[-26, -70], [26, -70], [-26, 66], [26, 66]]) {
      c.fillStyle = '#6d4c2f'; c.beginPath(); c.arc(DOCK.x + dx, DOCK.y + dy, 7, 0, TAU); c.fill();
    }
  }
}

// Golden quest route: a glowing dotted curve from courier to objective,
// plus a light pillar and pulsing ring on the target itself.
function drawRoute() {
  if (!S.started || S.stage >= 5) return; // after the beacon, no more errand line
  const o = objective(), p = S.player;
  const mx = (p.x + o.x) / 2, my = (p.y + o.y) / 2;
  const dx = o.x - p.x, dy = o.y - p.y, d = Math.hypot(dx, dy) || 1;
  const bend = Math.min(240, d * 0.16);
  const cxp = mx - dy / d * bend, cyp = my + dx / d * bend;
  c.save();
  c.strokeStyle = 'rgba(255,190,70,.34)'; c.lineWidth = 17; c.lineCap = 'round';
  c.beginPath(); c.moveTo(p.x, p.y - 8); c.quadraticCurveTo(cxp, cyp, o.x, o.y - 8); c.stroke();
  c.strokeStyle = '#ffcf5e'; c.lineWidth = 9;
  c.setLineDash([0.1, 30]); c.lineDashOffset = -S.t * 105; // marching round dots
  c.beginPath(); c.moveTo(p.x, p.y - 8); c.quadraticCurveTo(cxp, cyp, o.x, o.y - 8); c.stroke();
  c.setLineDash([]);
  // objective pillar + ring + diamond
  const pulse = 1 + Math.sin(S.t * 3.2) * 0.14;
  const g = c.createLinearGradient(0, o.y - 260, 0, o.y);
  g.addColorStop(0, 'rgba(255,215,120,0)'); g.addColorStop(1, 'rgba(255,215,120,.5)');
  c.fillStyle = g; c.fillRect(o.x - 15, o.y - 260, 30, 260);
  c.strokeStyle = '#ffcf5e'; c.lineWidth = 4;
  c.beginPath(); c.ellipse(o.x, o.y + 4, 42 * pulse, 15 * pulse, 0, 0, TAU); c.stroke();
  c.fillStyle = '#ffe9a8';
  const dyb = o.y - 118 + Math.sin(S.t * 2.6) * 8;
  c.beginPath(); c.moveTo(o.x, dyb - 17); c.lineTo(o.x + 12, dyb); c.lineTo(o.x, dyb + 17);
  c.lineTo(o.x - 12, dyb); c.closePath(); c.fill();
  c.strokeStyle = '#b57a1e'; c.lineWidth = 2.5; c.stroke();
  c.restore();
  if (S.pin) { // player's own golden pin
    const pin = S.pin, bob = Math.sin(S.t * 3) * 5;
    c.strokeStyle = 'rgba(255,207,94,.85)'; c.lineWidth = 3.5;
    c.beginPath(); c.ellipse(pin.x, pin.y + 3, 26, 9.5, 0, 0, TAU); c.stroke();
    c.fillStyle = '#e8873a';
    c.beginPath(); c.moveTo(pin.x, pin.y - 4 + bob);
    c.quadraticCurveTo(pin.x - 17, pin.y - 34 + bob, pin.x - 13, pin.y - 50 + bob);
    c.arc(pin.x, pin.y - 50 + bob, 13, Math.PI, 0);
    c.quadraticCurveTo(pin.x + 17, pin.y - 34 + bob, pin.x, pin.y - 4 + bob);
    c.fill();
    c.fillStyle = '#fff6e0'; c.beginPath(); c.arc(pin.x, pin.y - 50 + bob, 6, 0, TAU); c.fill();
  }
}

const SIGNPOSTS = [
  { x: 1246, y: 2486, lines: ['Senn Bridge →', '← Lantern Village', 'Windmill Hill ↑'] },
  { x: 2690, y: 2280, lines: ['Old Thornkeep →', '← Senn Bridge', 'Sunspire Canyon ↓'] },
  { x: 3620, y: 1820, lines: ['↑ Frostpeak', 'Gullwatch Light →'] },
  { x: 1460, y: 1210, lines: ['Mirror Lake ↑', '← Windmill Hill'] },
];
function drawEntities(v) {
  const items = [];
  const add = (y, fn) => items.push({ y, fn });
  for (const d of tallDecor) {
    if (!inView(v, d.x, d.y, 190)) continue;
    add(d.y, () => {
      if (d.kind === 'pine') P.pine(c, d.x, d.y, d.s, S.t, d.v);
      else if (d.kind === 'snowpine') P.pine(c, d.x, d.y, d.s, S.t, d.v, true);
      else if (d.kind === 'roundtree') P.roundTree(c, d.x, d.y, d.s, S.t, d.v);
      else if (d.kind === 'bush') P.bush(c, d.x, d.y, d.s, S.t, d.v);
      else if (d.kind === 'rock') P.rock(c, d.x, d.y, d.s, S.t, d.v);
      else if (d.kind === 'cactus') P.cactus(c, d.x, d.y, d.s);
      else if (d.kind === 'mesa') P.mesa(c, d.x, d.y, d.s, S.t, d.v);
      else if (d.kind === 'mushroom') P.mushroom(c, d.x, d.y, d.s, S.t, d.v);
      else if (d.kind === 'palm') P.palm(c, d.x, d.y, d.s, S.t);
      else if (d.kind === 'bones') P.bones(c, d.x, d.y, d.s);
    });
  }
  const lit = lampLit();
  for (const h of HOUSES) if (inView(v, h.x, h.y, 280)) add(h.y + h.h / 2, () => P.house(c, h, S.t, lit));
  for (const s of STALLS) if (inView(v, s.x, s.y, 180)) add(s.y + 26, () => P.stall(c, s, S.t));
  if (inView(v, 900, 2620, 220)) add(2646, () => P.well(c, 900, 2620, S.t));
  if (inView(v, 1120, 1520, 340)) add(1520, () => P.windmill(c, 1120, 1520, S.t));
  if (inView(v, 4720, 1500, 420)) add(1500, () => P.lighthouse(c, 4720, 1500, S.t, lit));
  if (inView(v, 3620, 1640, 420)) {
    add(1660, () => P.ruinTower(c, 3560, 1660, 1.12, false));
    add(1580, () => P.ruinTower(c, 3700, 1580, 0.92, true));
    add(1760, () => { // broken curtain wall
      c.fillStyle = '#948f85'; c.fillRect(3480, 1718, 300, 42);
      c.fillStyle = '#7e7a72'; c.fillRect(3480, 1744, 300, 16);
      for (let i = 0; i < 9; i++) if (i !== 4) c.fillRect(3486 + i * 34, 1696, 18, 24);
      c.fillStyle = '#2c2c34';
      c.beginPath(); c.roundRect(3606, 1708, 52, 52, [24, 24, 0, 0]); c.fill();
    });
  }
  if (inView(v, 3860, 2920, 360)) add(2920, () => P.canyonArch(c, 3860, 2920, 1.15));
  if (inView(v, BEACON.x, BEACON.y, 560)) add(BEACON.y + 4, () => {
    c.save(); c.translate(BEACON.x, BEACON.y); c.scale(1.3, 1.3); c.translate(-BEACON.x, -BEACON.y);
    P.beacon(c, BEACON.x, BEACON.y, S.t, S.stage >= 5);
    c.restore();
  });
  for (const sp of SIGNPOSTS) if (inView(v, sp.x, sp.y, 220)) add(sp.y, () => P.signpost(c, sp.x, sp.y, sp.lines));
  for (const l of lanternState) if (inView(v, l.x, l.y, 220))
    add(l.y, () => P.lanternPost(c, l.x, l.y, S.t, l.lit || lit > 0.55 && !l.quest, l.quest && S.stage === 3));
  // Village fences + garden rows.
  if (inView(v, 560, 2560, 420)) {
    add(2540, () => P.fence(c, 520, 2540, 240));
    add(2920, () => P.fence(c, 560, 2920, 300));
    add(2900, () => P.fence(c, 1060, 2900, 260));
  }
  for (const s of SHARDS)
    if (!S.shardsGot.has(s.id) && inView(v, s.x, s.y, 200)) add(s.y, () => P.shard(c, s.x, s.y, S.t));
  for (const n of NPCS) if (inView(v, n.x, n.y, 200))
    add(n.y, () => P.npcFigure(c, n, S.t,
      (n.id === 'mira' && S.stage === 0) || (n.id === 'sella' && S.stage === 2) ||
      Math.hypot(n.x - S.player.x, n.y - S.player.y) < 130));
  for (const a of S.animals) if (inView(v, a.x, a.y, 220))
    add(a.y, () => a.kind === 'deer'
      ? P.deer(c, a.x, a.y, a) : P.fox(c, a.x, a.y, a));
  // Vehicles and courier (courier drawn seated when riding).
  const p = S.player;
  if (p.mode !== 'scooter' && inView(v, S.scooter.x, S.scooter.y, 240))
    add(S.scooter.y + 8, () => P.scooter(c, S.scooter.x, S.scooter.y,
      { angle: S.scooter.angle, t: S.t, speed: 0, headlight: lit * 0.5 }));
  if (p.mode !== 'boat' && inView(v, S.boat.x, S.boat.y, 240))
    add(S.boat.y + 10, () => P.rowboat(c, S.boat.x, S.boat.y, { angle: S.boat.angle, t: S.t }));
  add(p.y + 10, () => {
    if (p.mode === 'scooter') {
      const sp = Math.hypot(S.scooter.vx, S.scooter.vy);
      P.scooter(c, S.scooter.x, S.scooter.y,
        { angle: S.scooter.angle, t: S.t, speed: sp, headlight: Math.max(lit, 0.35) });
      c.save(); c.translate(S.scooter.x - Math.cos(S.scooter.angle) * 8,
                            S.scooter.y - Math.sin(S.scooter.angle) * 8 - 16);
      c.scale(0.94, 0.94); c.translate(-p.x, -p.y);
      P.courier(c, p.x, p.y, { dir: p.dir, walk: 0, moving: false, t: S.t, lantern: lit });
      c.restore();
    } else if (p.mode === 'boat') {
      const sp = Math.hypot(S.boat.vx, S.boat.vy);
      P.rowboat(c, S.boat.x, S.boat.y, { angle: S.boat.angle, t: S.t, rowing: sp > 30 });
      c.save(); c.translate(S.boat.x, S.boat.y - 14); c.scale(0.92, 0.92); c.translate(-p.x, -p.y);
      P.courier(c, p.x, p.y, { dir: p.dir, walk: 0, moving: false, t: S.t, lantern: lit });
      c.restore();
    } else {
      // Mouse aims the lantern glow: a soft pool of light toward the cursor.
      const mw = screenToWorld(S.mouse.x, S.mouse.y);
      const ma = Math.atan2(mw.y - p.y, mw.x - p.x);
      if (lit > 0.08) P.glow(c, p.x + Math.cos(ma) * 88, p.y - 20 + Math.sin(ma) * 88, 105,
                             '255,205,120', 0.34 * lit);
      P.courier(c, p.x, p.y, { dir: p.dir, walk: p.walk, moving: p.moving, t: S.t, lantern: Math.max(lit, 0.25) });
    }
  });
  items.sort((a, b) => a.y - b.y);
  for (const it of items) it.fn();
  // Distant village lights seen from Frostpeak at night ("the vale below").
  if (S.cam.y < 1100 && darkness() > 0.25) {
    for (let i = 0; i < 46; i++) {
      const lx = 2980 + ((i * 173) % 640), ly = 782 + ((i * 97) % 64);
      P.glow(c, lx, ly, 34, '255,205,120', 0.65);
      c.fillStyle = '#ffe3a1'; c.beginPath(); c.arc(lx, ly, 3.2, 0, TAU); c.fill();
    }
  }
  // Particles above the world.
  for (const pt of S.particles) {
    const a = 1 - pt.life / pt.max;
    if (pt.glowDot) P.glow(c, pt.x, pt.y, 17, '255,230,150', 0.5 * a);
    c.save(); c.globalAlpha = a; c.fillStyle = pt.color;
    c.beginPath(); c.arc(pt.x, pt.y, pt.r, 0, TAU); c.fill(); c.restore();
  }
  // Birds with soft ground shadows.
  for (const b of S.birds) {
    if (!inView(v, b.x, b.y, 60)) continue;
    c.fillStyle = 'rgba(30,50,30,.16)';
    c.beginPath(); c.ellipse(b.x + 26, b.y + 128, 15, 4.5, 0, 0, TAU); c.fill();
    P.bird(c, b.x, b.y, S.t, b.v);
  }
}

function drawLandmarkLabels(v) {
  const offsets = { village: -268, windmill: -252, lake: -330, forest: -190, bridge: 128,
    grove: -190, canyon: -252, thornkeep: -258, frostpeak: -262, lighthouse: -372 };
  c.textAlign = 'center'; c.textBaseline = 'middle';
  for (const lm of LANDMARKS) {
    const lx = lm.x, ly = lm.y + (offsets[lm.id] || -190);
    if (!inView(v, lx, ly, -40)) continue;
    if (Math.hypot(lm.x - S.cam.x, lm.y - S.cam.y) > 980) continue;
    c.font = 'bold 19px Georgia, serif';
    const w = c.measureText(lm.name).width + 30;
    c.fillStyle = 'rgba(38,30,52,.72)';
    c.beginPath(); c.roundRect(lx - w / 2, ly - 17, w, 34, 17); c.fill();
    c.strokeStyle = 'rgba(255,215,140,.75)'; c.lineWidth = 1.8; c.stroke();
    c.fillStyle = '#ffe9bb'; c.fillText(lm.name, lx, ly + 1);
  }
}

// Sky light: golden wash, night fall, stars and aurora over Frostpeak.
function drawAtmosphere() {
  const dark = darkness();
  if (S.dayT > 0.64 && S.dayT < 0.86) { // golden hour / dusk wash
    const a = 0.20 * Math.sin((S.dayT - 0.64) / 0.22 * Math.PI);
    const g = c.createLinearGradient(0, 0, W, H);
    g.addColorStop(0, `rgba(255,150,70,${a})`); g.addColorStop(1, `rgba(190,80,120,${a * 0.7})`);
    c.fillStyle = g; c.fillRect(0, 0, W, H);
  }
  if (dark > 0.02) {
    c.fillStyle = `rgba(16,20,52,${dark})`; c.fillRect(0, 0, W, H);
    // Stars fade in, denser toward the top of the frame.
    for (let i = 0; i < 130; i++) {
      const sx = (i * 613) % W, sy = (i * 389) % (H * 0.72);
      const tw = 0.45 + 0.55 * Math.abs(Math.sin(S.t * 1.7 + i * 1.3));
      c.fillStyle = `rgba(255,250,230,${dark * 1.35 * tw * (1 - sy / H)})`;
      c.beginPath(); c.arc(sx, sy, i % 9 === 0 ? 2.1 : 1.25, 0, TAU); c.fill();
    }
    if (S.cam.y < 1250) { // aurora ribbons over the northern snow
      for (let band = 0; band < 3; band++) {
        c.save(); c.globalCompositeOperation = 'lighter';
        const cols = ['90,255,190', '110,200,255', '200,130,255'];
        c.fillStyle = `rgba(${cols[band]},${0.17 * dark * 2.1})`;
        c.beginPath(); c.moveTo(-40, 30 + band * 34);
        for (let x = -40; x <= W + 40; x += 80)
          c.lineTo(x, 30 + band * 34 + Math.sin(x * 0.006 + S.t * 0.5 + band * 1.7) * 22);
        for (let x = W + 40; x >= -40; x -= 80)
          c.lineTo(x, 74 + band * 34 + Math.sin(x * 0.006 + S.t * 0.5 + band * 1.7) * 22);
        c.closePath(); c.fill(); c.restore();
      }
    }
  }
  // Vignette.
  const vg = c.createRadialGradient(W / 2, H / 2, H * 0.46, W / 2, H / 2, H * 0.98);
  vg.addColorStop(0, 'rgba(20,14,36,0)'); vg.addColorStop(1, 'rgba(20,14,36,.34)');
  c.fillStyle = vg; c.fillRect(0, 0, W, H);
}

// --------------------------------------------------------------------- HUD
function panel(x, y, w, h, r = 16, fill = 'rgba(34,27,52,.86)') {
  c.fillStyle = fill;
  c.beginPath(); c.roundRect(x, y, w, h, r); c.fill();
  c.strokeStyle = 'rgba(255,215,140,.55)'; c.lineWidth = 1.8; c.stroke();
}
function wrapText(text, x, y, maxW, lineH, maxLines = 3) {
  const words = text.split(' ');
  let line = '', lines = 0;
  for (const word of words) {
    if (c.measureText(line + word).width > maxW && line) {
      c.fillText(line.trim(), x, y + lines * lineH); lines++;
      if (lines >= maxLines) return lines;
      line = '';
    }
    line += word + ' ';
  }
  if (line.trim() && lines < maxLines) { c.fillText(line.trim(), x, y + lines * lineH); lines++; }
  return lines;
}
const fmtTime = (s) => `${Math.floor(s / 60)}:${String(Math.floor(s % 60)).padStart(2, '0')}`;

function drawHUD() {
  if (!S.started) return;
  const o = objective(), p = S.player;
  const dist = Math.round(Math.hypot(o.x - p.x, o.y - p.y) / 10);
  // Quest tracker, top-left (panel grows when the objective wraps).
  c.font = 'bold 20.5px Georgia, serif';
  const titleLines = c.measureText(o.title).width > 330 ? 2 : 1;
  panel(18, 16, 392, 92 + titleLines * 24);
  c.textAlign = 'left'; c.textBaseline = 'alphabetic';
  c.fillStyle = '#ffcf5e'; c.font = 'bold 14px Georgia, serif';
  c.fillText('✦ THE LANTERN ROAD — ' + ['I', 'II', 'III', 'IV', 'V', '✦'][S.stage], 36, 42);
  c.fillStyle = '#fff6e0'; c.font = 'bold 20.5px Georgia, serif';
  const used = wrapText(o.title, 36, 70, 330, 24, 2);
  c.fillStyle = '#cdbfe8'; c.font = '15px Georgia, serif';
  c.fillText(`${o.sub} · ${dist} m`, 36, 70 + used * 24 + 4);
  // Compass arrow to the objective.
  const ang = Math.atan2(o.y - p.y, o.x - p.x);
  c.save(); c.translate(376, 52); c.rotate(ang);
  c.fillStyle = '#ffcf5e';
  c.beginPath(); c.moveTo(15, 0); c.lineTo(-9, -8); c.lineTo(-4, 0); c.lineTo(-9, 8);
  c.closePath(); c.fill(); c.restore();
  c.strokeStyle = 'rgba(255,215,140,.5)'; c.lineWidth = 1.6;
  c.beginPath(); c.arc(376, 52, 21, 0, TAU); c.stroke();
  // Clock + shards, top-right.
  panel(W - 296, 16, 278, 52, 14);
  const sunA = (S.dayT - 0.25) * TAU;
  c.fillStyle = darkness() > 0.3 ? '#e8ecff' : '#ffd98a';
  c.beginPath(); c.arc(W - 266, 42, 11, 0, TAU); c.fill();
  if (darkness() > 0.3) { c.fillStyle = 'rgba(34,27,52,.9)'; c.beginPath(); c.arc(W - 260, 38, 9, 0, TAU); c.fill(); }
  c.strokeStyle = 'rgba(255,215,140,.6)'; c.lineWidth = 2;
  c.beginPath(); c.arc(W - 266, 42, 17, Math.PI, TAU); c.stroke();
  c.fillStyle = '#ffe9a8'; c.beginPath();
  c.arc(W - 266 + Math.cos(sunA) * 17, 42 + Math.sin(sunA) * 17 * 0.55, 3.4, 0, TAU); c.fill();
  c.fillStyle = '#fff6e0'; c.font = 'bold 17px Georgia, serif';
  c.fillText(phaseName(), W - 240, 40);
  c.fillStyle = '#aee6ff'; c.font = 'bold 16px Georgia, serif';
  c.fillText(`◆ shards ${S.shardsGot.size}/5`, W - 240, 61);
  if (S.stage >= 3) {
    c.fillStyle = '#ffcf5e'; c.font = 'bold 15.5px Georgia, serif'; c.textAlign = 'right';
    c.fillText(`✦ lanterns ${S.lanternsLit.size}/3`, W - 34, 61); c.textAlign = 'left';
  }
  // Controls hint, bottom-left.
  panel(18, H - 58, 470, 42, 12, 'rgba(34,27,52,.68)');
  c.fillStyle = '#e6dcf5'; c.font = '14.5px Georgia, serif';
  c.fillText('WASD move · Shift sprint · E interact · F ride · M map · H help · click = pin', 34, H - 31);
  // Speedometer while driving / rowing.
  if (p.mode !== 'foot') {
    const sp = p.mode === 'scooter' ? Math.hypot(S.scooter.vx, S.scooter.vy)
                                    : Math.hypot(S.boat.vx, S.boat.vy);
    const kmh = Math.round(sp * 0.115);
    panel(W / 2 - 128, H - 92, 256, 66, 16);
    c.textAlign = 'center';
    c.fillStyle = '#ffcf5e'; c.font = 'bold 13px Georgia, serif';
    c.fillText(p.mode === 'scooter' ? '✦ PUFFCART ✦' : '✦ ROWBOAT ✦', W / 2, H - 66);
    c.fillStyle = '#fff6e0'; c.font = 'bold 27px Georgia, serif';
    c.fillText(`${kmh} km/h`, W / 2, H - 38);
    c.fillStyle = 'rgba(255,255,255,.18)';
    c.beginPath(); c.roundRect(W / 2 - 104, H - 32, 208, 6, 3); c.fill();
    c.fillStyle = '#ff9e4e';
    c.beginPath(); c.roundRect(W / 2 - 104, H - 32, 208 * Math.min(1, sp / 585), 6, 3); c.fill();
    c.textAlign = 'left';
  }
  // Interact prompt.
  const prompt = promptText();
  if (prompt && !S.mapOpen) {
    c.font = 'bold 18px Georgia, serif';
    const w = c.measureText(prompt).width + 44;
    panel(W / 2 - w / 2, H - 148, w, 42, 21, 'rgba(52,38,20,.92)');
    c.fillStyle = '#ffe9bb'; c.textAlign = 'center';
    c.fillText(prompt, W / 2, H - 121); c.textAlign = 'left';
  }
  drawMinimap();
  // Toast banner.
  if (S.toast && S.t < S.toast.until && !S.mapOpen) {
    const left = S.toast.until - S.t;
    c.save(); c.globalAlpha = Math.min(1, left / 0.7);
    c.font = 'bold 27px Georgia, serif';
    const w = Math.max(c.measureText(S.toast.title).width,
                       c.measureText(S.toast.sub).width * 0.72) + 72;
    panel(W / 2 - w / 2, 138, w, S.toast.sub ? 84 : 58, 18, 'rgba(44,32,66,.92)');
    c.textAlign = 'center'; c.fillStyle = '#ffe9a8';
    c.fillText(S.toast.title, W / 2, 176);
    if (S.toast.sub) {
      c.fillStyle = '#e6dcf5'; c.font = '16.5px Georgia, serif';
      c.fillText(S.toast.sub, W / 2, 203);
    }
    c.restore(); c.textAlign = 'left';
  }
  if (S.dialogue) drawDialogue();
  if (S.victory) drawVictory();
}

function drawMinimap() {
  const mw = 238, mh = 176, mx = W - mw - 18, my = H - mh - 18;
  panel(mx - 6, my - 6, mw + 12, mh + 12, 16, 'rgba(34,27,52,.88)');
  const sx = (x) => mx + x / WORLD.w * mw, sy = (y) => my + y / WORLD.h * mh;
  c.save();
  c.beginPath(); c.roundRect(mx, my, mw, mh, 10); c.clip();
  c.fillStyle = '#4c7a44'; c.fillRect(mx, my, mw, mh);
  c.fillStyle = '#3d6b3a'; c.beginPath(); c.ellipse(sx(1820), sy(1760), 36, 30, 0, 0, TAU); c.fill();
  c.fillStyle = '#d9a856'; c.fillRect(sx(3150), sy(2280), mw, mh);
  c.fillStyle = '#e8f2fa'; c.fillRect(sx(2750), my, mw, sy(1020) - my);
  c.fillStyle = '#3fa8c9'; c.fillRect(sx(4860), my, mw, mh);
  c.beginPath(); c.ellipse(sx(LAKE.x), sy(LAKE.y), LAKE.rx / WORLD.w * mw, LAKE.ry / WORLD.h * mh, 0, 0, TAU);
  c.fillStyle = '#57b4d4'; c.fill();
  c.strokeStyle = '#57b4d4'; c.lineWidth = 4; c.lineCap = 'round';
  c.beginPath(); RIVER.forEach(([x, y], i) => i ? c.lineTo(sx(x), sy(y)) : c.moveTo(sx(x), sy(y))); c.stroke();
  c.strokeStyle = 'rgba(240,214,160,.9)'; c.lineWidth = 2.2;
  for (const road of ROADS) {
    c.beginPath(); road.forEach(([x, y], i) => i ? c.lineTo(sx(x), sy(y)) : c.moveTo(sx(x), sy(y))); c.stroke();
  }
  for (const lm of LANDMARKS) {
    c.fillStyle = '#ffe9bb'; c.beginPath(); c.arc(sx(lm.x), sy(lm.y), 3.2, 0, TAU); c.fill();
    c.strokeStyle = 'rgba(90,60,20,.8)'; c.lineWidth = 1; c.stroke();
  }
  const o = objective();
  const pulse = 6 + Math.sin(S.t * 4) * 2.4;
  c.strokeStyle = '#ffcf5e'; c.lineWidth = 2.6;
  c.beginPath(); c.arc(sx(o.x), sy(o.y), pulse, 0, TAU); c.stroke();
  c.fillStyle = '#ffcf5e'; c.beginPath(); c.arc(sx(o.x), sy(o.y), 3.6, 0, TAU); c.fill();
  if (S.pin) { c.fillStyle = '#ff9e4e'; c.beginPath(); c.arc(sx(S.pin.x), sy(S.pin.y), 4, 0, TAU); c.fill(); }
  // Player arrow.
  const p = S.player;
  const ang = p.mode === 'scooter' ? S.scooter.angle : p.dir > 0 ? 0 : Math.PI;
  c.save(); c.translate(sx(p.x), sy(p.y)); c.rotate(ang);
  c.fillStyle = '#ffffff'; c.strokeStyle = '#2e8b8b'; c.lineWidth = 2;
  c.beginPath(); c.moveTo(9, 0); c.lineTo(-6, -5.5); c.lineTo(-3, 0); c.lineTo(-6, 5.5);
  c.closePath(); c.fill(); c.stroke(); c.restore();
  c.restore();
  c.fillStyle = 'rgba(34,27,52,.78)';
  c.beginPath(); c.roundRect(mx + 8, my + 8, 148, 22, 11); c.fill();
  c.fillStyle = '#ffe9bb'; c.font = 'bold 12.5px Georgia, serif'; c.textAlign = 'center';
  c.fillText('EMBERFALL VALE · M', mx + 82, my + 23);
  c.textAlign = 'left';
}

function drawDialogue() {
  const { npc, i } = S.dialogue;
  const w = 820, x = W / 2 - w / 2, y = H - 196;
  panel(x, y, w, 128, 18, 'rgba(40,30,60,.94)');
  c.fillStyle = npc.hue;
  c.beginPath(); c.roundRect(x + 22, y + 20, 64, 64, 14); c.fill();
  c.fillStyle = '#f2c49b'; c.beginPath(); c.arc(x + 54, y + 48, 17, 0, TAU); c.fill();
  c.fillStyle = '#fff6e0'; c.font = 'bold 21px Georgia, serif';
  c.fillText(npc.name, x + 104, y + 42);
  c.fillStyle = '#ffcf5e'; c.font = 'italic 15px Georgia, serif';
  c.fillText(npc.role, x + 104 + c.measureText(npc.name + '  ').width * 1.06, y + 42);
  c.fillStyle = '#f3ecdc'; c.font = '19px Georgia, serif';
  wrapText(npc.lines[i], x + 104, y + 74, w - 140, 25, 2);
  c.fillStyle = '#cdbfe8'; c.font = 'bold 14.5px Georgia, serif'; c.textAlign = 'right';
  c.fillText(`E ▸  ${i + 1}/${npc.lines.length}`, x + w - 24, y + 108);
  c.textAlign = 'left';
}

function drawVictory() {
  const x = 56, y = 408, w = 478, h = 218;
  panel(x, y, w, h, 20, 'rgba(40,30,66,.94)');
  c.textAlign = 'center';
  c.fillStyle = '#ffe9a8'; c.font = 'bold 34px Georgia, serif';
  c.fillText('✦ THE VALE IS LIT ✦', x + w / 2, y + 54);
  c.fillStyle = '#e6dcf5'; c.font = '17.5px Georgia, serif';
  c.fillText('From Lantern Village to Gullwatch Light,', x + w / 2, y + 88);
  c.fillText('every road answers the Frostpeak beacon.', x + w / 2, y + 112);
  c.font = 'bold 19px Georgia, serif'; c.fillStyle = '#fff6e0';
  c.fillText(`Time ${fmtTime(S.elapsed)}   ·   ◆ shards ${S.shardsGot.size}/5   ·   lanterns ${S.lanternsLit.size}/3`,
             x + w / 2, y + 152);
  c.fillStyle = '#ffcf5e'; c.font = 'bold 16.5px Georgia, serif';
  c.fillText('Press Enter to keep roaming the vale', x + w / 2, y + 188);
  c.textAlign = 'left';
}

// ------------------------------------------------------------- parchment map
function drawMap() {
  c.fillStyle = 'rgba(18,13,32,.66)'; c.fillRect(0, 0, W, H);
  const x = 42, y = 30, w = W - 84, h = H - 60;
  const g = c.createRadialGradient(W / 2, H / 2, 120, W / 2, H / 2, 780);
  g.addColorStop(0, '#f4e3ba'); g.addColorStop(0.75, '#ecd6a4'); g.addColorStop(1, '#dfc084');
  c.fillStyle = g; c.beginPath(); c.roundRect(x, y, w, h, 18); c.fill();
  c.strokeStyle = '#8a6a38'; c.lineWidth = 3.4; c.stroke();
  c.strokeStyle = 'rgba(138,106,56,.55)'; c.lineWidth = 1.6;
  c.beginPath(); c.roundRect(x + 12, y + 12, w - 24, h - 24, 12); c.stroke();
  c.textAlign = 'center';
  c.fillStyle = '#5d4020'; c.font = 'bold 34px Georgia, serif';
  c.fillText('✦  EMBERFALL VALE  ✦', x + w / 2 - 110, y + 52);
  c.font = 'italic 16px Georgia, serif'; c.fillStyle = '#7a5a30';
  c.fillText('the Lantern Road, drawn by a courier who walked and rode every mile', x + w / 2 - 110, y + 78);
  // Map viewport (left) + legend (right).
  const mx = x + 36, my = y + 96, mw = 852, mh = h - 140;
  const sx = (wx) => mx + wx / WORLD.w * mw, sy = (wy) => my + wy / WORLD.h * mh;
  c.save();
  c.beginPath(); c.roundRect(mx, my, mw, mh, 12); c.clip();
  c.fillStyle = '#a8c686'; c.fillRect(mx, my, mw, mh);
  const blobMap = (wx, wy, rx, ry, col) => {
    c.fillStyle = col; c.beginPath();
    c.ellipse(sx(wx), sy(wy), rx / WORLD.w * mw, ry / WORLD.h * mh, 0, 0, TAU); c.fill();
  };
  blobMap(1820, 1760, 800, 660, '#6d9c5a');
  blobMap(1960, 3000, 580, 460, '#7aa864');
  blobMap(1120, 1560, 450, 350, '#b8d194');
  c.fillStyle = '#e8c078'; c.fillRect(sx(3150), sy(2250), mw, mh);
  blobMap(3860, 2920, 780, 540, '#eec887');
  blobMap(4100, 300, 1500, 620, '#eef5fb');
  blobMap(3320, 560, 620, 460, '#ffffff');
  c.fillStyle = '#8fc8dd'; c.fillRect(sx(4850), my, mw, mh);
  blobMap(LAKE.x, LAKE.y, LAKE.rx, LAKE.ry, '#7fc4de');
  c.strokeStyle = '#7fc4de'; c.lineWidth = 13; c.lineCap = 'round'; c.lineJoin = 'round';
  c.beginPath(); RIVER.forEach(([rx, ry], i) => i ? c.lineTo(sx(rx), sy(ry)) : c.moveTo(sx(rx), sy(ry))); c.stroke();
  // Roads, then the golden route to the objective.
  c.strokeStyle = '#b08a54'; c.lineWidth = 5;
  for (const road of ROADS) {
    c.beginPath(); road.forEach(([rx, ry], i) => i ? c.lineTo(sx(rx), sy(ry)) : c.moveTo(sx(rx), sy(ry))); c.stroke();
  }
  c.strokeStyle = '#f7ecd2'; c.lineWidth = 2.4;
  for (const road of ROADS) {
    c.beginPath(); road.forEach(([rx, ry], i) => i ? c.lineTo(sx(rx), sy(ry)) : c.moveTo(sx(rx), sy(ry))); c.stroke();
  }
  const o = objective(), p = S.player;
  c.strokeStyle = '#d98a1e'; c.lineWidth = 4.4; c.setLineDash([1, 13]); c.lineDashOffset = -S.t * 46;
  c.beginPath(); c.moveTo(sx(p.x), sy(p.y));
  c.quadraticCurveTo(sx((p.x + o.x) / 2), sy((p.y + o.y) / 2) - 34, sx(o.x), sy(o.y));
  c.stroke(); c.setLineDash([]);
  // Decorative biome glyphs: pines, dunes, waves.
  c.fillStyle = 'rgba(46,90,52,.75)';
  for (let i = 0; i < 26; i++) {
    const px = sx(1300 + (i * 197) % 1150), py = sy(1180 + (i * 149) % 1150);
    c.beginPath(); c.moveTo(px, py - 11); c.lineTo(px + 7, py + 6); c.lineTo(px - 7, py + 6);
    c.closePath(); c.fill();
  }
  c.strokeStyle = 'rgba(170,115,45,.7)'; c.lineWidth = 2.4;
  for (let i = 0; i < 6; i++) {
    c.beginPath(); c.arc(sx(3450 + i * 210), sy(3350 - (i % 3) * 260), 26, Math.PI * 1.08, Math.PI * 1.92); c.stroke();
  }
  c.strokeStyle = 'rgba(255,255,255,.85)';
  for (let i = 0; i < 7; i++) {
    const wx = sx(4980), wy = sy(420 + i * 470);
    c.beginPath(); c.arc(wx - 16, wy, 13, Math.PI * 1.05, Math.PI * 1.95);
    c.arc(wx + 12, wy, 13, Math.PI * 1.05, Math.PI * 1.95); c.stroke();
  }
  c.restore();
  c.strokeStyle = '#8a6a38'; c.lineWidth = 2.4;
  c.beginPath(); c.roundRect(mx, my, mw, mh, 12); c.stroke();
  // Landmark icons + labels.
  const glyph = { village: '⌂', windmill: '✳', lake: '≈', forest: '♣', bridge: '═',
                  grove: '✿', canyon: '∩', ruin: '♜', peak: '▲', lighthouse: '✦' };
  const labelOff = { village: [0, 26], windmill: [-64, -6], lake: [0, -34], forest: [0, 30],
    bridge: [6, 30], grove: [0, 28], canyon: [0, 30], thornkeep: [0, -26],
    frostpeak: [0, -30], lighthouse: [-58, -24] };
  for (const lm of LANDMARKS) {
    const lx = sx(lm.x), ly = sy(lm.y);
    c.fillStyle = '#fff8e6'; c.strokeStyle = '#8a6a38'; c.lineWidth = 2;
    c.beginPath(); c.arc(lx, ly, 14, 0, TAU); c.fill(); c.stroke();
    c.fillStyle = '#7a4a1e'; c.font = 'bold 16px Georgia, serif';
    c.fillText(glyph[lm.kind] || '•', lx, ly + 5.5);
    const [ox, oy] = labelOff[lm.id] || [0, 26];
    c.font = 'bold 16.5px Georgia, serif';
    const tw = c.measureText(lm.name).width;
    c.fillStyle = 'rgba(247,236,205,.88)';
    c.beginPath(); c.roundRect(lx + ox - tw / 2 - 7, ly + oy - 12, tw + 14, 24, 8); c.fill();
    c.fillStyle = '#4e3418'; c.fillText(lm.name, lx + ox, ly + oy + 5.5);
  }
  // Objective star + player marker + pin.
  const pulse = 13 + Math.sin(S.t * 4) * 3.4;
  c.strokeStyle = '#d98a1e'; c.lineWidth = 3.4;
  c.beginPath(); c.arc(sx(o.x), sy(o.y), pulse + 8, 0, TAU); c.stroke();
  c.fillStyle = '#e8a32e'; c.font = 'bold 27px Georgia, serif';
  c.fillText('★', sx(o.x), sy(o.y) + 9);
  if (S.pin) { c.fillStyle = '#c95f2e'; c.font = 'bold 21px Georgia, serif'; c.fillText('⚑', sx(S.pin.x), sy(S.pin.y) + 7); }
  c.save(); c.translate(sx(p.x), sy(p.y));
  c.rotate(p.mode === 'scooter' ? S.scooter.angle : p.dir > 0 ? 0 : Math.PI);
  c.fillStyle = '#2e8b8b'; c.strokeStyle = '#fff8e6'; c.lineWidth = 2.4;
  c.beginPath(); c.moveTo(15, 0); c.lineTo(-10, -9); c.lineTo(-5, 0); c.lineTo(-10, 9);
  c.closePath(); c.fill(); c.stroke(); c.restore();
  c.fillStyle = '#2e6464'; c.font = 'bold 14.5px Georgia, serif';
  c.fillText('you', sx(p.x) - 26, sy(p.y) + 24);
  // Compass rose.
  const cxp = mx + mw - 54, cyp = my + 72;
  c.strokeStyle = '#8a6a38'; c.lineWidth = 1.8;
  c.beginPath(); c.arc(cxp, cyp, 34, 0, TAU); c.stroke();
  for (let i = 0; i < 4; i++) {
    const a = i * Math.PI / 2 - Math.PI / 2;
    c.fillStyle = i === 0 ? '#b5502f' : '#8a6a38';
    c.beginPath(); c.moveTo(cxp + Math.cos(a) * 32, cyp + Math.sin(a) * 32);
    c.lineTo(cxp + Math.cos(a + 2.7) * 11, cyp + Math.sin(a + 2.7) * 11);
    c.lineTo(cxp + Math.cos(a - 2.7) * 11, cyp + Math.sin(a - 2.7) * 11);
    c.closePath(); c.fill();
  }
  c.fillStyle = '#5d4020'; c.font = 'bold 17px Georgia, serif';
  c.fillText('N', cxp, cyp - 42);
  // Legend / quest panel on the right.
  const lx = mx + mw + 28, lw = w - mw - 100;
  c.textAlign = 'left';
  c.fillStyle = '#5d4020'; c.font = 'bold 21px Georgia, serif';
  c.fillText('Current errand', lx, my + 26);
  c.font = 'bold 17.5px Georgia, serif'; c.fillStyle = '#7a4a1e';
  wrapText(o.title, lx, my + 56, lw, 23, 3);
  c.font = '15.5px Georgia, serif'; c.fillStyle = '#6d4c26';
  wrapText(o.sub, lx, my + 128, lw, 21, 2);
  const dist = Math.round(Math.hypot(o.x - p.x, o.y - p.y) / 10);
  c.font = 'bold 16px Georgia, serif'; c.fillStyle = '#b5502f';
  c.fillText(`★ ${dist} m by the golden route`, lx, my + 178);
  c.strokeStyle = 'rgba(138,106,56,.6)'; c.lineWidth = 1.6;
  c.beginPath(); c.moveTo(lx, my + 198); c.lineTo(lx + lw, my + 198); c.stroke();
  c.fillStyle = '#5d4020'; c.font = 'bold 19px Georgia, serif';
  c.fillText('Legend', lx, my + 230);
  const rows = [
    ['★', 'your objective', '#e8a32e'], ['➤', 'you, the courier', '#2e8b8b'],
    ['⌂', 'village & houses', '#7a4a1e'], ['♣', 'Pinewood Forest', '#3d6b3a'],
    ['▲', 'Frostpeak beacon', '#5d7a9e'], ['✦', 'Gullwatch Light', '#b5502f'],
    ['◆', `star shards ${S.shardsGot.size}/5`, '#2e7ab8'],
    ['⚑', 'your golden pin (click)', '#c95f2e'],
  ];
  rows.forEach(([glyphCh, label, col], i) => {
    c.fillStyle = col; c.font = 'bold 18px Georgia, serif';
    c.fillText(glyphCh, lx + 2, my + 258 + i * 28);
    c.fillStyle = '#5d4020'; c.font = '15.5px Georgia, serif';
    c.fillText(label, lx + 34, my + 258 + i * 28);
  });
  c.font = 'italic 14.5px Georgia, serif'; c.fillStyle = '#7a5a30';
  wrapText('Cross on foot, by Puffcart (F), or row Mirror Lake. The Senn is crossed at the stone bridge.',
           lx, my + 258 + rows.length * 28 + 10, lw, 19, 3);
  c.textAlign = 'center'; c.fillStyle = '#5d4020'; c.font = 'bold 15.5px Georgia, serif';
  c.fillText('M / Tab / Esc — close the map', x + w / 2, y + h - 24);
  c.textAlign = 'left';
}

// ---------------------------------------------------------------- title/help
function drawTitle() {
  const g = c.createLinearGradient(0, 0, 0, H);
  g.addColorStop(0, 'rgba(26,18,48,.42)'); g.addColorStop(0.55, 'rgba(26,18,48,.18)');
  g.addColorStop(1, 'rgba(26,18,48,.72)');
  c.fillStyle = g; c.fillRect(0, 0, W, H);
  c.textAlign = 'center';
  c.fillStyle = 'rgba(255,207,94,.95)'; c.font = 'bold 19px Georgia, serif';
  c.fillText('✦  A N   O P E N - W O R L D   C O U R I E R   A D V E N T U R E  ✦', W / 2, 92);
  c.save();
  c.shadowColor = 'rgba(20,10,40,.85)'; c.shadowBlur = 22; c.shadowOffsetY = 5;
  c.fillStyle = '#fff3d6'; c.font = 'bold 92px Georgia, serif';
  c.fillText('EMBERFALL VALE', W / 2, 182);
  c.font = 'italic bold 40px Georgia, serif'; c.fillStyle = '#ffcf5e';
  c.fillText('— The Lantern Road —', W / 2, 236);
  c.restore();
  c.fillStyle = '#f3ecdc'; c.font = '19.5px Georgia, serif';
  c.fillText('One seamless vale, ten landmarks: gather five fallen star shards, deliver the parcel,', W / 2, 288);
  c.fillText('relight the Lantern Road and kindle the Frostpeak beacon — on foot, by steam Puffcart, or by rowboat.', W / 2, 316);
  // Controls card.
  panel(W / 2 - 360, 352, 720, 150, 18, 'rgba(34,27,52,.82)');
  const rows = [
    ['WASD / Arrows', 'walk & drive'], ['Shift', 'sprint'], ['E', 'talk · light · kindle'],
    ['F', 'ride Puffcart / rowboat'], ['M / Tab', 'parchment map'], ['Mouse click', 'drop a golden pin'],
    ['H', 'help'], ['B', 'sound on/off'],
  ];
  c.textAlign = 'left';
  rows.forEach(([key, what], i) => {
    const col = i % 2, row = Math.floor(i / 2);
    const rx = W / 2 - 330 + col * 360, ry = 392 + row * 34;
    c.fillStyle = '#ffcf5e'; c.font = 'bold 16.5px Georgia, serif';
    c.fillText(key, rx, ry);
    c.fillStyle = '#e6dcf5'; c.font = '16px Georgia, serif';
    c.fillText(what, rx + 138, ry);
  });
  c.textAlign = 'center';
  const pulse = 0.72 + Math.sin(S.t * 3.4) * 0.28;
  c.save(); c.globalAlpha = pulse;
  c.fillStyle = '#ffe9a8'; c.font = 'bold 30px Georgia, serif';
  c.fillText('Press Enter or click to begin', W / 2, 578);
  c.restore();
  c.fillStyle = 'rgba(230,220,245,.85)'; c.font = '15.5px Georgia, serif';
  c.fillText('Elder Mira waits on the Lantern Village green · the Puffcart is parked by the signpost', W / 2, 616);
  c.textAlign = 'left';
}
function drawHelp() {
  c.fillStyle = 'rgba(18,13,32,.62)'; c.fillRect(0, 0, W, H);
  panel(W / 2 - 340, 110, 680, 500, 20, 'rgba(40,30,60,.96)');
  c.textAlign = 'center';
  c.fillStyle = '#ffe9a8'; c.font = 'bold 34px Georgia, serif';
  c.fillText('✦ How to courier ✦', W / 2, 168);
  c.textAlign = 'left'; c.font = '18px Georgia, serif'; c.fillStyle = '#f3ecdc';
  const lines = [
    'WASD / Arrows — walk, drive the Puffcart, row the boat',
    'Shift — sprint on foot        E — talk, light lanterns, kindle',
    'F — climb into / out of the Puffcart or the Mirror Lake rowboat',
    'M / Tab — parchment map of the whole vale     H — this help',
    'Mouse — aim your lantern glow; click to drop a golden pin',
    'B — sound on/off (every chime is generated, no audio files)',
    '',
    'Follow the golden dotted route to your objective; the quest',
    'tracker (top-left) names it and counts the metres. The vale is',
    'one seamless world — village, pine forest, river bridge, mirror',
    'lake, mushroom grove, desert canyon, ruined keep, lighthouse',
    'coast and snowy Frostpeak. Water blocks feet and wheels: cross',
    'the River Senn at the stone bridge, or row Mirror Lake.',
    '',
    'Day turns to dusk to night; lanterns and windows wake as it',
    'darkens, and fireflies come out. Deer and foxes wander — a',
    'fast Puffcart startles them, so ease off near wildlife.',
  ];
  lines.forEach((line, i) => c.fillText(line, W / 2 - 300, 216 + i * 25.5));
  c.textAlign = 'center'; c.fillStyle = '#ffcf5e'; c.font = 'bold 16.5px Georgia, serif';
  c.fillText('H / Esc — back to the road', W / 2, 578);
  c.textAlign = 'left';
}

// ------------------------------------------------------- screenshot states
// ?shot=cover|map|drive|summit pins a composed, seeded scene so the four
// store screenshots are real renders of real game states.
function applyShot() {
  if (!shot) return;
  shotLock = true;
  S.started = true; S.toast = null;
  if (shot === 'cover') {
    // Golden hour on the village edge: courier + Puffcart foreground on the
    // Lantern Road, market and houses left, golden route curving north-east
    // toward the Pinewood shard, signpost readable, deer and fox about.
    S.stage = 1; S.shardsGot = new Set(['s2', 's3', 's4']); S.dayT = 0.705;
    S.player.x = 1412; S.player.y = 2548; S.player.dir = 1;
    S.scooter.x = 1548; S.scooter.y = 2522; S.scooter.angle = -0.14;
    S.cam.x = 1245; S.cam.y = 2428; S.cam.zoom = 0.92;
    S.elapsed = 214;
    S.animals[0].x = 1585; S.animals[0].y = 2325; S.animals[0].dir = -1;
    S.animals[3].x = 1510; S.animals[3].y = 2785; S.animals[3].dir = 1;
  } else if (shot === 'map') {
    S.stage = 2; S.shardsGot = new Set(['s1', 's2', 's3', 's4', 's5']); S.dayT = 0.46;
    S.player.x = 2420; S.player.y = 2380; S.player.dir = 1;
    S.scooter.x = 2506; S.scooter.y = 2452; S.scooter.angle = 0.06;
    S.cam.x = 2420; S.cam.y = 2350; S.cam.zoom = 0.95;
    S.mapOpen = true; S.elapsed = 486;
  } else if (shot === 'drive') {
    S.stage = 3; S.shardsGot = new Set(['s1', 's2', 's3', 's4', 's5']); S.dayT = 0.79;
    lanternState[2].lit = true; S.lanternsLit = new Set([lanternState[2]]);
    S.player.mode = 'scooter';
    // Starts mid-bridge at speed; the render lands just east of the deck,
    // headlight cone on the road, lit lanterns and signpost ahead.
    S.scooter.x = 2362; S.scooter.y = 2374; S.scooter.angle = -0.03;
    S.scooter.vx = 505; S.scooter.vy = -16;
    S.player.x = S.scooter.x; S.player.y = S.scooter.y; S.player.dir = 1;
    S.cam.x = 2595; S.cam.y = 2302; S.cam.zoom = 0.95;
    S.elapsed = 612;
    S.animals[4].x = 3080; S.animals[4].y = 2500; S.animals[4].dir = 1;
  } else if (shot === 'summit') {
    S.stage = 5; S.victory = true;
    S.shardsGot = new Set(['s1', 's2', 's3', 's4', 's5']);
    for (const l of lanternState) if (l.quest) { l.lit = true; S.lanternsLit.add(l); }
    S.dayT = 0.93; S.elapsed = 754;
    S.player.x = 3252; S.player.y = 508; S.player.dir = 1;
    S.scooter.x = 3108; S.scooter.y = 652; S.scooter.angle = -0.5;
    S.cam.x = 3330; S.cam.y = 528; S.cam.zoom = 0.98;
  }
  // Freeze ambient motion sources that would blur composition between loads.
  S.birds.forEach((b, i) => { b.x = S.cam.x - 520 + i * 150; b.y = S.cam.y - 300 + (i % 3) * 60; });
}

// --------------------------------------------------------------------- loop
function render() {
  const v = view();
  c.setTransform(1, 0, 0, 1, 0, 0);
  c.fillStyle = '#5c9a47'; c.fillRect(0, 0, W, H);
  c.setTransform(S.cam.zoom, 0, 0, S.cam.zoom,
                 W / 2 - S.cam.x * S.cam.zoom, H / 2 - S.cam.y * S.cam.zoom);
  drawGround(v);
  drawRoute();
  drawEntities(v);
  drawLandmarkLabels(v);
  c.setTransform(1, 0, 0, 1, 0, 0);
  drawAtmosphere();
  if (!S.started) drawTitle();
  else {
    drawHUD();
    if (S.mapOpen) drawMap();
    if (S.helpOpen) drawHelp();
  }
}
applyShot();
let last = performance.now();
function frame(now) {
  const dt = Math.min(0.05, (now - last) / 1000);
  last = now;
  update(dt);
  render();
  requestAnimationFrame(frame);
}
requestAnimationFrame(frame);
// Handle for automated playability checks (read-only state snapshot).
window.__emberfall = () => ({
  started: S.started, stage: S.stage, shards: S.shardsGot.size,
  lanterns: S.lanternsLit.size, mode: S.player.mode,
  x: Math.round(S.player.x), y: Math.round(S.player.y),
  objective: objective().title, victory: S.victory, mapOpen: S.mapOpen,
  t: Math.round(S.t * 10) / 10, dayT: Math.round(S.dayT * 1000) / 1000,
});
console.log('Emberfall Vale ready — press Enter to begin.');
