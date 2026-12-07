// inventory.js — the leather inventory strip. Items can be selected with a click
// (or keys 1-3) and then "used" on hotspots. Painted, with a little glow on the
// selected item and hover tooltips.

export const ITEMS = {
  brassKey: { name: 'Brass Key', short: 'Key', color: '#f2c66d' },
  oilCan: { name: 'Oil Can', short: 'Oil', color: '#b03a28' },
  windingKey: { name: 'Winding Key', short: 'Winder', color: '#f2c66d' },
};

const SLOT_X = 946;
const SLOT_W = 296;
const SLOT_H = 64;
const SLOT_Y = 24;
const SLOT_GAP = 8;

export const createInventory = (audio) => {
  let items = [];
  let selected = null;
  let hovered = null;

  const ensure = () => {
    if (!audio) return;
    audio.unlock();
  };

  return {
    get selected() { return selected; },
    get has() { return (id) => items.includes(id); },
    get list() { return [...items]; },
    add(id) {
      if (!items.includes(id)) items.push(id);
    },
    select(id) {
      if (items.includes(id)) selected = selected === id ? null : id;
      else selected = null;
    },
    toggle(id) {
      if (items.includes(id)) {
        selected = selected === id ? null : id;
        return selected;
      }
      return null;
    },
    clickAt(x, y) {
      ensure();
      const idx = this.slotAt(x, y);
      if (idx === -1) return false;
      const id = items[idx];
      this.toggle(id);
      audio.click();
      return true;
    },
    slotAt(x, y) {
      if (x < SLOT_X || x > SLOT_X + SLOT_W || y < SLOT_Y || y > SLOT_Y + SLOT_H) return -1;
      return Math.min(items.length - 1, Math.floor((x - SLOT_X) / (SLOT_W / 3)));
    },
    setHover(id) { hovered = id; },
    draw(ctx, t, world) {
      if (!items.length) return;
      // strip backing
      ctx.save();
      ctx.fillStyle = 'rgba(22,14,10,0.78)';
      ctx.strokeStyle = 'rgba(150,110,70,0.6)';
      ctx.lineWidth = 2;
      rr(ctx, SLOT_X - 10, SLOT_Y - 10, SLOT_W + 20, SLOT_H + 20, 14);
      ctx.fill(); ctx.stroke();
      // label
      ctx.fillStyle = 'rgba(250,238,210,0.6)';
      ctx.font = '600 13px Georgia, serif';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText('INVENTORY', SLOT_X + SLOT_W / 2, SLOT_Y - 28);
      for (let i = 0; i < 3; i++) {
        const x = SLOT_X + i * (SLOT_W / 3) + 6;
        const w = SLOT_W / 3 - 12;
        const id = items[i];
        const isSel = selected === id;
        const isHov = hovered === id;
        ctx.fillStyle = 'rgba(10,6,4,0.5)';
        rr(ctx, x, SLOT_Y, w, SLOT_H, 10);
        ctx.fill();
        if (id) {
          const it = ITEMS[id];
          ctx.strokeStyle = isSel ? `rgba(255,225,140,${0.85 + 0.15 * Math.sin(t * 4)})` : 'rgba(150,110,70,0.55)';
          ctx.lineWidth = isSel ? 2.5 : 1.5;
          rr(ctx, x, SLOT_Y, w, SLOT_H, 10);
          ctx.stroke();
          ctx.save();
          ctx.shadowColor = isSel ? 'rgba(255,214,120,0.8)' : 'transparent';
          ctx.shadowBlur = isSel ? 12 : 0;
          drawItemIcon(ctx, x + w / 2, SLOT_Y + SLOT_H / 2, id, t);
          ctx.restore();
          // short label
          ctx.fillStyle = 'rgba(250,238,210,0.75)';
          ctx.font = 'italic 13px Georgia, serif';
          ctx.fillText(it.short, x + w / 2, SLOT_Y + SLOT_H - 8);
          // selected cue
          if (isSel) {
            ctx.fillStyle = '#f2c66d';
            ctx.font = '600 11px Georgia, serif';
            ctx.fillText('SELECTED', x + w / 2, SLOT_Y + 12);
          }
        } else {
          // empty slot hint
          ctx.strokeStyle = 'rgba(150,110,70,0.22)';
          ctx.setLineDash([4, 5]);
          rr(ctx, x, SLOT_Y, w, SLOT_H, 10);
          ctx.stroke();
          ctx.setLineDash([]);
          ctx.fillStyle = 'rgba(150,110,70,0.35)';
          ctx.font = 'italic 13px Georgia, serif';
          ctx.fillText('empty', x + w / 2, SLOT_Y + SLOT_H / 2 + 2);
        }
      }
      // hint: selected item
      if (selected) {
        ctx.fillStyle = 'rgba(250,238,210,0.55)';
        ctx.font = '13px Georgia, serif';
        ctx.fillText(`Using: ${ITEMS[selected].name} — click a hotspot`, SLOT_X + SLOT_W / 2, SLOT_Y + SLOT_H + 26);
      }
      ctx.restore();
    },
  };
};

