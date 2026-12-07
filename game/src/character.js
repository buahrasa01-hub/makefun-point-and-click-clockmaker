// character.js — Wren, the clockmaker's apprentice. A visible painted figure who
// walks to clicked points with procedural leg and arm animation, then poses
// (reach, crouch, ring) when acting on a hotspot.

export const WALK_SPEED = 240;
const FLOOR_Y = 636;

const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
const lerp = (a, b, t) => a + (b - a) * t;

export const createCharacter = () => {
  let x = 150;
  let y = FLOOR_Y;
  let destX = 150;
  let moving = false;
  let stepPhase = 0;
  let action = null;      // { hot: id, type: 'look'|'use'|'take', t: 0, dur, onEnd }
  let facing = 1;
  let bodyTilt = 0;
  let bob = 0;
  let itemShown = null;   // item id held up for the player to see
  let dustSteps = [];

  return {
    get x() { return x; },
    get y() { return y; },
    get destX() { return destX; },
    get moving() { return moving; },
    get busy() { return !!action || moving; },
    get facing() { return facing; },
    get itemShown() { return itemShown; },
    isNear(hotId, scene) {
      return Math.abs(x - scene.standX(hotId)) < 14 && !moving;
    },
    walkTo(dest, floorY = FLOOR_Y) {
      destX = clamp(dest, 40, 1240);
      y = floorY;
      moving = true;
      action = null;
      itemShown = null;
    },
    stop() {
      destX = x;
      moving = false;
      if (x < 640) facing = 1; else facing = -1;
      facing = clamp(facing, -1, 1) || 1;
    },
    reset(startX = 150, floorY = FLOOR_Y) {
      x = startX;
      y = floorY;
      destX = startX;
      moving = false;
      action = null;
      facing = 1;
      itemShown = null;
      dustSteps = [];
    },
    act(hot, type, dur, onEnd, faceDir = null) {
      action = { hot, type, t: 0, dur, onEnd };
      moving = false;
      if (faceDir) facing = faceDir;
    },
    showItem(id, dur = 1.4, onEnd = null) {
      itemShown = id;
      if (onEnd) setTimeout(onEnd, dur * 1000);
    },
    update(dt, world, scene, audio) {
      // walking
      if (moving) {
        const dx = destX - x;
        const step = clamp(dx, -WALK_SPEED * dt, WALK_SPEED * dt);
        x += step;
        if (Math.abs(dx) < 2) {
          x = destX;
          moving = false;
          facing = x < 640 ? 1 : -1;
        } else {
          facing = dx > 0 ? 1 : -1;
          stepPhase += dt * (WALK_SPEED / 46);
          if (Math.random() < dt * 9) {
            audio.footstep();
            dustSteps.push({ x, life: 0.7 });
          }
        }
      } else {
        bob = Math.sin(timeRef * 1.7) * 1.5;
      }
      // idle breathing
      const breathe = Math.sin(timeRef * 1.4) * 2.2;
      bodyTilt = lerp(bodyTilt, 0, dt * 4);
      // action pose progress
      if (action) {
        action.t += dt;
        const p = Math.min(1, action.t / action.dur);
        const ease = 0.5 - 0.5 * Math.cos(Math.PI * p);
        bodyTilt = Math.sin(p * Math.PI) * 0.22;
        if (action.type === 'look') {
          // Wren leans toward the hotspot, hand on chin
          itemShown = null;
        } else if (action.type === 'use') {
          itemShown = null;
          // reach forward
        } else if (action.type === 'take') {
          itemShown = null;
        }
        if (action.t >= action.dur) {
          const end = action.onEnd;
          action = null;
          if (end) end();
        }
      }
      // dust settles
      for (const d of dustSteps) { d.life -= dt; d.x -= facing * 6 * dt; }
      dustSteps = dustSteps.filter((d) => d.life > 0);
      return dustSteps;
    },

    // ---- painting ----
    draw(ctx, t, world, scene) {
      const lean = facing < 0 ? 1 : -1; // canvas flip is done via scale; lean is local
      const breath = Math.sin(t * 1.6);
      const walkSwing = moving ? Math.sin(stepPhase * 2) : 0;
      const walkBounce = moving ? Math.abs(Math.sin(stepPhase * 2)) * 2 : Math.abs(Math.sin(t * 1.6)) * 1.2;
      const actionP = action ? Math.min(1, action.t / action.dur) : 0;
      const bend = action && (action.type === 'use' || action.type === 'take') ? Math.sin(actionP * Math.PI) * 0.5 : 0;

      ctx.save();
      ctx.translate(x, y);
      ctx.scale(facing, 1);
      if (world.mode === 'play') ctx.scale(1.45, 1.45);

      // shadow
      ctx.fillStyle = 'rgba(0,0,0,0.38)';
      ctx.beginPath();
      ctx.ellipse(0, 8, 18, 5, 0, 0, 6.283);
      ctx.fill();

      // little lantern in Wren's off hand (painted light)
      const lanternX = -14;
      const lanternY = -16 + breath * 0.5;
      ctx.save();
      ctx.globalCompositeOperation = 'lighter';
      ctx.fillStyle = 'rgba(255,190,90,0.12)';
      ctx.beginPath(); ctx.ellipse(lanternX - 2, lanternY - 4, 40, 34, 0, 0, 6.283); ctx.fill();
      ctx.restore();
      ctx.strokeStyle = '#5c4632';
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.moveTo(lanternX, -22);
      ctx.lineTo(lanternX, lanternY + 12);
      ctx.stroke();
      ctx.fillStyle = 'rgba(242,198,109,0.95)';
      ctx.fillRect(lanternX - 6, lanternY + 10, 12, 16);
      ctx.fillStyle = 'rgba(255,240,190,0.8)';
      ctx.fillRect(lanternX - 3, lanternY + 13, 6, 10);

      // legs: simple pant legs with a kick swing when walking
      const hipY = -42 + walkBounce * 0.4;
      const legSwing = walkSwing * 9;
      ctx.strokeStyle = '#5f4d66';
      ctx.lineWidth = 11;
      ctx.lineCap = 'round';
      ctx.beginPath();
      ctx.moveTo(-5, hipY);
      ctx.quadraticCurveTo(-7 - legSwing * 0.4, hipY + 16, -6 - legSwing, -6);
      ctx.stroke();
      ctx.beginPath();
      ctx.moveTo(5, hipY);
      ctx.quadraticCurveTo(7 + legSwing * 0.4, hipY + 16, 6 + legSwing, -6);
      ctx.stroke();
      // boots
      ctx.fillStyle = '#2b1c12';
      ctx.beginPath();
      ctx.ellipse(-6 - legSwing, -6, 7, 5, 0, 0, 6.283); ctx.fill();
      ctx.beginPath();
      ctx.ellipse(6 + legSwing, -6, 7, 5, 0, 0, 6.283); ctx.fill();

      // torso (jacket, leather-apron look)
      const tilt = bodyTilt + bend;
      ctx.save();
      ctx.translate(0, -62 + walkBounce * 0.5);
      ctx.rotate(tilt * (facing < 0 ? 1 : 1));
      const torso = vgradLocal(ctx, 0, -26, 0, 22, [[0, '#2e6f73'], [1, '#1d4a52']]);
      ctx.fillStyle = torso;
      rrLocal(ctx, -15, -26, 30, 48, 10);
      ctx.fill();
      // apron bib
      ctx.fillStyle = 'rgba(210,190,160,0.9)';
      rrLocal(ctx, -11, -16, 22, 36, 6);
      ctx.fill();
      ctx.strokeStyle = 'rgba(120,90,60,0.5)';
      ctx.lineWidth = 1.5;
      rrLocal(ctx, -11, -16, 22, 36, 6);
      ctx.stroke();
      // collar + cravat
      ctx.fillStyle = '#f2c66d';
      ctx.beginPath(); ctx.arc(0, -20, 6, 0, 6.283); ctx.fill();
      // rim light from the lantern on the front arm / shoulder
      ctx.strokeStyle = 'rgba(255,210,140,0.55)';
      ctx.lineWidth = 2;
      ctx.beginPath(); ctx.moveTo(10, -22); ctx.lineTo(16, -16); ctx.stroke();
      // arm swings
      const armSwing = walkSwing * 0.7;
      ctx.strokeStyle = '#69516a';
      ctx.lineWidth = 9;
      ctx.lineCap = 'round';
      // back arm (lantern arm)
      ctx.beginPath();
      ctx.moveTo(-9, -14);
      ctx.quadraticCurveTo(-16 + armSwing * 0.5, -4, lanternX - 1, lanternY + 6);
      ctx.stroke();
      // front arm reaches for actions
      let frontArm = null;
      if (action && (action.type === 'use' || action.type === 'take')) {
        const reach = Math.sin(actionP * Math.PI);
        frontArm = [-2, -4 - reach * 10, 26 * reach, -26 - reach * 26];
      } else if (action && action.type === 'look') {
        const lift = Math.sin(actionP * Math.PI);
        frontArm = [8, -12 - lift * 4, 12, -30 - lift * 6];
      } else {
        // idle arm hangs naturally at her side, gentle sway while walking
        frontArm = [13 + armSwing, 2, 16 + armSwing * 1.4, 14];
      }
      ctx.beginPath();
      ctx.moveTo(9, -14);
      ctx.quadraticCurveTo(frontArm[0], frontArm[1], frontArm[2], frontArm[3]);
      ctx.stroke();
      ctx.restore();

      // held item raised toward the hotspot (use/take) or shown to the player
      if (action && (action.type === 'use' || action.type === 'take') && world.currentItem) {
        const p = Math.sin(actionP * Math.PI);
        drawHeldItem(ctx, 20 * p, -58 - 16 * p, world.currentItem);
      } else if (itemShown) {
        drawHeldItem(ctx, 16, -86 + Math.sin(t * 3) * 3, itemShown);
      }

      // head
      ctx.save();
      ctx.translate(0, -88 + breath * 0.8 + walkBounce * 0.4);
      const headLean = action && action.type === 'look' ? Math.sin(actionP * Math.PI) * 0.24 : 0;
      ctx.rotate(headLean);
      // hair back
      ctx.fillStyle = '#8a5a38';
      ctx.beginPath();
      ctx.ellipse(-2, -6, 11, 14, 0, 0, 6.283);
      ctx.fill();
      // face
      ctx.fillStyle = '#f2d4ac';
      ctx.beginPath();
      ctx.arc(2, -2, 9.5, 0, 6.283);
      ctx.fill();
      // fringe
      ctx.fillStyle = '#8a5a38';
      ctx.beginPath();
      ctx.ellipse(-2, -10, 11, 8, -0.15, 0, 6.283);
      ctx.fill();
      // eye
      ctx.fillStyle = '#2b1c12';
      ctx.beginPath(); ctx.arc(6, -2, 1.7, 0, 6.283); ctx.fill();
      // blush
      ctx.fillStyle = 'rgba(210,130,110,0.4)';
      ctx.beginPath(); ctx.ellipse(1, 1, 3.4, 2, 0, 0, 6.283); ctx.fill();
      ctx.restore();

      ctx.restore();
    },
  };
};

