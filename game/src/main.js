// main.js — boot and the single loop for "The Clockmaker's Last Bell".
// Orchestrates title / play / ending screens, the verb bar, pointer and
// keyboard input, and paints the painted workshop each frame.

import { createAudio } from './audio.js';
import { createScene } from './scene.js';
import { createCharacter, updateTimeRef } from './character.js';
import { createDialogue } from './dialogue.js';
import { createInventory } from './inventory.js';
import { createPuzzles, VERBS } from './puzzles.js';

const W = 1280;
const H = 720;

const params = new URLSearchParams(window.location.search);
const shot = params.get('shot');

const canvas = document.getElementById('game');
const status = document.getElementById('status');
const ctx = canvas.getContext('2d');

function sizeCanvas() {
  const dpr = Math.min(2, window.devicePixelRatio || 1);
  canvas.width = W * dpr;
  canvas.height = H * dpr;
  canvas.style.width = '100%';
  canvas.style.height = '100%';
  ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
}
sizeCanvas();
window.addEventListener('resize', sizeCanvas);

const audio = createAudio();
const scene = createScene();
const character = createCharacter();
const dialogue = createDialogue(audio);
const inventory = createInventory(audio);
const world = {
  mode: 'title',
  drawerOpen: 0,
  drawerTarget: 0,
  oilTaken: false,
  clockOiled: false,
  clockKeyReady: false,
  clockKeyTaken: false,
  bellRung: false,
  chimeT: 0,
  bellT: 0,
  gearsSpin: 0,
  currentItem: null,
};
const puzzles = createPuzzles(world, dialogue, inventory, character, scene, audio);
scene.setWorld(world);

// ---- input state ----------------------------------------------------------

let verb = 'look';
let verbHover = null;
let mouse = { x: W / 2, y: H / 2 };
let started = false;
let firstInteraction = false;

const VERB_BAR = { x: 24, y: 560, w: 118, h: 42, gap: 8 };

function toScene(e) {
  const r = canvas.getBoundingClientRect();
  return { x: (e.clientX - r.left) * (W / r.width), y: (e.clientY - r.top) * (H / r.height) };
}

function verbRect(i) {
  return {
    x: VERB_BAR.x,
    y: VERB_BAR.y + i * (VERB_BAR.h + VERB_BAR.gap),
    w: VERB_BAR.w,
    h: VERB_BAR.h,
  };
}

function updateCursor(p) {
  const hot = world.mode === 'play' ? scene.hotspotAt(p.x, p.y) : null;
  let cursor = 'default';
  if (hot || verbAt(p) !== -1 || inventory.slotAt(p.x, p.y) !== -1) cursor = 'pointer';
  canvas.style.cursor = cursor;
  return hot;
}

function verbAt(p) {
  for (let i = 0; i < VERBS.length; i++) {
    const r = verbRect(i);
    if (p.x >= r.x && p.x <= r.x + r.w && p.y >= r.y && p.y <= r.y + r.h) return i;
  }
  return -1;
}

// ---- keyboard --------------------------------------------------------------

const KEYS = new Set();
window.addEventListener('keydown', (e) => {
  KEYS.add(e.key.toLowerCase());
  if (e.key === ' ') {
    e.preventDefault();
    if (world.mode === 'play') dialogue.advance();
    else if (world.mode === 'ending') restart();
    else if (world.mode === 'title') startGame();
    return;
  }
  if (e.key === 'Enter' && world.mode === 'title') {
    startGame();
    return;
  }
  const k = e.key.toLowerCase();
  if (k === 'h' || k === 'ф') { // ф = H on a Russian layout
    if (world.mode === 'play') puzzles.giveHint();
    return;
  }
  if (k === 'r' || k === 'к') {
    restart();
    return;
  }
  if (world.mode === 'play' && e.key >= '1' && e.key <= '3') {
    const items = inventory.list;
    const id = items[Number(e.key) - 1];
    if (id) inventory.select(id);
  }
});
window.addEventListener('keyup', (e) => KEYS.delete(e.key.toLowerCase()));

// ---- pointer ----------------------------------------------------------------

