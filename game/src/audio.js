// audio.js: procedural Web Audio, no audio files.
export function createAudio() {
  let ctx = null;
  let master = null;
  let surf = null;
  let muted = false;
  let shantyTimer = null;
  let shantyStep = 0;

  function ensure() {
    if (ctx) return true;
    try {
      const AC = window.AudioContext || window.webkitAudioContext;
      if (!AC) return false;
      ctx = new AC();
      master = ctx.createGain();
      master.gain.value = muted ? 0 : 0.5;
      master.connect(ctx.destination);
      startSurf();
      startShanty();
      return true;
    } catch {
      return false;
    }
  }

  function noiseBuffer(seconds) {
    const len = Math.floor(ctx.sampleRate * seconds);
    const buf = ctx.createBuffer(1, len, ctx.sampleRate);
    const d = buf.getChannelData(0);
    for (let i = 0; i < len; i += 1) d[i] = Math.random() * 2 - 1;
    return buf;
  }

  function startSurf() {
    const src = ctx.createBufferSource();
    src.buffer = noiseBuffer(4);
    src.loop = true;
    const filt = ctx.createBiquadFilter();
    filt.type = 'lowpass';
    filt.frequency.value = 420;
    const g = ctx.createGain();
    g.gain.value = 0.05;
    const lfo = ctx.createOscillator();
    lfo.frequency.value = 0.09;
    const lfoG = ctx.createGain();
    lfoG.gain.value = 0.025;
    lfo.connect(lfoG);
    lfoG.connect(g.gain);
    src.connect(filt);
    filt.connect(g);
    g.connect(master);
    src.start();
    lfo.start();
    surf = { src, g };
    const creak = ctx.createOscillator();
    creak.type = 'sine';
    creak.frequency.value = 68;
    const creak2 = ctx.createOscillator();
    creak2.type = 'sine';
    creak2.frequency.value = 68.7;
    const cg = ctx.createGain();
    cg.gain.value = 0.012;
    creak.connect(cg);
    creak2.connect(cg);
    cg.connect(master);
    creak.start();
    creak2.start();
  }

  const SHANTY = [0, 2, 4, 7, 9, 12, 9, 7, 4, 2, 0, -3, 0, 2, 4, 7];
  const SHANTY_BASE = 196; // G3
  function shantyNote(step) {
    if (!ctx || muted) return;
    const semi = SHANTY[step % SHANTY.length];
    const freq = SHANTY_BASE * Math.pow(2, semi / 12);
    const o = ctx.createOscillator();
    o.type = 'triangle';
    o.frequency.value = freq;
    const g = ctx.createGain();
    g.gain.setValueAtTime(0.0001, ctx.currentTime);
    g.gain.exponentialRampToValueAtTime(0.06, ctx.currentTime + 0.03);
    g.gain.exponentialRampToValueAtTime(0.0001, ctx.currentTime + 0.42);
    o.connect(g);
    g.connect(master);
    o.start();
    o.stop(ctx.currentTime + 0.45);
    if (step % 8 === 0) {
      const d = ctx.createOscillator();
      d.type = 'sine';
      d.frequency.value = SHANTY_BASE / 2;
      const dg = ctx.createGain();
      dg.gain.setValueAtTime(0.0001, ctx.currentTime);
      dg.gain.exponentialRampToValueAtTime(0.035, ctx.currentTime + 0.1);
      dg.gain.exponentialRampToValueAtTime(0.0001, ctx.currentTime + 1.6);
      d.connect(dg);
      dg.connect(master);
      d.start();
      d.stop(ctx.currentTime + 1.7);
    }
  }

  function startShanty() {
    shantyTimer = window.setInterval(() => {
      if (!muted) shantyNote(shantyStep);
      shantyStep += 1;
    }, 460);
  }

  function boom() {
    if (!ctx || muted) return;
    const t = ctx.currentTime;
    const src = ctx.createBufferSource();
    src.buffer = noiseBuffer(0.7);
    const filt = ctx.createBiquadFilter();
    filt.type = 'lowpass';
    filt.frequency.setValueAtTime(900, t);
    filt.frequency.exponentialRampToValueAtTime(120, t + 0.5);
    const g = ctx.createGain();
    g.gain.setValueAtTime(0.5, t);
    g.gain.exponentialRampToValueAtTime(0.001, t + 0.6);
    src.connect(filt);
    filt.connect(g);
    g.connect(master);
    src.start();
    const o = ctx.createOscillator();
    o.type = 'sine';
    o.frequency.setValueAtTime(90, t);
    o.frequency.exponentialRampToValueAtTime(38, t + 0.45);
    const og = ctx.createGain();
    og.gain.setValueAtTime(0.5, t);
    og.gain.exponentialRampToValueAtTime(0.001, t + 0.5);
    o.connect(og);
    og.connect(master);
    o.start();
    o.stop(t + 0.55);
  }

  function splash() {
    if (!ctx || muted) return;
    const t = ctx.currentTime;
    const src = ctx.createBufferSource();
    src.buffer = noiseBuffer(0.35);
    const filt = ctx.createBiquadFilter();
    filt.type = 'highpass';
    filt.frequency.value = 1200;
    const g = ctx.createGain();
    g.gain.setValueAtTime(0.16, t);
    g.gain.exponentialRampToValueAtTime(0.001, t + 0.32);
    src.connect(filt);
    filt.connect(g);
    g.connect(master);
    src.start();
  }

  function bell() {
    if (!ctx || muted) return;
    const t = ctx.currentTime;
    [880, 1318, 1760].forEach((f, i) => {
      const o = ctx.createOscillator();
      o.type = 'sine';
      o.frequency.value = f;
      const g = ctx.createGain();
      g.gain.setValueAtTime(0.12 / (i + 1), t);
      g.gain.exponentialRampToValueAtTime(0.0001, t + 1.1);
      o.connect(g);
      g.connect(master);
      o.start();
      o.stop(t + 1.2);
    });
  }

  function click() {
    if (!ctx || muted) return;
    const t = ctx.currentTime;
    const o = ctx.createOscillator();
    o.type = 'square';
    o.frequency.value = 1200;
    const g = ctx.createGain();
    g.gain.setValueAtTime(0.05, t);
    g.gain.exponentialRampToValueAtTime(0.001, t + 0.05);
    o.connect(g);
    g.connect(master);
    o.start();
    o.stop(t + 0.06);
  }

  return {
    ensure,
    resume() { if (ctx && ctx.state === 'suspended') ctx.resume(); },
    boom,
    splash,
    bell,
    click,
    toggleMute() {
      muted = !muted;
      if (master) master.gain.value = muted ? 0 : 0.5;
      return muted;
    },
    get muted() { return muted; },
  };
}
