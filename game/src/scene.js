// scene.js — the painted workshop at dusk. All art is drawn with gradients,
// translucent layered strokes, glows and particles: no images, no network.

export const HOTSPOTS = [
  { id: 'drawer', label: 'Workbench Drawer', kind: 'drawer', x: 100, y: 448, w: 262, h: 62, standX: 250, phase: 0.0 },
  { id: 'oilcan', label: 'Oil Can', kind: 'oilcan', x: 118, y: 398, w: 66, h: 40, standX: 185, phase: 1.3 },
  { id: 'window', label: 'Round Window', kind: 'window', x: 279, y: 164, w: 172, h: 172, standX: 440, phase: 2.1 },
  { id: 'grandfather', label: 'Grandfather Clock', kind: 'clock', x: 800, y: 138, w: 172, h: 412, standX: 872, phase: 3.4 },
  { id: 'bell', label: 'Brass Bell', kind: 'bell', x: 1046, y: 226, w: 82, h: 84, standX: 1078, phase: 4.2 },
  { id: 'clockKey', label: 'Dropped Brass Key', kind: 'clockKey', x: 914, y: 506, w: 46, h: 32, standX: 900, phase: 4.8 },
  { id: 'loftHatch', label: 'Locked Loft Hatch', kind: 'hatch', x: 1018, y: 62, w: 148, h: 86, standX: 1050, phase: 2.8 },
  { id: 'speakingTube', label: 'Speaking Tube', kind: 'tube', x: 394, y: 282, w: 62, h: 105, standX: 482, phase: 5.1 },
];

const W = 1280;
const H = 720;

const rand = (a, b) => a + Math.random() * (b - a);
const clamp = (v, a, b) => Math.max(a, Math.min(b, v));

function rr(ctx, x, y, w, h, r) {
  r = Math.min(r, w / 2, h / 2);
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}

function vgrad(ctx, x0, y0, x1, y1, stops) {
  const g = ctx.createLinearGradient(x0, y0, x1, y1);
  for (const [o, c] of stops) g.addColorStop(o, c);
  return g;
}

function rgrad(ctx, x, y, r0, r1, stops) {
  const g = ctx.createRadialGradient(x, y, r0, x, y, r1);
  for (const [o, c] of stops) g.addColorStop(o, c);
  return g;
}

