// Checks one finished video file and says PASS or FAIL. Used by this skill's check and export; works on any mp4 too:
//   node tools/qa.mjs <video.mp4> [--piece <dir>] [--sources <file>] [--fps 30] [--min 15] [--max 60] [--freeze 1.2]
//                     [--no-voice] [--no-sources] [--sheet <out.jpg>]
// It looks at the real file: size, frame rate, length, black frames, frozen frames, loudness and true peak, silence at the
// start, cut-off sound at the end, captions against the script, the sources file, and it saves a contact sheet of stills.
import { spawnSync } from 'node:child_process';
import fs from 'node:fs'; import path from 'node:path'; import { fileURLToPath, pathToFileURL } from 'node:url';
const FF = process.env.FFMPEG || 'ffmpeg', FP = process.env.FFPROBE || 'ffprobe', HERE = path.dirname(fileURLToPath(import.meta.url));
const read = (f) => { try { return fs.readFileSync(f, 'utf8'); } catch { return null; } };
// words as a viewer reads them: straight quotes, no markup, single spaces
export const plain = (s) => String(s).replace(/<[^>]+>/g, '').replace(/[\u2018\u2019]/g, "'").replace(/[\u201c\u201d]/g, '"').replace(/\s+/g, ' ').trim();
export function parseSrt(txt) { return String(txt).replace(/\r/g, '').split(/\n\n+/).map((b) => { const L = b.trim().split('\n'), i = L.findIndex((l) => l.includes('-->')); if (i < 0) return null; const s = (v) => { const m = /(\d+):(\d+):(\d+)[,.](\d+)/.exec(v); return m ? +m[1] * 3600 + +m[2] * 60 + +m[3] + +m[4] / 1000 : NaN; }, [a, c] = L[i].split('-->'); return { t0: s(a), t1: s(c), text: plain(L.slice(i + 1).join(' ')) }; }).filter(Boolean); }

