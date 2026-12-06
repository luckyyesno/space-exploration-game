// audio.js — a pocket synthesiser. Every sound in Starward Survey is brewed
// from oscillators and filtered noise the moment it is needed: a scan's rising
// hum, the chime of a discovery, the soft thud of a bad landing. There are no
// audio files. The context wakes on the player's first key or click, as
// browsers demand, and M mutes the whole bench.

export function createAudio() {
  let context = null;
  let master = null;
  let muted = false;

  function wake() {
    if (context) {
      if (context.state === 'suspended') context.resume();
      return;
    }
    const AudioCtor = window.AudioContext ?? window.webkitAudioContext;
    if (!AudioCtor) return;
    context = new AudioCtor();
    master = context.createGain();
    master.gain.value = 0.35;
    master.connect(context.destination);
  }

  function tone({ freq = 440, end = null, type = 'sine', dur = 0.15, vol = 0.5, delay = 0 }) {
    if (!context || muted) return;
    const start = context.currentTime + delay;
    const osc = context.createOscillator();
    const gain = context.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, start);
    if (end !== null) osc.frequency.exponentialRampToValueAtTime(Math.max(end, 1), start + dur);
    gain.gain.setValueAtTime(0, start);
    gain.gain.linearRampToValueAtTime(vol, start + 0.012);
    gain.gain.exponentialRampToValueAtTime(0.001, start + dur);
    osc.connect(gain).connect(master);
    osc.start(start);
    osc.stop(start + dur + 0.05);
  }

  function noiseBurst({ dur = 0.2, vol = 0.3, delay = 0, low = 400 }) {
    if (!context || muted) return;
    const start = context.currentTime + delay;
    const length = Math.max(1, Math.floor(context.sampleRate * dur));
    const buffer = context.createBuffer(1, length, context.sampleRate);
    const data = buffer.getChannelData(0);
    for (let i = 0; i < length; i++) data[i] = (Math.random() * 2 - 1) * (1 - i / length);
    const source = context.createBufferSource();
    source.buffer = buffer;
    const filter = context.createBiquadFilter();
    filter.type = 'lowpass';
    filter.frequency.value = low;
    const gain = context.createGain();
    gain.gain.value = vol;
    source.connect(filter).connect(gain).connect(master);
    source.start(start);
  }

  return {
    wake,
    toggleMute() {
      muted = !muted;
      return muted;
    },
    get muted() { return muted; },
    click() { tone({ freq: 660, type: 'triangle', dur: 0.07, vol: 0.25 }); },
    scanStart() { tone({ freq: 220, end: 520, type: 'sine', dur: 0.35, vol: 0.22 }); },
    scanTick(step) { tone({ freq: 500 + step * 90, type: 'sine', dur: 0.06, vol: 0.12 }); },
    discovery() {
      tone({ freq: 523, type: 'triangle', dur: 0.16, vol: 0.3 });
      tone({ freq: 784, type: 'triangle', dur: 0.22, vol: 0.3, delay: 0.09 });
      tone({ freq: 1046, type: 'sine', dur: 0.3, vol: 0.22, delay: 0.18 });
    },
    anomaly() {
      tone({ freq: 880, end: 440, type: 'sine', dur: 0.4, vol: 0.25 });
      tone({ freq: 1320, type: 'sine', dur: 0.25, vol: 0.15, delay: 0.12 });
    },
    pickup() { tone({ freq: 740, end: 1180, type: 'square', dur: 0.12, vol: 0.12 }); },
    thud() { noiseBurst({ dur: 0.18, vol: 0.4, low: 300 }); },
    alarm() { tone({ freq: 196, type: 'sawtooth', dur: 0.16, vol: 0.12 }); },
    dock() {
      tone({ freq: 392, type: 'triangle', dur: 0.14, vol: 0.25 });
      tone({ freq: 587, type: 'triangle', dur: 0.2, vol: 0.25, delay: 0.1 });
    },
    fanfare() {
      [523, 659, 784, 1046].forEach((freq, i) =>
        tone({ freq, type: 'triangle', dur: 0.34, vol: 0.28, delay: i * 0.13 }));
    },
  };
}
