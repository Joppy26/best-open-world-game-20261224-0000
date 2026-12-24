// Emberfall Vale — painterly vector painters.
// Every sprite is drawn with canvas paths, gradients and soft shadows:
// no image assets, so the whole game ships as readable source. Each painter
// takes (ctx, x, y, scale, time, variant) in world coordinates, y at the
// feet/base so the main loop can depth-sort by y.

const TAU = Math.PI * 2;
export function shadow(c, x, y, rx, ry, a = 0.22) {
  c.save(); c.fillStyle = `rgba(24,32,20,${a})`;
  c.beginPath(); c.ellipse(x, y, rx, ry, 0, 0, TAU); c.fill(); c.restore();
}
export function glow(c, x, y, r, color = '255,190,90', a = 0.55) {
  const g = c.createRadialGradient(x, y, 0, x, y, r);
  g.addColorStop(0, `rgba(${color},${a})`);
  g.addColorStop(0.45, `rgba(${color},${a * 0.35})`);
  g.addColorStop(1, `rgba(${color},0)`);
  c.save(); c.globalCompositeOperation = 'lighter'; c.fillStyle = g;
  c.beginPath(); c.arc(x, y, r, 0, TAU); c.fill(); c.restore();
}
function blob(c, x, y, r, color) {
  c.fillStyle = color; c.beginPath(); c.arc(x, y, r, 0, TAU); c.fill();
}

// ------------------------------------------------------------------ nature
export function pine(c, x, y, s, t, v, snow = false) {
  shadow(c, x + 10 * s, y + 4 * s, 34 * s, 10 * s);
  c.fillStyle = '#5d4030'; c.fillRect(x - 4 * s, y - 26 * s, 8 * s, 26 * s);
  const greens = snow ? ['#2e5d54', '#37705f', '#41806a'] : ['#24513a', '#2d6446', '#377a52'];
  for (let i = 0; i < 3; i++) {
    const w = (52 - i * 13) * s, top = y - (58 + i * 34) * s, bot = y - (14 + i * 30) * s;
    c.fillStyle = greens[i];
    c.beginPath();
    c.moveTo(x - w, bot);
    c.quadraticCurveTo(x - w * 0.45, bot - 16 * s, x, top);
    c.quadraticCurveTo(x + w * 0.45, bot - 16 * s, x + w, bot);
    c.quadraticCurveTo(x, bot + 9 * s, x - w, bot);
    c.fill();
    if (snow) { // snow dusting on each tier
      c.fillStyle = 'rgba(240,248,255,.85)';
      c.beginPath(); c.moveTo(x - w * 0.55, bot - 20 * s);
      c.quadraticCurveTo(x, top + 6 * s, x + w * 0.55, bot - 20 * s);
      c.quadraticCurveTo(x, bot - 8 * s, x - w * 0.55, bot - 20 * s); c.fill();
    }
  }
  if (v > 0.82 && !snow) { c.fillStyle = '#e8b13c'; blob(c, x - 18 * s, y - 52 * s, 3.4 * s, '#e8b13c'); blob(c, x + 14 * s, y - 84 * s, 3.4 * s, '#e8b13c'); }
}

export function roundTree(c, x, y, s, t, v) {
  shadow(c, x + 12 * s, y + 4 * s, 40 * s, 11 * s);
  c.strokeStyle = '#5d4030'; c.lineWidth = 9 * s; c.lineCap = 'round';
  c.beginPath(); c.moveTo(x, y); c.quadraticCurveTo(x + 3 * s, y - 30 * s, x - 2 * s, y - 52 * s); c.stroke();
  c.lineWidth = 5 * s;
  c.beginPath(); c.moveTo(x - 2 * s, y - 44 * s); c.lineTo(x - 26 * s, y - 66 * s);
  c.moveTo(x - 2 * s, y - 48 * s); c.lineTo(x + 24 * s, y - 72 * s); c.stroke();
  const sway = Math.sin(t * 0.9 + x * 0.01) * 2 * s;
  const cols = v > 0.78 ? ['#c96a2e', '#e08a35', '#eda94e']      // autumn gold
             : v > 0.6  ? ['#7fae3f', '#97c24c', '#b3d95e']      // spring lime
                        : ['#3d7a3a', '#4c9245', '#63ad52'];     // summer green
  blob(c, x - 30 * s + sway, y - 74 * s, 30 * s, cols[0]);
  blob(c, x + 30 * s + sway, y - 78 * s, 32 * s, cols[0]);
  blob(c, x + sway, y - 98 * s, 40 * s, cols[1]);
  blob(c, x - 14 * s + sway, y - 108 * s, 24 * s, cols[2]);
  blob(c, x + 20 * s + sway, y - 92 * s, 18 * s, cols[2]);
  c.fillStyle = 'rgba(255,240,190,.35)';
  blob(c, x - 16 * s + sway, y - 116 * s, 13 * s, 'rgba(255,240,190,.35)');
  if (v < 0.3) for (let i = 0; i < 5; i++) // apples
    blob(c, x + Math.sin(i * 2.4 + v * 9) * 34 * s + sway, y - (72 + (i % 3) * 18) * s, 3.6 * s, '#d9534f');
}

