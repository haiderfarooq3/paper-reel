// Word times for voice.json from whisper.cpp (free, local), one voice line at a time.
// Aligning each line on its own keeps the times monotonic (a whole-track pass can squash the last words together).
// usage: node tools/align.mjs <piece>     env: WHISPER_MODEL (ggml-base.en.bin), WHISPER_CLI (whisper-cli)
import { spawnSync } from 'node:child_process';
import fs from 'node:fs'; import path from 'node:path'; import os from 'node:os';

const ROOT = path.resolve(process.argv[2]), VJ = path.join(ROOT, 'voice.json'), V = JSON.parse(fs.readFileSync(VJ, 'utf8'));
const HOME = os.homedir();
const MODEL = process.env.WHISPER_MODEL || path.join(HOME, '.cache', 'whisper', 'ggml-base.en.bin');
const CLI = process.env.WHISPER_CLI || 'whisper-cli';
const TMP = fs.mkdtempSync(path.join(os.tmpdir(), 'paper-reel-align-'));
// a voice sped up with its pitch is hard to recognise, so whisper listens to it at its natural pitch (times scale back)
const SJ = path.join(ROOT, 'voice', 'script.json'), S = fs.existsSync(SJ) ? JSON.parse(fs.readFileSync(SJ, 'utf8')) : { lines: [] }, PITCH = Number(S.pitch) > 0.5 ? Number(S.pitch) : 1, SAY = new Map(S.lines.filter((l) => l.say).map((l) => [l.id, l.say]));
const VOICE = path.join(ROOT, 'voice', 'voice.wav');
const norm = (w) => w.toLowerCase().replace(/[^a-z0-9]/g, '');
const numWords = { '0': 'zero', '1': 'one', '2': 'two', '3': 'three', '4': 'four', '5': 'five', '6': 'six', '7': 'seven', '8': 'eight', '9': 'nine', '10': 'ten', '12': 'twelve', '20': 'twenty', '50': 'fifty' };
const same = (a, b) => a === b || numWords[a] === b || numWords[b] === a || (a.length > 3 && b.length > 3 && (a.startsWith(b) || b.startsWith(a)));
let matched = 0, total = 0; const heardAll = [];
for (const L of V.lines) {
  const W = L.words; total += W.length;
  const start = Math.max(0, L.t0 - 0.08), dur = L.t1 - L.t0 + 0.45, seg = path.join(TMP, `${L.id}.wav`), base = seg.replace(/\.wav$/, '');
  spawnSync('ffmpeg', ['-v', 'error', '-y', '-ss', String(start), '-t', String(dur), '-i', VOICE, '-af', `asetrate=${(48000 / PITCH).toFixed(0)},aresample=16000,apad=pad_dur=0.5`, '-ar', '16000', '-ac', '1', seg]);
  const r = spawnSync(CLI, ['-m', MODEL, '-f', seg, '-ml', '1', '-sow', '-oj', '-of', base, '-np'], { maxBuffer: 1 << 26 });
  if (r.error || !fs.existsSync(base + '.json')) { console.error(`whisper failed on line ${L.id}: ${r.error ? r.error.message : r.stderr}`); process.exit(1); }
  const J = JSON.parse(fs.readFileSync(base + '.json', 'utf8'));
  const H = J.transcription.map((s) => ({ w: s.text.trim(), t0: start + s.offsets.from / 1000 / PITCH, t1: start + s.offsets.to / 1000 / PITCH })).filter((h) => h.w && h.t0 <= L.t1 + 0.3);
  heardAll.push(H.map((h) => h.w).join(' '));
  const a = W.map((w) => norm(w.w)), b = H.map((h) => norm(h.w)), n = a.length, m = b.length, sw = (SAY.get(L.id) ?? '').split(/\s+/).filter((w) => norm(w)).map(norm), alt = sw.length === n ? sw : null, hit = (i, j) => same(a[i], b[j]) || (alt && same(alt[i], b[j]));
  const D = Array.from({ length: n + 1 }, (_, i) => Array.from({ length: m + 1 }, (_, j) => (i === 0 ? j : j === 0 ? i : 0)));
  for (let i = 1; i <= n; i++) for (let j = 1; j <= m; j++) D[i][j] = Math.min(D[i - 1][j] + 1, D[i][j - 1] + 1, D[i - 1][j - 1] + (hit(i - 1, j - 1) ? 0 : 1));
  W.forEach((w) => (w.est = true));
  for (let i = n, j = m; i > 0 && j > 0;) {
    if (D[i][j] === D[i - 1][j - 1] + (hit(i - 1, j - 1) ? 0 : 1)) { if (hit(i - 1, j - 1)) { Object.assign(W[i - 1], { t0: +H[j - 1].t0.toFixed(3), t1: +H[j - 1].t1.toFixed(3) }); delete W[i - 1].est; matched++; } i--; j--; }
    else if (D[i][j] === D[i - 1][j] + 1) i--; else j--;
  }
  // fill unheard words between their heard neighbours, by length
  for (let i = 0; i < W.length; i++) if (W[i].est) {
    let j = i; while (j < W.length && W[j].est) j++;
    const s = i > 0 ? W[i - 1].t1 : L.t0, e = j < W.length ? W[j].t0 : L.t1, ks = W.slice(i, j).map((w) => Math.max(2, w.w.length)), sum = ks.reduce((x, y) => x + y, 0);
    let acc = 0; for (let q = i; q < j; q++) { const a0 = s + ((e - s) * acc) / sum; acc += ks[q - i]; Object.assign(W[q], { t0: +a0.toFixed(3), t1: +(s + ((e - s) * acc) / sum).toFixed(3) }); }
    i = j - 1;
  }
  // monotonic, inside the line
  for (let i = 0; i < W.length; i++) { const prev = i ? W[i - 1].t0 + 0.04 : L.t0 - 0.1; if (W[i].t0 < prev) W[i].t0 = +prev.toFixed(3); if (W[i].t1 < W[i].t0 + 0.05) W[i].t1 = +(W[i].t0 + 0.05).toFixed(3); }
}
V.heard = { words: matched, of: total, share: +(matched / Math.max(1, total)).toFixed(3) }; fs.writeFileSync(VJ, JSON.stringify(V, null, 1)); fs.rmSync(TMP, { recursive: true, force: true });
console.log(`align: ${matched}/${total} words heard by whisper.cpp (${Math.round((100 * matched) / Math.max(1, total))}%); heard: "${heardAll.join(' ')}"`);
