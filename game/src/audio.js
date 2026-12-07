// audio.js — a tiny WebAudio synthesiser. Every sound is generated live with
// oscillators and filtered noise: no samples, no network, no files.

export const createAudio = () => {
  let ctx = null;
  let master = null;
  let droneNodes = null;
  let noiseBuf = null;
  let muted = false;

  const ensure = () => {
    if (ctx) return;
    const AC = window.AudioContext || window.webkitAudioContext;
    if (!AC) return;
    ctx = new AC();
    master = ctx.createGain();
    master.gain.value = 0.55;
    master.connect(ctx.destination);
    // Reusable filtered-noise buffer for soft "fabric" sounds.
    const len = Math.floor(ctx.sampleRate * 0.5);
    noiseBuf = ctx.createBuffer(1, len, ctx.sampleRate);
    const data = noiseBuf.getChannelData(0);
    for (let i = 0; i < len; i++) data[i] = Math.random() * 2 - 1;
  };

  const tone = ({ freq = 440, endFreq = null, time = 0, dur = 0.2, type = 'sine',
                  vol = 0.2, attack = 0.005, release = null }) => {
    if (!ctx || muted) return;
    const t0 = ctx.currentTime + time;
    const osc = ctx.createOscillator();
    const g = ctx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, t0);
    if (endFreq) osc.frequency.exponentialRampToValueAtTime(Math.max(20, endFreq), t0 + dur);
    const rel = release ?? Math.min(0.08, dur * 0.6);
    g.gain.setValueAtTime(0.0001, t0);
    g.gain.exponentialRampToValueAtTime(vol, t0 + attack);
    g.gain.exponentialRampToValueAtTime(0.0001, t0 + dur + rel);
    osc.connect(g);
    g.connect(master);
    osc.start(t0);
    osc.stop(t0 + dur + rel + 0.05);
  };

  const softNoise = ({ time = 0, dur = 0.25, vol = 0.12, freq = 900 }) => {
    if (!ctx || muted || !noiseBuf) return;
    const t0 = ctx.currentTime + time;
    const src = ctx.createBufferSource();
    src.buffer = noiseBuf;
    src.loop = true;
    const filt = ctx.createBiquadFilter();
    filt.type = 'lowpass';
    filt.frequency.value = freq;
    const g = ctx.createGain();
    g.gain.setValueAtTime(0.0001, t0);
    g.gain.exponentialRampToValueAtTime(vol, t0 + 0.02);
    g.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
    src.connect(filt);
    filt.connect(g);
    g.connect(master);
    src.start(t0);
    src.stop(t0 + dur + 0.05);
  };

  const chord = (freqs, time, dur, type = 'sine', vol = 0.08) => {
    for (const f of freqs) tone({ freq: f, time, dur, type, vol });
  };

  return {
    unlock() {
      ensure();
      if (!ctx || droneNodes) return;
      // A quiet, warm workshop drone: two detuned low sines plus a faint fifth.
      droneNodes = [];
      const t0 = ctx.currentTime;
      const g = ctx.createGain();
      g.gain.value = 0.028;
      g.connect(master);
      droneNodes.push(g);
      for (const f of [55, 55.7, 82.4, 110]) {
        const o = ctx.createOscillator();
        o.type = 'sine';
        o.frequency.value = f;
        o.connect(g);
        o.start(t0);
        droneNodes.push(o);
      }
    },
    suspend() { if (ctx) ctx.suspend(); },
    resume() { if (ctx && ctx.state !== 'running') ctx.resume(); },
    setMuted(m) { muted = m; if (master) master.gain.value = m ? 0 : 0.55; },
    click() { softNoise({ dur: 0.05, vol: 0.05, freq: 2400 }); },
    hover() { tone({ freq: 520, dur: 0.04, vol: 0.02, type: 'triangle' }); },
    footstep() {
      softNoise({ dur: 0.07, vol: 0.09, freq: 420 });
      tone({ freq: 92, endFreq: 58, dur: 0.07, vol: 0.1, type: 'sine' });
    },
    drawerOpen() {
      softNoise({ dur: 0.35, vol: 0.12, freq: 700 });
      tone({ freq: 130, endFreq: 82, dur: 0.3, vol: 0.12, type: 'sawtooth' });
      tone({ freq: 392, dur: 0.16, vol: 0.05, time: 0.18, type: 'triangle' });
    },
    pickUp() {
      tone({ freq: 740, dur: 0.07, vol: 0.09, type: 'triangle' });
      tone({ freq: 988, dur: 0.12, vol: 0.09, time: 0.07, type: 'triangle' });
      tone({ freq: 1319, dur: 0.16, vol: 0.07, time: 0.14, type: 'triangle' });
    },
    deny() {
      tone({ freq: 196, dur: 0.12, vol: 0.08, type: 'sawtooth' });
      tone({ freq: 147, dur: 0.18, vol: 0.08, time: 0.09, type: 'sawtooth' });
    },
    oil() {
      softNoise({ dur: 0.5, vol: 0.1, freq: 1500 });
      tone({ freq: 660, endFreq: 330, dur: 0.4, vol: 0.05, type: 'sine', time: 0.05 });
    },
    gears() {
      for (let i = 0; i < 7; i++) {
        tone({ freq: 60 + i * 22, dur: 0.09, vol: 0.05, type: 'square', time: i * 0.09 });
        tone({ freq: 150 + i * 40, dur: 0.06, vol: 0.03, type: 'sine', time: i * 0.09 });
      }
    },
    sequenceStep(step) {
      const notes = [523.25, 659.25, 783.99];
      const freq = notes[Math.max(0, Math.min(notes.length - 1, step - 1))];
      tone({ freq, dur: 0.22, vol: 0.09, type: 'triangle' });
      tone({ freq: freq * 2, dur: 0.32, vol: 0.035, type: 'sine', time: 0.04 });
    },
    sequenceWrong() {
      tone({ freq: 180, endFreq: 105, dur: 0.24, vol: 0.1, type: 'square' });
      tone({ freq: 92, endFreq: 62, dur: 0.3, vol: 0.06, type: 'sine', time: 0.08 });
    },
    clockStrike() {
      softNoise({ dur: 0.04, vol: 0.12, freq: 2800 });
      tone({ freq: 659.25, dur: 1.4, vol: 0.14, type: 'sine' });
      tone({ freq: 988, dur: 1.1, vol: 0.07, type: 'sine', time: 0.015 });
      tone({ freq: 1318.5, dur: 0.85, vol: 0.035, type: 'sine', time: 0.03 });
    },
    wind() {
      for (let turn = 0; turn < 4; turn++) {
        tone({ freq: 260 + turn * 32, endFreq: 210 + turn * 28, dur: 0.12, vol: 0.055, type: 'triangle', time: turn * 0.19 });
        softNoise({ dur: 0.11, vol: 0.045, freq: 820, time: turn * 0.19 });
      }
      tone({ freq: 392, dur: 0.52, vol: 0.065, type: 'sine', time: 0.84 });
    },
    tick() { tone({ freq: 1500, dur: 0.03, vol: 0.02, type: 'square' }); },
    chime() {
      const seq = [523.25, 659.25, 783.99, 1046.5, 783.99, 1046.5, 1318.5];
      seq.forEach((f, i) => {
        tone({ freq: f, dur: 0.5, vol: 0.1, type: 'sine', time: i * 0.28 });
        tone({ freq: f * 2, dur: 0.35, vol: 0.03, type: 'sine', time: i * 0.28 });
      });
      chord([523.25, 659.25, 783.99, 1046.5], 1.9, 1.6, 'sine', 0.05);
    },
    bell() {
      // A real-feeling bell: strike plus long inharmonic partials.
      softNoise({ dur: 0.04, vol: 0.2, freq: 3200 });
      [880, 1320, 1760, 2210, 2933].forEach((f, i) => {
        tone({ freq: f, dur: 1.4 + i * 0.2, vol: 0.11 / (i + 1), type: 'sine' });
        tone({ freq: f * 1.003, dur: 1.2, vol: 0.05 / (i + 1), type: 'sine' });
      });
      chord([523.25, 659.25, 783.99, 1046.5], 0.1, 1.2, 'sine', 0.04);
    },
    creak() {
      tone({ freq: 220, endFreq: 110, dur: 0.6, vol: 0.06, type: 'sawtooth' });
      tone({ freq: 160, endFreq: 90, dur: 0.5, vol: 0.05, type: 'triangle', time: 0.1 });
    },
    reveal() {
      chord([523.25, 659.25, 783.99], 0, 0.7, 'triangle', 0.06);
      chord([1046.5, 1318.5, 1568], 0.12, 0.9, 'triangle', 0.05);
    },
    secret() {
      chord([587.33, 739.99, 880, 1108.73], 0, 1.4, 'sine', 0.06);
      chord([1174.66, 1479.98, 1760], 0.5, 1.2, 'sine', 0.04);
    },
    ding() { tone({ freq: 1318.5, dur: 0.25, vol: 0.06, type: 'triangle' }); },
    boop() { tone({ freq: 880, dur: 0.05, vol: 0.03, type: 'sine' }); },
  };
};