export function bush(c, x, y, s, t, v) {
  shadow(c, x + 6 * s, y + 3 * s, 24 * s, 7 * s, 0.16);
  blob(c, x - 14 * s, y - 12 * s, 15 * s, '#3d7a3a');
  blob(c, x + 14 * s, y - 12 * s, 16 * s, '#457f3e');
  blob(c, x, y - 22 * s, 18 * s, '#529a49');
  if (v > 0.5) for (let i = 0; i < 4; i++)
    blob(c, x + Math.sin(i * 1.9 + v * 7) * 16 * s, y - (14 + (i % 2) * 10) * s, 2.8 * s, '#e86a92');
}
export function rock(c, x, y, s, t, v) {
  shadow(c, x + 8 * s, y + 3 * s, 26 * s, 8 * s, 0.18);
  c.fillStyle = '#8d93a0';
  c.beginPath();
  c.moveTo(x - 26 * s, y); c.lineTo(x - 16 * s, y - 22 * s); c.lineTo(x + 2 * s, y - 32 * s);
  c.lineTo(x + 22 * s, y - 18 * s); c.lineTo(x + 26 * s, y); c.closePath(); c.fill();
  c.fillStyle = '#a9b0bc';
  c.beginPath(); c.moveTo(x - 16 * s, y - 22 * s); c.lineTo(x + 2 * s, y - 32 * s);
  c.lineTo(x + 8 * s, y - 12 * s); c.lineTo(x - 8 * s, y - 8 * s); c.closePath(); c.fill();
  c.fillStyle = 'rgba(90,140,80,.5)';
  c.beginPath(); c.ellipse(x - 12 * s, y - 4 * s, 10 * s, 4 * s, 0.3, 0, TAU); c.fill();
}
export function cactus(c, x, y, s) {
  shadow(c, x + 8 * s, y + 3 * s, 18 * s, 6 * s, 0.18);
  c.fillStyle = '#3e7d4e'; c.strokeStyle = '#3e7d4e'; c.lineCap = 'round';
  c.lineWidth = 15 * s; c.beginPath(); c.moveTo(x, y); c.lineTo(x, y - 62 * s); c.stroke();
  c.lineWidth = 10 * s;
  c.beginPath(); c.moveTo(x, y - 34 * s); c.lineTo(x - 20 * s, y - 34 * s); c.lineTo(x - 20 * s, y - 52 * s); c.stroke();
  c.beginPath(); c.moveTo(x, y - 44 * s); c.lineTo(x + 20 * s, y - 44 * s); c.lineTo(x + 20 * s, y - 64 * s); c.stroke();
  blob(c, x, y - 68 * s, 5 * s, '#e86a92');
}
export function mesa(c, x, y, s, t, v) {
  shadow(c, x + 16 * s, y + 5 * s, 62 * s, 13 * s, 0.2);
  const w = 62 * s, h = (58 + v * 40) * s;
  c.fillStyle = '#b56a3c';
  c.beginPath(); c.moveTo(x - w, y); c.lineTo(x - w * 0.72, y - h); c.lineTo(x + w * 0.72, y - h);
  c.lineTo(x + w, y); c.closePath(); c.fill();
  c.fillStyle = '#cd8449'; c.fillRect(x - w * 0.72, y - h, w * 1.44, 12 * s);
  c.fillStyle = 'rgba(120,60,30,.45)';
  c.fillRect(x - w * 0.86, y - h * 0.55, w * 1.72, 7 * s);
  c.fillRect(x - w * 0.94, y - h * 0.28, w * 1.88, 6 * s);
}
export function mushroom(c, x, y, s, t, v) {
  shadow(c, x + 6 * s, y + 3 * s, 22 * s, 7 * s, 0.16);
  c.fillStyle = '#f2e4c8'; c.fillRect(x - 6 * s, y - 26 * s, 12 * s, 26 * s);
  const cap = v > 0.6 ? '#7a4a8c' : v > 0.3 ? '#c94f4f' : '#2e8b8b';
  c.fillStyle = cap;
  c.beginPath(); c.moveTo(x - 30 * s, y - 22 * s);
  c.quadraticCurveTo(x, y - 62 * s, x + 30 * s, y - 22 * s);
  c.quadraticCurveTo(x, y - 13 * s, x - 30 * s, y - 22 * s); c.fill();
  c.fillStyle = 'rgba(255,255,255,.85)';
  blob(c, x - 13 * s, y - 34 * s, 4.5 * s, 'rgba(255,255,255,.85)');
  blob(c, x + 9 * s, y - 42 * s, 5.5 * s, 'rgba(255,255,255,.85)');
  blob(c, x + 18 * s, y - 28 * s, 3.4 * s, 'rgba(255,255,255,.85)');
  glow(c, x, y - 26 * s, 34 * s, '150,240,220', 0.16 + 0.08 * Math.sin(t * 2 + x));
}
export function palm(c, x, y, s, t) {
  shadow(c, x + 14 * s, y + 4 * s, 30 * s, 8 * s, 0.16);
  c.strokeStyle = '#8a6a44'; c.lineWidth = 7 * s; c.lineCap = 'round';
  c.beginPath(); c.moveTo(x, y); c.quadraticCurveTo(x + 6 * s, y - 44 * s, x + 20 * s, y - 78 * s); c.stroke();
  c.strokeStyle = '#3d8a4a'; c.lineWidth = 5 * s;
  for (let i = 0; i < 6; i++) {
    const a = -2.7 + i * 0.62 + Math.sin(t + i) * 0.04;
    c.beginPath(); c.moveTo(x + 20 * s, y - 78 * s);
    c.quadraticCurveTo(x + (20 + Math.cos(a) * 34) * s, y + (-78 + Math.sin(a) * 26 - 12) * s,
                       x + (20 + Math.cos(a) * 52) * s, y + (-78 + Math.sin(a) * 34 + 14) * s);
    c.stroke();
  }
  blob(c, x + 16 * s, y - 72 * s, 5 * s, '#6d4c2f'); blob(c, x + 25 * s, y - 70 * s, 5 * s, '#6d4c2f');
}
export function bones(c, x, y, s) {
  c.strokeStyle = 'rgba(245,238,220,.9)'; c.lineWidth = 4 * s; c.lineCap = 'round';
  for (let i = 0; i < 4; i++) {
    c.beginPath(); c.arc(x + (i - 1.5) * 13 * s, y, 15 * s, Math.PI, TAU); c.stroke();
  }
  c.beginPath(); c.moveTo(x - 34 * s, y); c.lineTo(x + 36 * s, y); c.stroke();
}

