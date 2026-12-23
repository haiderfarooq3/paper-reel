#!/usr/bin/env node
// One command that says PASS or FAIL for a piece, and for its finished video when there is one.
//   node tools/check.mjs <piece dir> [video.mp4] [--every 4] [--no-video]
// The piece: it builds; every string on screen is whole, doesn't overlap other text and stays clear of the phone's
//   buttons and caption (the safe zone); a frame drawn twice is the same frame; the fonts loaded; the voice is the
//   script, word for word, and it starts in the first half second; sources.md is there (2 links and the date checked,
//   or the line "No facts to check: ..."); no word about gambling, betting or crypto and no game's name in the script,
//   on a sign or prop, or in the texts next to the video (tools/words.mjs).
// The video (given, or renders/final.mp4): tools/qa.mjs = size, frame rate, codec, length, black and frozen frames,
//   -14 LUFS, true peak, clean start and end, clicks, captions against the script, and a contact sheet next to it.
// It also saves <piece>/renders/look.jpg (24 stills) so a look takes seconds. Exit code 0 = PASS, 1 = FAIL.
import { createRequire } from 'node:module';
import { execSync, spawnSync } from 'node:child_process';
import fs from 'node:fs'; import path from 'node:path'; import { fileURLToPath, pathToFileURL } from 'node:url';
import { textCheck } from './textcheck.mjs';
import { qaVideo, checkSources, findSources, printRows, plain } from './qa.mjs';
import { checkWords, strings, quoted, postTexts } from './words.mjs';
const HERE = path.dirname(fileURLToPath(import.meta.url)), require = createRequire(import.meta.url);
const { chromium } = (() => { try { return require('playwright'); } catch { return require(path.join(execSync('npm root -g').toString().trim(), 'playwright')); } })();

const a = process.argv.slice(2), oi = a.indexOf('--every'), every = oi >= 0 ? Number(a.splice(oi, 2)[1]) : 4, noVideo = a.includes('--no-video') && a.splice(a.indexOf('--no-video'), 1).length > 0;
const [dir, vid] = a; if (!dir) { console.error('usage: node tools/check.mjs <piece dir> [video.mp4] [--every 4] [--no-video]'); process.exit(2); }
const ROOT = path.resolve(dir), read = (f) => { try { return JSON.parse(fs.readFileSync(path.join(ROOT, f), 'utf8')); } catch { return null; } };
const PJ = read('piece.json') ?? {}, script = read('voice/script.json'), voice = read('voice.json'), rows = [], add = (name, ok, detail) => rows.push({ name, ok: !!ok, detail });
let old = null; // text and determinism in the words of the first version: "text: PASS (...)" and "deterministic: true"
const finish = () => { printRows(rows); if (old) console.log(`text: ${old.cut + old.over ? 'FAIL' : 'PASS'} (${old.cut + old.over} cut-off/overlap, ${old.safe} in the safe zone)\ndeterministic: ${old.same}`); const bad = rows.filter((r) => !r.ok); console.log(bad.length ? `CHECK: FAIL (${bad.map((r) => r.name).join(', ')})` : 'CHECK: PASS'); process.exit(bad.length ? 1 : 0); };

