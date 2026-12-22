"use strict";
// Original sixteenth-note sequencer. Schedule with the audio clock to
// keep chords and drums together even on a slow display.
let sound = true,
  audio,
  mainBus,
  noise,
  delay,
  beat = 0,
  nextBeat = 0,
  theme = -1,
  shotTime = 0;
function initAudio() {
  try {
    if (!audio) {
      audio = new AudioContext();
      mainBus = audio.createDynamicsCompressor();
      mainBus.threshold.value = -17;
      mainBus.ratio.value = 6;
      mainBus.connect(audio.destination);
      noise = audio.createBuffer(1, audio.sampleRate, audio.sampleRate);
      let a = noise.getChannelData(0);
      for (let i = 0; i < a.length; i++) a[i] = Math.random() * 2 - 1;
      delay = audio.createDelay();
      delay.delayTime.value = 0.238;
      let ret = audio.createGain();
      ret.gain.value = 0.16;
      delay.connect(ret);
      ret.connect(mainBus);
    }
    if (audio.state === "suspended") audio.resume();
  } catch {
    sound = false;
  }
}
function tone(hz, len, vol, type = "sine", end = hz, when = 0, echo = false) {
  if (!sound || !audio || audio.state !== "running") return;
  const t = Math.max(audio.currentTime, when),
    v = audio.createGain(),
    o = audio.createOscillator();
  o.type = type;
  o.frequency.value = hz;
  o.frequency.exponentialRampToValueAtTime(end, t + len);
  v.gain.setValueAtTime(0.00001, t);
  v.gain.linearRampToValueAtTime(vol, t + Math.min(0.007, len * 0.17));
  v.gain.exponentialRampToValueAtTime(0.00005, t + len);
  o.connect(v);
  v.connect(mainBus);
  if (echo) v.connect(delay);
  o.start(t);
  o.stop(t + len + 0.01);
}
function hiss(t, d, f, vol, hp = false) {
  let o = audio.createBufferSource(),
    fx = audio.createBiquadFilter(),
    v = audio.createGain();
  o.buffer = noise;
  fx.type = hp ? "highpass" : "lowpass";
  fx.frequency.setValueAtTime(f, t);
  fx.frequency.exponentialRampToValueAtTime(hp ? f * 0.65 : 130, t + d);
  o.connect(fx);
  fx.connect(v);
  v.connect(mainBus);
  v.gain.setValueAtTime(vol, t);
  v.gain.exponentialRampToValueAtTime(0.0001, t + d);
  o.start(t);
  o.stop(t + d);
}
const motifs = [
  [12, 7, 10, 12, 15, 14, 12, 7, 8, 12, 15, 19, 17, 15, 14, 10],
  [0, 3, 5, 7, 0, 5, 7, 10, 12, 10, 7, 5, 7, 5, 3, 2],
  [12, 19, 17, 14, 15, 12, 10, 7, 8, 5, 7, 10, 14, 15, 17, 19],
  [19, 15, 14, 12, 10, 7, 8, 10, 14, 10, 12, 15, 19, 17, 15, 14],
  [3, 5, 6, 7, 10, 12, 7, 10, 15, 12, 10, 6, 7, 10, 12, 13],
  [12, 14, 15, 19, 22, 19, 17, 15, 10, 7, 5, 7, 12, 10, 7, 5],
  [0, 7, 12, 7, 3, 10, 15, 10, 5, 12, 17, 12, 14, 17, 19, 14],
  [12, 14, 15, 19, 20, 19, 15, 14, 7, 8, 12, 14, 15, 14, 8, 7],
  [12, 7, 5, 3, 7, 10, 12, 15, 14, 12, 10, 5, 10, 14, 17, 19],
  [12, 14, 15, 12, 19, 17, 15, 14, 10, 7, 8, 10, 12, 15, 19, 24],
  [0, 1, 7, 8, 7, 3, 1, 0, 12, 13, 19, 15, 13, 12, 10, 7],
];
function music(g, t, n, step) {
  const part = n % 16,
    bar = floor(n / 16) % 8,
    boss = g.boss ? 1 : 0,
    phase = g.enemies.find((e) => e.k === 4)?.phase || 1;
  const key = [45, 40, 42, 43, 38, 47, 40, 45, 43, 42][g.map],
    freq = (i) => 440 * 2 ** ((key + i - 69) / 12);
  let chord = (boss ? [0, 0, 1, -2, 0, -4, 1, -5] : [0, -4, -2, -5, 0, -4, 3, -2])[bar];
  if (part % 4 === 0 || (boss && part === 14)) tone(166, 0.22, 0.18, "sine", 39, t);
  if (part % 8 === 4) {
    hiss(t, 0.21, 5400, 0.087);
    tone(213, 0.135, 0.055, "triangle", 89, t);
  }
  if (part % 2 === 0 || phase === 3) hiss(t, part % 4 === 2 ? 0.099 : 0.037, 8600, 0.037, true);
  if (part % 2 === 0 || part === 7 || part === 13) {
    let f = freq(chord + (part % 8 === 6 ? 0 : -12));
    tone(f, 0.21, 0.12, "triangle", f, t);
    tone(f * 2, 0.135, 0.02, "sawtooth", f * 2, t);
  }
  const triad = [0, chord === 0 || chord === -5 ? 3 : 4, 7, 12];
  if (part % 8 === 0)
    for (let note of triad) {
      let hz = freq(chord + note + 12);
      tone(hz, step * 11, 0.018, "triangle", hz, t);
    }
  const arp = freq(chord + triad[(n + bar) % 4] + 24);
  if (part % 2 || boss) tone(arp, 0.097, 0.011, "square", arp, t);
  const melody = motifs[boss ? 10 : g.map],
    index = (floor(n / 2) + (bar >= 4 ? 3 : 0)) % 16;
  if ([0, 3, 6, 8, 10, 12, 15].includes(part)) {
    let f = freq(melody[index] + 12 + (bar === 7 ? 12 : 0));
    tone(f, step * (part % 4 ? 2.5 : 4.3), 0.034, boss ? "sawtooth" : "square", f, t, true);
    tone(f * 1.006, step * 3.2, 0.032, "triangle", f, t);
    if (phase > 1) tone(f * 0.5, step * 3, 0.034, "sawtooth", f * 0.5, t);
  }
}
function soundtrack(g, p) {
  if (!p || !audio || !sound || audio.state !== "running") return;
  const now = audio.currentTime,
    track = g.map + (g.boss ? 10 : 0);
  if (track !== theme || nextBeat < now - 0.15) {
    beat = 0;
    nextBeat = now;
    theme = track;
  }
  let step = 15 / ([134, 143, 150, 126, 158, 140, 153, 136, 149, 157][g.map] + (g.boss ? 12 : 0));
  if (!g.win)
    while (nextBeat < now + 0.09) {
      music(g, nextBeat, beat++, step);
      nextBeat += step;
    }
  if (p.hp && now >= shotTime && !g.win) {
    shotTime = now + 0.104;
    let f = [350, 860, 240, 700, 1100, 160, 950, 523, 710, 360, 204, 170, 110, 880, 1020, 720][
      p.l[0]
    ];
    tone(f, 0.09, 0.021, "triangle", f * 0.28);
    hiss(now, 0.05, 2100, 0.013);
  }
  for (let f of g.fx)
    if (!heard.has(f.i)) {
      heard.add(f.i);
      if (f.k === "pop") {
        hiss(now, 0.24, 1800, 0.12);
        tone(106, 0.35, 0.092, "sine", 24);
      }
      if (f.k === "take")
        for (let j = 0; j < 3; j++)
          tone(523 * 2 ** (j / 3), 0.125, 0.044, "triangle", 523 * 2 ** (j / 3), now + j * 0.05);
      if (f.k === "ring" && f.r > 600) {
        tone(76, 1.02, 0.17, "sawtooth", 470);
        hiss(now, 0.79, 8700, 0.19);
      }
    }
}
// Short signals: a choice of module, a fork in the route, a discovery.
function chime(kind = 2) {
  if (!audio) return;
  const notes = [[12, 19], [7, 10], [12, 16, 19, 24]][kind];
  notes.forEach((j, i) => {
    const f = 261.6 * 2 ** (j / 12);
    tone(f, 0.34, 0.05, "triangle", f, audio.currentTime + 0.075 * i, true);
  });
}
function cadence(win) {
  if (!audio) return;
  (win ? [0, 4, 7, 12, 16, 19] : [7, 3, 0, -5, -12]).forEach((j, i) => {
    let f = 261.6 * 2 ** (j / 12);
    tone(f, 0.58, 0.054, "triangle", f, audio.currentTime + 0.11 * i, true);
  });
}