function drawItemIcon(ctx, cx, cy, id, t) {
  ctx.save();
  ctx.translate(cx, cy);
  if (id === 'oilCan') {
    ctx.rotate(-0.15);
    ctx.fillStyle = '#b03a28';
    rr(ctx, -12, -9, 24, 18, 5); ctx.fill();
    ctx.fillStyle = '#d9b45c';
    rr(ctx, -12, -9, 24, 5, 3); ctx.fill();
    ctx.fillStyle = '#8a2c1c';
    ctx.beginPath();
    ctx.moveTo(2, -9); ctx.lineTo(10, -20); ctx.lineTo(14, -16); ctx.lineTo(5, -9);
    ctx.closePath(); ctx.fill();
    ctx.strokeStyle = '#5c4632';
    ctx.lineWidth = 2.5; ctx.lineCap = 'round';
    ctx.beginPath(); ctx.arc(4, -21, 7, 0.3, 2.9); ctx.stroke();
    ctx.fillStyle = 'rgba(255,220,160,0.5)';
    ctx.fillRect(-10, -2, 20, 2);
  } else if (id === 'brassKey') {
    ctx.rotate(0.7);
    ctx.strokeStyle = '#f2c66d';
    ctx.lineWidth = 5; ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(-2, -14); ctx.lineTo(-2, 4);
    ctx.stroke();
    ctx.lineWidth = 4;
    ctx.beginPath(); ctx.moveTo(-6, -14); ctx.lineTo(2, -14); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(-6, -9); ctx.lineTo(-2, -9); ctx.stroke();
    ctx.lineWidth = 5;
    ctx.beginPath(); ctx.arc(1, 9, 6, 0, 6.283); ctx.stroke();
    ctx.fillStyle = 'rgba(255,243,201,0.65)';
    ctx.beginPath(); ctx.arc(1, 9, 2.5, 0, 6.283); ctx.fill();
  } else if (id === 'windingKey') {
    ctx.rotate(0.4);
    ctx.strokeStyle = '#f2c66d';
    ctx.lineWidth = 5; ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(-2, 6); ctx.lineTo(-2, -10); ctx.stroke();
    ctx.lineWidth = 4;
    ctx.beginPath(); ctx.moveTo(-7, -10); ctx.lineTo(3, -10); ctx.stroke();
    ctx.lineWidth = 6;
    ctx.beginPath(); ctx.moveTo(-2, -4); ctx.lineTo(-2, 4); ctx.stroke();
    ctx.fillStyle = '#f7ecd2';
    ctx.beginPath(); ctx.arc(-2, -13, 4, 0, 6.283); ctx.fill();
  }
  ctx.restore();
}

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