// --------------------------------------------------------------- buildings
export function house(c, h, t, lit) {
  const { x, y, w, h: hh } = h;
  shadow(c, x + 14, y + hh / 2 + 6, w * 0.62, 16, 0.24);
  c.fillStyle = h.wall; c.fillRect(x - w / 2, y - hh / 2, w, hh);
  c.fillStyle = 'rgba(120,85,50,.35)';
  for (let i = 0; i < 4; i++) c.fillRect(x - w / 2 + 8 + i * (w / 4), y - hh / 2, 5, hh); // timber beams
  c.fillStyle = h.roof; // pitched roof with overhang
  c.beginPath();
  c.moveTo(x - w / 2 - 16, y - hh / 2 + 6); c.lineTo(x, y - hh / 2 - 58);
  c.lineTo(x + w / 2 + 16, y - hh / 2 + 6); c.lineTo(x + w / 2 - 4, y - hh / 2 + 22);
  c.lineTo(x - w / 2 + 4, y - hh / 2 + 22); c.closePath(); c.fill();
  c.fillStyle = 'rgba(255,255,255,.18)';
  c.beginPath(); c.moveTo(x, y - hh / 2 - 58); c.lineTo(x + w / 2 + 16, y - hh / 2 + 6);
  c.lineTo(x + w / 2 - 4, y - hh / 2 + 22); c.lineTo(x, y - hh / 2 - 34); c.closePath(); c.fill();
  c.fillStyle = '#7a7f8a'; c.fillRect(x + w * 0.24, y - hh / 2 - 52, 16, 30); // chimney
  for (let i = 0; i < 3; i++) { // drifting smoke puffs
    const p = ((t * 0.14 + i / 3 + x * 0.001) % 1);
    c.fillStyle = `rgba(245,245,250,${0.5 * (1 - p)})`;
    blob(c, x + w * 0.24 + 8 + p * 26, y - hh / 2 - 58 - p * 52, 6 + p * 13, c.fillStyle);
  }
  // door + warm windows
  c.fillStyle = '#6d4c2f';
  c.beginPath(); c.roundRect(x - 13, y + hh / 2 - 46, 26, 46, [12, 12, 0, 0]); c.fill();
  blob(c, x + 7, y + hh / 2 - 22, 2.6, '#e8b13c');
  for (const dx of [-w * 0.32, w * 0.32]) {
    c.fillStyle = lit > 0.25 ? '#ffd98a' : '#9fc4d8';
    c.fillRect(x + dx - 13, y - 6, 26, 28);
    c.strokeStyle = '#6d4c2f'; c.lineWidth = 3; c.strokeRect(x + dx - 13, y - 6, 26, 28);
    c.beginPath(); c.moveTo(x + dx, y - 6); c.lineTo(x + dx, y + 22);
    c.moveTo(x + dx - 13, y + 8); c.lineTo(x + dx + 13, y + 8); c.stroke();
    if (lit > 0.25) glow(c, x + dx, y + 8, 44, '255,200,110', 0.4 * lit);
    c.fillStyle = '#c94f6d'; // flower box
    for (let i = 0; i < 4; i++) blob(c, x + dx - 10 + i * 7, y + 27, 3.2, i % 2 ? '#e86a92' : '#c94f6d');
  }
}
export function stall(c, s, t) {
  shadow(c, s.x + 8, s.y + 26, 52, 11, 0.2);
  c.fillStyle = '#8a6a44'; c.fillRect(s.x - 46, s.y - 6, 92, 30);
  c.fillStyle = '#a37c50'; c.fillRect(s.x - 46, s.y - 6, 92, 8);
  for (let i = 0; i < 6; i++) // produce piles
    blob(c, s.x - 34 + i * 14, s.y - 12 - (i % 2) * 5, 7, ['#e08a35', '#c94f4f', '#7fae3f'][i % 3]);
  c.strokeStyle = '#6d4c2f'; c.lineWidth = 5;
  c.beginPath(); c.moveTo(s.x - 48, s.y + 24); c.lineTo(s.x - 48, s.y - 48);
  c.moveTo(s.x + 48, s.y + 24); c.lineTo(s.x + 48, s.y - 48); c.stroke();
  for (let i = 0; i < 6; i++) { // striped awning
    c.fillStyle = i % 2 ? '#f6ecd8' : s.c;
    c.beginPath();
    c.moveTo(s.x - 56 + i * 19, s.y - 44); c.lineTo(s.x - 46 + i * 19, s.y - 66);
    c.lineTo(s.x - 27 + i * 19, s.y - 66); c.lineTo(s.x - 37 + i * 19, s.y - 44);
    c.closePath(); c.fill();
  }
}
export function well(c, x, y, t) {
  shadow(c, x + 8, y + 20, 44, 10, 0.2);
  c.fillStyle = '#8d93a0'; c.beginPath(); c.ellipse(x, y + 8, 38, 20, 0, 0, TAU); c.fill();
  c.fillStyle = '#2e6d8e'; c.beginPath(); c.ellipse(x, y + 4, 29, 14, 0, 0, TAU); c.fill();
  c.fillStyle = 'rgba(255,255,255,.5)';
  c.beginPath(); c.ellipse(x - 8 + Math.sin(t * 2) * 3, y + 2, 10, 4, -0.2, 0, TAU); c.fill();
  c.strokeStyle = '#6d4c2f'; c.lineWidth = 6;
  c.beginPath(); c.moveTo(x - 34, y + 14); c.lineTo(x - 34, y - 48);
  c.moveTo(x + 34, y + 14); c.lineTo(x + 34, y - 48); c.stroke();
  c.fillStyle = '#b5502f';
  c.beginPath(); c.moveTo(x - 46, y - 44); c.lineTo(x, y - 74); c.lineTo(x + 46, y - 44);
  c.lineTo(x + 36, y - 34); c.lineTo(x - 36, y - 34); c.closePath(); c.fill();
  c.strokeStyle = '#4a3826'; c.lineWidth = 2.5;
  c.beginPath(); c.moveTo(x, y - 44); c.lineTo(x, y - 14); c.stroke();
  c.fillStyle = '#8a6a44'; c.fillRect(x - 9, y - 14, 18, 14);
}
export function windmill(c, x, y, t) {
  shadow(c, x + 22, y + 8, 62, 15, 0.22);
  c.fillStyle = '#f2dfba';
  c.beginPath(); c.moveTo(x - 46, y); c.lineTo(x - 30, y - 150); c.lineTo(x + 30, y - 150);
  c.lineTo(x + 46, y); c.closePath(); c.fill();
  c.fillStyle = 'rgba(160,120,80,.35)';
  c.beginPath(); c.moveTo(x, y); c.lineTo(x, y - 150); c.lineTo(x + 30, y - 150);
  c.lineTo(x + 46, y); c.closePath(); c.fill();
  c.fillStyle = '#8c3b4a';
  c.beginPath(); c.moveTo(x - 42, y - 146); c.lineTo(x, y - 196); c.lineTo(x + 42, y - 146); c.closePath(); c.fill();
  c.fillStyle = '#6d4c2f'; c.beginPath(); c.roundRect(x - 12, y - 44, 24, 44, [11, 11, 0, 0]); c.fill();
  c.fillStyle = '#ffd98a'; c.fillRect(x - 9, y - 116, 18, 22);
  c.strokeStyle = '#6d4c2f'; c.lineWidth = 3; c.strokeRect(x - 9, y - 116, 18, 22);
  // turning sails
  c.save(); c.translate(x, y - 158); c.rotate(t * 0.45);
  for (let i = 0; i < 4; i++) {
    c.rotate(Math.PI / 2);
    c.strokeStyle = '#6d4c2f'; c.lineWidth = 5;
    c.beginPath(); c.moveTo(0, 0); c.lineTo(0, -104); c.stroke();
    c.fillStyle = 'rgba(250,243,225,.94)';
    c.beginPath(); c.moveTo(3, -18); c.lineTo(30, -30); c.lineTo(30, -100); c.lineTo(3, -104);
    c.closePath(); c.fill();
    c.strokeStyle = 'rgba(140,110,80,.6)'; c.lineWidth = 2; c.stroke();
  }
  c.restore();
  blob(c, x, y - 158, 9, '#6d4c2f');
}
export function lighthouse(c, x, y, t, lit) {
  shadow(c, x + 26, y + 10, 66, 16, 0.22);
  for (let i = 0; i < 5; i++) { // red/white bands, tapering
    const w0 = 52 - i * 6, w1 = 46 - i * 6, y0 = y - i * 44, y1 = y - (i + 1) * 44;
    c.fillStyle = i % 2 ? '#f6ecd8' : '#c94f4f';
    c.beginPath(); c.moveTo(x - w0, y0); c.lineTo(x - w1, y1); c.lineTo(x + w1, y1);
    c.lineTo(x + w0, y0); c.closePath(); c.fill();
  }
  c.fillStyle = '#3a3f4a'; c.fillRect(x - 34, y - 238, 68, 14); // gallery
  c.fillStyle = '#ffd98a'; c.fillRect(x - 22, y - 272, 44, 36); // lamp room
  c.strokeStyle = '#3a3f4a'; c.lineWidth = 3; c.strokeRect(x - 22, y - 272, 44, 36);
  c.beginPath(); c.moveTo(x, y - 272); c.lineTo(x, y - 236); c.stroke();
  c.fillStyle = '#3a3f4a';
  c.beginPath(); c.moveTo(x - 30, y - 272); c.lineTo(x, y - 306); c.lineTo(x + 30, y - 272); c.closePath(); c.fill();
  blob(c, x, y - 310, 5, '#e8b13c');
  c.fillStyle = '#4a3826'; c.beginPath(); c.roundRect(x - 12, y - 46, 24, 46, [11, 11, 0, 0]); c.fill();
  if (lit > 0.15) { // rotating beam over the sea
    const a = t * 0.5;
    for (const dir of [0, Math.PI]) {
      const g = c.createLinearGradient(x, y - 254, x + Math.cos(a + dir) * 560, y - 254 + Math.sin(a + dir) * 190);
      g.addColorStop(0, `rgba(255,225,150,${0.34 * lit})`); g.addColorStop(1, 'rgba(255,225,150,0)');
      c.save(); c.globalCompositeOperation = 'lighter'; c.fillStyle = g;
      c.beginPath(); c.moveTo(x, y - 254);
      c.lineTo(x + Math.cos(a + dir - 0.09) * 560, y - 254 + Math.sin(a + dir - 0.09) * 200);
      c.lineTo(x + Math.cos(a + dir + 0.09) * 560, y - 254 + Math.sin(a + dir + 0.09) * 200);
      c.closePath(); c.fill(); c.restore();
    }
    glow(c, x, y - 254, 90, '255,220,140', 0.7 * lit);
  }
}
export function ruinTower(c, x, y, s, broken) {
  shadow(c, x + 18 * s, y + 6 * s, 56 * s, 13 * s, 0.22);
  c.fillStyle = '#9a958c'; c.fillRect(x - 42 * s, y - 150 * s, 84 * s, 150 * s);
  c.fillStyle = '#7e7a72'; c.fillRect(x + 8 * s, y - 150 * s, 34 * s, 150 * s);
  c.fillStyle = '#8a867e'; // battlements, some missing
  for (let i = 0; i < 5; i++) if (!(broken && i > 2)) c.fillRect(x - 46 * s + i * 20 * s, y - 172 * s, 14 * s, 24 * s);
  if (broken) { c.fillStyle = '#6e6a62';
    c.beginPath(); c.moveTo(x + 6 * s, y - 150 * s); c.lineTo(x + 42 * s, y - 118 * s);
    c.lineTo(x + 42 * s, y - 150 * s); c.closePath(); c.fill(); }
  c.fillStyle = '#2c2c34'; // dark window + arched door
  c.beginPath(); c.roundRect(x - 10 * s, y - 118 * s, 20 * s, 34 * s, [9 * s, 9 * s, 0, 0]); c.fill();
  c.beginPath(); c.roundRect(x - 15 * s, y - 56 * s, 30 * s, 56 * s, [14 * s, 14 * s, 0, 0]); c.fill();
  c.strokeStyle = 'rgba(70,66,60,.5)'; c.lineWidth = 2 * s; // stone courses
  for (let i = 1; i < 6; i++) { c.beginPath(); c.moveTo(x - 42 * s, y - i * 25 * s); c.lineTo(x + 42 * s, y - i * 25 * s); c.stroke(); }
  c.strokeStyle = '#4c7a3d'; c.lineWidth = 4 * s; c.lineCap = 'round'; // ivy
  c.beginPath(); c.moveTo(x - 38 * s, y); c.quadraticCurveTo(x - 26 * s, y - 70 * s, x - 36 * s, y - 128 * s); c.stroke();
  for (let i = 0; i < 6; i++) blob(c, x - (34 + Math.sin(i * 2.1) * 7) * s, y - (18 + i * 20) * s, 6 * s, i % 2 ? '#5d9448' : '#4c7a3d');
}
export function canyonArch(c, x, y, s) {
  shadow(c, x + 20 * s, y + 6 * s, 110 * s, 16 * s, 0.2);
  c.fillStyle = '#c0763f';
  c.beginPath();
  c.moveTo(x - 115 * s, y); c.lineTo(x - 95 * s, y - 120 * s);
  c.quadraticCurveTo(x, y - 185 * s, x + 95 * s, y - 120 * s);
  c.lineTo(x + 115 * s, y); c.lineTo(x + 58 * s, y);
  c.quadraticCurveTo(x, y - 105 * s, x - 58 * s, y);
  c.closePath(); c.fill();
  c.fillStyle = 'rgba(140,75,35,.5)';
  c.beginPath(); c.moveTo(x - 105 * s, y - 46 * s); c.quadraticCurveTo(x, y - 130 * s, x + 105 * s, y - 46 * s);
  c.lineTo(x + 108 * s, y - 30 * s); c.quadraticCurveTo(x, y - 112 * s, x - 108 * s, y - 30 * s);
  c.closePath(); c.fill();
  c.fillStyle = '#e0a05c';
  c.beginPath(); c.moveTo(x - 95 * s, y - 120 * s); c.quadraticCurveTo(x, y - 185 * s, x + 95 * s, y - 120 * s);
  c.quadraticCurveTo(x, y - 158 * s, x - 95 * s, y - 120 * s); c.fill();
}
export function lanternPost(c, x, y, t, lit, quest) {
  shadow(c, x + 5, y + 3, 16, 5, 0.18);
  c.strokeStyle = '#4a3826'; c.lineWidth = 6; c.lineCap = 'round';
  c.beginPath(); c.moveTo(x, y); c.lineTo(x, y - 74); c.stroke();
  c.lineWidth = 4; c.beginPath(); c.moveTo(x, y - 74); c.quadraticCurveTo(x + 16, y - 80, x + 22, y - 68); c.stroke();
  const flick = 0.9 + Math.sin(t * 11 + x) * 0.1;
  c.fillStyle = '#3a3f4a'; c.beginPath(); c.roundRect(x + 11, y - 70, 22, 30, 4); c.fill();
  c.fillStyle = lit ? '#ffd98a' : '#7d8a96';
  c.beginPath(); c.roundRect(x + 15, y - 66, 14, 22, 3); c.fill();
  if (lit) glow(c, x + 22, y - 55, 95 * flick, '255,190,90', 0.55);
  if (quest && !lit) { // pulsing ring marks an unlit quest lantern
    c.strokeStyle = `rgba(255,205,90,${0.55 + 0.35 * Math.sin(t * 3)})`; c.lineWidth = 3;
    c.beginPath(); c.ellipse(x + 8, y + 2, 34 + Math.sin(t * 3) * 5, 12, 0, 0, TAU); c.stroke();
  }
}
export function signpost(c, x, y, lines) {
  shadow(c, x + 6, y + 3, 20, 6, 0.18);
  c.fillStyle = '#6d4c2f'; c.fillRect(x - 4, y - 78, 8, 78);
  lines.forEach((line, i) => {
    const dir = i % 2 ? -1 : 1, by = y - 74 + i * 24, w = 26 + line.length * 7.2;
    c.fillStyle = i % 2 ? '#8a6a44' : '#a37c50';
    c.beginPath();
    c.moveTo(x, by); c.lineTo(x + dir * (w - 12), by); c.lineTo(x + dir * w, by + 9);
    c.lineTo(x + dir * (w - 12), by + 18); c.lineTo(x, by + 18); c.closePath(); c.fill();
    c.fillStyle = '#fff6e0'; c.font = 'bold 12.5px Georgia, serif';
    c.textAlign = dir > 0 ? 'left' : 'right'; c.textBaseline = 'middle';
    c.fillText(line, x + dir * 8, by + 9.5);
  });
  blob(c, x, y - 84, 6, '#e8b13c');
}
export function fence(c, x, y, len, horiz = true) {
  c.strokeStyle = '#8a6a44'; c.lineCap = 'round';
  c.lineWidth = 5;
  c.beginPath();
  if (horiz) { c.moveTo(x, y - 16); c.lineTo(x + len, y - 16); c.moveTo(x, y - 30); c.lineTo(x + len, y - 30); }
  else { c.moveTo(x, y); c.lineTo(x, y - len); }
  c.stroke();
  c.lineWidth = 6;
  const n = Math.floor(len / 34);
  for (let i = 0; i <= n; i++) {
    const px = horiz ? x + i * 34 : x, py = horiz ? y : y - i * 34;
    c.beginPath(); c.moveTo(px, py); c.lineTo(px, py - 38); c.stroke();
  }
}

