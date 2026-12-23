---
name: "paper-reel"
description: "Make a faceless 9:16 explainer reel in the cut-paper 'Claude mascot' style (flat textured paper shapes, a terracotta box mascot with a hat per scene, a screwed header sign, a typing terminal bar, counter cards, rubber stamps, word-by-word paper caption chips, hard cuts on every voice line, a soft lo-fi bed), fully free and local: Kokoro voice, whisper.cpp word timing, canvas + Playwright + ffmpeg. Use when the user asks for a reel/short/TikTok in this paper or Claude-mascot style, a 'skill checkpoint'/tool-spotlight reel, or a faceless explainer with a comment-keyword CTA."
argument-hint: "[topic or tool] [CTA keyword]"
---

# paper-reel

You make 18–25s vertical reels drawn entirely in code. The voice is the clock: every spoken line is one scene, and props, stamps and counters land on the words that name them. No paid APIs, no API keys.

Everything runs through one Node command: `REEL="node <this skill dir>/bin/paper-reel.mjs"` (Windows and macOS, plain Node). `bin/reel` is the older bash version of the same commands; its `check` and `export` now run this one. The pieces live in the user's project, e.g. `<project>/pieces/<name>/`.

## 0. Setup check
`$REEL doctor` checks node, ffmpeg, Playwright and Chromium, whisper-cli and its model, the narrator, and the fonts (Poppins and Besley ship in `styles/paper-reel/fonts/` and are embedded in every piece, so a reel looks the same on every computer). Run it first. It prints the exact install command for anything missing; tell the user that command and stop until it's fixed. No Phonon yet? `$REEL voice --setup` installs it once (free, Python 3.9 or newer). The older Kokoro voices are optional.

## 1. Script (approve with the user before drawing)
6–8 lines, 18–25s total, about 3.5 words/s. The proven arc:
1. **Hook:** what it is plus the payoff in one line ("This free Claude skill turns any topic into a Khan Academy style video.")
2. **How it works,** 2–3 lines, one concrete step each.
3. **The catch:** one honest limitation (it builds trust).
4. **"And get this."** The kicker: free, open source, a big number.
5. **CTA:** "For the <thing>, comment <WORD>." One keyword, all caps in the script.

Rules:
- Every factual claim (stars, prices, features) must be checked from a primary source first: the repo API, the README, the vendor page.
- Write numbers the way they're said ("over a hundred stars").
- Avoid words the narrator mangles; read the align output to catch them. "Mac" came out as "map", so the script said "laptop". "Claude" is heard as "clawed", which is the correct pronunciation.
- A line id can't be `voice`.

Put it in `voice/script.json`: `{ "lead": 0.15, "tail": 0.6, "lines": [{ "id": "hook", "text": "...", "after": 0.12 }, ...] }`.

