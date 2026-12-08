// Sons d'interface synthétisés avec Web Audio : aucun fichier à charger.
const muteKey = 'trndysaas.sound.muted';
let context;
let master;
let muted = (() => { try { return localStorage.getItem(muteKey) === '1'; } catch { return false; } })();

export const isMuted = () => muted;
export function setMuted(value) {
  muted = value;
  try { localStorage.setItem(muteKey, value ? '1' : '0'); } catch {}
}

function audio() {
  if (muted) return null;
  const Context = window.AudioContext || window.webkitAudioContext;
  if (!Context) return null;
  if (!context) {
    context = new Context();
    master = context.createGain();
    master.gain.value = .55;
    const compressor = context.createDynamicsCompressor();
    master.connect(compressor).connect(context.destination);
  }
  if (context.state === 'suspended') void context.resume();
  return context;
}

// Les navigateurs n'autorisent le son qu'après un geste de l'utilisateur.
export function unlockAudio() { audio(); }

function tone({freq, to = freq, start = 0, duration = .12, type = 'sine', volume = .3, attack = .004}) {
  const ctx = audio();
  if (!ctx) return;
  const t = ctx.currentTime + start;
  const osc = ctx.createOscillator();
  const gain = ctx.createGain();
  osc.type = type;
  osc.frequency.setValueAtTime(freq, t);
  osc.frequency.exponentialRampToValueAtTime(to, t + duration);
  gain.gain.setValueAtTime(0, t);
  gain.gain.linearRampToValueAtTime(volume, t + attack);
  gain.gain.exponentialRampToValueAtTime(.0001, t + duration);
  osc.connect(gain).connect(master);
  osc.start(t);
  osc.stop(t + duration + .02);
}

function noise({start = 0, duration = .05, volume = .12, filter = 3200}) {
  const ctx = audio();
  if (!ctx) return;
  const t = ctx.currentTime + start;
  const buffer = ctx.createBuffer(1, Math.ceil(ctx.sampleRate * duration), ctx.sampleRate);
  const data = buffer.getChannelData(0);
  for (let i = 0; i < data.length; i++) data[i] = (Math.random() * 2 - 1) * (1 - i / data.length) ** 3;
  const source = ctx.createBufferSource();
  const band = ctx.createBiquadFilter();
  const gain = ctx.createGain();
  source.buffer = buffer;
  band.type = 'bandpass';
  band.frequency.value = filter;
  gain.gain.value = volume;
  source.connect(band).connect(gain).connect(master);
  source.start(t);
}

// Gamme pentatonique : chaque question monte d'une note, la progression s'entend.
const scale = [523.25, 587.33, 659.25, 783.99, 880, 1046.5, 1174.66, 1318.51, 1567.98, 1760, 2093];
export const sounds = {
  pick(level = 0) {
    const note = scale[Math.max(0, Math.min(scale.length - 1, level))];
    noise({duration:.03, volume:.16, filter:4200});
    tone({freq:note * 1.5, to:note, duration:.09, type:'triangle', volume:.22});
    tone({freq:note * 2, start:.05, duration:.22, volume:.12});
  },
  hover() { tone({freq:1900, to:1700, duration:.03, type:'sine', volume:.025}); },
  next() {
    noise({duration:.14, volume:.05, filter:1400});
    tone({freq:320, to:640, duration:.16, type:'sine', volume:.08});
  },
  back() { tone({freq:640, to:320, duration:.14, type:'sine', volume:.07}); },
  type() { noise({duration:.018, volume:.07, filter:5200}); },
  tick(step = 0) { tone({freq:880 + step * 110, duration:.05, type:'square', volume:.025}); },
  build(step = 0) {
    noise({duration:.05, volume:.08, filter:2400});
    tone({freq:scale[step % scale.length], to:scale[step % scale.length] * 1.01, duration:.18, type:'triangle', volume:.1});
  },
  success() {
    [0, 4, 7, 12].forEach((semitone, i) => tone({freq:523.25 * 2 ** (semitone / 12), start:i * .075, duration:.5, type:'triangle', volume:.13}));
    tone({freq:2093, start:.32, duration:.7, volume:.05});
  },
  sparkle() {
    [2637, 3136, 3520, 4186].forEach((freq, i) => tone({freq, start:i * .05, duration:.25, volume:.04}));
  },
};