export const createScene = () => {
  const stars = [];
  for (let i = 0; i < 110; i++) {
    stars.push({
      x: Math.random() * 1600, y: Math.random() * 330,
      r: rand(0.5, 1.9), tw: rand(0.6, 2.4), ph: rand(0, 6.3), a: rand(0.25, 0.85),
    });
  }
  const dust = [];
  for (let i = 0; i < 60; i++) {
    dust.push({ x: rand(280, 700), y: rand(260, 660), s: rand(0.6, 1.9), vy: rand(6, 18), vx: rand(-9, 9), a: rand(0.06, 0.26) });
  }
  const embers = [];
  for (let i = 0; i < 14; i++) {
    embers.push({ x: rand(356, 388), y: rand(360, 430), s: rand(0.8, 2.0), vy: rand(14, 34), vx: rand(-10, 10), a: rand(0.2, 0.6), ph: rand(0, 6.3) });
  }
  const sparkles = [];
  let hoverId = null;
  let hoverLabel = null;
  let mouse = { x: W / 2, y: H / 2 };
  let time = 0;
  let wstate = null;

  const oilHot = () => {
    if (wstate && wstate.drawerOpen > 0.5) {
      const dx = 108 + 46 * wstate.drawerOpen;
      return { id: 'oilcan', x: dx + 90, y: 470, w: 62, h: 26 };
    }
    return { id: 'oilcan', x: 118, y: 398, w: 66, h: 40 };
  };

  const makeStars = (ctx, shift) => {
    for (const s of stars) {
      const a = s.a * (0.55 + 0.45 * Math.sin(time * s.tw + s.ph));
      ctx.fillStyle = `rgba(255,244,214,${a.toFixed(3)})`;
      ctx.beginPath();
      ctx.arc(s.x + shift, s.y, s.r, 0, 6.283);
      ctx.fill();
    }
  };

  const drawSkyline = (ctx, shift, color, winColor, winAlpha, h0, h1, seed) => {
    ctx.fillStyle = color;
    ctx.beginPath();
    ctx.moveTo(0, 520);
    for (let x = -40; x <= 1320; x += 60) {
      const r = 0.6 + 0.4 * Math.abs(Math.sin(x * 0.013 + seed));
      ctx.lineTo(x + shift, h0 + (h1 - h0) * r);
      ctx.lineTo(x + 30 + shift, h0 + 30 + (h1 - h0) * 0.5);
    }
    ctx.lineTo(1300 + shift, 520);
    ctx.closePath();
    ctx.fill();
    // pinprick windows
    for (let x = 20; x <= 1300; x += 74) {
      if (winColor && Math.sin(x * 0.9 + seed * 3) > 0.15) {
        ctx.fillStyle = winColor;
        ctx.globalAlpha = winAlpha;
        ctx.fillRect(x + shift, h0 + 26 + Math.abs(Math.sin(x * 0.05 + seed)) * 40, 7, 9);
        ctx.globalAlpha = 1;
      }
    }
  };

  const drawBackWall = (ctx) => {
    // wallpaper
    ctx.fillStyle = vgrad(ctx, 0, 250, 0, 520, [[0, '#61406a'], [0.55, '#4c3760'], [1, '#3c2a4a']]);
    ctx.fillRect(0, 250, W, 270);
    ctx.fillStyle = 'rgba(255,220,180,0.045)';
    for (let x = 16; x < W; x += 42) ctx.fillRect(x, 250, 14, 270);
    // painterly dabs
    ctx.globalAlpha = 0.05;
    for (const [x, y, r, c] of [[120, 340, 120, '#8a5a55'], [700, 300, 150, '#3f5f6b'], [1050, 400, 130, '#543a5c'], [430, 470, 100, '#e8a04c']]) {
      ctx.fillStyle = c;
      ctx.beginPath();
      ctx.ellipse(x, y, r, r * 0.55, 0.2, 0, 6.283);
      ctx.fill();
    }
    ctx.globalAlpha = 1;
    // wainscot
    ctx.fillStyle = vgrad(ctx, 0, 448, 0, 520, [[0, '#5e4129'], [1, '#3a2616']]);
    ctx.fillRect(0, 448, W, 72);
    ctx.strokeStyle = 'rgba(240,200,150,0.14)';
    ctx.lineWidth = 2;
    for (let x = 60; x < W; x += 120) {
      ctx.beginPath(); ctx.moveTo(x, 452); ctx.lineTo(x, 516); ctx.stroke();
    }
    // baseboard + floor line shadow
    ctx.fillStyle = '#1d130c';
    ctx.fillRect(0, 516, W, 8);
    ctx.fillStyle = vgrad(ctx, 0, 520, 0, 720, [[0, '#4f3320'], [0.4, '#402818'], [1, '#2e1c10']]);
    ctx.fillRect(0, 520, W, 200);
    // floor planks
    ctx.strokeStyle = 'rgba(0,0,0,0.22)';
    ctx.lineWidth = 2;
    for (let x = 0; x < W; x += 92) { ctx.beginPath(); ctx.moveTo(x, 524); ctx.lineTo(x, 720); ctx.stroke(); }
    for (let y = 560; y < 720; y += 44) { ctx.beginPath(); ctx.moveTo(0, y); ctx.lineTo(W, y); ctx.stroke(); }
    // rug
    const rug = rgrad(ctx, 640, 600, 10, 320, [[0, '#7a3f2e'], [0.55, '#5f2f22'], [0.8, '#4a2419'], [1, 'rgba(74,36,25,0)']]);
    ctx.fillStyle = rug;
    ctx.beginPath(); ctx.ellipse(640, 604, 330, 62, 0, 0, 6.283); ctx.fill();
    ctx.strokeStyle = 'rgba(240,190,120,0.28)';
    ctx.lineWidth = 3;
    ctx.beginPath(); ctx.ellipse(640, 604, 300, 48, 0, 0, 6.283); ctx.stroke();
    ctx.strokeStyle = 'rgba(240,190,120,0.16)';
    ctx.beginPath(); ctx.ellipse(640, 604, 250, 34, 0, 0, 6.283); ctx.stroke();
  };

  const drawWindow = (ctx) => {
    const cx = 365, cy = 250, r = 86;
    // night sky inside the pane
    ctx.save();
    ctx.beginPath(); ctx.arc(cx, cy, r, 0, 6.283); ctx.clip();
    ctx.fillStyle = vgrad(ctx, 0, cy - r, 0, cy + r, [[0, '#1c1740'], [0.6, '#342a5c'], [1, '#7e5564']]);
    ctx.fillRect(cx - r, cy - r, r * 2, r * 2);
    for (let i = 0; i < 24; i++) {
      const a = Math.sin(i * 12.9898 + 4.1414) * 43758.5453;
      const px = cx + (a - Math.floor(a)) * (r * 2) - r;
      const py = cy + (Math.sin(i * 78.233 + 9.3) - Math.floor(Math.sin(i * 78.233 + 9.3))) * (r * 2) - r;
      ctx.fillStyle = `rgba(255,244,214,${(0.35 + 0.4 * Math.abs(Math.sin(i * 3.7 + time))).toFixed(3)})`;
      ctx.fillRect(px, py, 2, 2);
    }
    // crescent moon
    ctx.fillStyle = '#f3e2b5';
    ctx.beginPath(); ctx.arc(cx - 34, cy - 42, 13, 0, 6.283); ctx.fill();
    ctx.fillStyle = '#2a2149';
    ctx.beginPath(); ctx.arc(cx - 30, cy - 44, 11, 0, 6.283); ctx.fill();
    // warm horizon glow inside pane
    ctx.fillStyle = rgrad(ctx, cx, cy + r - 10, 4, r, [[0, 'rgba(255,190,100,0.75)'], [1, 'rgba(255,190,100,0)']]);
    ctx.fillRect(cx - r, cy - r, r * 2, r * 2);
    ctx.restore();
    // warm bloom just outside the pane
    ctx.fillStyle = rgrad(ctx, cx, cy, 10, r + 30, [[0, 'rgba(255,190,90,0.35)'], [1, 'rgba(255,190,90,0)']]);
    ctx.beginPath(); ctx.arc(cx, cy, r + 26, 0, 6.283); ctx.fill();
    // frame ring
    ctx.strokeStyle = vgrad(ctx, 0, cy - r, 0, cy + r, [[0, '#5a3a24'], [0.5, '#3a2416'], [1, '#241508']]);
    ctx.lineWidth = 12;
    ctx.beginPath(); ctx.arc(cx, cy, r + 4, 0, 6.283); ctx.stroke();
    ctx.strokeStyle = 'rgba(240,200,150,0.25)';
    ctx.lineWidth = 3;
    ctx.beginPath(); ctx.arc(cx, cy, r + 10, 0, 6.283); ctx.stroke();
    // mullions
    ctx.strokeStyle = 'rgba(58,36,22,0.9)';
    ctx.lineWidth = 7;
    ctx.beginPath(); ctx.moveTo(cx, cy - r); ctx.lineTo(cx, cy + r); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(cx - r, cy); ctx.lineTo(cx + r, cy); ctx.stroke();
    // sill
    ctx.fillStyle = '#5e4129';
    ctx.fillRect(cx - r - 14, cy + r + 2, r * 2 + 28, 14);
    ctx.fillStyle = 'rgba(240,200,150,0.2)';
    ctx.fillRect(cx - r - 8, cy + r + 4, r * 2 + 16, 3);
  };

  const drawShelf = (ctx, x, y, w, items) => {
    ctx.fillStyle = '#3a2416';
    ctx.fillRect(x, y, w, 10);
    ctx.fillStyle = 'rgba(240,200,150,0.18)';
    ctx.fillRect(x, y, w, 3);
    for (const it of items) {
      if (it === 'clock') {
        ctx.fillStyle = '#6b4a35';
        ctx.fillRect(x + 18, y - 34, 26, 34);
        ctx.fillStyle = '#f2c66d';
        ctx.beginPath(); ctx.arc(x + 31, y - 20, 9, 0, 6.283); ctx.fill();
        ctx.strokeStyle = '#2b1c12'; ctx.lineWidth = 2;
        ctx.beginPath(); ctx.moveTo(x + 31, y - 20); ctx.lineTo(x + 34, y - 25); ctx.stroke();
      } else if (it === 'jar') {
        ctx.fillStyle = 'rgba(160,210,190,0.5)';
        ctx.fillRect(x + 52, y - 22, 14, 22);
        ctx.fillStyle = '#3a2416';
        ctx.fillRect(x + 50, y - 26, 18, 5);
      } else if (it === 'candle') {
        ctx.fillStyle = '#e8d9b0';
        ctx.fillRect(x + 74, y - 18, 8, 18);
        ctx.fillStyle = '#ffd27a';
        ctx.beginPath(); ctx.ellipse(x + 78, y - 24, 4, 7, 0, 0, 6.283); ctx.fill();
      } else if (it === 'book') {
        ctx.fillStyle = '#7a3f2e';
        ctx.fillRect(x + 90, y - 30, 12, 30);
        ctx.fillStyle = '#3f5f6b';
        ctx.fillRect(x + 106, y - 26, 10, 26);
        ctx.fillStyle = '#8a5a55';
        ctx.fillRect(x + 120, y - 22, 9, 22);
      } else if (it === 'bottle') {
        ctx.fillStyle = 'rgba(180,120,90,0.55)';
        ctx.beginPath(); ctx.moveTo(x + 20, y); ctx.lineTo(x + 26, y - 26); ctx.lineTo(x + 34, y - 26); ctx.lineTo(x + 40, y); ctx.closePath(); ctx.fill();
      }
    }
  };

  const drawGrandfather = (ctx, world) => {
    const x = 800, w = 172, top = 138, base = 545;
    // soft shadow
    ctx.fillStyle = 'rgba(0,0,0,0.35)';
    ctx.beginPath(); ctx.ellipse(886, 548, 110, 18, 0, 0, 6.283); ctx.fill();
    // case
    ctx.fillStyle = vgrad(ctx, x, top, x, base, [[0, '#8f5a34'], [0.3, '#754728'], [0.7, '#5c3219'], [1, '#432512']]);
    rr(ctx, x, top, w, base - top, 14); ctx.fill();
    // painted grain
    ctx.save();
    ctx.globalAlpha = 0.12;
    ctx.strokeStyle = '#2b1c12';
    ctx.lineWidth = 2;
    for (let i = 0; i < 7; i++) {
      const gx = x + 16 + i * 24;
      ctx.beginPath();
      ctx.moveTo(gx, top + 60);
      ctx.quadraticCurveTo(gx + 8, (top + base) / 2, gx - 4, base - 40);
      ctx.stroke();
    }
    ctx.restore();
    // crown
    ctx.fillStyle = vgrad(ctx, x, top, x, top + 90, [[0, '#9d6a3a'], [1, '#5c351d']]);
    rr(ctx, x + 14, top - 34, w - 28, 70, 10); ctx.fill();
    ctx.strokeStyle = 'rgba(240,200,150,0.3)';
    ctx.lineWidth = 2;
    rr(ctx, x + 14, top - 34, w - 28, 70, 10); ctx.stroke();
    ctx.fillStyle = '#2b1c12';
    ctx.fillRect(x + 6, top + 34, w - 12, 6);
    // crown finial
    ctx.fillStyle = '#f2c66d';
    ctx.beginPath(); ctx.arc(x + w / 2, top - 40, 6, 0, 6.283); ctx.fill();
    // glass door shading
    ctx.fillStyle = vgrad(ctx, x, top + 40, x, base - 40, [[0, 'rgba(10,6,3,0.35)'], [0.5, 'rgba(10,6,3,0.12)'], [1, 'rgba(10,6,3,0.35)']]);
    rr(ctx, x + 18, top + 44, w - 36, base - 96, 8); ctx.fill();
    // face
    const fx = 886, fy = 272, fr = 46;
    ctx.fillStyle = vgrad(ctx, 0, fy - fr, 0, fy + fr, [[0, '#fdf3d8'], [1, '#d9c49a']]);
    ctx.beginPath(); ctx.arc(fx, fy, fr, 0, 6.283); ctx.fill();
    ctx.strokeStyle = '#2b1c12'; ctx.lineWidth = 3;
    ctx.beginPath(); ctx.arc(fx, fy, fr, 0, 6.283); ctx.stroke();
    ctx.strokeStyle = 'rgba(242,198,109,0.7)';
    ctx.lineWidth = 2;
    ctx.beginPath(); ctx.arc(fx, fy, fr - 5, 0, 6.283); ctx.stroke();
    ctx.fillStyle = rgrad(ctx, fx - 20, fy - 20, 2, fr, [[0, 'rgba(255,236,180,0.25)'], [1, 'rgba(255,236,180,0)']]);
    ctx.beginPath(); ctx.arc(fx, fy, fr, 0, 6.283); ctx.fill();
    // numerals
    ctx.fillStyle = '#2b1c12';
    ctx.font = 'bold 12px Georgia, serif';
    ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
    const nums = ['XII', 'I', 'II', 'III', 'IIII', 'V', 'VI', 'VII', 'VIII', 'IX', 'X', 'XI'];
    for (let i = 0; i < 12; i++) {
      const a = i / 12 * 6.283 - 1.5708;
      ctx.fillText(nums[i], fx + Math.cos(a) * (fr - 12), fy + Math.sin(a) * (fr - 12));
    }
    // hands
    const baseAngle = -1.5708;
    let hourA = baseAngle + 0.52 + (world.clockOiled ? Math.sin(time * 0.12) * 0.02 : 0);
    let minA = baseAngle + 1.1 + (world.clockOiled ? time * 0.05 : Math.sin(time * 0.8) * 0.05);
    ctx.strokeStyle = '#1d130c';
    ctx.lineCap = 'round';
    ctx.lineWidth = 5;
    ctx.beginPath(); ctx.moveTo(fx, fy); ctx.lineTo(fx + Math.cos(hourA) * 22, fy + Math.sin(hourA) * 22); ctx.stroke();
    ctx.lineWidth = 4;
    ctx.beginPath(); ctx.moveTo(fx, fy); ctx.lineTo(fx + Math.cos(minA) * 34, fy + Math.sin(minA) * 34); ctx.stroke();
    // second hand sweeps when wound
    if (world.clockOiled) {
      ctx.strokeStyle = '#a03c2a';
      ctx.lineWidth = 2;
      const sa = time * 6.283 * 0.08;
      ctx.beginPath(); ctx.moveTo(fx, fy); ctx.lineTo(fx + Math.cos(sa) * 40, fy + Math.sin(sa) * 40); ctx.stroke();
      ctx.fillStyle = '#a03c2a';
      ctx.beginPath(); ctx.arc(fx, fy, 4, 0, 6.283); ctx.fill();
    }
    // chime ring
    if (world.chimeT > 0) {
      const p = 1 - world.chimeT / 2.4;
      ctx.strokeStyle = `rgba(255,214,120,${(0.55 * (1 - p)).toFixed(3)})`;
      ctx.lineWidth = 5;
      ctx.beginPath(); ctx.arc(fx, fy, fr + 14 + p * 130, 0, 6.283); ctx.stroke();
    }
    // pendulum
    const pendA = Math.sin(time * (world.clockOiled ? 1.8 : 0.7)) * (world.clockOiled ? 0.22 : 0.09);
    ctx.strokeStyle = '#d9c49a';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.moveTo(fx, fy + fr + 12);
    ctx.lineTo(fx + Math.sin(pendA) * 92, fy + fr + 12 + Math.cos(pendA) * 92);
    ctx.stroke();
    ctx.fillStyle = rgrad(ctx, fx + Math.sin(pendA) * 92, fy + fr + 104, 2, 22, [[0, '#f2c66d'], [1, '#8a6a2c']]);
    ctx.beginPath(); ctx.arc(fx + Math.sin(pendA) * 92, fy + fr + 104, 15, 0, 6.283); ctx.fill();
    // plinth
    ctx.fillStyle = '#3a2416';
    rr(ctx, x - 10, base - 16, w + 20, 24, 6); ctx.fill();
    ctx.fillStyle = 'rgba(240,200,150,0.22)';
    rr(ctx, x - 10, base - 16, w + 20, 5, 3); ctx.fill();

    // gear window: the works come alive once oiled
    if (world.clockOiled) {
      const gx = fx, gy = fy + 172;
      ctx.fillStyle = '#241508';
      ctx.beginPath(); ctx.arc(gx, gy, 34, 0, 6.283); ctx.fill();
      ctx.strokeStyle = '#d9c49a';
      ctx.lineWidth = 5;
      ctx.beginPath(); ctx.arc(gx, gy, 30, 0, 6.283); ctx.stroke();
      const ga = time * (1 + world.gearsSpin * 2.4);
      ctx.save();
      ctx.translate(gx, gy);
      ctx.rotate(ga);
      ctx.fillStyle = '#8a6a2c';
      for (let i = 0; i < 9; i++) {
        ctx.save();
        ctx.rotate(i / 9 * 6.283);
        ctx.fillRect(-3, -31, 6, 9);
        ctx.restore();
      }
      ctx.fillStyle = '#f2c66d';
      ctx.beginPath(); ctx.arc(0, 0, 13, 0, 6.283); ctx.fill();
      ctx.fillStyle = '#241508';
      ctx.beginPath(); ctx.arc(0, 0, 5, 0, 6.283); ctx.fill();
      ctx.restore();
    }

    // winding key nestles on the plinth once the chimes have struck
    if (world.clockKeyReady) {
      const ky = base - 18;
      ctx.strokeStyle = '#f2c66d';
      ctx.lineWidth = 6;
      ctx.lineCap = 'round';
      ctx.beginPath(); ctx.moveTo(fx - 26, ky - 14); ctx.lineTo(fx - 12, ky - 14); ctx.stroke();
      ctx.lineWidth = 4;
      ctx.beginPath(); ctx.moveTo(fx - 19, ky - 14); ctx.lineTo(fx - 19, ky); ctx.stroke();
      ctx.lineWidth = 7;
      ctx.beginPath(); ctx.moveTo(fx - 26, ky - 2); ctx.lineTo(fx - 12, ky - 2); ctx.stroke();
      ctx.fillStyle = rgrad(ctx, fx - 19, ky - 16, 0, 10, [[0, '#fff3c9'], [1, '#c99a2e']]);
      ctx.beginPath(); ctx.arc(fx - 19, ky - 16, 7, 0, 6.283); ctx.fill();
    }
  };

  const drawBench = (ctx, world) => {
    // shadow
    ctx.fillStyle = 'rgba(0,0,0,0.3)';
    ctx.beginPath(); ctx.ellipse(235, 560, 215, 14, 0, 0, 6.283); ctx.fill();
    // top
    ctx.fillStyle = vgrad(ctx, 0, 424, 0, 446, [[0, '#946839'], [1, '#5c3f26']]);
    rr(ctx, 26, 424, 418, 24, 5); ctx.fill();
    ctx.fillStyle = 'rgba(240,200,150,0.28)';
    rr(ctx, 26, 424, 418, 6, 3); ctx.fill();
    // bench grain
    ctx.strokeStyle = 'rgba(43,28,18,0.25)';
    ctx.lineWidth = 1.5;
    for (let i = 0; i < 5; i++) {
      ctx.beginPath();
      ctx.moveTo(40 + i * 80, 430);
      ctx.quadraticCurveTo(70 + i * 80, 438, 120 + i * 80, 430);
      ctx.stroke();
    }
    // legs
    ctx.fillStyle = '#4d3220';
    ctx.fillRect(40, 446, 26, 114);
    ctx.fillRect(404, 446, 26, 114);
    ctx.fillStyle = 'rgba(240,200,150,0.15)';
    ctx.fillRect(44, 446, 4, 114);
    // apron
    ctx.fillStyle = vgrad(ctx, 0, 446, 0, 510, [[0, '#6d4728'], [1, '#422a15']]);
    rr(ctx, 40, 446, 390, 64, 5); ctx.fill();
    // drawer (slides out)
    const prog = world.drawerOpen;
    const dx = 108 + 46 * prog;
    ctx.fillStyle = vgrad(ctx, 0, 452, 0, 502, [[0, '#71502e'], [1, '#452b16']]);
    rr(ctx, dx, 452, 250, 52, 4); ctx.fill();
    ctx.strokeStyle = 'rgba(240,200,150,0.2)';
    ctx.lineWidth = 2;
    rr(ctx, dx, 452, 250, 52, 4); ctx.stroke();
    // drawer interior
    if (prog > 0.25) {
      ctx.fillStyle = '#241508';
      rr(ctx, dx + 10, 460, 230, 40, 3); ctx.fill();
      if (world.oilTaken) {
        ctx.fillStyle = '#e8d9b0';
        ctx.fillRect(dx + 30, 482, 34, 12);
        ctx.fillStyle = '#3f5f6b';
        ctx.fillRect(dx + 76, 478, 14, 18);
      } else if (prog > 0.7) {
        ctx.fillStyle = 'rgba(232,160,76,0.16)';
        ctx.beginPath(); ctx.arc(dx + 120, 480, 30, 0, 6.283); ctx.fill();
      }
    }
    // brass handle
    ctx.fillStyle = '#f2c66d';
    rr(ctx, dx + 100, 472, 14, 5, 3); ctx.fill();
    ctx.fillStyle = 'rgba(255,243,201,0.8)';
    rr(ctx, dx + 104, 473, 6, 2, 1); ctx.fill();
    ctx.fillStyle = rgrad(ctx, dx + 150, 474, 1, 9, [[0, '#fff3c9'], [1, '#8a6a2c']]);
    ctx.beginPath(); ctx.arc(dx + 150, 474, 7, 0, 6.283); ctx.fill();
    // bench clutter: book stack, papers, candle
    ctx.fillStyle = '#7a3f2e'; ctx.fillRect(52, 398, 34, 26);
    ctx.fillStyle = '#3f5f6b'; ctx.fillRect(58, 390, 30, 8);
    ctx.fillStyle = '#8a5a55'; ctx.fillRect(96, 402, 40, 22);
    ctx.fillStyle = 'rgba(240,220,180,0.5)';
    ctx.fillRect(140, 406, 46, 3);
    ctx.fillRect(146, 398, 34, 3);
    // compass
    ctx.fillStyle = '#d9b45c';
    ctx.beginPath(); ctx.arc(226, 416, 9, 0, 6.283); ctx.fill();
    ctx.fillStyle = '#f7ecd2';
    ctx.beginPath(); ctx.arc(226, 416, 6, 0, 6.283); ctx.fill();
    ctx.strokeStyle = '#a03c2a';
    ctx.lineWidth = 1.5;
    ctx.beginPath(); ctx.moveTo(226, 416); ctx.lineTo(226, 410); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(226, 416); ctx.lineTo(230, 417); ctx.stroke();
    // quill in an ink pot
    ctx.fillStyle = '#3a2416';
    ctx.fillRect(276, 410, 16, 12);
    ctx.strokeStyle = 'rgba(250,238,210,0.8)';
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.moveTo(284, 410); ctx.quadraticCurveTo(292, 396, 300, 396);
    ctx.stroke();
    // candle
    ctx.fillStyle = '#e8d9b0';
    ctx.fillRect(356, 398, 10, 26);
    const fl = 0.6 + 0.4 * Math.sin(time * 11) * Math.sin(time * 7.3 + 1);
    ctx.fillStyle = rgrad(ctx, 361, 388, 1, 16, [[0, 'rgba(255,240,180,0.95)'], [0.4, 'rgba(255,170,60,0.8)'], [1, 'rgba(255,120,30,0)']]);
    ctx.beginPath(); ctx.ellipse(361, 390 - 5 * fl, 4.5, 11 * fl, 0, 0, 6.283); ctx.fill();
    ctx.fillStyle = rgrad(ctx, 361, 390, 1, 70, [[0, 'rgba(255,200,110,0.5)'], [1, 'rgba(255,200,110,0)']]);
    ctx.beginPath(); ctx.ellipse(361, 380, 30, 46, 0, 0, 6.283); ctx.fill();
    // oil can (until taken)
    if (!world.oilTaken) {
      const ox = 168, oy = 396;
      ctx.save();
      ctx.translate(ox, oy);
      ctx.fillStyle = rgrad(ctx, 0, 8, 2, 16, [[0, '#b03a28'], [1, '#6e1f14']]);
      rr(ctx, -18, -14, 36, 28, 5); ctx.fill();
      ctx.fillStyle = '#d9b45c';
      rr(ctx, -18, -14, 36, 7, 4); ctx.fill();
      ctx.fillStyle = '#8a2c1c';
      ctx.beginPath();
      ctx.moveTo(-2, -14); ctx.lineTo(8, -26); ctx.lineTo(12, -22); ctx.lineTo(2, -14);
      ctx.closePath(); ctx.fill();
      ctx.fillStyle = '#5c4632';
      ctx.lineWidth = 3; ctx.lineCap = 'round';
      ctx.beginPath(); ctx.arc(0, -26, 8, 0.4, 2.9); ctx.stroke();
      ctx.restore();
    }
  };

  const drawBell = (ctx, world) => {
    const cx = 1085, cy = 268, r = 34;
    // warm halo behind the bell so it reads in the dusk
    ctx.fillStyle = rgrad(ctx, cx, cy, 6, r + 34, [[0, 'rgba(255,180,90,0.5)'], [0.5, 'rgba(255,160,70,0.16)'], [1, 'rgba(255,160,70,0)']]);
    ctx.beginPath(); ctx.arc(cx, cy, r + 34, 0, 6.283); ctx.fill();
    // bracket shelf with chains
    ctx.fillStyle = '#3a2416';
    ctx.fillRect(cx - 52, cy + r + 8, 104, 10);
    ctx.fillStyle = 'rgba(240,200,150,0.18)';
    ctx.fillRect(cx - 52, cy + r + 8, 104, 3);
    ctx.fillStyle = '#2b1c12';
    ctx.fillRect(cx - 58, cy + r + 18, 8, 60);
    ctx.fillRect(cx + 50, cy + r + 18, 8, 60);
    // chains
    ctx.strokeStyle = '#8a6a2c';
    ctx.lineWidth = 3;
    for (const chx of [cx - 24, cx + 24]) {
      ctx.beginPath();
      for (let i = 0; i < 4; i++) {
        ctx.moveTo(chx, cy + r + 10 + i * 6);
        ctx.lineTo(chx + (i % 2 ? 6 : -6), cy + r + 10 + i * 6);
        ctx.lineTo(chx, cy + r + 10 + i * 6 + 6);
      }
      ctx.stroke();
    }
    // swing
    const amp = world.bellT > 0 ? 0.45 * (world.bellT / 1.5) : 0.02 * Math.sin(time * 0.6);
    const a = amp * Math.sin(time * 9);
    ctx.save();
    ctx.translate(cx, cy);
    ctx.rotate(a);
    ctx.fillStyle = rgrad(ctx, -8, -10, 4, r + 10, [[0, '#ffe9b0'], [0.45, '#f2c66d'], [0.8, '#c99a2e'], [1, '#7a5a16']]);
    ctx.beginPath();
    ctx.moveTo(0, -r - 6);
    ctx.quadraticCurveTo(r + 6, -r - 6, r + 6, 4);
    ctx.quadraticCurveTo(r + 6, r + 8, 0, r + 8);
    ctx.quadraticCurveTo(-r - 6, r + 8, -r - 6, 4);
    ctx.quadraticCurveTo(-r - 6, -r - 6, 0, -r - 6);
    ctx.closePath(); ctx.fill();
    ctx.strokeStyle = 'rgba(255,243,201,0.55)';
    ctx.lineWidth = 2;
    ctx.beginPath(); ctx.arc(0, 2, r - 6, 0.25, 3.05); ctx.stroke();
    // clapper
    ctx.strokeStyle = '#5c4632';
    ctx.lineWidth = 3;
    ctx.beginPath(); ctx.moveTo(0, -r + 6); ctx.lineTo(0, r + 10); ctx.stroke();
    ctx.fillStyle = '#7a5a16';
    ctx.beginPath(); ctx.arc(0, r + 12, 6, 0, 6.283); ctx.fill();
    ctx.restore();
  };

  const drawLantern = (ctx) => {
    ctx.strokeStyle = '#2b1c12';
    ctx.lineWidth = 3;
    ctx.beginPath(); ctx.moveTo(600, 0); ctx.lineTo(600, 118); ctx.stroke();
    ctx.fillStyle = vgrad(ctx, 585, 118, 615, 168, [[0, '#5c4632'], [1, '#33200f']]);
    rr(ctx, 584, 118, 32, 52, 5); ctx.fill();
    ctx.fillStyle = 'rgba(255,214,120,0.85)';
    rr(ctx, 591, 126, 18, 34, 4); ctx.fill();
    ctx.fillStyle = 'rgba(255,240,190,0.5)';
    rr(ctx, 594, 130, 12, 26, 3); ctx.fill();
    // warm pool on the floor
    ctx.fillStyle = rgrad(ctx, 600, 520, 8, 260, [[0, 'rgba(255,200,110,0.42)'], [1, 'rgba(255,200,110,0)']]);
    ctx.beginPath(); ctx.ellipse(600, 520, 180, 60, 0, 0, 6.283); ctx.fill();
  };

  const drawLights = (ctx) => {
    // shaft from the round window
    ctx.save();
    ctx.globalCompositeOperation = 'lighter';
    const shaft = rgrad(ctx, 365, 250, 8, 300, [[0, 'rgba(255,220,160,0.24)'], [1, 'rgba(255,220,160,0)']]);
    ctx.fillStyle = shaft;
    ctx.beginPath();
    ctx.moveTo(330, 260);
    ctx.lineTo(400, 260);
    ctx.lineTo(560, 620);
    ctx.lineTo(150, 620);
    ctx.closePath(); ctx.fill();
    ctx.restore();
  };

  const drawParticles = (ctx, world) => {
    for (const p of dust) {
      ctx.fillStyle = `rgba(255,226,170,${p.a.toFixed(3)})`;
      ctx.fillRect(p.x, p.y, p.s, p.s);
    }
    for (const p of embers) {
      const f = 0.55 + 0.45 * Math.sin(time * 9 + p.ph);
      ctx.fillStyle = `rgba(255,${(150 + 60 * f) | 0},60,${(p.a * f).toFixed(3)})`;
      ctx.beginPath(); ctx.arc(p.x, p.y, p.s, 0, 6.283); ctx.fill();
    }
    for (const s of sparkles) {
      ctx.fillStyle = `rgba(255,224,140,${s.a.toFixed(3)})`;
      ctx.save();
      ctx.translate(s.x, s.y);
      ctx.rotate(s.r);
      ctx.fillRect(-s.s, -s.s * 0.4, s.s * 2, s.s * 0.8);
      ctx.restore();
    }
  };

  const drawHotspots = (ctx, world) => {
    if (world.mode !== 'play') return;
    const list = HOTSPOTS.map((h) => h.id === 'oilcan' ? oilHot() : h)
      .filter((h) => !(h.id === 'oilcan' && world.oilTaken && world.drawerOpen > 0.5))
      .filter((h) => !(h.id === 'drawer' && world.drawerOpen > 0.5))
      .filter((h) => !(h.id === 'clockKey' && (!world.clockKeyReady || world.brassKeyTaken)));
    for (const hs of list) {
      const pulse = 0.62 + 0.38 * Math.sin(time * 2.2 + hs.phase);
      const active = hs.id === hoverId;
      const col = active ? '255,220,130' : '255,236,200';
      ctx.save();
      if (active) {
        ctx.shadowColor = `rgba(${col},0.9)`;
        ctx.shadowBlur = 18;
      } else {
        ctx.shadowColor = `rgba(255,236,200,0.4)`;
        ctx.shadowBlur = 7;
      }
      ctx.fillStyle = `rgba(${col},${active ? 0.95 : 0.45 + 0.3 * pulse})`;
      ctx.beginPath();
      ctx.arc(hs.x + hs.w / 2, hs.y + hs.h / 2, active ? 4.5 : 3, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
      // small storybook pill label, like a painted sign — never a debug box
      ctx.font = '600 13px Georgia, serif';
      const lw = ctx.measureText(hs.label).width + 18;
      const lx = clamp(hs.x + hs.w / 2 - lw / 2, 8, W - lw - 8);
      const ly = Math.max(108, hs.y - 14);
      ctx.fillStyle = active ? 'rgba(46,30,16,0.95)' : 'rgba(20,14,24,0.78)';
      rr(ctx, lx, ly, lw, 22, 11); ctx.fill();
      ctx.strokeStyle = active ? 'rgba(242,198,109,0.95)' : 'rgba(242,198,109,0.4)';
      ctx.lineWidth = 1;
      rr(ctx, lx, ly, lw, 22, 11); ctx.stroke();
      ctx.fillStyle = '#f7ecd2';
      ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
      ctx.fillText(hs.label, lx + lw / 2, ly + 12);
    }
    if (hoverId) {
      const hs = HOTSPOTS.find((h) => h.id === hoverId);
      const label = hoverLabel ?? (HOTSPOTS.find((h) => h.id === hs.id)?.label ?? hs.label);
      ctx.font = '600 19px Georgia, serif';
      const tw = ctx.measureText(label).width;
      const bx = clamp(hs.x + hs.w / 2 - tw / 2 - 14, 8, W - tw - 36);
      const by = Math.max(6, hs.y - 34);
      ctx.fillStyle = 'rgba(20,12,8,0.88)';
      rr(ctx, bx, by, tw + 28, 34, 17); ctx.fill();
      ctx.strokeStyle = 'rgba(242,198,109,0.85)';
      ctx.lineWidth = 2;
      rr(ctx, bx, by, tw + 28, 34, 17); ctx.stroke();
      ctx.fillStyle = '#f7ecd2';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText(label, bx + tw / 2 + 14, by + 18);
      ctx.beginPath();
      ctx.moveTo(hs.x + hs.w / 2 - 7, by + 34);
      ctx.lineTo(hs.x + hs.w / 2, by + 46);
      ctx.lineTo(hs.x + hs.w / 2 + 7, by + 34);
      ctx.closePath(); ctx.fill();
    }
  };

  return {
    setWorld(w) { wstate = w; },
    update(dt, world, m) {
      time += dt;
      wstate = world;
      if (m) mouse = m;
      // drawer animation
      const target = world.drawerTarget;
      if (Math.abs(world.drawerOpen - target) > 0.02) {
        world.drawerOpen += clamp(target - world.drawerOpen, -dt * 1.6, dt * 1.6);
      } else {
        world.drawerOpen = target;
      }
      // chime timer
      if (world.chimeT > 0) world.chimeT -= dt;
      if (world.bellT > 0) world.bellT -= dt;
      // particles
      for (const p of dust) {
        p.y -= p.vy * dt;
        p.x += p.vx * dt + Math.sin(time * 0.9 + p.y * 0.02) * 0.3;
        if (p.y < 240) { p.y = 650; p.x = rand(300, 660); }
        if (p.x > 680) p.x = 300;
      }
      for (const p of embers) {
        p.y -= p.vy * dt;
        p.x += p.vx * dt + Math.sin(time * 5 + p.ph) * 0.5;
        if (p.y < 300) { p.y = 428; p.x = rand(352, 372); }
      }
      for (let i = sparkles.length - 1; i >= 0; i--) {
        const s = sparkles[i];
        s.a -= dt * 0.55;
        s.x += s.vx * dt;
        s.y += s.vy * dt;
        s.r += dt * 2.4;
        if (s.a <= 0) sparkles.splice(i, 1);
      }
      // spawn bell sparkles while it rings
      if (world.bellT > 0 && Math.random() < 0.7) {
        sparkles.push({
          x: 1085 + rand(-40, 40), y: 268 + rand(-30, 30),
          vx: rand(-30, 30), vy: rand(-60, -10), s: rand(3, 7), a: 0.9, r: rand(0, 3),
        });
      }
    },
    render(ctx, world) {
      // sky
      ctx.fillStyle = vgrad(ctx, 0, 0, 0, 360, [[0, '#171331'], [0.45, '#2a2149'], [0.75, '#5c3d52'], [1, '#c97b4f']]);
      ctx.fillRect(0, 0, W, 360);
      ctx.fillStyle = vgrad(ctx, 0, 300, 0, 520, [[0, 'rgba(201,123,79,0.9)'], [0.5, 'rgba(138,90,85,0.35)'], [1, 'rgba(60,40,60,0)']]);
      ctx.fillRect(0, 300, W, 220);
      // low sun glow
      ctx.save();
      ctx.globalCompositeOperation = 'lighter';
      ctx.fillStyle = rgrad(ctx, 560, 340, 10, 300, [[0, 'rgba(255,190,110,0.55)'], [0.4, 'rgba(240,150,80,0.22)'], [1, 'rgba(240,150,80,0)']]);
      ctx.fillRect(240, 40, 640, 360);
      ctx.restore();
      // parallax layers (subtle drift with the mouse)
      const sx = (mouse.x - W / 2) / W;
      makeStars(ctx, sx * -14);
      drawSkyline(ctx, sx * -30, '#241a2e', 'rgba(255,214,120,0.55)', 0.5, 320, 380, 1.7);
      drawSkyline(ctx, sx * -56, '#1a1226', 'rgba(255,190,110,0.4)', 0.35, 368, 420, 4.3);
      drawSkyline(ctx, sx * -90, '#120d1c', null, 0, 404, 452, 7.9);
      // chimney smoke
      ctx.fillStyle = 'rgba(190,180,200,0.14)';
      for (let i = 0; i < 3; i++) {
        const t = (time * 0.25 + i * 0.33) % 1;
        ctx.beginPath();
        ctx.ellipse(170 - sx * 40, 320 - t * 130, 16 + t * 26, 12 + t * 18, 0, 0, 6.283);
        ctx.fill();
      }
      // room
      drawBackWall(ctx);
      drawWindow(ctx);
      drawShelf(ctx, 480, 352, 300, ['clock', 'jar', 'candle']);
      drawShelf(ctx, 480, 436, 300, ['book', 'book', 'book']);
      drawShelf(ctx, 64, 336, 190, ['bottle', 'bottle']);
      drawShelf(ctx, 64, 420, 190, ['book', 'jar']);
      drawGrandfather(ctx, world);
      drawBench(ctx, world);
      if (world.clockKeyReady && !world.brassKeyTaken) {
        ctx.save(); ctx.shadowColor = 'rgba(255,214,112,.9)'; ctx.shadowBlur = 12;
        ctx.strokeStyle = '#f5ce70'; ctx.lineWidth = 5; ctx.lineCap = 'round';
        ctx.beginPath(); ctx.moveTo(932, 511); ctx.lineTo(950, 511); ctx.moveTo(945, 511); ctx.lineTo(945, 519); ctx.moveTo(939, 511); ctx.lineTo(939, 516); ctx.stroke();
        ctx.fillStyle = 'rgba(255,225,140,.65)'; ctx.beginPath(); ctx.arc(933, 511, 5, 0, 6.283); ctx.fill(); ctx.restore();
      }
      ctx.fillStyle = '#32271e';
      rr(ctx, 1030, 72, 126, 68, 12); ctx.fill();
      ctx.strokeStyle = 'rgba(225,181,111,0.88)'; ctx.lineWidth = 4;
      rr(ctx, 1030, 72, 126, 68, 12); ctx.stroke();
      ctx.strokeStyle = 'rgba(220,190,142,0.55)'; ctx.lineWidth = 3;
      ctx.beginPath(); ctx.moveTo(1048, 105); ctx.lineTo(1138, 105); ctx.stroke();
      ctx.fillStyle = '#e5b85f'; ctx.beginPath(); ctx.arc(1094, 119, 7, 0, 6.283); ctx.fill();
      ctx.strokeStyle = '#ba8e4b'; ctx.lineWidth = 7;
      ctx.beginPath(); ctx.moveTo(425, 272); ctx.lineTo(425, 346); ctx.lineTo(450, 366); ctx.stroke();
      ctx.beginPath(); ctx.ellipse(451, 366, 15, 10, 0.25, 0, 6.283); ctx.stroke();
      // step stool by the bell
      ctx.fillStyle = '#3a2416';
      rr(ctx, 1040, 520, 90, 44, 6); ctx.fill();
      ctx.fillStyle = '#2b1c12';
      ctx.fillRect(1046, 560, 14, 40);
      ctx.fillRect(1110, 560, 14, 40);
      drawBell(ctx, world);
      drawLantern(ctx);
      drawLights(ctx);
      drawParticles(ctx, world);
      drawHotspots(ctx, world);
      // warm lamplight lift over the whole room
      ctx.fillStyle = 'rgba(255,186,116,0.06)';
      ctx.fillRect(0, 0, W, H);
      // vignette
      ctx.fillStyle = rgrad(ctx, W / 2, H / 2, H * 0.52, H * 0.98, [[0, 'rgba(0,0,0,0)'], [0.72, 'rgba(8,6,12,0.14)'], [1, 'rgba(8,6,12,0.46)']]);
      ctx.fillRect(0, 0, W, H);
      ctx.fillStyle = 'rgba(0,0,0,0.24)';
      ctx.fillRect(0, 0, W, 6);
    },
    hotspotAt(x, y) {
      const drawerOpen = !!(wstate && wstate.drawerOpen > 0.5);
      const keyHotspot = HOTSPOTS.find((hotspot) => hotspot.id === 'clockKey');
      if (wstate && wstate.clockKeyReady && !wstate.brassKeyTaken
        && x >= keyHotspot.x && x <= keyHotspot.x + keyHotspot.w
        && y >= keyHotspot.y && y <= keyHotspot.y + keyHotspot.h) return 'clockKey';
      for (const hs of HOTSPOTS) {
        if (drawerOpen && hs.id === 'drawer') continue;
        if (hs.id === 'clockKey' && !(wstate && wstate.clockKeyReady && !wstate.brassKeyTaken)) continue;
        const inHs = x >= hs.x && x <= hs.x + hs.w && y >= hs.y && y <= hs.y + hs.h;
        if (inHs && hs.id !== 'oilcan') return hs.id;
      }
      const oil = oilHot();
      const oilIn = x >= oil.x && x <= oil.x + oil.w && y >= oil.y && y <= oil.y + oil.h;
      if (oilIn && !(wstate && wstate.oilTaken && drawerOpen)) return 'oilcan';
      return null;
    },
    standX(id) {
      if (id === 'oilcan' && wstate && wstate.drawerOpen > 0.5) return oilHot().x - 30;
      return HOTSPOTS.find((h) => h.id === id)?.standX ?? 640;
    },
    setHover(id, label = null) { hoverId = id; hoverLabel = label; },
  };
};