canvas.addEventListener('pointermove', (e) => {
  const p = toScene(e);
  mouse = p;
  if (world.mode !== 'play') return;
  const hot = scene.hotspotAt(p.x, p.y);
  if (hot) {
    scene.setHover(hot, null);
  } else {
    scene.setHover(null);
  }
  const vi = verbAt(p);
  verbHover = vi === -1 ? null : VERBS[vi];
  const inv = inventory.slotAt(p.x, p.y);
  inventory.setHover(inv === -1 ? null : inventory.list[inv] ?? null);
  updateCursor(p);
});

canvas.addEventListener('pointerleave', () => {
  scene.setHover(null);
  verbHover = null;
  inventory.setHover(null);
});

canvas.addEventListener('pointerdown', (e) => {
  if (!firstInteraction) {
    firstInteraction = true;
    audio.unlock();
  }
  const p = toScene(e);
  if (world.mode === 'title') {
    if (titleButtonAt(p)) startGame();
    return;
  }
  if (world.mode === 'ending') {
    restart();
    return;
  }
  if (world.mode !== 'play') return;
  // dialogue advance on click anywhere
  if (dialogue.active) {
    dialogue.advance();
    audio.click();
    return;
  }
  // verb bar
  const vi = verbAt(p);
  if (vi !== -1) {
    verb = VERBS[vi];
    audio.click();
    return;
  }
  // inventory
  if (inventory.clickAt(p.x, p.y)) return;
  // hotspots
  const hot = scene.hotspotAt(p.x, p.y);
  if (hot) {
    puzzles.handleVerb(hot, verb);
    audio.click();
    return;
  }
  // walk to the clicked point
  if (!puzzles.isBusy()) {
    character.walkTo(p.x);
    audio.footstep();
  }
});

function titleButtonAt(p) {
  return p.x >= 540 && p.x <= 740 && p.y >= 428 && p.y <= 476;
}

// ---- flow -------------------------------------------------------------------

function startGame() {
  world.mode = 'play';
  started = true;
  status.textContent = 'Playing: The Clockmaker\'s Last Bell';
  dialogue.say('Wren', 'The workshop is quiet tonight. The great clock stopped at ten past five, and the old clockmaker hasn\'t been seen since.');
  dialogue.say('Wren', 'He left one note on the bench: "Ring the bell when the clock speaks again."');
  dialogue.say('Wren', 'So — first things first. Let\'s see what the workshop has to say.');
  audio.reveal();
}

function restart() {
  world.mode = 'title';
  world.drawerOpen = 0;
  world.drawerTarget = 0;
  world.oilTaken = false;
  world.clockOiled = false;
  world.clockKeyReady = false;
  world.clockKeyTaken = false;
  world.bellRung = false;
  world.chimeT = 0;
  world.bellT = 0;
  world.currentItem = null;
  dialogue.clear();
  inventory.select(null);
  verb = 'look';
  character.walkTo(150);
  character.stop();
  started = false;
  scene.setWorld(world);
  status.textContent = 'Title: The Clockmaker\'s Last Bell';
}

// ---- painting helpers --------------------------------------------------------

function roundRect(x, y, w, h, r) {
  r = Math.min(r, w / 2, h / 2);
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}

function drawVerbBar(t) {
  for (let i = 0; i < VERBS.length; i++) {
    const r = verbRect(i);
    const active = VERBS[i] === verb;
    const hov = VERBS[i] === verbHover;
    ctx.fillStyle = active
      ? 'rgba(90,55,28,0.95)'
      : hov ? 'rgba(44,28,16,0.9)' : 'rgba(22,14,10,0.82)';
    ctx.strokeStyle = active ? 'rgba(242,198,109,0.95)' : 'rgba(150,110,70,0.6)';
    ctx.lineWidth = active ? 2.5 : 1.5;
    if (hov && !active) {
      ctx.shadowColor = 'rgba(242,198,109,0.4)';
      ctx.shadowBlur = 10;
    }
    roundRect(r.x, r.y, r.w, r.h, 12);
    ctx.fill(); ctx.stroke();
    ctx.shadowBlur = 0;
    ctx.fillStyle = active ? '#f7ecd2' : 'rgba(250,238,210,0.8)';
    ctx.font = '600 17px Georgia, serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(VERBS[i].toUpperCase(), r.x + r.w / 2, r.y + r.h / 2);
  }
}

