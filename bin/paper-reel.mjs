#!/usr/bin/env node
// paper-reel: explainer reels drawn as cut paper, with a free local voice. Windows and macOS, plain Node (bin/reel is the
// older bash version of the same commands; its check and export now run this file).
//   paper-reel doctor                              check every dependency, print the fix for anything missing
//   paper-reel new <piece> [--from starter|khan-skill|mohenjo-daro]   copy the starter (or an example)
//   paper-reel voice <piece> [--voice Miles] [--speed 1.25] [--only id1,id2] [--seed 1] [--engine kokoro]
//                                                  one take per line (Phonon), then word times; voice --setup installs Phonon
//   paper-reel build <piece>                       assemble index.html (style + kit + scenes + voice)
//   paper-reel still <piece> <t1,t2,..> <out.png> [--scale 0.4]   render frames to look at
//   paper-reel check <piece> [video.mp4]           ends in CHECK: PASS or CHECK: FAIL (exit code 0 or 1)
//   paper-reel export <piece> [out.mp4] [--force]  check the piece, render 1080x1920 at -14 LUFS, check the file
import { spawnSync } from 'node:child_process';
import fs from 'node:fs'; import path from 'node:path'; import os from 'node:os'; import { fileURLToPath } from 'node:url'; import { createRequire } from 'node:module';
import { speak, setup, voiceDoctor } from '../tools/narrator.mjs';
const SKILL = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..'), T = path.join(SKILL, 'tools'), HOME = os.homedir(), WIN = process.platform === 'win32';
const [cmd = 'help', ...rest] = process.argv.slice(2), opt = (k, d) => { const i = rest.indexOf('--' + k); return i >= 0 ? rest[i + 1] : d; }, has = (k) => rest.includes('--' + k), pos = rest.filter((x, i) => !x.startsWith('--') && !(i && ['--from', '--voice', '--speed', '--only', '--scale', '--seed', '--engine'].includes(rest[i - 1])));
const exists = (p) => { try { return fs.existsSync(p); } catch { return false; } }, first = (...p) => p.find((q) => q && exists(q)), WC = path.join(HOME, '.cache', 'whisper');
// where things are on this computer: KOKORO_PY, KOKORO_DIR, WHISPER_CLI and WHISPER_MODEL, or the same in local.json next to
// SKILL.md (not in git): { "kokoroPy": "...", "kokoroDir": "...", "whisperCli": "...", "whisperModel": "..." }
const LOCAL = (() => { const f = path.join(SKILL, 'local.json'); if (!exists(f)) return {}; try { return JSON.parse(fs.readFileSync(f, 'utf8')); } catch (e) { console.error(`local.json is not valid JSON, so it is ignored: ${e.message}`); return {}; } })();
const env = { ...process.env, PYTHONUTF8: '1', NODE_PATH: path.join(SKILL, 'node_modules'),
  WHISPER_CLI: process.env.WHISPER_CLI || LOCAL.whisperCli || first(path.join(WC, WIN ? 'whisper-cli.exe' : 'whisper-cli')) || 'whisper-cli', WHISPER_MODEL: process.env.WHISPER_MODEL || LOCAL.whisperModel || path.join(WC, 'ggml-base.en.bin'),
  KOKORO_DIR: process.env.KOKORO_DIR || LOCAL.kokoroDir || first(path.join(HOME, '.cache', 'kokoro'), path.join(HOME, '.cache', 'hyperframes', 'tts')) || path.join(HOME, '.cache', 'kokoro') };