// ---- the voice is the script
if (script) {
  if (!voice) add('voice', false, 'no voice.json: run paper-reel voice first');
  else {
    const stale = script.lines.filter((l) => plain(l.text) !== plain(voice.lines.find((v) => v.id === l.id)?.text ?? '')).map((l) => l.id), order = voice.lines.map((l) => l.id).join() === script.lines.map((l) => l.id).join();
    add('voice', !stale.length && order, stale.length ? `the script changed after the voice was made (line ${stale.join(', ')}): run paper-reel voice again` : order ? `${voice.lines.length} lines, the script word for word${voice.heard ? `, ${Math.round(voice.heard.share * 100)}% of the words heard clearly by whisper` : ''}` : 'the lines are in another order than the script');
    if (voice.heard && voice.heard.share < 0.55) add('clear voice', false, `whisper only understood ${Math.round(voice.heard.share * 100)}% of the words: listen to it and change the hard words ("say" in script.json gives another spelling for the voice only)`);
    const t0 = voice.lines[0]?.words?.[0]?.t0 ?? voice.lines[0]?.t0 ?? 9; add('hook', t0 <= 0.6, t0 <= 0.6 ? `the first word is spoken and on screen at ${t0.toFixed(2)} s` : `the first word comes at ${t0.toFixed(2)} s: set "lead" to 0.15 in script.json`);
    const last = voice.lines.at(-1), tail = voice.duration - last.t1; add('ending', tail <= 1.2, tail <= 1.2 ? `ends ${tail.toFixed(2)} s after the last word` : `${tail.toFixed(2)} s of nothing after the last word: set "tail" to 0.45`);
  }
}
// ---- sources
add('sources', ...Object.values(checkSources(findSources(vid && path.dirname(path.resolve(vid)), ROOT), { facts: PJ.facts })));
// ---- words: gambling, betting and crypto never, names of games only with "allow" in piece.json
const scenes = (() => { try { return fs.readFileSync(path.join(ROOT, 'src', 'scenes.js'), 'utf8'); } catch { return ''; } })();
add('words', ...Object.values(checkWords([...(script?.lines ?? []).map((l) => [`line ${l.id}`, l.text]), ...strings(PJ).map(([k, t]) => [`piece.json (${k})`, t]), ['src/scenes.js (a sign or a prop)', quoted(scenes)]], PJ.allow)));
// ---- the page: build, text, safe zone, same frame twice
const b = spawnSync(process.execPath, [path.join(HERE, 'build.mjs'), ROOT], { encoding: 'utf8' });
if (b.status !== 0) { add('build', false, (b.stderr || b.stdout).trim().split('\n').pop()); finish(); }
const browser = await chromium.launch(), page = await browser.newPage({ viewport: { width: 1080, height: 1920 } }); let err = null; page.on('pageerror', (e) => { err ??= e.message; });
try {
  await page.goto(pathToFileURL(path.join(ROOT, 'index.html')).href + '?export=1'); await page.waitForFunction(() => window.TIMELINE && window.renderFrame, null, { timeout: 60000 });
  const info = await page.evaluate(() => ({ fonts: window.FONTS_OK, safe: window.TIMELINE.height > window.TIMELINE.width ? window.TIMELINE.safe || { top: 240, bottom: 420, right: 140 } : null, frames: window.TIMELINE.frames, fps: window.TIMELINE.fps, w: window.TIMELINE.width, h: window.TIMELINE.height }));
  add('fonts', info.fonts !== false, info.fonts === undefined ? 'system fonts' : info.fonts ? 'loaded' : 'a font did not load');
  const r = await textCheck(page, { every, safe: info.safe }), ign = PJ.review?.textIgnore ?? [], allowed = (i) => ign.find(([x, y]) => i.t0 >= x - 1e-6 && i.t1 <= y + 1e-6), rest = r.issues.filter((i) => !allowed(i)), at = (i) => `${i.text} at ${i.t0.toFixed(1)} s`;
  const cut = rest.filter((i) => i.kind === 'cut off by the frame edge'), over = rest.filter((i) => i.kind === 'overlaps other text'), safe = rest.filter((i) => i.kind.startsWith('under the phone UI'));
  add('text whole', !cut.length, cut.length ? `cut off by the edge: ${cut.slice(0, 4).map(at).join('; ')}` : `every string checked on ${r.frames} frames`);
  add('text overlap', !over.length, over.length ? over.slice(0, 4).map(at).join('; ') : 'no text on top of other text');
  add('safe zone', !safe.length, safe.length ? `under the phone's buttons or caption: ${safe.slice(0, 4).map(at).join('; ')} (keep words above y ${info.h - info.safe.bottom} and left of x ${info.w - info.safe.right})` : info.safe ? `all words above y ${info.h - info.safe.bottom} and left of x ${info.w - info.safe.right}` : 'not a vertical video');
  const look = await page.evaluate(({ n, k }) => {
    const T = window.TIMELINE, c = document.createElement('canvas'), cols = 8, rows = Math.ceil(k / cols), w = Math.round(T.width * 0.25), h = Math.round(T.height * 0.25), fs = Array.from({ length: k }, (_, i) => Math.round((i * (n - 1)) / (k - 1))); c.width = cols * w; c.height = rows * h; const g = c.getContext('2d'), cv = document.createElement('canvas'); cv.width = T.width; cv.height = T.height;
    fs.forEach((f, i) => { window.renderFrame(f / T.fps, cv); g.drawImage(cv, (i % cols) * w, Math.floor(i / cols) * h, w, h); });
    const hash = (f) => { window.renderFrame(f / T.fps, cv); const d = cv.getContext('2d').getImageData(0, 0, T.width, T.height).data; let q = 0; for (let i = 0; i < d.length; i += 97) q = (q * 31 + d[i]) >>> 0; return q; };
    const pick = [0, 0.17, 0.33, 0.5, 0.66, 0.83].map((x) => Math.round(x * (n - 1))), one = pick.map(hash), two = [...pick].reverse().map(hash).reverse(); return { jpg: c.toDataURL('image/jpeg', 0.85), bad: pick.filter((_, i) => one[i] !== two[i]).map((f) => +(f / T.fps).toFixed(1)) };
  }, { n: info.frames, k: 24 });
  old = { cut: cut.length, over: over.length, safe: safe.length, same: !look.bad.length };
  add('same frame twice', !look.bad.length, look.bad.length ? `frames at ${look.bad.join(', ')} s change when drawn again: use RNG(...), never Math.random() or the clock` : 'drawn twice, identical');
  fs.mkdirSync(path.join(ROOT, 'renders'), { recursive: true }); fs.writeFileSync(path.join(ROOT, 'renders', 'look.jpg'), Buffer.from(look.jpg.split(',')[1], 'base64'));
  if (err) add('page errors', false, err);
} catch (e) { add('page', false, (err ?? e.message).split('\n')[0]); }
await browser.close();
// ---- the finished file
const file = noVideo ? null : vid ? path.resolve(vid) : [path.join(ROOT, 'renders', 'final.mp4')].find((f) => fs.existsSync(f));
if (file) {
  const srt = [file.replace(/\.mp4$/i, '.srt'), path.join(ROOT, 'renders', 'captions.srt')].find((f) => fs.existsSync(f));
  const v = qaVideo(file, { fps: 30, minDur: 10, maxDur: 90, freeze: 1.5, script: script?.lines.map((l) => l.text), srt, sheet: file.replace(/\.mp4$/i, '-sheet.jpg'), ...(PJ.review?.freezeOk ? { freezeOk: PJ.review.freezeOk } : {}) });
  rows.push(...v.rows); console.log(`video: ${path.relative(process.cwd(), file)}`);
  const posts = postTexts(path.dirname(file)); if (posts.length) add('post texts', ...Object.values(checkWords(posts, PJ.allow)));
}
console.log(`stills: ${path.relative(process.cwd(), path.join(ROOT, 'renders', 'look.jpg'))}`);
finish();