function drawTitle(t) {
  ctx.fillStyle = 'rgba(8,5,12,0.42)';
  ctx.fillRect(0, 0, W, H);
  const glow = rgrad(W / 2, 230, 10, 420);
  ctx.fillStyle = glow;
  ctx.fillRect(0, 0, W, H);
  // title plaque
  ctx.save();
  ctx.translate(W / 2, 210);
  ctx.rotate(-0.012);
  ctx.fillStyle = 'rgba(16,10,8,0.86)';
  ctx.strokeStyle = 'rgba(242,198,109,0.8)';
  ctx.lineWidth = 3;
  roundRect(-370, -96, 740, 168, 20);
  ctx.fill(); ctx.stroke();
  ctx.strokeStyle = 'rgba(242,198,109,0.28)';
  ctx.lineWidth = 1.5;
  roundRect(-350, -78, 700, 132, 14);
  ctx.stroke();
  // tiny gear ornaments either side of the title
  ctx.save();
  ctx.fillStyle = 'rgba(242,198,109,0.65)';
  for (const gx of [-338, 338]) {
    ctx.translate(gx, -36);
    for (let i = 0; i < 8; i++) {
      ctx.rotate(6.283 / 8);
      ctx.fillRect(-2, -8, 4, 5);
    }
    ctx.beginPath(); ctx.arc(0, 0, 4, 0, 6.283); ctx.fill();
    ctx.translate(-gx, 36);
  }
  ctx.restore();
  ctx.fillStyle = '#f2c66d';
  ctx.font = '600 52px Georgia, serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText('The Clockmaker\'s Last Bell', 0, -36);
  ctx.fillStyle = 'rgba(250,238,210,0.78)';
  ctx.font = 'italic 23px Georgia, serif';
  ctx.fillText('a painted point-and-click mystery in a clockmaker\'s workshop', 0, 14);
  ctx.restore();
  // play button
  const pulse = 0.8 + 0.2 * Math.sin(t * 2.4);
  ctx.strokeStyle = `rgba(242,198,109,${pulse * 0.35})`;
  ctx.lineWidth = 6;
  roundRect(540, 428, 200, 48, 24);
  ctx.stroke();
  ctx.fillStyle = 'rgba(90,55,28,0.97)';
  ctx.strokeStyle = `rgba(242,198,109,${pulse})`;
  ctx.lineWidth = 2.5;
  roundRect(540, 428, 200, 48, 24);
  ctx.fill(); ctx.stroke();
  ctx.fillStyle = '#f7ecd2';
  ctx.font = '600 22px Georgia, serif';
  ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
  ctx.fillText('Begin', 640, 452);
  // controls hint
  ctx.fillStyle = 'rgba(250,238,210,0.55)';
  ctx.font = 'italic 15px Georgia, serif';
  ctx.fillText('H hint · R restart · Space advance · 1-3 select items', 640, 500);
}

