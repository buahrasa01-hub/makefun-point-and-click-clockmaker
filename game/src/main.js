import { createAudio } from './audio.js';
import { createCharacter, updateTimeRef } from './character.js';
import { createDialogue } from './dialogue.js';
import { createInventory } from './inventory.js';
import { createScenes } from './scenes.js';
import { createStoryPuzzles, VERBS } from './story-puzzles.js';
import { currentObjective } from './npc-notes.js';

const W = 1280;
const H = 720;
const params = new URLSearchParams(window.location.search);
const shot = params.get('shot');
const canvas = document.getElementById('game');
const status = document.getElementById('status');
const ctx = canvas.getContext('2d');
const VERB_BAR = { x: 24, y: 552, w: 116, h: 42, gap: 8 };

const resizeCanvas = () => {
  const ratio = Math.min(2, window.devicePixelRatio || 1);
  canvas.width = W * ratio;
  canvas.height = H * ratio;
  canvas.style.width = '100%';
  canvas.style.height = '100%';
  ctx.setTransform(ratio, 0, 0, ratio, 0, 0);
};
resizeCanvas();
window.addEventListener('resize', resizeCanvas);

const audio = createAudio();
const scenes = createScenes();
const character = createCharacter();
const dialogue = createDialogue(audio);
const inventory = createInventory(audio);
const world = {};

const resetWorld = () => Object.assign(world, {
  mode: 'title', sceneId: 'workshop', drawerOpen: 0, drawerTarget: 0,
  oilTaken: false, clockOiled: false, clockKeyReady: false, brassKeyTaken: false,
  loftUnlocked: false, chartRead: false, gearProgress: 0, gearsSolved: false, cabinetOpen: false,
  lensTaken: false, windingKeyTaken: false, lensFitted: false, telescopeSeen: false,
  ropeTaken: false, towerReached: false, ropeTied: false, mechanismWound: false,
  bellRung: false, chimeT: 0, bellT: 0, gearsSpin: 0, currentItem: null, memory: [],
});
resetWorld();
const puzzles = createStoryPuzzles(world, dialogue, inventory, character, scenes, audio);
scenes.setWorld(world);

let verb = 'look';
let verbHover = null;
let mouse = { x: W / 2, y: H / 2 };
let firstInteraction = false;
let frameCount = 0;
let lastScene = scenes.current;

const pointFor = (event) => {
  const rect = canvas.getBoundingClientRect();
  return { x: (event.clientX - rect.left) * W / rect.width, y: (event.clientY - rect.top) * H / rect.height };
};
const verbRect = (index) => ({ x: VERB_BAR.x, y: VERB_BAR.y + index * (VERB_BAR.h + VERB_BAR.gap), w: VERB_BAR.w, h: VERB_BAR.h });
const verbAt = (point) => VERBS.findIndex((_, index) => {
  const rect = verbRect(index);
  return point.x >= rect.x && point.x <= rect.x + rect.w && point.y >= rect.y && point.y <= rect.y + rect.h;
});

const startGame = () => {
  world.mode = 'play';
  status.textContent = 'Playing: The Clockmaker’s Last Bell';
  audio.reveal();
  dialogue.say('Wren', 'The workshop is quiet tonight. The great clock stopped at ten past five, and the old clockmaker has left only his chime-notes.');
  dialogue.say('Wren', 'One note is pinned to the bench: “Ring the bell when the clock speaks again.”');
  dialogue.say('Wren', 'Let’s see what the workshop has to say.');
};

