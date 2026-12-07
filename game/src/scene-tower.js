const W = 1280;
const H = 720;

export const TOWER_HOTSPOTS = [
  { id: 'greatBell', label: 'Great Brass Bell', x: 493, y: 104, w: 290, h: 272, standX: 640 },
  { id: 'bellRope', label: 'Bell Rope & Clapper', x: 610, y: 292, w: 84, h: 180, standX: 700 },
  { id: 'windMechanism', label: 'Bell Winding Mechanism', x: 856, y: 390, w: 198, h: 158, standX: 846 },
  { id: 'parapet', label: 'Rooftop Parapet', x: 24, y: 412, w: 284, h: 150, standX: 300 },
  { id: 'townBelow', label: 'The Sleeping Town', x: 80, y: 198, w: 356, h: 190, standX: 405 },
  { id: 'towerStairs', label: 'Stairs to the Loft', x: 1090, y: 480, w: 152, h: 132, standX: 1064 },
  { id: 'speakingTube', label: 'Speaking Tube', x: 108, y: 388, w: 72, h: 94, standX: 248 },
];

const clamp = (value, min, max) => Math.max(min, Math.min(max, value));

export const createTowerScene = () => {
  let time = 0;
  let hoverId = null;
  let hoverLabel = null;
  let mouse = { x: W / 2, y: H / 2 };
  let world = {};
  const stars = Array.from({ length: 140 }, (_, index) => ({
    x: (index * 223.1) % W,
    y: (index * 87.7) % 430,
    size: .7 + (index % 4) * .35,
    phase: index * 1.13,
  }));
  const windows = Array.from({ length: 54 }, (_, index) => ({
    x: (index * 97 + 24) % W,
    y: 310 + ((index * 41) % 160),
    lit: index % 3 !== 0,
    width: 5 + (index % 3),
  }));
  const circle = (ctx, x, y, radius, color) => {
    ctx.fillStyle = color; ctx.beginPath(); ctx.arc(x, y, radius, 0, Math.PI * 2); ctx.fill();
  };
  const drawHotspots = (ctx) => {
    for (const hotspot of TOWER_HOTSPOTS) {
      const active = hotspot.id === hoverId;
      const pulse = .64 + .36 * Math.sin(time * 2.2 + hotspot.x * .01);
      ctx.save();
      ctx.fillStyle = `rgba(255,226,158,${active ? .94 : .5 + pulse * .2})`;
      ctx.shadowColor = 'rgba(255,215,131,.72)'; ctx.shadowBlur = active ? 15 : 8;
      ctx.beginPath(); ctx.arc(hotspot.x + hotspot.w / 2, hotspot.y + hotspot.h / 2, active ? 4 : 2.5, 0, Math.PI * 2); ctx.fill();
      if (true) { // pill label always visible, storybook sign
        const label = hoverLabel || hotspot.label;
        ctx.font = '600 14px Georgia,serif';
        const width = ctx.measureText(label).width + 20;
        const x = clamp(hotspot.x + hotspot.w / 2 - width / 2, 8, W - width - 8);
        const y = Math.max(8, hotspot.y - 30);
        ctx.fillStyle = 'rgba(16,13,29,.95)'; ctx.beginPath(); ctx.roundRect(x, y, width, 24, 12); ctx.fill();
        ctx.strokeStyle = '#dfb565'; ctx.lineWidth = 1;
        ctx.beginPath(); ctx.roundRect(x, y, width, 24, 12); ctx.stroke();
        ctx.fillStyle = '#fff0ce'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.fillText(label, x + width / 2, y + 12);
      }
      ctx.restore();
    }
  };
  const drawBuilding = (ctx, x, base, width, height, color, phase) => {
    ctx.fillStyle = color;
    ctx.fillRect(x, base - height, width, height);
    ctx.beginPath(); ctx.moveTo(x - 10, base - height); ctx.lineTo(x + width / 2, base - height - 26); ctx.lineTo(x + width + 10, base - height); ctx.closePath(); ctx.fill();
    if (phase % 2 === 0) {
      ctx.fillRect(x + width * .38, base - height - 45, 18, 45);
      ctx.beginPath(); ctx.moveTo(x + width * .38 - 8, base - height - 44); ctx.lineTo(x + width * .38 + 9, base - height - 70); ctx.lineTo(x + width * .38 + 26, base - height - 44); ctx.closePath(); ctx.fill();
    }
  };

  return {
    setWorld(value) { world = value; },
    update(dt, value, pointer) { time += dt; world = value; if (pointer) mouse = pointer; },
    render(ctx) {
      const parallax = (mouse.x - W / 2) / W;
      const sky = ctx.createLinearGradient(0, 0, 0, 540);
      sky.addColorStop(0, '#080d24'); sky.addColorStop(.42, '#252748'); sky.addColorStop(.78, '#67435b'); sky.addColorStop(1, '#aa6956');
      ctx.fillStyle = sky; ctx.fillRect(0, 0, W, H);
      const moonlight = ctx.createRadialGradient(932, 134, 5, 932, 134, 420);
      moonlight.addColorStop(0, 'rgba(243,224,197,.42)'); moonlight.addColorStop(.3, 'rgba(153,168,202,.18)'); moonlight.addColorStop(1, 'rgba(138,158,206,0)');
      ctx.fillStyle = moonlight; ctx.fillRect(500, 0, 780, 500);
      for (const star of stars) {
        ctx.globalAlpha = .38 + .55 * (.5 + .5 * Math.sin(time * 1.8 + star.phase));
        circle(ctx, star.x + parallax * -16, star.y, star.size, '#fff2d4');
      }
      ctx.globalAlpha = 1;
      // Massive moon behind a drifting cloud veil.
      ctx.save(); ctx.shadowColor = 'rgba(245,229,205,.7)'; ctx.shadowBlur = 38; circle(ctx, 936, 140, 83, '#f3e6c9'); ctx.restore();
      ctx.fillStyle = 'rgba(119,137,171,.17)';
      for (let cloud = 0; cloud < 4; cloud++) {
        const x = ((time * 18 + cloud * 370) % 1540) - 160;
        ctx.beginPath(); ctx.ellipse(x, 148 + cloud * 37, 118, 17, -.06, 0, Math.PI * 2); ctx.fill();
      }
      // Deep town layers with a few tiny lit windows.
      for (let row = 0; row < 3; row++) {
        const base = 445 + row * 39;
        const color = ['#19192b', '#131525', '#0d1120'][row];
        let x = -80 + parallax * -(row + 1) * 23;
        for (let building = 0; x < W + 100; building++) {
          const width = 88 + (building * 29 % 75);
          const height = 70 + ((building * 53 + row * 23) % 126);
          drawBuilding(ctx, x, base, width, height, color, building + row);
          x += width + 13;
        }
      }
      for (const window of windows) {
        if (window.lit) {
          ctx.fillStyle = `rgba(255,198,112,${.35 + .15 * Math.sin(time * .5 + window.x)})`;
          ctx.fillRect(window.x + parallax * -34, window.y, window.width, 10);
        }
      }
      // Rooftop platform, tiles and crenellated parapets.
      ctx.fillStyle = '#2d2634'; ctx.beginPath(); ctx.moveTo(0, 468); ctx.lineTo(330, 435); ctx.lineTo(474, 470); ctx.lineTo(838, 462); ctx.lineTo(1030, 428); ctx.lineTo(W, 455); ctx.lineTo(W, H); ctx.lineTo(0, H); ctx.closePath(); ctx.fill();
      ctx.strokeStyle = 'rgba(198,157,131,.28)'; ctx.lineWidth = 3;
      for (let row = 0; row < 5; row++) {
        ctx.beginPath(); ctx.moveTo(0, 526 + row * 40); ctx.lineTo(W, 512 + row * 40); ctx.stroke();
        for (let tile = row % 2 ? 80 : 20; tile < W; tile += 150) ctx.beginPath(), ctx.moveTo(tile, 520 + row * 40), ctx.lineTo(tile - 24, 560 + row * 40), ctx.stroke();
      }
      ctx.fillStyle = '#171724'; ctx.fillRect(0, 430, 323, 50); ctx.fillRect(1014, 426, 266, 48);
      ctx.fillStyle = '#382a37';
      for (let x = 14; x < 310; x += 92) ctx.fillRect(x, 406, 64, 34);
      for (let x = 1030; x < 1270; x += 92) ctx.fillRect(x, 402, 64, 34);
      // Tall bell belfry frame.
      ctx.fillStyle = '#342b36'; ctx.fillRect(430, 61, 425, 391);
      ctx.fillStyle = '#151521'; ctx.fillRect(458, 87, 369, 329);
      ctx.strokeStyle = '#806344'; ctx.lineWidth = 15; ctx.strokeRect(447, 77, 393, 350);
      ctx.strokeStyle = '#b28c59'; ctx.lineWidth = 10;
      ctx.beginPath(); ctx.moveTo(452, 106); ctx.lineTo(640, 28); ctx.lineTo(836, 106); ctx.stroke();
      ctx.fillStyle = '#201c2b'; ctx.beginPath(); ctx.moveTo(427, 102); ctx.lineTo(640, 12); ctx.lineTo(861, 102); ctx.lineTo(838, 118); ctx.lineTo(640, 48); ctx.lineTo(449, 120); ctx.closePath(); ctx.fill();
      // Bell crown and swinging brass body.
      ctx.fillStyle = '#a78048'; ctx.fillRect(621, 95, 38, 34);
      ctx.strokeStyle = '#d2ad6d'; ctx.lineWidth = 5; ctx.beginPath(); ctx.moveTo(640, 91); ctx.lineTo(640, 131); ctx.stroke();
      const bellSwing = world.bellRung ? Math.sin(time * 8) * .24 : Math.sin(time * .55) * .015;
      ctx.save(); ctx.translate(640, 155); ctx.rotate(bellSwing);
      ctx.shadowColor = 'rgba(255,195,85,.62)'; ctx.shadowBlur = world.bellRung ? 38 : 22;
      const brass = ctx.createLinearGradient(557, 150, 721, 360);
      brass.addColorStop(0, '#f4d384'); brass.addColorStop(.25, '#b68136'); brass.addColorStop(.52, '#f5cf76'); brass.addColorStop(.78, '#8f5c26'); brass.addColorStop(1, '#dfad54');
      ctx.fillStyle = brass; ctx.strokeStyle = '#f8dc99'; ctx.lineWidth = 4;
      ctx.beginPath(); ctx.moveTo(-21, -5); ctx.quadraticCurveTo(-15, 15, -23, 54); ctx.lineTo(-90, 197); ctx.quadraticCurveTo(-96, 214, -66, 220); ctx.quadraticCurveTo(0, 234, 66, 220); ctx.quadraticCurveTo(96, 214, 90, 197); ctx.lineTo(23, 54); ctx.quadraticCurveTo(15, 15, 21, -5); ctx.closePath(); ctx.fill(); ctx.stroke();
      ctx.strokeStyle = 'rgba(255,239,192,.68)'; ctx.lineWidth = 5; ctx.beginPath(); ctx.moveTo(-14, 59); ctx.quadraticCurveTo(0, 45, 14, 59); ctx.stroke();
      ctx.fillStyle = '#603e20'; ctx.beginPath(); ctx.ellipse(0, 218, 91, 18, 0, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = '#7d5128'; ctx.beginPath(); ctx.moveTo(0, 122); ctx.lineTo(0, 253); ctx.strokeStyle = '#68451f'; ctx.lineWidth = 8; ctx.stroke(); ctx.beginPath(); ctx.arc(0, 252, 17, 0, Math.PI * 2); ctx.fill();
      ctx.restore();
      // Rope drops from bell mouth when tied; broken end otherwise.
      ctx.strokeStyle = '#d3ae70'; ctx.lineWidth = 9; ctx.beginPath();
      if (world.ropeTied) { ctx.moveTo(640, 375); ctx.bezierCurveTo(654, 414, 628, 430, 648, 473); }
      else { ctx.moveTo(640, 374); ctx.lineTo(640, 428); ctx.lineTo(624, 446); }
      ctx.stroke();
      ctx.fillStyle = '#24202b'; ctx.fillRect(850, 408, 220, 143); ctx.fillStyle = '#554039'; ctx.fillRect(868, 423, 184, 112);
      ctx.strokeStyle = '#d4ae70'; ctx.lineWidth = 4; ctx.strokeRect(868, 423, 184, 112);
      ctx.fillStyle = '#bc945b'; ctx.beginPath(); ctx.arc(960, 467, 43, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = '#42302c'; ctx.beginPath(); ctx.arc(960, 467, 31, 0, Math.PI * 2); ctx.fill();
      ctx.strokeStyle = '#e9c36d'; ctx.lineWidth = 5; ctx.beginPath(); ctx.moveTo(960, 467); ctx.lineTo(981, 447); ctx.moveTo(960, 467); ctx.lineTo(940, 483); ctx.stroke();
      if (world.mechanismWound) { ctx.fillStyle = '#efcc77'; ctx.font = 'bold 16px Georgia,serif'; ctx.textAlign = 'center'; ctx.fillText('WOUND', 960, 523); }
      // Brass speaking tube and lantern glow.
      ctx.strokeStyle = '#bd9257'; ctx.lineWidth = 8; ctx.beginPath(); ctx.moveTo(144, 378); ctx.lineTo(144, 447); ctx.lineTo(174, 464); ctx.stroke(); ctx.beginPath(); ctx.ellipse(175, 464, 17, 10, .3, 0, Math.PI * 2); ctx.stroke();
      const glow = ctx.createRadialGradient(218, 486, 4, 218, 486, 210); glow.addColorStop(0, 'rgba(255,184,91,.22)'); glow.addColorStop(1, 'rgba(255,184,91,0)'); ctx.fillStyle = glow; ctx.fillRect(0, 310, 460, 410);
      // Windblown ash, gold flecks and moonlit edge wash.
      for (let i = 0; i < 40; i++) {
        const x = (i * 347 + time * (14 + i % 7) * (i % 2 ? 1 : -1) + W * 2) % W;
        const y = 180 + (i * 127 + time * 15) % 470;
        ctx.globalAlpha = .12 + .18 * (.5 + .5 * Math.sin(time * 2 + i)); circle(ctx, x, y, 1 + i % 3, '#f3cb86');
      }
      ctx.globalAlpha = 1;
      const vignette = ctx.createRadialGradient(640, 335, 230, 640, 335, 780); vignette.addColorStop(0, 'rgba(0,0,0,0)'); vignette.addColorStop(1, 'rgba(3,5,16,.64)'); ctx.fillStyle = vignette; ctx.fillRect(0, 0, W, H);
      drawHotspots(ctx);
    },
    hotspotAt(x, y) {
      return TOWER_HOTSPOTS.find((hotspot) => x >= hotspot.x && x <= hotspot.x + hotspot.w && y >= hotspot.y && y <= hotspot.y + hotspot.h)?.id ?? null;
    },
    standX(id) { return TOWER_HOTSPOTS.find((hotspot) => hotspot.id === id)?.standX ?? 640; },
    setHover(id, label = null) { hoverId = id; hoverLabel = label; },
  };
};
