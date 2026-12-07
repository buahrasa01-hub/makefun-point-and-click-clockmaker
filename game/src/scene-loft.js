const W = 1280;
const H = 720;

export const LOFT_HOTSPOTS = [
  { id: 'starChart', label: 'Star Chart', x: 205, y: 190, w: 220, h: 184, standX: 390 },
  { id: 'gearSun', label: 'Sun Gear', x: 550, y: 172, w: 174, h: 174, standX: 552 },
  { id: 'gearMoon', label: 'Moon Gear', x: 765, y: 238, w: 142, h: 142, standX: 760 },
  { id: 'gearStar', label: 'Star Gear', x: 977, y: 158, w: 166, h: 166, standX: 972 },
  { id: 'telescope', label: 'Telescope', x: 370, y: 388, w: 208, h: 150, standX: 520 },
  { id: 'ropeCoil', label: 'Hanging Rope', x: 98, y: 405, w: 100, h: 142, standX: 210 },
  { id: 'cabinet', label: 'Telescope Cabinet', x: 820, y: 415, w: 194, h: 130, standX: 815 },
  { id: 'lensItem', label: 'Blue Telescope Lens', x: 896, y: 464, w: 46, h: 52, standX: 815 },
  { id: 'windingItem', label: 'Winding Key', x: 951, y: 464, w: 34, h: 60, standX: 815 },
  { id: 'towerStairs', label: 'Tower Stairs', x: 1110, y: 490, w: 130, h: 132, standX: 1084 },
  { id: 'workshopHatch', label: 'Hatch to the Workshop', x: 22, y: 492, w: 92, h: 116, standX: 180 },
  { id: 'speakingTube', label: 'Speaking Tube', x: 606, y: 475, w: 70, h: 96, standX: 620 },
];

const clamp = (value, min, max) => Math.max(min, Math.min(max, value));