let timeRef = 0;

function vgradLocal(ctx, x0, y0, x1, y1, stops) {
  const g = ctx.createLinearGradient(x0, y0, x1, y1);
  for (const [o, c] of stops) g.addColorStop(o, c);
  return g;
}

function rrLocal(ctx, x, y, w, h, r) {
  r = Math.min(r, w / 2, h / 2);
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}

function drawHeldItem(ctx, x, y, id) {
  ctx.save();
  ctx.translate(x, y);
  if (id === 'oilCan') {
    ctx.fillStyle = '#b03a28';
    ctx.beginPath();
    ctx.moveTo(0, -12); ctx.lineTo(10, -12); ctx.lineTo(14, 4); ctx.lineTo(4, 10); ctx.lineTo(-4, 10); ctx.lineTo(-12, 4); ctx.lineTo(0, -12);
    ctx.closePath(); ctx.fill();
    ctx.fillStyle = '#d9b45c';
    ctx.fillRect(-6, -16, 14, 5);
    ctx.strokeStyle = '#5c4632';
    ctx.lineWidth = 2;
    ctx.beginPath(); ctx.arc(1, -20, 7, 0.3, 2.9); ctx.stroke();
    ctx.fillStyle = 'rgba(255,220,160,0.5)';
    ctx.fillRect(-8, 0, 16, 3);
  } else if (id === 'brassKey' || id === 'windingKey') {
    ctx.strokeStyle = '#f2c66d';
    ctx.lineWidth = 4;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(-2, 4); ctx.lineTo(-2, -8);
    ctx.moveTo(-5, -8); ctx.lineTo(1, -8);
    ctx.stroke();
    ctx.lineWidth = 3;
    ctx.beginPath(); ctx.arc(0, 7, 4, 0, 6.283); ctx.stroke();
    ctx.fillStyle = 'rgba(255,243,201,0.7)';
    ctx.beginPath(); ctx.arc(0, 7, 2, 0, 6.283); ctx.fill();
  }
  ctx.restore();
}

export function updateTimeRef(t) {
  timeRef = t;
}