const stageShot = (name) => {
  resetWorld(); inventory.reset(); dialogue.clear();
  const stagedTools = (ids) => ids.forEach((id) => inventory.add(id));
  if (name === 'start') return;
  world.mode = name === 'end' ? 'ending' : 'play';
  if (['play', 'workshop'].includes(name)) {
    Object.assign(world, {
      drawerOpen: 1, drawerTarget: 1, oilTaken: true, clockOiled: true, clockKeyReady: true,
      brassKeyTaken: true, loftUnlocked: true, chartRead: true, gearProgress: 3,
      gearsSolved: true, cabinetOpen: true, lensTaken: true, windingKeyTaken: true,
    });
    stagedTools(['oilCan', 'brassKey', 'lens', 'windingKey']);
    world.sceneId = 'workshop';
    scenes.setWorld(world);
    character.reset(432);
    dialogue.sayNow('Wren', 'The clock is ticking again. I should carry the lens back to the telescope and find what is still broken.');
  } else if (name === 'loft') {
    Object.assign(world, {
      drawerOpen: 1, drawerTarget: 1, oilTaken: true, clockOiled: true, clockKeyReady: true,
      brassKeyTaken: true, loftUnlocked: true, chartRead: true, gearProgress: 3,
      gearsSolved: true, cabinetOpen: true, lensTaken: true, windingKeyTaken: true,
    });
    stagedTools(['oilCan', 'brassKey', 'lens', 'windingKey']);
    world.sceneId = 'loft'; scenes.setWorld(world); character.reset(718);
    dialogue.sayNow('Wren', 'The lens is ready. I should fit it to the telescope, then see what the bell tower needs.');
  } else if (name === 'tower') {
    Object.assign(world, {
      drawerOpen: 1, drawerTarget: 1, oilTaken: true, clockOiled: true, clockKeyReady: true,
      brassKeyTaken: true, loftUnlocked: true, chartRead: true, gearProgress: 3,
      gearsSolved: true, cabinetOpen: true, lensTaken: true, windingKeyTaken: true,
      lensFitted: true, telescopeSeen: true, ropeTaken: true, towerReached: true,
      ropeTied: true,
    });
    stagedTools(['oilCan', 'brassKey', 'lens', 'rope', 'windingKey']);
    world.sceneId = 'tower'; scenes.setWorld(world); character.reset(788);
    dialogue.sayNow('Wren', 'The bell rope is tied and ready. I must wind the mechanism before the town can hear it.');
  } else if (name === 'end') {
    Object.assign(world, {
      drawerOpen: 1, drawerTarget: 1, oilTaken: true, clockOiled: true, clockKeyReady: true,
      brassKeyTaken: true, loftUnlocked: true, chartRead: true, gearProgress: 3,
      gearsSolved: true, cabinetOpen: true, lensTaken: true, windingKeyTaken: true,
      lensFitted: true, telescopeSeen: true, ropeTaken: true, towerReached: true,
      ropeTied: true, mechanismWound: true, bellRung: true, bellT: 2.8,
    });
    stagedTools(['oilCan', 'brassKey', 'lens', 'rope', 'windingKey']);
    world.sceneId = 'tower'; scenes.setWorld(world); character.reset(640);
    dialogue.sayNow('Clockmaker (chime-note)', 'The last bell sings. One small note, carried farther than I ever could.');
  } else {
    world.mode = 'title';
    scenes.setWorld(world);
    character.reset();
  }
  dialogue.skipToEnd();
  status.textContent = `Shot ready: ${name}`;
};

const restart = () => {
  resetWorld(); inventory.reset(); dialogue.clear(); character.reset();
  verb = 'look'; scenes.setWorld(world);
  status.textContent = 'Title: The Clockmaker’s Last Bell';
};

window.addEventListener('keydown', (event) => {
  const key = event.key.toLowerCase();
  if (event.key === ' ') {
    event.preventDefault();
    if (world.mode === 'title') startGame();
    else if (world.mode === 'ending') restart();
    else dialogue.advance();
    return;
  }
  if (key === 'enter' && world.mode === 'title') { startGame(); return; }
  if (key === 'h' || key === 'ф') { if (world.mode === 'play') puzzles.giveHint(); return; }
  if (key === 'r' || key === 'к') { restart(); return; }
  if (world.mode === 'play' && /^[1-5]$/.test(event.key)) {
    const item = inventory.list[Number(event.key) - 1];
    if (item) inventory.select(item);
  }
});

canvas.addEventListener('pointermove', (event) => {
  mouse = pointFor(event);
  if (world.mode !== 'play') return;
  scenes.setHover(scenes.hotspotAt(mouse.x, mouse.y));
  const hoveredVerb = verbAt(mouse);
  verbHover = hoveredVerb < 0 ? null : VERBS[hoveredVerb];
  const inventoryIndex = inventory.slotAt(mouse.x, mouse.y);
  inventory.setHover(inventoryIndex < 0 ? null : inventory.list[inventoryIndex] || null);
  canvas.style.cursor = scenes.hotspotAt(mouse.x, mouse.y) || verbAt(mouse) >= 0 || inventory.slotAt(mouse.x, mouse.y) >= 0 ? 'pointer' : 'default';
});
canvas.addEventListener('pointerleave', () => {
  scenes.setHover(null); inventory.setHover(null); verbHover = null;
});

