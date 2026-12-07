// dialogue.js — the painted speech line at the bottom of the screen: a name
// plate, a typewriter text stream, and an advance-on-click arrow.

const TYPES_PER_SECOND = 46;

export const createDialogue = (audio) => {
  let name = '';
  let full = '';
  let shown = 0;
  let visible = 0;      // characters revealed
  let queue = [];
  let onDone = null;

  const loadNext = () => {
    if (!queue.length) {
      onDone = null;
      return false;
    }
    const next = queue.shift();
    name = next.name;
    full = next.text;
    shown = 0;
    visible = 1;
    onDone = next.onDone ?? null;
    return true;
  };

  return {
    get active() { return shown < full.length || queue.length > 0 || !!onDone; },
    get current() { return full; },
    say(who, text, done = null) {
      queue.push({ name: who, text, onDone: done });
      if (shown >= full.length && !onDone && queue.length === 1) loadNext();
    },
    sayNow(who, text, done = null) {
      queue = [{ name: who, text, onDone: done }];
      shown = 0; visible = 1; onDone = done;
      name = who; full = text;
    },
    skipToEnd() { shown = full.length; visible = full.length; },
    update(dt) {
      if (shown < full.length) {
        const step = Math.min(TYPES_PER_SECOND * dt, full.length - shown);
        shown += step;
        visible = Math.round(shown);
        if (shown >= full.length) {
          // short ding when a line completes
          if (onDone && full.length) audio.ding();
        }
      }
    },
    advance() {
      if (shown < full.length) {
        this.skipToEnd();
        return true;
      }
      if (onDone) {
        const done = onDone;
        onDone = null;
        done();
        return false;
      }
      if (queue.length) {
        const next = queue.shift();
        name = next.name;
        full = next.text;
        shown = 0;
        visible = 1;
        onDone = next.onDone ?? null;
        return true;
      }
      return false;
    },
    draw(ctx, t, kind) {
      if (!full.length) return;
      const w = 940;
      const x = 170;
      const y = 606;
      const h = 102;
      ctx.save();
      // dark vellum panel
      ctx.fillStyle = 'rgba(16,10,8,0.82)';
      ctx.strokeStyle = 'rgba(242,198,109,0.55)';
      ctx.lineWidth = 2;
      rr(ctx, x, y, w, h, 16);
      ctx.fill(); ctx.stroke();
      // name plate
      const plateW = Math.max(96, ctx.measureText(name).width + 36);
      ctx.fillStyle = 'rgba(90,55,28,0.95)';
      rr(ctx, x + 18, y - 12, plateW, 34, 17);
      ctx.fill();
      ctx.strokeStyle = 'rgba(242,198,109,0.7)';
      ctx.lineWidth = 1.5;
      rr(ctx, x + 18, y - 12, plateW, 34, 17);
      ctx.stroke();
      ctx.fillStyle = '#f2c66d';
      ctx.font = '600 17px Georgia, serif';
      ctx.textAlign = 'left';
      ctx.textBaseline = 'middle';
      ctx.fillText(name, x + 36, y + 6);
      // typewriter text
      ctx.fillStyle = 'rgba(250,238,210,0.95)';
      ctx.font = 'italic 20px Georgia, serif';
      const maxLines = 3;
      const words = full.slice(0, visible).split(' ');
      const lines = [];
      let line = '';
      for (const word of words) {
        if (ctx.measureText(line + word).width > w - 64 && line) {
          lines.push(line);
          line = word;
        } else {
          line = line ? line + ' ' + word : word;
        }
        if (lines.length === maxLines) break;
      }
      if (lines.length < maxLines) lines.push(line);
      const lh = 26;
      const ty = y + 24;
      for (let i = 0; i < lines.length; i++) {
        ctx.fillText(lines[i], x + 24, ty + i * lh + 14);
      }
      // typing caret
      if (shown < full.length) {
        ctx.fillStyle = '#f2c66d';
        const last = lines[lines.length - 1] ?? '';
        const lw = ctx.measureText(last).width;
        ctx.fillRect(x + 24 + lw + 4, ty + (lines.length - 1) * lh + 8, 3, 20);
      }
      // advance arrow
      if (shown >= full.length && (queue.length || onDone)) {
        const bounce = Math.sin(t * 5) * 3;
        ctx.fillStyle = '#f2c66d';
        ctx.beginPath();
        ctx.moveTo(x + w - 34, y + h / 2 + 4 + bounce);
        ctx.lineTo(x + w - 24, y + h / 2 + 16 + bounce);
        ctx.lineTo(x + w - 14, y + h / 2 + 4 + bounce);
        ctx.closePath(); ctx.fill();
      }
      // hint keycap reminder
      ctx.fillStyle = 'rgba(250,238,210,0.5)';
      ctx.font = '14px Georgia, serif';
      ctx.fillText('[H] hint  [Space] advance  [R] restart', x + 24, y + h - 8);
      ctx.restore();
    },
    clear() { queue = []; full = ''; shown = 0; visible = 0; name = ''; onDone = null; },
  };
};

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
