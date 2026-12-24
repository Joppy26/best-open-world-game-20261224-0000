// Emberfall Vale — world definition.
// One seamless 5200x3800 vale: village, pine forest, a river with a stone
// bridge, a mirror lake, a desert canyon, a snow peak, a ruined keep and a
// lighthouse coast, all joined by the Lantern Road. Everything is placed
// from a fixed seed so the world (and every screenshot) is deterministic.

export const WORLD = { w: 5200, h: 3800 };

// Deterministic PRNG (mulberry32) so ?seed= fully decides decoration.
export function rng(seed) {
  let a = seed >>> 0;
  return () => {
    a |= 0; a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

// Named places. `kind` drives the map icon; x/y is the label anchor.
export const LANDMARKS = [
  { id: 'village',    name: 'Lantern Village',   x: 900,  y: 2620, kind: 'village' },
  { id: 'windmill',   name: 'Windmill Hill',     x: 1120, y: 1520, kind: 'windmill' },
  { id: 'lake',       name: 'Mirror Lake',       x: 1520, y: 880,  kind: 'lake' },
  { id: 'forest',     name: 'Pinewood Forest',   x: 1820, y: 1760, kind: 'forest' },
  { id: 'bridge',     name: 'Senn Stone Bridge', x: 2420, y: 2380, kind: 'bridge' },
  { id: 'grove',      name: 'Mushroom Grove',    x: 1960, y: 3000, kind: 'grove' },
  { id: 'canyon',     name: 'Sunspire Canyon',   x: 3860, y: 2920, kind: 'canyon' },
  { id: 'thornkeep',  name: 'Old Thornkeep',     x: 3620, y: 1640, kind: 'ruin' },
  { id: 'frostpeak',  name: 'Frostpeak',         x: 3320, y: 470,  kind: 'peak' },
  { id: 'lighthouse', name: 'Gullwatch Light',   x: 4720, y: 1500, kind: 'lighthouse' },
];
export const landmark = (id) => LANDMARKS.find((l) => l.id === id);

// The Lantern Road: one waypoint network. Roads are drawn from these
// polylines, the golden quest route follows them, and lanterns line them.
export const ROADS = [
  // Village -> bridge -> Thornkeep -> lighthouse (the main Lantern Road)
  [[900,2620],[1250,2540],[1650,2460],[2050,2410],[2420,2380],[2850,2320],[3220,2140],[3620,1900],[3620,1640],[3980,1580],[4350,1520],[4720,1500]],
  // Village -> Windmill Hill -> Mirror Lake dock
  [[900,2620],[980,2250],[1060,1880],[1120,1520],[1280,1220],[1460,1040]],
  // Windmill -> Pinewood -> bridge north bank path
  [[1120,1520],[1480,1620],[1820,1760],[2140,2050],[2420,2380]],
  // Village -> Mushroom Grove -> Sunspire Canyon
  [[900,2620],[1300,2820],[1960,3000],[2550,3060],[3200,3000],[3860,2920]],
  // Thornkeep -> Frostpeak summit trail
  [[3620,1640],[3520,1240],[3400,880],[3320,470]],
  // Canyon -> Thornkeep desert track
  [[3860,2920],[3800,2400],[3680,2000],[3620,1640]],
];

// River Senn runs north-south and is crossed at the stone bridge.
export const RIVER = [[2620,-80],[2500,500],[2560,1100],[2440,1700],[2420,2380],[2500,3000],[2400,3600],[2480,3900]];
export const LAKE = { x: 1520, y: 820, rx: 560, ry: 330 };
export const BRIDGE = { x: 2420, y: 2380, w: 340, h: 118 }; // walkable deck over the river
export const DOCK = { x: 1460, y: 1080, w: 46, h: 170 };     // lake dock, boat moored here
export const SEA_X = 4880;                                   // coast east of the lighthouse

// Village houses (roof colour, size) around the market green.
export const HOUSES = [
  { x: 700, y: 2440, w: 150, h: 110, roof: '#b5502f', wall: '#f2dfba' },
  { x: 980, y: 2400, w: 170, h: 120, roof: '#8c3b4a', wall: '#f6e7c8' },
  { x: 660, y: 2760, w: 160, h: 115, roof: '#3f6d8e', wall: '#efe0c0' },
  { x: 1020, y: 2820, w: 150, h: 110, roof: '#c47b32', wall: '#f2dfba' },
  { x: 820, y: 2320, w: 130, h: 100, roof: '#5d7a3a', wall: '#f6e7c8' },
  { x: 1180, y: 2640, w: 140, h: 105, roof: '#7a4a8c', wall: '#efe0c0' },
];
export const STALLS = [
  { x: 830, y: 2580, c: '#d9534f' }, { x: 960, y: 2660, c: '#2e8b8b' }, { x: 860, y: 2720, c: '#e0a32e' },
];

// People of the vale. Dialogue lines advance with E.
export const NPCS = [
  { id: 'mira', name: 'Elder Mira', role: 'Village Elder', x: 905, y: 2545, hue: '#7a4a8c', hat: 'bun',
    lines: ['Ah, little courier. The vale has gone dim, and my old knees refuse the Lantern Road.',
            'Five star shards fell across Emberfall Vale last night. Gather them, and the road will remember its light.',
            'Take the Puffcart by the signpost — F to climb in. Follow the golden route, and press M whenever you need the map.'] },
  { id: 'bram', name: 'Bram', role: 'Blacksmith', x: 760, y: 2660, hue: '#8c4a2f', hat: 'cap',
    lines: ['Mind the river, courier. The Senn only lets you cross at the stone bridge — unless you take the rowboat at Mirror Lake.',
            'Shift to sprint, F for the Puffcart. She puffs, she rattles, she flies.'] },
  { id: 'pip', name: 'Pip', role: 'Shard Spotter', x: 1080, y: 2560, hue: '#2e8b8b', hat: 'hood',
    lines: ['I saw one shard glitter in Pinewood Forest! And one by the windmill!',
            'Click anywhere to drop a golden pin. Even grown-ups get lost, you know.'] },
  { id: 'sella', name: 'Keeper Sella', role: 'Lighthouse Keeper', x: 4660, y: 1585, hue: '#b5502f', hat: 'bun',
    lines: ['A parcel? For me? Lantern oil and dried plums — Elder Mira never forgets.',
            'When the road lanterns burn again, climb Frostpeak and light the summit beacon. The whole vale will see it.'] },
  { id: 'wren', name: 'Old Wren', role: 'Mushroom Hermit', x: 1900, y: 2920, hue: '#5d7a3a', hat: 'hood',
    lines: ['The grove glows after dusk, courier. So do the shards. Follow the sparkle.',
            'Deer here fear nothing. Foxes fear less. Mind you do not step on either.'] },
];

// Five fallen star shards, one per far-flung landmark.
export const SHARDS = [
  { id: 's1', x: 1840, y: 1680, place: 'Pinewood Forest' },
  { id: 's2', x: 1180, y: 1440, place: 'Windmill Hill' },
  { id: 's3', x: 1520, y: 1120, place: 'Mirror Lake dock' },
  { id: 's4', x: 2020, y: 3060, place: 'Mushroom Grove' },
  { id: 's5', x: 3920, y: 2840, place: 'Sunspire Arch' },
];

// Road lanterns: three quest lanterns on the Lantern Road east of the
// bridge, plus decorative ones that light themselves at dusk.
export const LANTERNS = [
  { x: 1280, y: 2480, quest: false }, { x: 2050, y: 2330, quest: false },
  { x: 2880, y: 2240, quest: true },  { x: 3300, y: 2050, quest: true },
  { x: 3980, y: 1500, quest: true },  { x: 1020, y: 2050, quest: false },
  { x: 3200, y: 2920, quest: false }, { x: 3520, y: 1180, quest: false },
];

export const BEACON = { x: 3320, y: 430 };
export const SCOOTER_HOME = { x: 1210, y: 2590 };
export const BOAT_HOME = { x: 1520, y: 1060 };
export const PLAYER_HOME = { x: 948, y: 2578 }; // plaza north of the well, clear of stalls

// Biome test used by decoration, ground painting and footstep sounds.
export function biomeAt(x, y) {
  if (x > SEA_X - 60 + Math.sin(y / 420) * 70) return 'sea';
  const dl = ((x - LAKE.x) / LAKE.rx) ** 2 + ((y - LAKE.y) / LAKE.ry) ** 2;
  if (dl < 1) return 'lake';
  if (y < 980 && x > 2700) return 'snow';
  if (x > 3150 && y > 2250) return 'desert';
  if (x > 4450) return 'coast';
  const df = Math.hypot(x - 1820, y - 1760);
  if (df < 720) return 'forest';
  const dg = Math.hypot(x - 1960, y - 3000);
  if (dg < 520) return 'grove';
  return 'meadow';
}

function distToSeg(px, py, ax, ay, bx, by) {
  const dx = bx - ax, dy = by - ay;
  const t = Math.max(0, Math.min(1, ((px - ax) * dx + (py - ay) * dy) / (dx * dx + dy * dy || 1)));
  return Math.hypot(px - (ax + dx * t), py - (ay + dy * t));
}
export function distToPolyline(x, y, line) {
  let d = Infinity;
  for (let i = 0; i < line.length - 1; i++)
    d = Math.min(d, distToSeg(x, y, line[i][0], line[i][1], line[i + 1][0], line[i + 1][1]));
  return d;
}
export const distToRoad = (x, y) => Math.min(...ROADS.map((r) => distToPolyline(x, y, r)));
export const distToRiver = (x, y) => distToPolyline(x, y, RIVER);

export function isWater(x, y) {
  if (biomeAt(x, y) === 'sea' || biomeAt(x, y) === 'lake') return true;
  return distToRiver(x, y) < 78;
}
export function onBridge(x, y) {
  return Math.abs(x - BRIDGE.x) < BRIDGE.w / 2 && Math.abs(y - BRIDGE.y) < BRIDGE.h / 2;
}
export function onDock(x, y) {
  return Math.abs(x - DOCK.x) < DOCK.w / 2 + 14 && Math.abs(y - DOCK.y) < DOCK.h / 2;
}

// Seeded decoration: trees, rocks, flowers, cacti, mushrooms, grass tufts.
// Kept off roads, water and the village green so routes stay readable.
export function generateDecor(seed = 7) {
  const rand = rng(seed * 100003 + 17);
  const items = [];
  const clear = (x, y, pad = 95) =>
    distToRoad(x, y) > pad && !isWater(x, y) &&
    Math.hypot(x - 900, y - 2620) > 330 && Math.hypot(x - 3320, y - 450) > 190 &&
    Math.hypot(x - 4720, y - 1500) > 200;
  const scatter = (n, make) => {
    for (let i = 0; i < n; i++) {
      const x = 80 + rand() * (WORLD.w - 160), y = 80 + rand() * (WORLD.h - 160);
      const item = make(x, y);
      if (item) items.push(item);
    }
  };
  scatter(1500, (x, y) => { // ground texture: patches, tufts, flowers, pebbles
    const b = biomeAt(x, y);
    if (b === 'sea' || b === 'lake') return null;
    const r = rand();
    if (r < 0.42) return { kind: 'patch', x, y, s: 40 + rand() * 110, a: rand() * 6.28, v: rand() };
    if (r < 0.72) return { kind: 'tuft', x, y, s: 0.7 + rand() * 0.9, v: rand() };
    if (r < 0.88 && (b === 'meadow' || b === 'grove'))
      return { kind: 'flower', x, y, s: 0.8 + rand() * 0.7, v: rand() };
    return { kind: 'pebble', x, y, s: 0.6 + rand(), v: rand() };
  });
  scatter(1150, (x, y) => { // tall things, sorted by y at draw time
    const b = biomeAt(x, y);
    if (b === 'sea' || b === 'lake' || !clear(x, y)) return null;
    const r = rand();
    if (b === 'forest') return r < 0.86 ? { kind: 'pine', x, y, s: 0.85 + rand() * 0.75, v: rand(), solid: 20 }
                                        : { kind: 'rock', x, y, s: 0.7 + rand(), v: rand(), solid: 22 };
    if (b === 'snow') return r < 0.55 ? { kind: 'snowpine', x, y, s: 0.8 + rand() * 0.7, v: rand(), solid: 20 }
                                      : { kind: 'rock', x, y, s: 0.8 + rand() * 1.1, v: rand(), solid: 24 };
    if (b === 'desert') return r < 0.42 ? { kind: 'cactus', x, y, s: 0.8 + rand() * 0.8, v: rand(), solid: 16 }
                          : r < 0.75 ? { kind: 'mesa', x, y, s: 0.7 + rand() * 1.2, v: rand(), solid: 46 }
                                     : { kind: 'bones', x, y, s: 0.8 + rand() * 0.6, v: rand() };
    if (b === 'grove') return r < 0.62 ? { kind: 'mushroom', x, y, s: 0.7 + rand() * 1.15, v: rand(), solid: 14 }
                                       : { kind: 'roundtree', x, y, s: 0.85 + rand() * 0.6, v: rand(), solid: 22 };
    if (b === 'coast') return r < 0.4 ? { kind: 'palm', x, y, s: 0.85 + rand() * 0.5, v: rand(), solid: 16 }
                                      : { kind: 'rock', x, y, s: 0.6 + rand(), v: rand(), solid: 20 };
    return r < 0.58 ? { kind: 'roundtree', x, y, s: 0.8 + rand() * 0.75, v: rand(), solid: 22 }
         : r < 0.72 ? { kind: 'pine', x, y, s: 0.8 + rand() * 0.6, v: rand(), solid: 20 }
         : r < 0.88 ? { kind: 'bush', x, y, s: 0.8 + rand() * 0.8, v: rand() }
                    : { kind: 'rock', x, y, s: 0.6 + rand(), v: rand(), solid: 22 };
  });
  // Hand-placed hero trees framing the village and the bridge approach.
  for (const [x, y, s] of [[560,2380,1.5],[1320,2380,1.35],[1360,2760,1.25],[2120,2220,1.3],[2760,2520,1.2],[620,2920,1.3]])
    items.push({ kind: 'roundtree', x, y, s, v: 0.4, solid: 26 });
  return items;
}