const VENV = path.join(HOME, '.venvs', 'kokoro'), VPY = path.join(VENV, WIN ? 'Scripts' : 'bin', WIN ? 'python.exe' : 'python');
const PY = process.env.KOKORO_PY || LOCAL.kokoroPy || first(VPY) || (WIN ? 'python' : 'python3');
const run = (bin, args, o = {}) => { const r = spawnSync(bin, args, { stdio: 'inherit', env, ...o }); if (r.error) { console.error(`${bin}: ${r.error.message}`); return 1; } return r.status ?? 1; }, node = (s, args) => run(process.execPath, [path.join(T, s), ...args]);
const need = (p, msg) => { if (!p || !exists(p)) { console.error(msg); process.exit(2); } return path.resolve(p); };
switch (cmd) {
  case 'doctor': { let ok = true; const line = (g, what, fix) => { console.log(`  ${g ? 'ok     ' : 'MISSING'} ${what}${g ? '' : '  ->  ' + fix}`); if (!g) ok = false; }, quiet = (bin, args) => spawnSync(bin, args, { stdio: 'ignore', env }).status === 0;
    const mk = (d) => (WIN ? `New-Item -ItemType Directory -Force '${d}' | Out-Null` : `mkdir -p '${d}'`), get = (url, f) => `${WIN ? 'curl.exe' : 'curl'} -L -o '${f}' ${url}`, and = WIN ? '; ' : ' && ';
    const HF = 'https://huggingface.co/ggerganov/whisper.cpp/resolve/main/ggml-base.en.bin', KO = 'https://github.com/thewh1teagle/kokoro-onnx/releases/download/model-files-v1.0', km = path.join(env.KOKORO_DIR, 'models'), kv = path.join(env.KOKORO_DIR, 'voices');
    line(+process.versions.node.split('.')[0] >= 18, `node ${process.versions.node}`, 'install Node 18 or newer');
    line(quiet('ffmpeg', ['-version']), 'ffmpeg', WIN ? 'winget install Gyan.FFmpeg, then open a new terminal' : 'brew install ffmpeg');
    line(exists(path.join(SKILL, 'node_modules', 'playwright')), 'playwright', `cd '${SKILL}'${and}npm install`);
    const chrome = (() => { try { return createRequire(path.join(SKILL, 'package.json'))('playwright').chromium.executablePath(); } catch { return null; } })();
    line(!!chrome && exists(chrome), 'chromium for playwright', `cd '${SKILL}'${and}npx playwright install chromium`);
    line(quiet(env.WHISPER_CLI, ['-h']), `whisper-cli (${env.WHISPER_CLI})`, WIN ? `download whisper-bin-x64.zip from a build on https://github.com/ggml-org/whisper.cpp/releases, unzip it, and put whisper-cli.exe and all its .dll files in ${WC}` : 'brew install whisper-cpp');
    line(exists(env.WHISPER_MODEL), `whisper model (${env.WHISPER_MODEL})`, `${mk(path.dirname(env.WHISPER_MODEL))}${and}${get(HF, env.WHISPER_MODEL)}`);
    if (!voiceDoctor({ cli: fileURLToPath(import.meta.url), kokoroPy: PY, kokoro: [
      [quiet(PY, ['-c', 'import kokoro_onnx, soundfile, espeakng_loader']), `kokoro python (${PY})`, `${WIN ? 'python' : 'python3'} -m venv '${VENV}'${and}${WIN ? '& ' : ''}'${VPY}' -m pip install kokoro-onnx soundfile   (or set KOKORO_PY, or "kokoroPy" in local.json, to a python that has them)`],
      [exists(path.join(env.KOKORO_DIR, 'models', 'kokoro-v1.0.onnx')) && exists(path.join(env.KOKORO_DIR, 'voices', 'voices-v1.0.bin')), `kokoro model files (${env.KOKORO_DIR})`, `${mk(km)}${and}${mk(kv)}${and}${get(`${KO}/kokoro-v1.0.onnx`, path.join(km, 'kokoro-v1.0.onnx'))}${and}${get(`${KO}/voices-v1.0.bin`, path.join(kv, 'voices-v1.0.bin'))}`],
    ] })) ok = false;
    line(fs.readdirSync(path.join(SKILL, 'styles', 'paper-reel', 'fonts')).some((f) => f.endsWith('.ttf')), 'fonts (Poppins, Besley: in the skill)', 'copy them back into styles/paper-reel/fonts/');
    console.log(ok ? 'all good' : 'fix the MISSING lines above'); process.exit(ok ? 0 : 1); }
  case 'new': { const dest = pos[0], from = opt('from', 'starter'), src = [path.join(SKILL, 'templates', from), path.join(SKILL, 'examples', from)].find(exists);
    if (!dest || exists(dest) || !src) { console.error(`usage: paper-reel new <new-piece-dir> [--from starter|${fs.readdirSync(path.join(SKILL, 'examples')).join('|')}]  (the folder must not exist yet)`); process.exit(2); }
    fs.mkdirSync(path.dirname(path.resolve(dest)), { recursive: true }); fs.cpSync(src, dest, { recursive: true, filter: (p) => !/(^|[\\/])(renders|frames[^\\/]*|index\.html|sources\.md)$/.test(p) && !(from !== 'starter' && /(voice\.json|\.wav)$/.test(p)) });
    fs.writeFileSync(path.join(dest, 'sources.md'), `# ${path.basename(path.resolve(dest))}: sources\n\nTODO: list where every fact comes from (2 or more different sites), or keep the first line below and delete the rest, this line too.\n\nNo facts to check: ...\n\nChecked: ${new Date().toLocaleDateString('en-CA')}\n- https://... (what it says)\n- https://... (what it says)\n`);
    console.log(`new piece: ${dest} (from ${from}). Next: edit voice/script.json and src/scenes.js, fill in sources.md, then: paper-reel voice ${dest}`); process.exit(0); }
  case 'voice': { if (has('setup')) process.exit(setup(PY)); const piece = need(pos[0], 'usage: paper-reel voice <piece> [--voice Miles] [--speed 1.25] [--only ids] [--engine kokoro], or paper-reel voice --setup');
    const s = has('say') ? node('voice.mjs', [piece, '--scratch']) : speak({ piece, opt, cli: fileURLToPath(import.meta.url), kokoroPy: PY, kokoroEnv: env, phonon: { voice: 'Miles', speed: 1.25 }, kokoro: { voice: 'am_michael', speed: 1.32 } }) || node('voice.mjs', [piece]); process.exit(s || node('align.mjs', [piece])); }   // --say: the voice of the Mac, to try things out
  case 'build': process.exit(node('build.mjs', [need(pos[0], 'usage: paper-reel build <piece>')]));
  case 'still': { const num = (x) => /^[\d.,]+$/.test(x), p = pos[0], ts = pos.slice(1).filter(num).join(','), out = pos.slice(1).find((x) => !num(x)); /* PowerShell splits 2,6,10 into three words */ if (!p || !ts || !out) { console.error('usage: paper-reel still <piece> <t1,t2,..> <out.png> [--scale 0.4]'); process.exit(2); } const s = node('build.mjs', [p]); if (s) process.exit(s); process.exit(node('still.mjs', [p, ts, out, '--scale', opt('scale', '0.4')])); }
  case 'check': process.exit(node('check.mjs', rest));
  case 'export': { const p = need(pos[0], 'usage: paper-reel export <piece> [out.mp4]'), out = pos[1] ? path.resolve(pos[1]) : path.join(p, 'renders', 'final.mp4'), R = path.join(p, 'renders');
    if (!has('force')) { console.log('the piece:'); if (node('check.mjs', [p, '--no-video', '--every', '6'])) { console.error('not exported: fix the FAIL lines above (or --force to render anyway)'); process.exit(1); } }
    for (const f of ['final.mp4', 'audio.wav']) fs.rmSync(path.join(R, f), { force: true });
    if (node('export.mjs', [p, '--workers', process.env.WORKERS || '3', '--no-captions']) || !exists(path.join(R, 'final.mp4'))) { console.error('the export failed'); process.exit(1); } fs.rmSync(path.join(p, 'frames'), { recursive: true, force: true });
    if (out !== path.join(R, 'final.mp4')) { fs.mkdirSync(path.dirname(out), { recursive: true }); fs.copyFileSync(path.join(R, 'final.mp4'), out); if (exists(path.join(R, 'captions.srt'))) fs.copyFileSync(path.join(R, 'captions.srt'), out.replace(/\.mp4$/i, '.srt')); }
    console.log(`\nthe video: ${out}`); process.exit(node('check.mjs', [p, out, '--every', '12'])); }
  default: console.log(fs.readFileSync(fileURLToPath(import.meta.url), 'utf8').split('\n').slice(1, 11).map((l) => l.replace(/^\/\/ ?/, '')).join('\n'));
}
