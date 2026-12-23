// The sound mix: the voice (cleaned up: rumble out, a little less mud, a little more clarity, even level) over the
// score's two stems. The music sits under the voice and ducks while it speaks; the sound effects sit on top of the music.
// Then the whole mix goes to -14 LUFS with its true peak under -1 dBTP (measured and corrected, not guessed).
// piece.json:  "music": "none"          no music at all, voice and effects only (TikTok, or a track added in the app)
//              "voice": { "music": -14 }  the music's level in dB before the duck      "voice": { "sfx": -8 }  the effects' level
//              "sfx": false             no sound effects
// Based on block-town's mix (MIT, Haider Farooq).
import { spawnSync } from 'node:child_process';
import fs from 'node:fs'; import path from 'node:path';
const FFMPEG = process.env.FFMPEG || 'ffmpeg';

export const lufsOf = (f, pre = '') => {
  const r = spawnSync(FFMPEG, ['-nostats', '-hide_banner', '-i', f, '-map', '0:a:0', '-af', `${pre}ebur128=peak=true:framelog=quiet`, '-f', 'null', '-'], { encoding: 'utf8' });
  const I = /I:\s+(-?[\d.]+) LUFS/.exec(r.stderr || ''), Pk = /Peak:\s+(-?[\d.]+) dBFS/.exec(r.stderr || '');
  return { I: I ? +I[1] : NaN, tp: Pk ? +Pk[1] : NaN };
};
export const VOICE = 'highpass=f=80,equalizer=f=270:t=q:w=1.1:g=-1.5,equalizer=f=3300:t=q:w=1.1:g=1.8,acompressor=threshold=0.1:ratio=2.5:attack=5:release=90:makeup=1.5';

// mix({ voice, music, sfx, out, dur, V, noMusic, noSfx }) -> true on success
export function mix({ voice, music, sfx, out, dur, V = {}, noMusic, noSfx }) {
  const st = 'aresample=48000,aformat=channel_layouts=stereo', D = Number(dur), useM = !noMusic && music && fs.existsSync(music), useS = !noSfx && sfx && fs.existsSync(sfx);
  const inputs = ['-i', voice], parts = [`[0:a]${st},volume=${V.gain ?? 0}dB,${VOICE},apad${useM ? ',asplit=2[v][k]' : '[v]'}`], sum = ['[v]']; let n = 1;
  if (useM) { inputs.push('-i', music); parts.push(`[${n}:a]${st},volume=${V.music ?? -14}dB[m];[m][k]sidechaincompress=threshold=0.02:ratio=4:attack=30:release=400[bed]`); sum.push('[bed]'); n++; }
  if (useS) { inputs.push('-i', sfx); parts.push(`[${n}:a]${st},volume=${V.sfx ?? (useM ? (V.music ?? -14) + 4 : -8)}dB[fx]`); sum.push('[fx]'); n++; }
  const run = (gain) => spawnSync(FFMPEG, ['-y', '-hide_banner', '-loglevel', 'error', ...inputs, '-filter_complex', `${parts.join(';')};${sum.join('')}amix=inputs=${sum.length}:normalize=0:duration=longest,atrim=0:${D},volume=${gain}dB,aresample=192000,alimiter=limit=0.8:attack=2:release=50:level=0,aresample=48000,afade=t=in:st=0:d=0.01,afade=t=out:st=${(D - 0.22).toFixed(3)}:d=0.22[o]`, '-map', '[o]', '-ar', '48000', '-t', String(D), out], { stdio: 'inherit', timeout: 180000 }).status;
  let gain = 6, m; for (let k = 0; k < 6; k++) { if (run(gain.toFixed(2)) !== 0) { console.error('audio mix failed'); return false; } m = lufsOf(out); if (Math.abs(m.I + 14) <= 0.25) break; gain += Math.max(-8, Math.min(8, (-14 - m.I) * 1.15)); }
  console.log(`mix: voice${useM ? ` + music at ${V.music ?? -14} dB (ducked)` : ', no music'}${useS ? ' + effects' : ', no effects'}, ${m.I} LUFS, true peak ${m.tp} dBTP`);
  if (Math.abs(m.I + 14) > 1) { console.error('the mix did not reach -14 LUFS'); return false; } return true;
}