canvas.addEventListener('pointerdown', (event) => {
  if (!firstInteraction) { firstInteraction = true; audio.unlock(); }
  const point = pointFor(event);
  if (world.mode === 'title') { startGame(); return; }
  if (world.mode === 'ending') { restart(); return; }
  if (world.mode !== 'play') return;
  if (dialogue.active) { dialogue.advance(); audio.click(); return; }
  const selectedVerb = verbAt(point);
  if (selectedVerb >= 0) { verb = VERBS[selectedVerb]; audio.click(); return; }
  if (inventory.clickAt(point.x, point.y)) return;
  const hotspot = scenes.hotspotAt(point.x, point.y);
  if (hotspot) {
    puzzles.handleVerb(hotspot, inventory.selected ? 'use' : verb);
    audio.click();
    return;
  }
  if (!puzzles.isBusy) character.walkTo(point.x);
});

const roundRect = (x, y, width, height, radius) => {
  ctx.beginPath(); ctx.roundRect(x, y, width, height, radius);
};

const drawVerbBar = (time) => {
  for (let index = 0; index < VERBS.length; index++) {
    const rect = verbRect(index);
    const active = VERBS[index] === verb;
    const hovered = VERBS[index] === verbHover;
    ctx.fillStyle = active ? 'rgba(90,55,28,.96)' : 'rgba(22,14,10,.84)';
    ctx.strokeStyle = active ? 'rgba(242,198,109,.98)' : 'rgba(150,110,70,.68)';
    ctx.lineWidth = active ? 2.5 : 1.5;
    ctx.shadowColor = hovered ? 'rgba(242,198,109,.6)' : 'transparent'; ctx.shadowBlur = hovered ? 12 : 0;
    roundRect(rect.x, rect.y, rect.w, rect.h, 12); ctx.fill(); ctx.stroke(); ctx.shadowBlur = 0;
    ctx.fillStyle = '#f7ecd2'; ctx.font = '600 16px Georgia,serif'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
    ctx.fillText(VERBS[index].toUpperCase(), rect.x + rect.w / 2, rect.y + rect.h / 2);
  }
  ctx.fillStyle = 'rgba(250,238,210,.58)'; ctx.font = '13px Georgia,serif'; ctx.textAlign = 'left';
  ctx.fillText('1–5 select  ·  H hint  ·  R restart', 24, 710);
};

const drawObjective = () => {
  ctx.fillStyle = 'rgba(18,12,20,.78)'; ctx.strokeStyle = 'rgba(242,198,109,.42)'; ctx.lineWidth = 1.5;
  roundRect(24, 24, 674, 70, 14); ctx.fill(); ctx.stroke();
  ctx.fillStyle = '#f2c66d'; ctx.font = 'bold 13px Georgia,serif'; ctx.textAlign = 'left'; ctx.textBaseline = 'middle';
  ctx.fillText(`THE CLOCKMAKER’S LAST BELL  ·  ${world.sceneId.toUpperCase()}`, 44, 47);
  ctx.fillStyle = '#f8ecd5'; ctx.font = 'italic 17px Georgia,serif';
  ctx.fillText(currentObjective(world), 44, 73);
};

const drawTitle = (time) => {
  const sky = ctx.createLinearGradient(0, 0, 0, H);
  sky.addColorStop(0, '#11152e'); sky.addColorStop(.58, '#3d3048'); sky.addColorStop(1, '#bf7651');
  ctx.fillStyle = sky; ctx.fillRect(0, 0, W, H);
  for (let index = 0; index < 90; index++) {
    const x = (index * 199.7) % W; const y = (index * 83.1) % 400;
    ctx.globalAlpha = .3 + .55 * (.5 + .5 * Math.sin(time * 2 + index));
    ctx.fillStyle = '#fff2d5'; ctx.fillRect(x, y, 2, 2);
  }
  ctx.globalAlpha = 1;
  const glow = ctx.createRadialGradient(640, 356, 12, 640, 356, 450);
  glow.addColorStop(0, 'rgba(255,183,96,.42)'); glow.addColorStop(1, 'rgba(255,183,96,0)');
  ctx.fillStyle = glow; ctx.fillRect(150, 100, 980, 600);
  ctx.fillStyle = '#191524';
  for (let x = 0; x < W; x += 76) {
    const height = 100 + (Math.sin(x * .027) + 1) * 80;
    ctx.fillRect(x, 520 - height, 64, height + 200);
    ctx.fillStyle = 'rgba(244,188,112,.4)'; ctx.fillRect(x + 18, 546 - height, 7, 12); ctx.fillStyle = '#191524';
  }
  ctx.fillStyle = 'rgba(13,10,18,.58)'; ctx.fillRect(0, 0, W, H);
  ctx.save(); ctx.translate(640, 229); ctx.rotate(-.01);
  ctx.fillStyle = 'rgba(16,10,8,.88)'; ctx.strokeStyle = 'rgba(242,198,109,.85)'; ctx.lineWidth = 3;
  roundRect(-390, -100, 780, 184, 22); ctx.fill(); ctx.stroke();
  ctx.fillStyle = '#f2c66d'; ctx.font = '600 51px Georgia,serif'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
  ctx.fillText('The Clockmaker’s Last Bell', 0, -34);
  ctx.fillStyle = 'rgba(250,238,210,.85)'; ctx.font = 'italic 21px Georgia,serif';
  ctx.fillText('A painted mystery of gears, starlight, and one unfinished song', 0, 23);
  ctx.restore();
  const pulse = .78 + .22 * Math.sin(time * 2.5);
  ctx.fillStyle = 'rgba(90,55,28,.96)'; ctx.strokeStyle = `rgba(255,219,139,${pulse})`; ctx.lineWidth = 3;
  roundRect(532, 438, 216, 58, 29); ctx.fill(); ctx.stroke();
  ctx.fillStyle = '#fff1d1'; ctx.font = 'bold 22px Georgia,serif'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.fillText('Begin', 640, 467);
  ctx.fillStyle = 'rgba(250,238,210,.68)'; ctx.font = 'italic 16px Georgia,serif'; ctx.fillText('Click or press Space', 640, 536);
};