// ------------------------------------------------------------------ actors
// The courier: hooded, red scarf streaming, lantern in hand, walk cycle.
export function courier(c, x, y, o) {
  const { dir = 1, walk = 0, moving = false, t = 0, lantern = 0.6 } = o;
  shadow(c, x, y + 4, 20, 7, 0.28);
  const bob = moving ? Math.abs(Math.sin(walk)) * 3.4 : Math.sin(t * 2) * 0.8;
  const swing = moving ? Math.sin(walk) * 11 : 0;
  c.save(); c.translate(x, y - bob); c.scale(dir, 1);
  // legs + boots
  c.strokeStyle = '#4a3a5e'; c.lineWidth = 8; c.lineCap = 'round';
  c.beginPath(); c.moveTo(-3, -20); c.lineTo(-3 + swing, -2); c.stroke();
  c.beginPath(); c.moveTo(4, -20); c.lineTo(4 - swing, -2); c.stroke();
  c.fillStyle = '#5d3a24';
  c.beginPath(); c.ellipse(-1 + swing, -1, 7, 4, 0, 0, TAU); c.fill();
  c.beginPath(); c.ellipse(6 - swing, -1, 7, 4, 0, 0, TAU); c.fill();
  // satchel with the parcel
  c.fillStyle = '#a37c50'; c.beginPath(); c.roundRect(-20, -38, 17, 19, 4); c.fill();
  c.fillStyle = '#8a6a44'; c.fillRect(-20, -38, 17, 7);
  blob(c, -11.5, -27, 2.6, '#e8b13c');
  // teal tunic body
  const g = c.createLinearGradient(0, -56, 0, -16);
  g.addColorStop(0, '#2e8b8b'); g.addColorStop(1, '#1f6464');
  c.fillStyle = g;
  c.beginPath(); c.moveTo(-13, -18); c.quadraticCurveTo(-15, -48, -6, -54);
  c.lineTo(9, -54); c.quadraticCurveTo(15, -44, 13, -18);
  c.quadraticCurveTo(0, -12, -13, -18); c.fill();
  c.fillStyle = '#6d4c2f'; c.fillRect(-13, -26, 26, 5); // belt
  blob(c, 2, -23.5, 3, '#e8b13c');
  // back arm swinging, front arm holding the lantern out
  c.strokeStyle = '#1f6464'; c.lineWidth = 7.5;
  c.beginPath(); c.moveTo(-8, -48); c.lineTo(-13 - swing * 0.7, -30); c.stroke();
  blob(c, -13 - swing * 0.7, -29, 4, '#f2c49b');
  c.beginPath(); c.moveTo(9, -48); c.quadraticCurveTo(20, -42, 23, -33); c.stroke();
  blob(c, 23, -32, 4, '#f2c49b');
  // hand lantern
  const lx = 25, ly = -24 + Math.sin(t * 3.1) * 1.6;
  c.strokeStyle = '#4a3826'; c.lineWidth = 2.4;
  c.beginPath(); c.moveTo(23, -32); c.lineTo(lx, ly - 9); c.stroke();
  c.fillStyle = '#3a3f4a'; c.beginPath(); c.roundRect(lx - 7, ly - 9, 14, 18, 3); c.fill();
  c.fillStyle = '#ffe3a1'; c.beginPath(); c.roundRect(lx - 4.5, ly - 6, 9, 12, 2); c.fill();
  // head + hood
  blob(c, 2, -64, 12.5, '#f2c49b');
  c.fillStyle = '#24513a';
  c.beginPath(); c.arc(0, -66, 15, Math.PI * 0.85, Math.PI * 2.12);
  c.quadraticCurveTo(14, -52, 8, -50); c.quadraticCurveTo(-2, -56, -12, -50);
  c.quadraticCurveTo(-16, -56, -14, -64); c.closePath(); c.fill();
  c.fillStyle = '#2d6446';
  c.beginPath(); c.moveTo(-13, -72); c.quadraticCurveTo(-24, -64, -19, -50);
  c.quadraticCurveTo(-12, -56, -10, -66); c.closePath(); c.fill(); // hood tail
  blob(c, 7, -63, 2.1, '#2c2333'); // eye
  c.strokeStyle = 'rgba(160,90,70,.8)'; c.lineWidth = 1.8;
  c.beginPath(); c.arc(7, -58, 3.6, 0.3, 1.9); c.stroke(); // smile
  c.fillStyle = 'rgba(240,140,130,.55)'; blob(c, 10.5, -58.5, 3.4, 'rgba(240,140,130,.55)');
  // red scarf streaming behind
  const flut = Math.sin(t * 6) * 3 + (moving ? 6 : 0);
  c.fillStyle = '#c94f4f';
  c.beginPath(); c.moveTo(-6, -52);
  c.quadraticCurveTo(-26, -50 + flut * 0.4, -36, -40 + flut);
  c.quadraticCurveTo(-24, -38 + flut * 0.5, -8, -42);
  c.closePath(); c.fill();
  c.fillStyle = '#a83e3e'; c.beginPath(); c.roundRect(-8, -55, 18, 8, 4); c.fill();
  c.restore();
  if (lantern > 0.05) glow(c, x + dir * 25, y - 24 - bob, 120, '255,200,110', 0.5 * lantern);
}

