
  // SCORE BODY: a folk mood for history reels: a low drone, a plucked line in a five-note scale (D F G A C), a soft
  // hand drum. Written here note by note; ducked under the voice by score-head. Then the sounds tied to the picture.
  const BPMs = 92, BT = 60 / BPMs, END = DURATION;
  const LINE = [['D4', 0], ['F4', 1], ['G4', 1.5], ['A4', 2], ['G4', 3], ['F4', 3.5], ['D4', 4], ['C4', 5], ['D4', 5.5], ['F4', 6], ['G4', 6.5], ['D4', 7]];
  const LINE2 = [['A4', 0], ['C5', 1], ['A4', 1.5], ['G4', 2], ['F4', 2.5], ['G4', 3], ['A4', 3.5], ['G4', 4], ['F4', 5], ['D4', 5.5], ['C4', 6], ['D4', 7]];
  to = 'm';
  for (let bar = 0; bar * 4 * BT < END; bar++) {
    const t = bar * 4 * BT;
    pad(t, Math.min(END + 0.2, t + 4 * BT + 0.05), ['D2', 'A2', 'D3'], 0.02, { type: 'triangle', cut: 700, att: 0.1, rel: 0.2, send: 0.35 });   // the drone
    if (bar % 2 === 0) for (const [n, at] of (Math.floor(bar / 2) % 2 ? LINE2 : LINE)) { const tk = t + at * BT; if (tk < END) pluck(tk, nz(n), at % 1 ? 0.06 : 0.085, 0, 0.42, 2100, 0.3); }
    for (const [at, v] of [[0, 0.17], [1.5, 0.09], [2, 0.13], [3, 0.1], [3.5, 0.07]]) { const tb = t + at * BT; if (tb < END) { sub(tb, v); noiseHit(tb + 0.01, v * 0.16, 'bandpass', 420, 1.2, 0.09); } }                 // the hand drum
    for (let b = 0; b < 4; b++) { const tb = t + (b + 0.5) * BT; if (tb < END) noiseHit(tb, 0.02, 'highpass', 6500, 0.7, 0.04); }
  }
  to = 's';
  for (const [t0] of SHOT_LIST.slice(1)) sweep(t0 - 0.14, t0, 0.016, 700, 3200, 0);      // a soft page turn into every cut
  for (const e of SFX_CUES()) {
    if (e.k === 'type') for (let i = 0; i < e.n; i++) noiseHit(e.t + e.d * i / e.n, 0.018, 'bandpass', 3800 + (i % 3) * 600, 2, 0.06);
    if (e.k === 'tick') blip(e.t, 1300, 1700, 0.05, 0.07);
    if (e.k === 'pop') blip(e.t, 620, 1200, 0.1, 0.09);
    if (e.k === 'thud') { sub(e.t, 0.35); noiseHit(e.t, 0.09, 'lowpass', 1600, 0.8, 0.22); }
    if (e.k === 'chime') chime(e.t, [nz('D5'), nz('F5'), nz('A5')], 0.09);
  }