function drawEnding(t) {
  ctx.fillStyle = 'rgba(6,4,10,0.72)';
  ctx.fillRect(0, 0, W, H);
  const glow = rgrad(W / 2, 240, 8, 460);
  ctx.fillStyle = glow;
  ctx.fillRect(0, 0, W, H);
  ctx.save();
  ctx.translate(W / 2, 200);
  ctx.fillStyle = 'rgba(16,10,8,0.88)';
  ctx.strokeStyle = 'rgba(242,198,109,0.85)';
  ctx.lineWidth = 3;
  roundRect(-340, -106, 680, 204, 18);
  ctx.fill(); ctx.stroke();
  ctx.strokeStyle = 'rgba(242,198,109,0.28)';
  ctx.lineWidth = 1.5;
  roundRect(-320, -86, 640, 164, 12);
  ctx.stroke();
  // brass bell ornament
  ctx.save();
  ctx.translate(0, -108);
  ctx.strokeStyle = '#f2c66d';
  ctx.lineWidth = 3;
  ctx.beginPath(); ctx.moveTo(0, 26); ctx.lineTo(0, 0); ctx.stroke();
  ctx.fillStyle = 'rgba(242,198,109,0.9)';
  ctx.beginPath();
  ctx.moveTo(0, 0);
  ctx.quadraticCurveTo(24, 0, 24, 20);
  ctx.quadraticCurveTo(24, 34, 0, 34);
  ctx.quadraticCurveTo(-24, 34, -24, 20);
  ctx.quadraticCurveTo(-24, 0, 0, 0);
  ctx.closePath(); ctx.fill();
  ctx.fillStyle = '#7a5a16';
  ctx.beginPath(); ctx.arc(0, 30, 5, 0, 6.283); ctx.fill();
  ctx.restore();
  ctx.fillStyle = '#f2c66d';
  ctx.font = '600 42px Georgia, serif';
  ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
  ctx.fillText('The Last Bell', 0, -42);
  ctx.fillStyle = 'rgba(250,238,210,0.92)';
  ctx.font = 'italic 20px Georgia, serif';
  ctx.fillText('The bells of the valley ring together, and the', 0, 2);
  ctx.fillText('clockmaker\'s workshop is warm with lamplight once more.', 0, 30);
  ctx.fillText('Wren smiles: the old clock has a voice again.', 0, 58);
  ctx.restore();
  // restart
  const pulse = 0.8 + 0.2 * Math.sin(t * 2.4);
  ctx.strokeStyle = `rgba(242,198,109,${pulse * 0.35})`;
  ctx.lineWidth = 6;
  roundRect(540, 452, 200, 48, 24);
  ctx.stroke();
  ctx.fillStyle = 'rgba(90,55,28,0.97)';
  ctx.strokeStyle = `rgba(242,198,109,${pulse})`;
  ctx.lineWidth = 2.5;
  roundRect(540, 452, 200, 48, 24);
  ctx.fill(); ctx.stroke();
  ctx.fillStyle = '#f7ecd2';
  ctx.font = '600 22px Georgia, serif';
  ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
  ctx.fillText('Play Again', 640, 476);
  ctx.fillStyle = 'rgba(250,238,210,0.55)';
  ctx.font = 'italic 15px Georgia, serif';
  ctx.fillText('or press R', 640, 520);
}


function drawBackdrop(t) {
  const sky = ctx.createLinearGradient(0, 0, 0, 720);
  sky.addColorStop(0, '#171331');
  sky.addColorStop(0.45, '#2a2149');
  sky.addColorStop(0.72, '#5c3d52');
  sky.addColorStop(1, '#c97b4f');
  ctx.fillStyle = sky;
  ctx.fillRect(0, 0, W, H);
  // stars
  for (let i = 0; i < 120; i++) {
    const x = (Math.sin(i * 12.9898) * 0.5 + 0.5) * W;
    const y = (Math.sin(i * 78.233) * 0.5 + 0.5) * 330;
    const tw = 0.5 + 0.5 * Math.sin(t * 2 + i);
    ctx.fillStyle = `rgba(255,244,214,${(0.25 + 0.5 * tw).toFixed(3)})`;
    ctx.fillRect(x, y, 2, 2);
  }
  // low sun
  const sun = ctx.createRadialGradient(640, 430, 10, 640, 430, 300);
  sun.addColorStop(0, 'rgba(255,190,110,0.75)');
  sun.addColorStop(0.4, 'rgba(240,150,80,0.35)');
  sun.addColorStop(1, 'rgba(240,150,80,0)');
  ctx.fillStyle = sun;
  ctx.fillRect(300, 100, 700, 420);
  // far skyline silhouette
  ctx.fillStyle = '#241a2e';
  ctx.beginPath();
  ctx.moveTo(0, 720);
  for (let x = 0; x <= W; x += 60) {
    const r = 0.5 + 0.5 * Math.abs(Math.sin(x * 0.02 + 1.7));
    ctx.lineTo(x, 430 + r * 90);
    ctx.lineTo(x + 30, 430 + r * 90 + 26);
  }
  ctx.lineTo(W, 720);
  ctx.closePath();
  ctx.fill();
  // nearer skyline
  ctx.fillStyle = '#1a1226';
  ctx.beginPath();
  ctx.moveTo(0, 720);
  for (let x = 0; x <= W; x += 70) {
    const r = 0.5 + 0.5 * Math.abs(Math.sin(x * 0.03 + 4.3));
    ctx.lineTo(x, 470 + r * 70);
  }
  ctx.lineTo(W, 720);
  ctx.closePath();
  ctx.fill();
  // a distant bell tower
  ctx.fillStyle = '#120d1c';
  ctx.fillRect(120, 380, 46, 240);
  ctx.fillRect(116, 366, 54, 22);
  ctx.beginPath();
  ctx.moveTo(141, 330); ctx.lineTo(118, 372); ctx.lineTo(164, 372);
  ctx.closePath();
  ctx.fill();
  // painted bell in the tower
  ctx.fillStyle = 'rgba(242,198,109,0.85)';
  ctx.beginPath();
  ctx.moveTo(141, 384);
  ctx.quadraticCurveTo(154, 384, 154, 396);
  ctx.quadraticCurveTo(154, 404, 141, 404);
  ctx.quadraticCurveTo(128, 404, 128, 396);
  ctx.quadraticCurveTo(128, 384, 141, 384);
  ctx.closePath();
  ctx.fill();
  // ground
  ctx.fillStyle = 'rgba(20,12,8,0.85)';
  ctx.fillRect(0, 610, W, 110);
  ctx.fillStyle = 'rgba(0,0,0,0.25)';
  ctx.fillRect(0, 610, W, 6);
}