export function npcFigure(c, n, t, talkable) {
  const bob = Math.sin(t * 1.8 + n.x) * 1.2;
  shadow(c, n.x, n.y + 4, 18, 6.5, 0.26);
  c.save(); c.translate(n.x, n.y - bob);
  c.fillStyle = n.hue; // long robe
  c.beginPath(); c.moveTo(-13, 0); c.quadraticCurveTo(-14, -40, -6, -50);
  c.lineTo(8, -50); c.quadraticCurveTo(14, -38, 13, 0);
  c.quadraticCurveTo(0, 4, -13, 0); c.fill();
  c.fillStyle = 'rgba(255,255,255,.22)'; c.fillRect(-13, -14, 26, 4);
  c.strokeStyle = n.hue; c.lineWidth = 7; c.lineCap = 'round';
  const wave = talkable ? Math.sin(t * 7) * 6 : 0;
  c.beginPath(); c.moveTo(8, -44); c.quadraticCurveTo(17, -38 + wave, 19, -28 + wave); c.stroke();
  blob(c, 19, -27 + wave, 3.8, '#f2c49b');
  blob(c, 1, -60, 11.5, '#f2c49b');
  if (n.hat === 'bun') {
    c.fillStyle = '#e8e2d4'; c.beginPath(); c.arc(0, -66, 12, Math.PI, TAU); c.fill();
    blob(c, -9, -74, 6, '#e8e2d4');
  } else if (n.hat === 'cap') {
    c.fillStyle = '#4a3826'; c.beginPath(); c.arc(0, -64, 12, Math.PI, TAU); c.fill();
    c.fillRect(2, -66, 15, 4);
    c.fillStyle = '#5d4030'; c.beginPath(); c.ellipse(4, -50, 8, 7, 0, 0, Math.PI); c.fill(); // beard
  } else {
    c.fillStyle = '#3d5a2e';
    c.beginPath(); c.arc(0, -62, 14, Math.PI * 0.8, Math.PI * 2.15);
    c.quadraticCurveTo(12, -48, 6, -47); c.quadraticCurveTo(-4, -53, -12, -47);
    c.quadraticCurveTo(-15, -54, -13, -62); c.closePath(); c.fill();
  }
  blob(c, 6, -59, 2, '#2c2333');
  c.strokeStyle = 'rgba(160,90,70,.8)'; c.lineWidth = 1.7;
  c.beginPath(); c.arc(6, -54.5, 3.4, 0.3, 1.9); c.stroke();
  c.restore();
  if (talkable) { // bouncing "!" bubble
    const by = n.y - 96 + Math.sin(t * 4) * 4;
    c.fillStyle = 'rgba(255,250,235,.96)';
    c.beginPath(); c.roundRect(n.x - 13, by - 15, 26, 26, 8); c.fill();
    c.beginPath(); c.moveTo(n.x - 5, by + 10); c.lineTo(n.x + 5, by + 10); c.lineTo(n.x, by + 19);
    c.closePath(); c.fill();
    c.fillStyle = '#b5502f'; c.font = 'bold 19px Georgia, serif';
    c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText('!', n.x, by - 1);
  }
}