## 2. Voice + timing
`$REEL new <project>/pieces/<name>` copies the starter. `--from khan-skill` copies the full worked example instead, `--from mohenjo-daro` the history one (Pakistan, a storyteller instead of the mascot). It also writes a `sources.md` with a TODO in it: the check says FAIL until it lists 2 or more different sites and a `Checked: <date>` line, or the line `No facts to check: ...`. Edit the script, then run `$REEL voice <piece> [--voice Miles] [--speed 1.25]`:
- The narrator writes one take per line. `voice.mjs` joins them into `voice/voice.wav`, and `align.mjs` writes every word's time into `voice.json` using whisper.cpp.
- Check the `align: N/M words heard` line and the heard text. Fix any mispronounced words by rewording, then rerun just those lines with `--only id1,id2`.
- **The narrator** is Phonon, a small voice model that runs on the CPU and reads English only. The default here is `Miles` at speed 1.25: he drops low and comes back up, which suits short, playful lines. Others: `Preston` (low, steady, clear: facts, numbers, news, documentary), `Juniper` (a warm woman's voice: gentle and personal stories), `Sterling` (a showman: old newsreels, ads), `Micah` (bright and quick: light, funny videos). Pick one with `--voice`, or put `"voice": "Juniper"` at the top of script.json; a line can have its own `"voice"` and `"speed"`. Phonon reads a year the way people say it (1849 is "eighteen forty-nine"); for a count, write 1,849 with the comma.
- **One line again:** `--only id1` keeps the voice of the lines around it, and `--seed 2` gives another reading. Put `"seed": 2` on that line in script.json to keep that reading when the whole script is read again.
- **Kokoro** still reads when a script or `--voice` names a Kokoro voice (`am_michael`, `af_heart`, `bm_george` ...), with `--engine kokoro`, when a line isn't in English (Kokoro then reads it with English sounds), and when Phonon isn't installed.
- **Speed:** 1.25 gives about 3.5 to 3.8 words a second. 1.15 to 1.2 suits a calm history story, and `Preston` too.
- Good Kokoro voices, if you want one: `am_michael` (energetic male, at speed 1.32), `am_fenrir`, `af_heart` (female).
- `--say` uses the macOS voice instead, to try things out. It only works from a normal Terminal, not inside sandboxed agents.

## 3. Scenes
Edit `src/scenes.js`: one `SCENES.<line id> = () => { ... }` per line, in that order. To cut again inside a line on a word, add `SPLITS.push([lineId, word, n, sceneKey])` plus `SCENES[sceneKey]`. Sound cues go in `SFX_CUES()`. Read [references/style.md](references/style.md) for the layout grid and the look's rules. The kit API is at the end of this file.

What every scene needs (the style's fingerprint):
1. **A full-bleed world** with its own wall colour and one visual metaphor for the line: a classroom, a security desk, a carnival, a studio, a corkboard, a dusk road, a checkout. Never a prop floating on blank paper.
2. **The sign:** `prSign('HEADLINE')`. 2–5 words, caps, a different headline per scene. The kicker defaults to `SKILL SPOTLIGHT`; pass `{ kicker }` to brand a series.
3. **One hero prop that acts on a spoken word:** cue it with `VW(line, word).t0` (write-on, `countUp` counter, `prStamp` slam, `prCheck`/`prCross` pop, a typing `prTerm`).
4. **The mascot** `clawd(CLAWD_X, CLAWD_Y, { hat, mood, hold, view })`, bottom right and cropped by the frame edge. Give it a different hat per scene: `guard`, `mortar`, `boater`, `ranger`, `cap`, `phones`, `beret`. Its mood changes on the payoff word (`happy`, `wow`, `flat`). Use `view: 'side', walk: true` when it walks or points.
5. **3+ details of background life:** a clock, bunting, books, a lamp, notes, stars, a moon, acoustic foam, lane marks moving.
6. **`prChips()` last.** The captions are automatic, one paper scrap per spoken word. The last row sits at `CHIP_Y` (1470) and a second row stacks above it, so nothing slides under the phone's buttons. Keep the band y 1290–1530, x < 930 free of other text. With a person instead of the mascot, set `CHIP_MAXX = 720`.

## 4. Check, then export
- `$REEL still <piece> "2.6,6,10,14" look.png --scale 0.4`. Look at the frames, and check them against [references/style.md](references/style.md).
- `$REEL export <piece> <out.mp4>` does the whole job: it checks the piece first and stops if anything fails, renders 1080x1920 at 30 fps, mixes the voice over the music at -14 LUFS, then checks the finished file and writes `<out>.srt` and `<out>-sheet.jpg` (a contact sheet) next to it. The last line is `CHECK: PASS` or `CHECK: FAIL` (exit code 0 or 1).
- `$REEL check <piece> [out.mp4]` runs the same check on its own. It covers: the build; every string whole, not on top of another, inside the safe zone (words above y 1540 and left of x 940); the fonts; a frame drawn twice is the same; the voice is the script word for word and starts in the first 0.6 s; `sources.md`; the words (below); and for the file: size, fps, length, black and frozen frames, loudness, true peak, clean start and end, clicks, captions against the script.
- Words: nothing about gambling, betting or crypto in the script, on a sign, or in the post texts next to the video (`title.txt`, `description.txt`, `caption.txt`, `tags.txt`, `pinned-comment.txt`), in English or Urdu, betting sites included. That can never be allowed: use other words. A game's name (Roblox, Minecraft, Fortnite) fails too, unless the piece is about it: `"allow": ["Minecraft"]` in `piece.json`. The list is `tools/words.mjs`.
- Fix overlaps by moving props, not captions. Text that must cross the edge on purpose: `"review": { "textIgnore": [[t0, t1, "why"]] }` in `piece.json`.
- No music (for TikTok, or a track added in the app): `"music": "none"` in `piece.json` keeps the voice and the sound effects; add `"sfx": false` for the voice alone.
- Look at the contact sheet, then tell the user what you can't verify: you can't hear the mix, so ask them to listen.

## 5. Deliver
Give the MP4 path, a contact strip, the checks' numbers, the weakest shot, and a post caption in this pattern:

```
<hook sentence>. Follow so the DM lands 📩👇
READ BELOW: <3–4 numbered plain facts from the source>
The catch: <limitation>.
For the link, comment "<WORD>".
```

Never post it anywhere without the user's explicit go-ahead.

## History, places and people (styles/paper-reel/history.js)
For Pakistan and history pieces, loaded with the kit. A storyteller in local clothes who talks with the voice instead of the box mascot: `phPerson(x, y, { who: 'storyteller' | 'baba' (elder) | 'trader' | 'woman' | 'boy' | 'girl' | 'northman' | 'farmer' | 'digger' | 'prince' | 'king', s, look, flip, mood, arm, arm2, talk })` ((x, y) = the feet). Skies and land: `phSky(top, bottom)`, `phSun`, `phMoon`, `phCloud`, `phRidge(y, colour, seed, { snow, soft })`, `phGround`, `phLake`, `phRiver`, `phTree(x, y, s, 'pine' | 'palm')`. Old city: `phHouse`, `phCity`, `phDrain(x, y, w, { open })`, `phWell`, `phBath`, `phFort`, `phCamel`, `phFolk` (a crowd). Things: `phSeal`, `phPot`, `phScroll`, `phYear(4500, 'YEARS AGO', x, y, t)` (a date plaque that counts up), `phPin(x, y, 'PLACE', t)`, `phBubble`, `phFairy`. A slow push on the world, not on the words: `phPush(() => { ... }, { to: 1.08, x, y })`. No flags, no religious buildings or symbols, no army.
Worked example: `examples/mohenjo-daro` (8 lines, 23 s, every line with 2 sources).

## Kit API (styles/paper-reel/kit.js)
- **Shapes:** `pp(path, fill, { key, shadow, sb, sy, tex, rim, shade })`. Paths: `pR(x,y,w,h,r)`, `pE(cx,cy,rx,ry)`, `pG(points)`, `pA(cx,cy,r,a0,a1)`. Transforms: `withT(x,y,rot,scale,fn)`. Colours are in `PR.*`.
- **Text:** `txt(str,x,y,size,color,{ weight, font, align, frac })`, `txtW`, `fitSize`. Fonts: `F_HEAD`, `F_CHIP`, `F_CHALK`, `F_MONO`.
- **World:** `prWall(colour,{ streak, panel, gap })`, `prFloor(y, colour, { studs, trim })`, `prBunting(y)`, `prClock(x,y,r,h,m)`, `prCorkboard`, `prNote`, `prStar`, `prBoard(x,y,w,h)`.
- **Story props:** `prSign`, `prTerm(str, frac)`, `prCounter(label, value, x, y, { s, rot, big })`, `countUp(t0,d,a,b)`, `prStamp(str,x,y,colour,t0,{ rot, size })`, `prCheck`/`prCross(x,y,t)`, `prChecklist(x,y,w,title,items,t0,dt)`, `prRepoCard(x,y,repo,sub,stars,ta,tb)`, `prCommentBox(x,y,WORD,t)`, `prReceipt(x,y,rows,total)`, `prFolder(x,y,s,fill,{ label })`, `prBurst(x,y,t0)`, `chalk(str,x,y,size,frac)`, `chalkLine(points, frac)`, `sparkIcon`.
- **Mascot:** `clawd(x,y,{ s, hat, mood, look, view, walk, hold: propStick(angle) | propPencil(angle), hand: { x, y }, flip })`. Set `CLAWD_SCALE` once per piece.
- **Time:** `TT` (now), `E0` (scene start), `ev(t,d)` 0→1, `popS(t)` back-eased pop, `springMove(t0,a,b,SPRING.playful)`, `VL(id)`, `VW(id, word, n)`, `seg`, `EZ.*`.
- **Determinism:** seeded `RNG(...)` only; never `Math.random()` or the clock. `$REEL check` verifies it.

## Gotchas
- **Kokoro inside sandboxed agents** (Phonon doesn't have this problem)**:** phonemizer copies `libespeak-ng.dylib` to a temp folder that macOS refuses to load. `tools/kokoro_lines.py` symlinks the original signed library instead; keep that patch.
- **faster-whisper** can hang in sandboxes. The timing uses whisper.cpp (`tools/align.mjs`, model at `~/.cache/whisper/ggml-base.en.bin`, override with `WHISPER_MODEL`).
- **Old copies of the style:** `build.mjs` uses a `styles/paper-reel/` folder beside or above the piece before this skill's copy. Delete or refresh any old copy in the project.
- **Name clashes:** `kit/core.js` and `kit/morph.js` already define many short top-level names (`smooth`, `grain`, `ink`, `burst`, `push`, `layer`, `W`, `H`, `F`, `B`…), so prefix your own scene helpers. A clash shows up as a `syntax error` at build.
- **Reviewing frames:** the animate `review.mjs` sheets need ffmpeg's `drawtext`, which the Homebrew build lacks. Use `still` and `check` instead.
- **Where things are:** `bin/paper-reel.mjs` looks for Kokoro's Python in `~/.venvs/kokoro` and for whisper in `~/.cache/whisper`. If they live somewhere else, set `KOKORO_PY`, `KOKORO_DIR`, `WHISPER_CLI` or `WHISPER_MODEL`, or write the paths once in `local.json` next to this file (it stays out of git): `{ "kokoroPy": "...", "whisperCli": "..." }`.
- **Windows:** no Git Bash needed. In PowerShell put the times of `still` in quotes, `"2,6,10"`.

Renderer and tools are vendored from the MIT-licensed `animate` skill (cth9191/animate); see NOTICE.md.
