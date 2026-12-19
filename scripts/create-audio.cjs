// Deterministic, locally synthesized instrumental music and firecracker Foley.
const fs = require('node:fs');
const path = require('node:path');
const rate = 22050;
const folder = path.resolve(__dirname, '../audio');
fs.mkdirSync(folder, { recursive: true });
function wav(name, samples) {
  let peak = 0;
  for (const value of samples) peak = Math.max(peak, Math.abs(value));
  const gain = peak ? 0.82 / peak : 0;
  const out = Buffer.alloc(44 + samples.length * 2);
  out.write('RIFF');
  out.writeUInt32LE(out.length - 8, 4);
  out.write('WAVE', 8);
  out.write('fmt ', 12);
  out.writeUInt32LE(16, 16);
  out.writeUInt16LE(1, 20);
  out.writeUInt16LE(1, 22);
  out.writeUInt32LE(rate, 24);
  out.writeUInt32LE(rate * 2, 28);
  out.writeUInt16LE(2, 32);
  out.writeUInt16LE(16, 34);
  out.write('data', 36);
  out.writeUInt32LE(samples.length * 2, 40);
  for (let i = 0; i < samples.length; i++)
    out.writeInt16LE(Math.round(Math.max(-1, Math.min(1, samples[i] * gain)) * 32767), 44 + i * 2);
  fs.writeFileSync(path.join(folder, name), out);
  console.log(name, (samples.length / rate).toFixed(2) + ' seconds', out.length + ' bytes');
}
const music = new Float32Array(rate * 24);
const hz = (midi) => 440 * 2 ** ((midi - 69) / 12);
function note(midi, start, length, volume, bell = true) {
  for (let i = 0; i < length * rate; i++) {
    const j = Math.round(start * rate) + i;
    if (j >= music.length) break;
    const t = i / rate;
    const envelope =
      Math.min(1, t / 0.012) * Math.exp(-t * (bell ? 2.4 : 1.8)) * Math.min(1, (length - t) / 0.12);
    const f = hz(midi);
    music[j] +=
      volume *
      envelope *
      (Math.sin(2 * Math.PI * f * t) +
        0.26 * Math.sin(2 * Math.PI * f * 2 * t) * Math.exp(-t * 2) +
        0.12 * Math.sin(2 * Math.PI * f * 3 * t) * Math.exp(-t * 4));
  }
}
// Familiar birthday melody, performed by soft bells over a waltz accompaniment.
const melody = [
  [67, 0.75],
  [67, 0.25],
  [69, 1],
  [67, 1],
  [72, 1],
  [71, 2],
  [67, 0.75],
  [67, 0.25],
  [69, 1],
  [67, 1],
  [74, 1],
  [72, 2],
  [67, 0.75],
  [67, 0.25],
  [79, 1],
  [76, 1],
  [72, 1],
  [71, 1],
  [69, 2],
  [77, 0.75],
  [77, 0.25],
  [76, 1],
  [72, 1],
  [74, 1],
  [72, 3],
];
let beat = 0;
const tempo = 0.58;
for (const [pitch, length] of melody) {
  note(pitch, 0.3 + beat * tempo, length * tempo + 0.22, 0.31);
  beat += length;
}
const chords = [
  [48, 52, 55],
  [43, 47, 50],
  [48, 52, 55],
  [48, 52, 55],
  [53, 57, 60],
  [48, 52, 55],
  [43, 47, 50],
  [48, 52, 55],
  [48, 52, 55],
  [43, 47, 50],
  [48, 52, 55],
];
for (let bar = 0; bar < 11; bar++) {
  const chord = chords[bar];
  note(chord[0], 0.3 + bar * 3 * tempo, tempo * 2, 0.13, false);
  for (let b = 1; b < 3; b++)
    for (const pitch of chord)
      note(pitch + 12, 0.3 + (bar * 3 + b) * tempo, tempo * 0.85, 0.035, false);
}
// A quiet echo gives the bells space without needing a live reverberation effect.
for (let i = music.length - 1; i >= rate * 0.19; i--)
  music[i] += music[i - Math.round(rate * 0.19)] * 0.15;
wav('birthday-theme.wav', music);
const fireworks = new Float32Array(rate * 10);
let seed = 271828;
function noise() {
  seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0;
  return seed / 2147483648 - 1;
}
function mix(start, duration, sample) {
  const offset = Math.round(start * rate);
  const length = Math.min(Math.floor(duration * rate), fireworks.length - offset);
  for (let i = 0; i < length; i++) fireworks[offset + i] += sample(i / rate);
}
for (const [launch, flight, shape] of require('../assets/js/firework-score.js')) {
  const pitch = 1250 + noise() * 480;
  let phase = 0,
    air = 0;
  mix(launch, flight, (t) => {
    const u = t / flight;
    phase += (2 * Math.PI * pitch * (1.35 - 0.55 * u)) / rate;
    return Math.sin(Math.PI * u) * (0.07 * noise() + 0.019 * Math.sin(phase));
  });
  const impact = launch + flight + 0.045;
  const weight = shape === 'willow' ? 1.3 : 0.85;
  mix(impact, 1.15, (t) => {
    const n = noise();
    air += 0.046 * (n - air);
    return (
      Math.min(1, t * 2200) *
      (n * Math.exp(-t * 92) +
        weight *
          (air * 2.7 + 0.24 * Math.sin(2 * Math.PI * (49 * t + 4 * (1 - Math.exp(-14 * t))))) *
          Math.exp(-5.8 * t))
    );
  });
  const pops = shape === 'gold' ? 32 : shape === 'willow' ? 14 : 6;
  for (let i = 0; i < pops; i++) {
    const delay = 0.09 + (1 + noise()) * 0.36;
    const level = (0.17 + noise() * 0.09) * Math.exp(-delay);
    mix(impact + delay, 0.05, (t) => noise() * level * Math.exp(-155 * t));
  }
}
// Quiet, softened reflections behind the direct reports.
for (const delay of [0.127, 0.279]) {
  let reflected = 0;
  const lag = Math.round(rate * delay);
  for (let i = lag; i < fireworks.length; i++) {
    reflected += 0.14 * (fireworks[i - lag] - reflected);
    fireworks[i] += reflected * 0.19;
  }
}
for (let i = fireworks.length - rate * 0.25; i < fireworks.length; i++)
  fireworks[i] *= (fireworks.length - i) / (rate * 0.25);
wav('firecrackers.wav', fireworks);