// The Puffcart: a brass-and-teal steam scooter with a parcel crate.
export function scooter(c, x, y, o) {
  const { angle = 0, t = 0, speed = 0, headlight = 0 } = o;
  shadow(c, x, y + 8, 44, 12, 0.3);
  c.save(); c.translate(x, y); c.rotate(angle);
  const squash = 1 + Math.sin(t * 26) * 0.012 * Math.min(1, Math.abs(speed) / 200);
  c.scale(1, squash);
  // wheels
  for (const wx of [-30, 32]) {
    blob(c, wx, 6, 13, '#2c2c34'); blob(c, wx, 6, 6.5, '#c9ced6'); blob(c, wx, 6, 2.6, '#6d4c2f');
    c.strokeStyle = 'rgba(240,240,245,.7)'; c.lineWidth = 2;
    const spin = t * speed * 0.06;
    c.beginPath(); c.moveTo(wx + Math.cos(spin) * 5.5, 6 + Math.sin(spin) * 5.5);
    c.lineTo(wx - Math.cos(spin) * 5.5, 6 - Math.sin(spin) * 5.5); c.stroke();
  }
  // body shell
  const g = c.createLinearGradient(0, -30, 0, 8);
  g.addColorStop(0, '#e8873a'); g.addColorStop(0.55, '#c95f2e'); g.addColorStop(1, '#a84a24');
  c.fillStyle = g;
  c.beginPath();
  c.moveTo(-42, 2); c.quadraticCurveTo(-46, -20, -28, -24);
  c.lineTo(6, -24); c.quadraticCurveTo(30, -24, 40, -12);
  c.quadraticCurveTo(46, -2, 38, 4); c.lineTo(-30, 6);
  c.quadraticCurveTo(-40, 6, -42, 2); c.fill();
  c.fillStyle = '#2e8b8b'; // teal side panel + cream stripe
  c.beginPath(); c.ellipse(-4, -9, 24, 10, 0, 0, TAU); c.fill();
  c.fillStyle = '#f6ecd8'; c.beginPath(); c.ellipse(-4, -13, 24, 4.5, 0, 0, TAU); c.fill();
  blob(c, -4, -8, 5, '#e8b13c'); // brass badge
  // seat + parcel crate behind
  c.fillStyle = '#5d3a24'; c.beginPath(); c.roundRect(-26, -34, 34, 11, 5); c.fill();
  c.fillStyle = '#a37c50'; c.beginPath(); c.roundRect(-52, -42, 24, 24, 3); c.fill();
  c.strokeStyle = '#7a5a38'; c.lineWidth = 2.5; c.strokeRect(-52, -42, 24, 24);
  c.beginPath(); c.moveTo(-52, -30); c.lineTo(-28, -30); c.moveTo(-40, -42); c.lineTo(-40, -18); c.stroke();
  c.fillStyle = '#f2dfba'; c.fillRect(-47, -38, 14, 9); // parcel label
  // boiler + smokestack
  c.fillStyle = '#b08a3e'; c.beginPath(); c.roundRect(8, -40, 22, 18, 7); c.fill();
  c.fillStyle = '#8a6a2e'; c.fillRect(22, -56, 9, 20);
  c.fillStyle = '#6d5322'; c.beginPath(); c.ellipse(26.5, -56, 8, 3.6, 0, 0, TAU); c.fill();
  blob(c, 14, -31, 3.4, '#f6ecd8'); // pressure gauge
  // handlebar + headlamp
  c.strokeStyle = '#3a3f4a'; c.lineWidth = 4.5; c.lineCap = 'round';
  c.beginPath(); c.moveTo(32, -10); c.quadraticCurveTo(38, -30, 30, -44); c.stroke();
  c.beginPath(); c.moveTo(20, -46); c.quadraticCurveTo(30, -50, 38, -44); c.stroke();
  blob(c, 19, -46, 4, '#5d3a24'); blob(c, 39, -43, 4, '#5d3a24');
  blob(c, 42, -26, 8, '#b08a3e'); blob(c, 45, -26, 5.5, headlight > 0.1 ? '#ffe9a8' : '#d8e2ea');
  c.restore();
  if (headlight > 0.05) { // cone of light ahead
    const hx = x + Math.cos(angle) * 46, hy = y + Math.sin(angle) * 46 - 26;
    const ex = hx + Math.cos(angle) * 330, ey = hy + Math.sin(angle) * 330;
    const px = Math.cos(angle + Math.PI / 2) * 95, py = Math.sin(angle + Math.PI / 2) * 95;
    const g2 = c.createLinearGradient(hx, hy, ex, ey);
    g2.addColorStop(0, `rgba(255,232,160,${0.58 * headlight})`);
    g2.addColorStop(1, 'rgba(255,232,160,0)');
    c.save(); c.globalCompositeOperation = 'lighter'; c.fillStyle = g2;
    c.beginPath(); c.moveTo(hx, hy); c.lineTo(ex + px, ey + py); c.lineTo(ex - px, ey - py);
    c.closePath(); c.fill(); c.restore();
    glow(c, hx, hy, 60, '255,225,150', 0.7 * headlight);
  }
}