function rgrad(x, y, r0, r1, stops = [[0, 'rgba(242,198,109,0.12)'], [1, 'rgba(242,198,109,0)']]) {
  const g = ctx.createRadialGradient(x, y, r0, x, y, r1);
  for (const [o, c] of stops) g.addColorStop(o, c);
  return g;
}

// ---- loop ---------------------------------------------------------------------

let last = performance.now();
let paintCount = 0;

function frame(now) {
  const dt = Math.min(0.05, (now - last) / 1000);
  last = now;
  const t = now / 1000;
  updateTimeRef(t);

  if (world.mode === 'play') {
    scene.update(dt, world, mouse);
    character.update(dt, world, scene, audio);
    dialogue.update(dt);
  } else {
    scene.update(dt, world, mouse);
    character.update(dt, world, scene, audio);
  }

  // paint
  ctx.clearRect(0, 0, W, H);
  if (world.mode === 'play') {
    scene.render(ctx, world);
    character.draw(ctx, t, world, scene);
  } else {
    drawBackdrop(t);
  }
  if (world.mode === 'play') {
    drawVerbBar(t);
    inventory.draw(ctx, t, world);
    dialogue.draw(ctx, t, 'play');
  }
  if (world.mode === 'title') drawTitle(t);
  if (world.mode === 'ending') drawEnding(t);

  // screenshot staging: paint twice then announce
  if (shot) {
    paintCount++;
    if (paintCount === 2) {
      window.__shotReady = true;
      status.textContent = 'shot ready';
    }
  }

  requestAnimationFrame(frame);
}

// ---- boot ---------------------------------------------------------------------

if (shot === 'start') {
  world.mode = 'title';
} else if (shot === 'play') {
  world.mode = 'play';
  world.drawerOpen = 1;
  world.drawerTarget = 1;
  world.oilTaken = true;
  world.clockOiled = true;
  world.clockKeyReady = true;
  inventory.add('oilCan');
  inventory.add('brassKey');
  inventory.add('windingKey');
  inventory.select('windingKey');
  character.walkTo(430);
  character.stop();
  dialogue.sayNow('Wren', 'The workshop is quiet tonight. The great clock stopped at ten past five.');
  dialogue.skipToEnd();
} else if (shot === 'end') {
  world.mode = 'ending';
  world.bellRung = true;
  world.bellT = 1.2;
  character.walkTo(1078);
  character.stop();
} else {
  world.mode = 'title';
  character.walkTo(150);
  character.stop();
}

requestAnimationFrame(frame);