export const createLoftScene = () => {
  let time = 0;
  let hoverId = null;
  let hoverLabel = null;
  let mouse = { x: W / 2, y: H / 2 };
  let world = {};
  const stars = Array.from({ length: 90 }, (_, i) => ({
    x: (i * 193.7) % W,
    y: 28 + ((i * 79.3) % 240),
    r: 0.7 + (i % 5) * 0.28,
    phase: i * 1.8,
  }));
  const motes = Array.from({ length: 48 }, (_, i) => ({
    x: (i * 281.3) % W,
    y: 170 + ((i * 113.9) % 440),
    phase: i * 0.7,
    size: 1 + (i % 3) * 0.5,
  }));

  const fillCircle = (ctx, x, y, radius, color) => {
    ctx.fillStyle = color;
    ctx.beginPath();
    ctx.arc(x, y, radius, 0, Math.PI * 2);
    ctx.fill();
  };
  const drawGear = (ctx, x, y, radius, teeth, color, rotation, label, active) => {
    ctx.save();
    ctx.translate(x, y);
    ctx.rotate(rotation);
    ctx.shadowColor = active ? 'rgba(255,220,132,.8)' : 'rgba(245,175,83,.35)';
    ctx.shadowBlur = active ? 26 : 13;
    ctx.fillStyle = color;
    ctx.strokeStyle = '#e8b866';
    ctx.lineWidth = 3;
    ctx.beginPath();
    for (let tooth = 0; tooth < teeth * 2; tooth++) {
      const angle = tooth * Math.PI / teeth;
      const r = tooth % 2 === 0 ? radius + 12 : radius + 2;
      const px = Math.cos(angle) * r;
      const py = Math.sin(angle) * r;
      if (!tooth) ctx.moveTo(px, py); else ctx.lineTo(px, py);
    }
    ctx.closePath(); ctx.fill(); ctx.stroke();
    ctx.shadowBlur = 0;
    ctx.strokeStyle = 'rgba(255,231,173,.55)';
    ctx.lineWidth = 4;
    ctx.beginPath(); ctx.arc(0, 0, radius - 10, 0, Math.PI * 2); ctx.stroke();
    fillCircle(ctx, 0, 0, radius * 0.36, '#47384c');
    fillCircle(ctx, 0, 0, radius * 0.22, '#e5b357');
    ctx.fillStyle = '#fff0c0';
    ctx.font = 'bold 17px Georgia,serif';
    ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
    ctx.fillText(label, 0, 1);
    ctx.restore();
  };
  const drawGearOrder = (ctx) => {
    ctx.save();
    ctx.fillStyle = 'rgba(17,17,34,.84)';
    ctx.strokeStyle = 'rgba(226,188,124,.72)';
    ctx.lineWidth = 2;
    ctx.beginPath(); ctx.roundRect(484, 112, 414, 42, 18); ctx.fill(); ctx.stroke();
    ctx.font = 'bold 13px Georgia,serif'; ctx.textAlign = 'left'; ctx.textBaseline = 'middle';
    ctx.fillStyle = 'rgba(255,235,190,.7)'; ctx.fillText('CHART ORDER', 500, 133);
    const labels = ['SUN', 'MOON', 'STAR'];
    for (let index = 0; index < labels.length; index++) {
      const x = 638 + index * 82;
      const completed = world.gearProgress > index;
      const next = world.chartRead && world.gearProgress === index;
      ctx.fillStyle = completed ? 'rgba(225,184,102,.95)' : next ? 'rgba(93,119,137,.95)' : 'rgba(42,43,61,.92)';
      ctx.strokeStyle = next ? '#fff0bd' : 'rgba(239,205,145,.55)';
      ctx.lineWidth = next ? 2 : 1;
      ctx.beginPath(); ctx.roundRect(x, 119, 72, 28, 12); ctx.fill(); ctx.stroke();
      ctx.fillStyle = completed ? '#231b2a' : '#f7e8c9';
      ctx.font = 'bold 12px Georgia,serif'; ctx.textAlign = 'center';
      ctx.fillText(labels[index], x + 36, 133);
      if (completed) {
        ctx.fillStyle = '#fff2c4'; ctx.font = 'bold 11px Georgia,serif';
        ctx.fillText('✓', x + 62, 124);
      }
    }
    ctx.restore();
  };
  const drawHotspots = (ctx) => {
    for (const hotspot of LOFT_HOTSPOTS) {
      if (hotspot.id === 'ropeCoil' && world.ropeTaken) continue;
      if (hotspot.id === 'cabinet' && world.cabinetOpen) continue;
      if (['lensItem', 'windingItem'].includes(hotspot.id) && (!world.cabinetOpen || (hotspot.id === 'lensItem' && world.lensTaken) || (hotspot.id === 'windingItem' && world.windingKeyTaken))) continue;
      const active = hotspot.id === hoverId;
      const pulse = .64 + .36 * Math.sin(time * 2.4 + hotspot.x * .01);
      const fx = hotspot.x + hotspot.w / 2;
      const fy = hotspot.y + hotspot.h / 2;
      ctx.save();
      ctx.fillStyle = `rgba(255,226,158,${active ? .94 : .5 + pulse * .2})`;
      ctx.shadowColor = 'rgba(255,213,127,.72)'; ctx.shadowBlur = active ? 15 : 8;
      ctx.beginPath(); ctx.arc(fx, fy, active ? 4 : 2.5, 0, Math.PI * 2); ctx.fill();
      if (true) { // pill label always visible, storybook sign
        const label = hoverLabel || hotspot.label;
        ctx.font = '600 14px Georgia,serif';
        const width = ctx.measureText(label).width + 20;
        const x = clamp(hotspot.x + hotspot.w / 2 - width / 2, 8, W - width - 8);
        const y = Math.max(8, hotspot.y - 30);
        ctx.fillStyle = 'rgba(22,15,33,.94)';
        ctx.beginPath(); ctx.roundRect(x, y, width, 24, 12); ctx.fill();
        ctx.strokeStyle = '#dfb565'; ctx.lineWidth = 1;
        ctx.beginPath(); ctx.roundRect(x, y, width, 24, 12); ctx.stroke();
        ctx.fillStyle = '#fff0ce'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
        ctx.fillText(label, x + width / 2, y + 12);
      }
      ctx.restore();
    }
  };

  return {
    setWorld(value) { world = value; },
    update(dt, value, pointer) {
      time += dt; world = value;
      if (pointer) mouse = pointer;
    },
    render(ctx) {
      const parallax = (mouse.x - W / 2) / W;
      const sky = ctx.createLinearGradient(0, 0, 0, 550);
      sky.addColorStop(0, '#101a39'); sky.addColorStop(.46, '#293252'); sky.addColorStop(1, '#795565');
      ctx.fillStyle = sky; ctx.fillRect(0, 0, W, H);
      const moonGlow = ctx.createRadialGradient(1050, 170, 8, 1050, 170, 300);
      moonGlow.addColorStop(0, 'rgba(255,230,182,.5)'); moonGlow.addColorStop(1, 'rgba(255,213,154,0)');
      ctx.fillStyle = moonGlow; ctx.fillRect(730, 0, 550, 520);
      for (const star of stars) {
        ctx.globalAlpha = .35 + .45 * (.5 + .5 * Math.sin(time * 2 + star.phase));
        fillCircle(ctx, star.x + parallax * -18, star.y, star.r, '#fff2d1');
      }
      ctx.globalAlpha = 1;
      ctx.fillStyle = '#17192d';
      ctx.beginPath(); ctx.moveTo(0, 330);
      for (let x = -30; x < 1320; x += 80) ctx.lineTo(x + parallax * -34, 250 + Math.sin(x * .017) * 50);
      ctx.lineTo(W, 500); ctx.lineTo(0, 500); ctx.closePath(); ctx.fill();
      ctx.fillStyle = '#282033';
      ctx.beginPath(); ctx.moveTo(0, 440);
      for (let x = -50; x < 1340; x += 100) ctx.lineTo(x + parallax * -62, 335 + Math.cos(x * .012) * 54);
      ctx.lineTo(W, 550); ctx.lineTo(0, 550); ctx.closePath(); ctx.fill();
      // Round moon window and its heavy timber rim.
      ctx.save(); ctx.shadowColor = 'rgba(255,228,174,.6)'; ctx.shadowBlur = 28;
      fillCircle(ctx, 1050, 166, 115, '#886e62'); fillCircle(ctx, 1050, 166, 99, '#d9c59d');
      ctx.fillStyle = '#263352'; ctx.beginPath(); ctx.arc(1050, 166, 88, 0, Math.PI * 2); ctx.fill();
      fillCircle(ctx, 1084, 139, 52, '#fff0bd');
      ctx.fillStyle = '#263352'; ctx.beginPath(); ctx.arc(1104, 120, 48, 0, Math.PI * 2); ctx.fill();
      ctx.strokeStyle = '#b18b62'; ctx.lineWidth = 12; ctx.beginPath(); ctx.arc(1050, 166, 108, 0, Math.PI * 2); ctx.stroke();
      ctx.strokeStyle = 'rgba(235,211,170,.38)'; ctx.lineWidth = 3;
      ctx.beginPath(); ctx.moveTo(1050, 60); ctx.lineTo(1050, 272); ctx.moveTo(944, 166); ctx.lineTo(1156, 166); ctx.stroke();
      ctx.restore();
      // Loft beams and sloped roof.
      ctx.fillStyle = '#171526'; ctx.beginPath(); ctx.moveTo(0, 178); ctx.lineTo(640, 0); ctx.lineTo(1280, 178); ctx.lineTo(1280, 0); ctx.lineTo(0, 0); ctx.closePath(); ctx.fill();
      ctx.strokeStyle = 'rgba(198,144,95,.55)'; ctx.lineWidth = 20;
      ctx.beginPath(); ctx.moveTo(-20, 180); ctx.lineTo(640, 12); ctx.lineTo(1300, 180); ctx.stroke();
      ctx.strokeStyle = 'rgba(213,171,117,.33)'; ctx.lineWidth = 8;
      for (let i = 0; i < 6; i++) { const x = 120 + i * 205; ctx.beginPath(); ctx.moveTo(x, 0); ctx.lineTo(440 + i * 72, 490); ctx.stroke(); }
      // Astronomer's table and star chart.
      ctx.fillStyle = '#3f2b30'; ctx.fillRect(164, 365, 322, 22); ctx.fillRect(190, 387, 18, 170); ctx.fillRect(444, 387, 18, 170);
      const parchment = ctx.createLinearGradient(210, 215, 430, 370); parchment.addColorStop(0, '#e1c995'); parchment.addColorStop(1, '#8f7356');
      ctx.fillStyle = parchment; ctx.fillRect(216, 208, 201, 154);
      ctx.strokeStyle = 'rgba(76,55,55,.75)'; ctx.lineWidth = 2;
      ctx.beginPath(); ctx.arc(316, 285, 61, 0, Math.PI * 2); ctx.stroke();
      ctx.beginPath(); ctx.moveTo(248, 285); ctx.lineTo(384, 285); ctx.moveTo(316, 217); ctx.lineTo(316, 353); ctx.stroke();
      ctx.fillStyle = '#493954'; ctx.font = 'bold 19px Georgia,serif'; ctx.textAlign = 'center'; ctx.fillText('THE THREE KEEPERS', 316, 232);
      ctx.font = '14px Georgia,serif'; ctx.fillText('SUN  →  MOON  →  STAR', 316, 346);
      [[270,272],[350,261],[322,315],[287,326],[365,305]].forEach(([x,y]) => fillCircle(ctx, x, y, 3, '#fff2c9'));
      // Large interlocked turning gears.
      drawGear(ctx, 633, 266, 76, 12, '#806042', time * .36, 'SUN', world.gearProgress > 0);
      drawGear(ctx, 835, 305, 61, 10, '#655074', -time * .46, 'MOON', world.gearProgress > 1);
      drawGear(ctx, 1064, 355, 69, 11, '#8d6844', time * .31, 'STAR', world.gearProgress > 2);
      drawGearOrder(ctx);
      // Telescope, brass tube and tripod.
      ctx.save(); ctx.translate(463, 457); ctx.rotate(-.43);
      ctx.shadowColor = 'rgba(255,205,120,.55)'; ctx.shadowBlur = 18;
      const tube = ctx.createLinearGradient(0, -18, 0, 18); tube.addColorStop(0, '#f0c66e'); tube.addColorStop(.5, '#745234'); tube.addColorStop(1, '#d39b49');
      ctx.fillStyle = tube; ctx.fillRect(-100, -18, 206, 36);
      ctx.fillStyle = '#d8bd8a'; ctx.fillRect(-112, -23, 18, 46); ctx.fillRect(96, -24, 16, 48);
      ctx.restore();
      ctx.strokeStyle = '#644b35'; ctx.lineWidth = 12;
      ctx.beginPath(); ctx.moveTo(464, 475); ctx.lineTo(420, 565); ctx.moveTo(464, 475); ctx.lineTo(516, 565); ctx.moveTo(464, 475); ctx.lineTo(464, 568); ctx.stroke();
      // Hanging rope and cabinet.
      ctx.strokeStyle = '#d1ae70'; ctx.lineWidth = 9; ctx.beginPath(); ctx.moveTo(144, 276); ctx.bezierCurveTo(128, 322, 176, 341, 155, 382); ctx.stroke();
      ctx.fillStyle = '#4d3026'; ctx.fillRect(844, 424, 153, 133); ctx.fillStyle = '#78513a'; ctx.fillRect(857, 436, 127, 108);
      ctx.strokeStyle = '#d8b778'; ctx.lineWidth = 4; ctx.strokeRect(857, 436, 127, 108);
      ctx.fillStyle = world.cabinetOpen ? '#201d29' : '#6a4731'; ctx.fillRect(world.cabinetOpen ? 858 : 857, 437, world.cabinetOpen ? 4 : 127, 106);
      ctx.fillStyle = '#edc36d'; ctx.beginPath(); ctx.arc(964, 490, 5, 0, Math.PI * 2); ctx.fill();
      if (world.cabinetOpen && !world.lensTaken) {
        ctx.shadowColor = '#b9dcff'; ctx.shadowBlur = 25; fillCircle(ctx, 920, 488, 19, '#a7d8ef'); ctx.shadowBlur = 0;
        ctx.fillStyle = '#eac46f'; ctx.fillRect(914, 468, 12, 40);
      }
      if (world.cabinetOpen && !world.windingKeyTaken) {
        ctx.strokeStyle = '#f0c86e'; ctx.lineWidth = 5; ctx.lineCap = 'round';
        ctx.beginPath(); ctx.moveTo(967, 471); ctx.lineTo(967, 508); ctx.moveTo(960, 477); ctx.lineTo(974, 477); ctx.moveTo(960, 483); ctx.lineTo(967, 483); ctx.stroke();
      }
      // Tower stair / trapdoor and speaking tube.
      ctx.fillStyle = '#382a2b'; ctx.fillRect(1112, 498, 116, 116); ctx.strokeStyle = '#a17952'; ctx.lineWidth = 8; ctx.strokeRect(1112, 498, 116, 116);
      ctx.fillStyle = '#1b1824'; ctx.fillRect(1121, 507, 98, 98);
      ctx.fillStyle = '#3f302b'; ctx.fillRect(24, 505, 82, 90); ctx.strokeStyle = '#b99768'; ctx.lineWidth = 5; ctx.strokeRect(24, 505, 82, 90);
      ctx.fillStyle = '#161724'; ctx.fillRect(32, 513, 66, 74);
      ctx.strokeStyle = '#bd9b64'; ctx.lineWidth = 7; ctx.beginPath(); ctx.moveTo(641, 470); ctx.lineTo(641, 535); ctx.lineTo(668, 557); ctx.stroke();
      ctx.beginPath(); ctx.arc(668, 557, 14, 0, Math.PI * 2); ctx.stroke();
      // Dark plank floor, lamplight and drifting dust.
      ctx.fillStyle = '#342532'; ctx.fillRect(0, 568, W, 152);
      ctx.fillStyle = 'rgba(197,143,104,.16)';
      for (let x = -20; x < W; x += 140) { ctx.fillRect(x, 578, 3, 142); ctx.beginPath(); ctx.moveTo(x, 639); ctx.lineTo(x + 140, 639); ctx.stroke(); }
      ctx.fillStyle = 'rgba(255,209,140,.12)'; ctx.beginPath(); ctx.ellipse(426, 568, 255, 62, 0, 0, Math.PI * 2); ctx.fill();
      for (const mote of motes) { ctx.globalAlpha = .15 + .14 * (.5 + .5 * Math.sin(time * 1.5 + mote.phase)); fillCircle(ctx, mote.x, mote.y - (time * 7 + mote.phase * 4) % 70, mote.size, '#ffe1a4'); }
      ctx.globalAlpha = 1;
      const vignette = ctx.createRadialGradient(640, 340, 220, 640, 340, 770); vignette.addColorStop(0, 'rgba(0,0,0,0)'); vignette.addColorStop(1, 'rgba(6,6,19,.58)'); ctx.fillStyle = vignette; ctx.fillRect(0, 0, W, H);
      drawHotspots(ctx);
    },
    hotspotAt(x, y) {
      return LOFT_HOTSPOTS.find((hotspot) => x >= hotspot.x && x <= hotspot.x + hotspot.w && y >= hotspot.y && y <= hotspot.y + hotspot.h
        && !(hotspot.id === 'ropeCoil' && world.ropeTaken)
        && !(hotspot.id === 'cabinet' && world.cabinetOpen)
        && !(['lensItem', 'windingItem'].includes(hotspot.id) && (!world.cabinetOpen || (hotspot.id === 'lensItem' && world.lensTaken) || (hotspot.id === 'windingItem' && world.windingKeyTaken))))?.id ?? null;
    },
    standX(id) { return LOFT_HOTSPOTS.find((hotspot) => hotspot.id === id)?.standX ?? 640; },
    setHover(id, label = null) { hoverId = id; hoverLabel = label; },
  };
};