const drawEnding = (time) => {
  ctx.fillStyle = 'rgba(8,7,17,.58)'; ctx.fillRect(0, 0, W, H);
  const glow = ctx.createRadialGradient(640, 310, 20, 640, 310, 430);
  glow.addColorStop(0, 'rgba(255,211,125,.3)'); glow.addColorStop(1, 'rgba(255,211,125,0)');
  ctx.fillStyle = glow; ctx.fillRect(160, 0, 960, 650);
  ctx.fillStyle = 'rgba(15,11,19,.86)'; ctx.strokeStyle = 'rgba(242,198,109,.82)'; ctx.lineWidth = 3;
  roundRect(286, 188, 708, 300, 24); ctx.fill(); ctx.stroke();
  ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.fillStyle = '#f2c66d';
  ctx.font = '600 44px Georgia,serif'; ctx.fillText('The Valley Answers', 640, 246);
  ctx.fillStyle = '#f8ecd7'; ctx.font = 'italic 22px Georgia,serif';
  ctx.fillText('Three bells wake the rooftops. The old clock keeps time again.', 640, 310);
  ctx.fillText('Wren carries the unfinished melody into the morning.', 640, 350);
  ctx.fillStyle = 'rgba(90,55,28,.96)'; ctx.strokeStyle = `rgba(255,219,139,${.75 + .25 * Math.sin(time * 3)})`; ctx.lineWidth = 2.5;
  roundRect(525, 405, 230, 50, 25); ctx.fill(); ctx.stroke();
  ctx.fillStyle = '#fff1d1'; ctx.font = 'bold 19px Georgia,serif'; ctx.fillText('Play Again', 640, 430);
};

let lastFrame = performance.now();
const frame = (now) => {
  const dt = Math.min(.05, (now - lastFrame) / 1000);
  lastFrame = now;
  const time = now / 1000;
  updateTimeRef(time);
  if (scenes.current !== lastScene) {
    lastScene = scenes.current;
    verb = 'look';
    verbHover = null;
  }
  scenes.update(dt, world, mouse);
  character.update(dt, world, scenes, audio);
  if (world.mode === 'play' || world.mode === 'ending') dialogue.update(dt);
  ctx.clearRect(0, 0, W, H);
  if (world.mode === 'title') drawTitle(time);
  else {
    scenes.render(ctx, world);
    character.draw(ctx, time, world, scenes);
    if (world.mode === 'play') { drawObjective(); drawVerbBar(time); inventory.draw(ctx, time, world); dialogue.draw(ctx, time, 'play'); }
    if (world.mode === 'ending') { inventory.draw(ctx, time, world); dialogue.draw(ctx, time, 'play'); drawEnding(time); }
  }
  if (shot && ++frameCount === 3) { window.__shotReady = true; status.textContent = `shot ready: ${shot}`; }
  requestAnimationFrame(frame);
};

if (shot) stageShot(shot === 'play' ? 'workshop' : shot);
else { scenes.setWorld(world); character.reset(); status.textContent = 'Title: The Clockmaker’s Last Bell'; }
requestAnimationFrame(frame);