export function rowboat(c, x, y, o) {
  const { angle = 0, t = 0, rowing = false } = o;
  c.save(); c.translate(x, y + Math.sin(t * 1.7) * 2.4); c.rotate(angle);
  c.fillStyle = 'rgba(20,60,80,.35)';
  c.beginPath(); c.ellipse(0, 10, 52, 15, 0, 0, TAU); c.fill();
  c.fillStyle = '#8a5a38';
  c.beginPath(); c.moveTo(-52, -6); c.quadraticCurveTo(0, 20, 56, -8);
  c.quadraticCurveTo(30, -18, 0, -18); c.quadraticCurveTo(-34, -18, -52, -6); c.fill();
  c.fillStyle = '#a37c50';
  c.beginPath(); c.moveTo(-44, -8); c.quadraticCurveTo(0, 8, 46, -10);
  c.quadraticCurveTo(0, -16, -44, -8); c.fill();
  c.fillStyle = '#c9a86a'; c.fillRect(-18, -14, 12, 20); c.fillRect(12, -14, 12, 20); // benches
  const dip = rowing ? Math.sin(t * 5.2) * 0.5 : 0.15;
  c.strokeStyle = '#6d4c2f'; c.lineWidth = 4; c.lineCap = 'round';
  for (const side of [-1, 1]) {
    c.beginPath(); c.moveTo(0, -6);
    c.lineTo(-16, side * (34 + dip * 14)); c.stroke();
    c.fillStyle = '#a37c50';
    c.beginPath(); c.ellipse(-18, side * (40 + dip * 14), 9, 4.5, side * 0.7, 0, TAU); c.fill();
  }
  blob(c, 34, -12, 6, '#ffd98a'); // bow lantern
  c.restore();
  glow(c, x + Math.cos(angle) * 34, y - 12, 55, '255,210,130', 0.4);
}

export function deer(c, x, y, o) {
  const { dir = 1, walk = 0, moving = false } = o;
  shadow(c, x, y + 3, 26, 7, 0.22);
  c.save(); c.translate(x, y); c.scale(dir, 1);
  const sw = moving ? Math.sin(walk) * 8 : 0;
  c.strokeStyle = '#8a5a38'; c.lineWidth = 5; c.lineCap = 'round';
  for (const [lx, ph] of [[-16, 0], [-10, 1], [14, 1], [20, 0]]) {
    c.beginPath(); c.moveTo(lx, -22); c.lineTo(lx + (ph ? sw : -sw), 0); c.stroke();
  }
  c.fillStyle = '#b07a4a';
  c.beginPath(); c.ellipse(0, -32, 30, 16, -0.06, 0, TAU); c.fill();
  c.fillStyle = '#c98f5c'; c.beginPath(); c.ellipse(2, -26, 24, 10, -0.06, 0, TAU); c.fill();
  for (let i = 0; i < 5; i++) blob(c, -14 + i * 8, -38 + (i % 2) * 7, 2.6, 'rgba(250,240,220,.85)');
  c.strokeStyle = '#b07a4a'; c.lineWidth = 11;
  c.beginPath(); c.moveTo(24, -38); c.quadraticCurveTo(34, -52, 38, -60); c.stroke();
  c.fillStyle = '#b07a4a'; c.beginPath(); c.ellipse(42, -62, 12, 8, 0.5, 0, TAU); c.fill();
  blob(c, 52, -57, 3.4, '#3a2a22'); blob(c, 42, -64, 2.2, '#2c2333');
  c.strokeStyle = '#7a5a38'; c.lineWidth = 3.4; // antlers
  for (const s of [-1, 1]) {
    c.beginPath(); c.moveTo(36, -68);
    c.quadraticCurveTo(30 + s * 4, -84, 24 + s * 8, -92); c.stroke();
    c.beginPath(); c.moveTo(31 + s * 3, -80); c.lineTo(24 + s * 3, -88); c.stroke();
    c.beginPath(); c.moveTo(28 + s * 5, -86); c.lineTo(34 + s * 6, -94); c.stroke();
  }
  c.fillStyle = '#f2e4c8'; blob(c, -30, -38, 6, '#f2e4c8'); // tail
  c.restore();
}
export function fox(c, x, y, o) {
  const { dir = 1, walk = 0, moving = false } = o;
  shadow(c, x, y + 2, 20, 5.5, 0.2);
  c.save(); c.translate(x, y); c.scale(dir, 1);
  const sw = moving ? Math.sin(walk * 1.6) * 7 : 0;
  c.strokeStyle = '#a84a24'; c.lineWidth = 4.5; c.lineCap = 'round';
  for (const [lx, ph] of [[-12, 0], [12, 1]]) {
    c.beginPath(); c.moveTo(lx, -14); c.lineTo(lx + (ph ? sw : -sw), 0); c.stroke();
    c.beginPath(); c.moveTo(lx + 6, -14); c.lineTo(lx + 6 - (ph ? sw : -sw), 0); c.stroke();
  }
  c.fillStyle = '#d96f32'; c.beginPath(); c.ellipse(0, -20, 22, 11, -0.05, 0, TAU); c.fill();
  c.fillStyle = '#f2e4c8'; c.beginPath(); c.ellipse(4, -15, 15, 6.5, -0.05, 0, TAU); c.fill();
  c.fillStyle = '#d96f32'; // big brush tail
  c.beginPath(); c.moveTo(-20, -24); c.quadraticCurveTo(-44, -30, -46, -14);
  c.quadraticCurveTo(-36, -4, -20, -12); c.closePath(); c.fill();
  c.fillStyle = '#f6ecd8';
  c.beginPath(); c.moveTo(-46, -14); c.quadraticCurveTo(-40, -6, -32, -9);
  c.quadraticCurveTo(-38, -18, -46, -14); c.fill();
  c.fillStyle = '#d96f32'; c.beginPath(); c.ellipse(24, -28, 11, 8.5, 0.35, 0, TAU); c.fill();
  c.beginPath(); c.moveTo(30, -24); c.lineTo(42, -19); c.lineTo(29, -16); c.closePath(); c.fill();
  blob(c, 41, -19.5, 2.8, '#2c2333'); blob(c, 26, -30, 2, '#2c2333');
  for (const ex of [16, 26]) { // pointy ears
    c.fillStyle = '#d96f32';
    c.beginPath(); c.moveTo(ex - 4, -34); c.lineTo(ex, -47); c.lineTo(ex + 5, -34); c.closePath(); c.fill();
    c.fillStyle = '#7a3a1e';
    c.beginPath(); c.moveTo(ex - 1.6, -35); c.lineTo(ex + 0.4, -43); c.lineTo(ex + 3, -35); c.closePath(); c.fill();
  }
  c.restore();
}
export function bird(c, x, y, t, v) {
  const flap = Math.sin(t * 9 + v * 20) * 7;
  c.strokeStyle = 'rgba(44,38,58,.85)'; c.lineWidth = 2.6; c.lineCap = 'round';
  c.beginPath();
  c.moveTo(x - 13, y - flap); c.quadraticCurveTo(x - 5, y + 3, x, y);
  c.quadraticCurveTo(x + 5, y + 3, x + 13, y - flap);
  c.stroke();
}

