# paper-reel

A Claude Code skill that makes faceless 9:16 explainer reels in a cut-paper style: flat textured paper shapes, a box mascot in a different hat every scene, a screwed-on headline sign, rubber stamps, counters, and captions that pop in one paper scrap per word. You give Claude a topic, it writes six or seven lines, and one command renders the MP4.

![Seven scenes from the example reel](docs/strip.jpg)

**[Watch the example reel](docs/demo.mp4)** (23 s, made with this skill, about the [khan-explainer](https://github.com/haiderfarooq3/khan-explainer) skill).

Write-up: [paper-reel: a free Claude Code skill that draws cut-paper explainer reels from one prompt](https://haiderfarooq.dev/blog/paper-reel-explainer-reels-in-code). How the skill explains itself, on YouTube: [wide cut](https://youtu.be/c6hUOxt4eXg) and [Short](https://www.youtube.com/shorts/HXAgpEai8pA).

Want one made for your product or channel instead? [Pick a style and say what it's for](https://haiderfarooq.dev/content?style=paper-reel#start). Or ask for [a style of your own](https://haiderfarooq.dev/content?style=own#start), as finished videos or as a skill like this one.

Everything is drawn in code and runs on your own computer, Windows or macOS: Phonon for the voice (or Kokoro), whisper.cpp for word timing, an HTML canvas, Playwright and ffmpeg. No API keys, no accounts, no editor.

## How it stays in sync

The voice is the clock. Every spoken line is one scene, with a hard cut just before the line starts. After the voice is generated, whisper.cpp times every word, and the scenes cue props off those words: a stamp slams on "free", a counter runs up on "stars", the mascot's face changes on the payoff.

```js
SCENES.free = () => {
  const wl = VW('free', 'laptop').t0;              // when "laptop" is said
  prWall('#c9b28a');                               // the scene's world
  prSign('RUNS ON YOUR LAPTOP');                   // the headline sign
  prStamp('LOCAL', 450, 690, PR.green, wl, { rot: 0.08, size: 70 });
  clawd(CLAWD_X, CLAWD_Y, { hat: 'cap', mood: TT > wl ? 'happy' : 'neutral' });
  prChips();                                       // one paper caption per word
};
```

## Install

You need Windows or macOS, Node 18 or newer, ffmpeg, whisper.cpp and Python 3.9 or newer (for the voice). On Windows you don't need Git Bash or WSL.

macOS:

```sh
git clone https://github.com/haiderfarooq3/paper-reel "$HOME/.claude/skills/paper-reel"
cd "$HOME/.claude/skills/paper-reel" && npm install && npx playwright install chromium
brew install ffmpeg whisper-cpp
node bin/paper-reel.mjs voice --setup
node bin/paper-reel.mjs doctor
```

Windows (PowerShell):

```powershell
git clone https://github.com/haiderfarooq3/paper-reel "$HOME/.claude/skills/paper-reel"
cd "$HOME/.claude/skills/paper-reel"; npm install; npx playwright install chromium
winget install Gyan.FFmpeg
node bin/paper-reel.mjs voice --setup
node bin/paper-reel.mjs doctor
```

For whisper.cpp on Windows, download `whisper-bin-x64.zip` from a build on its [releases page](https://github.com/ggml-org/whisper.cpp/releases), unzip it, and put `whisper-cli.exe` with all its `.dll` files in `.cache\whisper` in your user folder.

`voice --setup` installs the narrator, Phonon, once (free, about 100 MB with its model). `doctor` checks every piece and prints the exact command for anything missing, such as the whisper model. The older Kokoro voices are optional; `doctor` says how to get them too. The fonts are in the repo. It is tested on Windows 11, and GitHub renders the example on a Mac after every change.

## Use

Ask Claude Code:

> Make a paper-reel about uv, the Python package manager. CTA keyword UV.

> Make a skill-spotlight reel for this repo, comment keyword REPO.

Claude drafts the script for you to approve, generates the voice, builds one scene per line, checks the frames and exports. Or run the pipeline yourself, from the skill folder. These commands are the same in a macOS terminal and in PowerShell:

```sh
node bin/paper-reel.mjs new "$HOME/reels/my-reel"
# edit voice/script.json, src/scenes.js and sources.md in that folder
node bin/paper-reel.mjs voice "$HOME/reels/my-reel"
node bin/paper-reel.mjs still "$HOME/reels/my-reel" "2,6,10" "$HOME/reels/look.png"
node bin/paper-reel.mjs export "$HOME/reels/my-reel" "$HOME/reels/my-reel.mp4"
```

`new` copies the starter; `--from khan-skill` or `--from mohenjo-daro` copies a finished example instead. `export` checks the piece, renders 1080x1920 at 30 fps with the voice over soft music at -14 LUFS, then checks the finished file and prints `CHECK: PASS` or `CHECK: FAIL` with the reason.

The check looks at the text (whole, not on other text, clear of the phone's buttons), the captions against the script, the sources, black or frozen frames, loudness, and the words: nothing about gambling, betting or crypto.

For history and travel stories there is a second set of paper parts, [history.js](styles/paper-reel/history.js): a storyteller instead of the mascot, old streets, wells, mountains and rivers. The worked example is [examples/mohenjo-daro](examples/mohenjo-daro).

[SKILL.md](SKILL.md) is the full reference: the script arc, the scene rules, the kit API and the gotchas. [references/style.md](references/style.md) has the palette and layout grid.

## The voice

The narrator is [Phonon](https://huggingface.co/gradium/phonon-31m-en), a small open voice model that runs on your own CPU. It reads English only. The model and its voices are Apache 2.0, so you can use them in paid work too.

- `Miles` (the default here): drops low and comes back up. For stories, twists, how things work
- `Preston`: low, steady, clear. For facts, numbers, news, documentary
- `Juniper`: a warm woman's voice. For gentle and personal stories
- `Sterling`: a showman. For old newsreels, ads
- `Micah`: bright and quick. For light, funny videos

Pick one with `--voice Preston`, or put `"voice": "Preston"` at the top of `voice/script.json`. The older Kokoro voices still work: name one (`--voice am_michael`) or add `--engine kokoro`. A script that already names a Kokoro voice keeps it. A line that isn't in English goes to Kokoro too, which reads it with English sounds.

## Credits

Made by [Haider Farooq](https://github.com/haiderfarooq3). MIT licensed.

The renderer, frame tools and kit core are vendored from [animate](https://github.com/cth9191/animate) by cth9191 (MIT). See [NOTICE.md](NOTICE.md).

Not affiliated with or endorsed by Anthropic. Claude is a trademark of Anthropic.
