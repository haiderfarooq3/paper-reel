# Notices

`kit/` (core.js, morph.js, board.js, score-head.js, score-tail.js) and `tools/` (build, still, tile, textcheck, export, gpu, voice, storyboard) are vendored from **animate** by cth9191 (https://github.com/cth9191/animate), MIT License. `tools/voice.mjs` was changed to skip faster-whisper unless `REEL_FASTER_WHISPER=1` is set.

New in paper-reel: `styles/paper-reel/kit.js`, `styles/paper-reel/history.js`, `tools/kokoro_lines.py`, `tools/phonon_lines.py`, `tools/narrator.mjs`, `tools/align.mjs`, `tools/check.mjs`, `tools/qa.mjs`, `tools/mix.mjs`, `tools/words.mjs`, `bin/paper-reel.mjs`, `bin/reel`, `templates/starter`, `examples/khan-skill`, `examples/mohenjo-daro`. `tools/build.mjs` and `tools/export.mjs` from animate were changed: fonts are embedded in every piece, the voice, music and effects are mixed separately, and captions are written as an .srt file.

Bundled fonts, under the SIL Open Font License 1.1 (the licence files are next to them in `styles/paper-reel/fonts/`): Poppins, copyright 2020 The Poppins Project Authors (https://github.com/itfoundry/Poppins); Besley, copyright 2020 The Besley Project Authors (https://github.com/indestructible-type/Besley).

Third-party runtime pieces, installed separately:

- Phonon, installed separately, for the voice: the `phonon-31m-en` model and its voices by Gradium (Apache-2.0, https://huggingface.co/gradium/phonon-31m-en and https://huggingface.co/gradium/phonon-voices) and the `ptts` package that runs them (MIT or Apache-2.0, https://github.com/gradium-ai/xn-ptts). Only this English 31m model: Gradium's other sizes are CC BY-NC.
- Kokoro (kokoro-onnx, MIT; Kokoro-82M weights, Apache-2.0), optional, for the older voices and lines that aren't in English.
- whisper.cpp (MIT), Playwright (Apache-2.0), ffmpeg.

## animate licence

```
MIT License

Copyright (c) 2026 cth9191

Permission is hereby granted, free of charge, to any person obtaining a copy
of this software and associated documentation files (the "Software"), to deal
in the Software without restriction, including without limitation the rights
to use, copy, modify, merge, publish, distribute, sublicense, and/or sell
copies of the Software, and to permit persons to whom the Software is
furnished to do so, subject to the following conditions:

The above copyright notice and this permission notice shall be included in all
copies or substantial portions of the Software.

THE SOFTWARE IS PROVIDED "AS IS", WITHOUT WARRANTY OF ANY KIND, EXPRESS OR
IMPLIED, INCLUDING BUT NOT LIMITED TO THE WARRANTIES OF MERCHANTABILITY,
FITNESS FOR A PARTICULAR PURPOSE AND NONINFRINGEMENT. IN NO EVENT SHALL THE
AUTHORS OR COPYRIGHT HOLDERS BE LIABLE FOR ANY CLAIM, DAMAGES OR OTHER
LIABILITY, WHETHER IN AN ACTION OF CONTRACT, TORT OR OTHERWISE, ARISING FROM,
OUT OF OR IN CONNECTION WITH THE SOFTWARE OR THE USE OR OTHER DEALINGS IN THE
SOFTWARE.
```