// A fallen star shard: floating crystal with sparkles.
export function shard(c, x, y, t) {
  const bob = Math.sin(t * 2.2 + x * 0.01) * 6;
  glow(c, x, y - 34 + bob, 74, '140,220,255', 0.55);
  shadow(c, x, y + 4, 17, 5, 0.2);
  c.save(); c.translate(x, y - 34 + bob); c.rotate(Math.sin(t * 1.4) * 0.16);
  const g = c.createLinearGradient(0, -30, 0, 30);
  g.addColorStop(0, '#d9f4ff'); g.addColorStop(0.5, '#6fc7e8'); g.addColorStop(1, '#2e7ab8');
  c.fillStyle = g;
  c.beginPath(); c.moveTo(0, -32); c.lineTo(15, -6); c.lineTo(8, 28); c.lineTo(-8, 28);
  c.lineTo(-15, -6); c.closePath(); c.fill();
  c.fillStyle = 'rgba(255,255,255,.75)';
  c.beginPath(); c.moveTo(0, -32); c.lineTo(7, -6); c.lineTo(0, 24); c.lineTo(-7, -6);
  c.closePath(); c.fill();
  c.restore();
  for (let i = 0; i < 5; i++) { // orbiting sparkles
    const a = t * 1.8 + i * 1.256;
    const sx = x + Math.cos(a) * 30, sy = y - 34 + bob + Math.sin(a) * 17;
    c.fillStyle = 'rgba(220,245,255,.95)';
    c.beginPath();
    c.moveTo(sx, sy - 6); c.lineTo(sx + 2, sy - 2); c.lineTo(sx + 6, sy); c.lineTo(sx + 2, sy + 2);
    c.lineTo(sx, sy + 6); c.lineTo(sx - 2, sy + 2); c.lineTo(sx - 6, sy); c.lineTo(sx - 2, sy - 2);
    c.closePath(); c.fill();
  }
}

// Summit beacon: stone cairn + crystal that blazes when lit. Glow and rays
// are painted FIRST so the cairn and crystal stay crisp on top of the halo
// (a lighter-composite glow drawn last would saturate them to white).
export function beacon(c, x, y, t, lit) {
  if (lit) {
    glow(c, x, y - 96, 300, '255,205,110', 0.8);
    glow(c, x, y - 96, 130, '255,240,200', 0.85);
    for (let i = 0; i < 6; i++) { // rotating light rays
      const a = t * 0.35 + i * Math.PI / 3;
      const g2 = c.createLinearGradient(x, y - 96, x + Math.cos(a) * 430, y - 96 + Math.sin(a) * 430);
      g2.addColorStop(0, 'rgba(255,226,150,.42)'); g2.addColorStop(1, 'rgba(255,226,150,0)');
      c.save(); c.globalCompositeOperation = 'lighter'; c.fillStyle = g2;
      c.beginPath(); c.moveTo(x, y - 96);
      c.lineTo(x + Math.cos(a - 0.09) * 460, y - 96 + Math.sin(a - 0.09) * 460);
      c.lineTo(x + Math.cos(a + 0.09) * 460, y - 96 + Math.sin(a + 0.09) * 460);
      c.closePath(); c.fill(); c.restore();
    }
  }
  shadow(c, x + 12, y + 6, 52, 13, 0.24);
  c.fillStyle = '#6e7885';
  c.beginPath(); c.moveTo(x - 44, y); c.lineTo(x - 26, y - 62); c.lineTo(x + 26, y - 62);
  c.lineTo(x + 44, y); c.closePath(); c.fill();
  c.strokeStyle = 'rgba(52,60,72,.8)'; c.lineWidth = 2.6; c.stroke();
  c.fillStyle = '#8b96a3';
  c.beginPath(); c.moveTo(x - 26, y - 62); c.lineTo(x + 26, y - 62); c.lineTo(x + 34, y - 30);
  c.lineTo(x - 34, y - 30); c.closePath(); c.fill();
  c.strokeStyle = 'rgba(80,86,98,.55)'; c.lineWidth = 2.5;
  for (let i = 1; i < 4; i++) { c.beginPath(); c.moveTo(x - 40 + i * 4, y - i * 16); c.lineTo(x + 40 - i * 4, y - i * 16); c.stroke(); }
  c.fillStyle = '#f4f9ff'; // snow cap
  c.beginPath(); c.ellipse(x, y - 62, 30, 9, 0, 0, TAU); c.fill();
  // crystal
  const pulse = lit ? 1 + Math.sin(t * 2.6) * 0.08 : 1;
  c.save(); c.translate(x, y - 96); c.scale(pulse, pulse);
  const g = c.createLinearGradient(0, -34, 0, 30);
  if (lit) { g.addColorStop(0, '#ffe9a8'); g.addColorStop(0.45, '#ffb84e'); g.addColorStop(1, '#e86a1e'); }
  else { g.addColorStop(0, '#cfe4f2'); g.addColorStop(1, '#6d93b0'); }
  c.fillStyle = g;
  c.beginPath(); c.moveTo(0, -36); c.lineTo(17, -4); c.lineTo(9, 30); c.lineTo(-9, 30);
  c.lineTo(-17, -4); c.closePath(); c.fill();
  c.fillStyle = 'rgba(255,255,255,.16)';
  c.beginPath(); c.moveTo(0, -36); c.lineTo(8, -4); c.lineTo(0, 26); c.lineTo(-8, -4); c.closePath(); c.fill();
  c.strokeStyle = lit ? '#b57a1e' : '#5d7a9e'; c.lineWidth = 2.6;
  c.beginPath(); c.moveTo(0, -36); c.lineTo(17, -4); c.lineTo(9, 30); c.lineTo(-9, 30);
  c.lineTo(-17, -4); c.closePath(); c.stroke();
  c.restore();
  if (lit) glow(c, x, y - 96, 30, '255,214,140', 0.5); // hot core, drawn last but small
}