// sources.md: a fact piece needs at least 2 sources (links or named publications) and the date they were checked.
// A made-up story says so in one line: "No facts to check: a made-up story ..." (or piece.json "facts": false).
export function checkSources(file, o = {}) {
  if (o.facts === false) return { ok: true, detail: o.noFacts ?? 'no facts to check' };
  const txt = file ? read(file) : null; if (txt == null) return { ok: false, detail: `no sources file${file ? ` at ${file}` : ''} (write sources.md next to the export: 2 or more sources and the date you checked them, or "No facts to check: a made-up story")` };
  if (/\bTODO\b/.test(txt)) return { ok: false, detail: `${path.basename(file)} still has a TODO in it: fill it in` };
  if (o.facts === false || (o.facts !== true && /no (real )?facts? to check/i.test(txt))) return { ok: true, detail: 'a made-up story, no facts to check' };
  // links count with or without https:// (whc.unesco.org/en/list/138), so do arXiv numbers and DOIs; our own pages don't
  const urls = new Set([...(txt.match(/(https?:\/\/|\bdoi:\s?10\.)[^\s)>\]"'|]+/gi) ?? []), ...(txt.match(/\barxiv[:\s]*\d{4}\.\d{4,5}/gi) ?? []), ...(txt.match(/(?<![\w@/.-])(?:[a-z0-9-]+\.)+(?:org|com|net|edu|gov|int|info|io|uk|pk|in|eu|fr|de|it|es|ca|au)(?:\/[^\s)>\]"'|]*)?(?![\w-])/gi) ?? [])].map((u) => u.replace(/^doi:\s?/i, 'doi.org/').replace(/^arxiv[:\s]*/i, 'arxiv.org/abs/').replace(/^https?:\/\//i, '').replace(/^www\./i, '').replace(/[.,;:/`*_]+$/, '').toLowerCase()).filter((u) => u.includes('.') && !/haiderfarooq/.test(u))), hosts = new Set([...urls].map((u) => u.split('/')[0]));
  const M = 'jan|feb|mar|apr|may|jun|jul|aug|sep|oct|nov|dec', D = `(20\\d\\d-\\d\\d-\\d\\d|\\d{1,2}\\s+(${M})[a-z]*\\.?,?\\s+20\\d\\d|(${M})[a-z]*\\.?\\s+\\d{1,2},?\\s+20\\d\\d)`, dated = new RegExp(`(check|verif|access|read|retriev|look)[a-z]*[^\\n]{0,80}?${D}|${D}[^\\n]{0,80}?(check|verif|access|read|retriev|look)`, 'i').test(txt);
  if (urls.size < 2) return { ok: false, detail: `${urls.size} source link(s), need 2 or more (or the line "No facts to check: a made-up story")` };
  if (!dated) return { ok: false, detail: `${urls.size} links but no date: add "Checked: ${new Date().toLocaleDateString('en-CA')}"` };
  return { ok: true, detail: `${urls.size} links on ${hosts.size} site(s), dated${hosts.size < 2 ? ' (all on one site: add a second site if you can)' : ''}` };
}
// captions against the script: every line, word for word, in order, in time
export function checkCaptions(srtText, scriptLines, dur) {
  if (srtText == null) return { ok: false, detail: 'no caption file' }; const C = parseSrt(srtText), want = scriptLines.map(plain).join(' ').split(' '), got = C.map((c) => c.text).join(' ').split(' ').filter(Boolean);
  for (let i = 0; i < Math.max(want.length, got.length); i++) if (want[i] !== got[i]) return { ok: false, detail: `caption word ${i + 1} is "${got[i] ?? '(missing)'}", the script says "${want[i] ?? '(nothing more)'}" (near "${want.slice(Math.max(0, i - 4), i + 3).join(' ')}")` };
  for (let i = 0; i < C.length; i++) { if (!(C[i].t1 > C[i].t0)) return { ok: false, detail: `caption ${i + 1} ends before it starts` }; if (i && C[i].t0 < C[i - 1].t1 - 0.02) return { ok: false, detail: `captions ${i} and ${i + 1} overlap` }; } if (dur && C.length && C[C.length - 1].t1 > dur + 0.1) return { ok: false, detail: 'the last caption runs past the end of the video' };
  return { ok: true, detail: `${got.length} words in ${C.length} captions, same as the script` };
}
export function contactSheet(file, out, o = {}) {
  const n = o.frames, fps = o.fps, T = o.times?.length ? [0, ...o.times, (n - 1) / fps] : Array.from({ length: 24 }, (_, i) => (i * (n - 1)) / 23 / fps), F = [...new Set(T.map((t) => Math.max(0, Math.min(n - 1, Math.round(t * fps)))))].sort((a, b) => a - b), cols = o.cols ?? Math.min(8, Math.ceil(Math.sqrt(F.length * 1.9))), rows = Math.ceil(F.length / cols), w = o.width ?? 240;
  const font = ['../styles/paper-reel/fonts/Poppins-Bold.ttf', '../engine/fonts/Poppins-Bold.ttf', '../fonts/Poppins-Bold.ttf', '../engine/fonts/Inter-Bold.ttf'].map((f) => path.resolve(HERE, f)).find((f) => fs.existsSync(f)), label = font ? `,drawtext=fontfile=${path.basename(font)}:text='%{pts\\:hms}':x=6:y=h-24:fontsize=15:fontcolor=white:box=1:boxcolor=black@0.6:boxborderw=4` : '';
  const go = (label) => spawnSync(FF, ['-y', '-v', 'error', '-i', path.resolve(file), '-vf', `select='${F.map((f) => `eq(n,${f})`).join('+')}',scale=${w}:-2${label},tile=${cols}x${rows}:padding=6:margin=6:color=white`, '-fps_mode', 'passthrough', '-frames:v', '1', '-q:v', '3', path.resolve(out)], { encoding: 'utf8', cwd: font ? path.dirname(font) : undefined });
  // some ffmpeg builds (Homebrew's) can't draw text: then the sheet comes without the times
  let r = go(label); if (r.status !== 0 && label) r = go('');
  return r.status === 0 ? { ok: true, detail: out } : { ok: false, detail: (r.stderr || 'ffmpeg failed').trim().split('\n').pop() };
}

// qaVideo(file, options) -> { ok, rows: [{ name, ok, detail }] }
// options: w h fps minDur maxDur lufs [lo, hi] peak freeze black voice(bool) srt script(lines) sources facts sheet times
export function qaVideo(file, o = {}) {
  const rows = [], add = (name, ok, detail) => rows.push({ name, ok, detail }); if (!fs.existsSync(file)) return { ok: false, rows: [{ name: 'file', ok: false, detail: `no file at ${file}` }] };
  const pr = spawnSync(FP, ['-v', 'error', '-print_format', 'json', '-show_streams', '-show_format', file], { encoding: 'utf8' }); let J = null; try { J = JSON.parse(pr.stdout); } catch { return { ok: false, rows: [{ name: 'file', ok: false, detail: 'ffprobe cannot read it' }] }; }
  const v = J.streams.find((s) => s.codec_type === 'video'), a = J.streams.find((s) => s.codec_type === 'audio'), [fn, fd] = String(v?.r_frame_rate ?? '0/1').split('/').map(Number), fps = fn / (fd || 1), dur = +J.format.duration, W = o.w ?? 1080, H = o.h ?? 1920, nf = Number(v?.nb_frames) || Math.round(dur * fps), want = o.fps ?? 30;
  add('size', !!v && v.width === W && v.height === H, v ? `${v.width}x${v.height}${v.width === W && v.height === H ? '' : `, need ${W}x${H}`}` : 'no video stream');
  add('frame rate', Math.abs(fps - want) < 0.05, `${fps.toFixed(2)} fps${Math.abs(fps - want) < 0.05 ? '' : `, need ${want}`}`);
  add('codec', v?.codec_name === 'h264' && v?.pix_fmt === 'yuv420p', `${v?.codec_name} ${v?.pix_fmt}${a ? `, ${a.codec_name} ${a.sample_rate} Hz` : ''}`);
  add('length', dur >= (o.minDur ?? 15) && dur <= (o.maxDur ?? 60), `${dur.toFixed(2)} s (allowed ${o.minDur ?? 15} to ${o.maxDur ?? 60})`);
  const ad = a ? +(a.duration ?? dur) : 0, vd = +(v?.duration ?? dur); if (a) add('sound and picture', Math.abs(ad - vd) < 0.25, `picture ${vd.toFixed(2)} s, sound ${ad.toFixed(2)} s`); else add('sound', o.silent === true, 'no audio stream');
  // one pass over the whole file
  const fz = o.freeze ?? 1.2, bl = o.black ?? 0.1, fc = [`[0:v:0]blackdetect=d=${bl}:pic_th=0.97:pix_th=0.06,freezedetect=n=${o.freezeNoise ?? '-58dB'}:d=${fz}[v]`]; if (a) fc.push('[0:a:0]silencedetect=n=-50dB:d=0.3,ebur128=peak=true:framelog=quiet[a]');
  const r = spawnSync(FF, ['-nostats', '-hide_banner', '-i', file, '-filter_complex', fc.join(';'), '-map', '[v]', ...(a ? ['-map', '[a]'] : []), '-f', 'null', '-'], { encoding: 'utf8', maxBuffer: 1 << 28 }), E = r.stderr || '';
  if (r.status !== 0) add('decode', false, E.trim().split('\n').pop());
  const blk = [...E.matchAll(/black_start:([\d.]+) black_end:([\d.]+)/g)].map((m) => `${(+m[1]).toFixed(1)}-${(+m[2]).toFixed(1)} s`); add('black frames', !blk.length, blk.length ? `black at ${blk.join(', ')}` : 'none');
  const fs0 = [...E.matchAll(/freeze_start: ([\d.]+)/g)].map((m) => +m[1]), fd0 = [...E.matchAll(/freeze_duration: ([\d.]+)/g)].map((m) => +m[1]), bad = fs0.map((s, i) => [s, fd0[i] ?? dur - s]).filter(([s, d]) => !(o.freezeOk ?? []).some(([x, y]) => s >= x - 0.2 && s + d <= y + 0.2)); add('frozen picture', !bad.length, bad.length ? `nothing moves at ${bad.map(([s, d]) => `${s.toFixed(1)} s for ${d.toFixed(1)} s`).join(', ')}` : `no still longer than ${fz} s`);
  if (a) {
    const I = +(/I:\s+(-?[\d.]+) LUFS/.exec(E)?.[1] ?? NaN), P = +(/Peak:\s+(-?[\d.]+) dBFS/.exec(E)?.[1] ?? NaN), [lo, hi] = o.lufs ?? [-15, -13], pk = o.peak ?? -1; add('loudness', I >= lo && I <= hi, `${I} LUFS (target -14, allowed ${lo} to ${hi})`); add('true peak', P <= pk, `${P} dBTP (must be ${pk} or lower)`);
    const sil = [...E.matchAll(/silence_start: (-?[\d.]+)/g)].map((m) => +m[1]), sid = [...E.matchAll(/silence_duration: ([\d.]+)/g)].map((m) => +m[1]), first = sil.length && sil[0] < 0.05 ? sid[0] ?? dur : 0; add('sound at the start', first <= (o.startSilence ?? 0.5), first ? `silent for the first ${first.toFixed(2)} s` : 'starts right away'); const gap = Math.max(0, ...sil.map((s, i) => (s > 0.05 && s + (sid[i] ?? 0) < dur - 0.3 ? sid[i] ?? 0 : 0))); if (gap > (o.gap ?? 1.5)) add('silent gap', false, `${gap.toFixed(1)} s without sound in the middle`);
    const pcm = spawnSync(FF, ['-v', 'error', '-i', file, '-map', '0:a:0', '-ac', '1', '-ar', '48000', '-f', 's16le', '-'], { maxBuffer: 1 << 28 }).stdout; if (pcm?.length > 9600) { const x = new Int16Array(pcm.buffer, pcm.byteOffset, pcm.length >> 1); let end = 0; for (let i = x.length - 480; i < x.length; i++) end = Math.max(end, Math.abs(x[i])); add('clean ending', end < 3300, end < 3300 ? 'the sound is quiet at the cut' : `the sound is cut off at ${(20 * Math.log10(end / 32768)).toFixed(0)} dB (fade the last 0.2 s)`); let clicks = 0, at = 0; for (let i = 2; i < x.length - 2; i++) { const d = Math.abs(x[i] - x[i - 1]); if (d > 15000 && Math.abs(x[i - 1] - x[i - 2]) < 1200 && Math.abs(x[i + 1] - x[i]) < 1200) { clicks++; at ||= i / 48000; } } add('clicks', clicks === 0, clicks ? `${clicks} sharp jump(s), the first at ${at.toFixed(2)} s` : 'none'); }
  }
  if (o.script) add('captions', ...Object.values(checkCaptions(o.srt ? read(o.srt) : null, o.script, dur)));
  if (o.sources !== undefined) add('sources', ...Object.values(checkSources(o.sources, { facts: o.facts })));
  if (o.sheet) add('contact sheet', ...Object.values(contactSheet(file, o.sheet, { frames: nf, fps, times: o.times })));
  return { ok: rows.every((q) => q.ok), rows, dur, fps };
}
export function printRows(rows) { const n = Math.max(...rows.map((q) => q.name.length)); for (const q of rows) console.log(`  ${q.ok ? 'PASS' : 'FAIL'}  ${q.name.padEnd(n)}  ${q.detail}`); }
// the sources file for an export: next to the video first, then in the piece folder
export const findSources = (...dirs) => { const c = dirs.filter(Boolean).map((d) => path.join(d, 'sources.md')); return c.find((f) => fs.existsSync(f)) ?? c[0]; };

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  const a = process.argv.slice(2), opt = (k) => { const i = a.indexOf('--' + k); return i >= 0 ? a[i + 1] : undefined; }, file = a[0]; if (!file || file.startsWith('--')) { console.error('usage: node tools/qa.mjs <video.mp4> [--piece dir] [--sources file] [--fps 30] [--min 15] [--max 60] [--freeze 1.2] [--no-sources] [--sheet out.jpg]'); process.exit(2); }
  const piece = opt('piece'), script = piece && read(path.join(piece, 'voice', 'script.json')), S = script ? JSON.parse(script) : null, srt = [file.replace(/\.mp4$/i, '.srt'), piece && path.join(piece, 'renders', 'captions.srt')].find((f) => f && fs.existsSync(f));
  const r = qaVideo(path.resolve(file), { fps: +(opt('fps') ?? 30), minDur: +(opt('min') ?? 15), maxDur: +(opt('max') ?? 60), freeze: +(opt('freeze') ?? 1.2), ...(S ? { script: S.lines.map((l) => l.text), srt } : {}), ...(a.includes('--no-sources') ? {} : { sources: opt('sources') ?? findSources(path.dirname(path.resolve(file)), piece) }), sheet: opt('sheet') ?? file.replace(/\.mp4$/i, '-sheet.jpg') });
  printRows(r.rows); console.log(r.ok ? 'CHECK: PASS' : `CHECK: FAIL (${r.rows.filter((q) => !q.ok).map((q) => q.name).join(', ')})`); process.exit(r.ok ? 0 : 1);
}
