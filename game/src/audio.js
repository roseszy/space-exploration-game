// Synthesised sound for EMBERFALL. One job: every sound effect is built
// with WebAudio oscillators and noise — no audio files, no network.
// All calls are safe before the first user gesture; the context starts lazily.
export function createAudio() {
  const audio = { ctx: null, muted: false, thrustNodes: null };
  let unlocked = false;
  // The browser only lets audio start after a gesture; until then stay silent.
  const unlock = () => { unlocked = true; };
  window.addEventListener('pointerdown', unlock, { once: true });
  window.addEventListener('keydown', unlock, { once: true });

  function ensureCtx() {
    if (!unlocked) return null;
    if (audio.ctx) return audio.ctx;
    try {
      const Ctor = window.AudioContext || window.webkitAudioContext;
      if (!Ctor) return null;
      audio.ctx = new Ctor();
    } catch {
      audio.ctx = null;
    }
    return audio.ctx;
  }

  function tone(freq, dur, type, gainValue, slideTo) {
    const ctx = ensureCtx();
    if (!ctx || audio.muted) return;
    try {
      if (ctx.state === 'suspended') void ctx.resume();
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = type;
      osc.frequency.setValueAtTime(freq, ctx.currentTime);
      if (slideTo) osc.frequency.exponentialRampToValueAtTime(Math.max(20, slideTo), ctx.currentTime + dur);
      gain.gain.setValueAtTime(gainValue, ctx.currentTime);
      gain.gain.exponentialRampToValueAtTime(0.0001, ctx.currentTime + dur);
      osc.connect(gain).connect(ctx.destination);
      osc.start();
      osc.stop(ctx.currentTime + dur + 0.02);
    } catch {
      // Sound is garnish: a failed beep must never break the game.
    }
  }

  function noise(dur, gainValue, lowFreq) {
    const ctx = ensureCtx();
    if (!ctx || audio.muted) return;
    try {
      if (ctx.state === 'suspended') void ctx.resume();
      const len = Math.floor(ctx.sampleRate * dur);
      const buffer = ctx.createBuffer(1, len, ctx.sampleRate);
      const data = buffer.getChannelData(0);
      for (let i = 0; i < len; i += 1) data[i] = (Math.random() * 2 - 1) * (1 - i / len);
      const src = ctx.createBufferSource();
      src.buffer = buffer;
      const filter = ctx.createBiquadFilter();
      filter.type = 'lowpass';
      filter.frequency.value = lowFreq;
      const gain = ctx.createGain();
      gain.gain.value = gainValue;
      src.connect(filter).connect(gain).connect(ctx.destination);
      src.start();
    } catch {
      // Sound is garnish.
    }
  }

  audio.play = function play(name) {
    if (audio.muted) return;
    switch (name) {
      case 'shot': tone(880, 0.12, 'square', 0.08, 220); break;
      case 'hit': noise(0.12, 0.12, 900); break;
      case 'explosion': noise(0.5, 0.22, 420); tone(90, 0.4, 'sine', 0.16, 30); break;
      case 'scan': tone(1200, 0.35, 'sine', 0.1, 2400); break;
      case 'pickup': tone(660, 0.12, 'sine', 0.1, 990); tone(990, 0.16, 'sine', 0.08, 1320); break;
      case 'shard': tone(523, 0.25, 'triangle', 0.12, 523); tone(784, 0.3, 'triangle', 0.12, 784); tone(1046, 0.4, 'triangle', 0.1, 1046); break;
      case 'alarm': tone(440, 0.18, 'sawtooth', 0.09, 440); tone(415, 0.18, 'sawtooth', 0.09, 415); break;
      case 'coin': tone(988, 0.09, 'sine', 0.09, 988); tone(1319, 0.14, 'sine', 0.09, 1319); break;
      case 'travel': tone(180, 0.5, 'sine', 0.1, 720); break;
      case 'land': tone(300, 0.2, 'sine', 0.1, 140); break;
      case 'error': tone(160, 0.2, 'square', 0.07, 120); break;
      default: break;
    }
  };

  // A soft looping rumble while the engines burn; call with true/false.
  audio.setThrust = function setThrust(on) {
    const ctx = ensureCtx();
    if (!ctx || audio.muted) {
      if (!on && audio.thrustNodes) { try { audio.thrustNodes.src.stop(); } catch { /* already stopped */ } audio.thrustNodes = null; }
      return;
    }
    if (on && !audio.thrustNodes) {
      try {
        if (ctx.state === 'suspended') void ctx.resume();
        const len = ctx.sampleRate;
        const buffer = ctx.createBuffer(1, len, ctx.sampleRate);
        const data = buffer.getChannelData(0);
        for (let i = 0; i < len; i += 1) data[i] = Math.random() * 2 - 1;
        const src = ctx.createBufferSource();
        src.buffer = buffer;
        src.loop = true;
        const filter = ctx.createBiquadFilter();
        filter.type = 'lowpass';
        filter.frequency.value = 320;
        const gain = ctx.createGain();
        gain.gain.value = 0.045;
        src.connect(filter).connect(gain).connect(ctx.destination);
        src.start();
        audio.thrustNodes = { src, gain };
      } catch {
        audio.thrustNodes = null;
      }
    } else if (!on && audio.thrustNodes) {
      try { audio.thrustNodes.src.stop(); } catch { /* already stopped */ }
      audio.thrustNodes = null;
    }
  };

  return audio;
}
