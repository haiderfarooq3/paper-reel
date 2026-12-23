
// =====================================================================
//  MOHENJO-DARO: a 23 s paper history reel. One scene per spoken line; everything lands on the word that names it.
//  The storyteller stands bottom right, the captions wrap before him (CHIP_MAXX), the world pushes in slowly (phPush).
//  The last line runs into the first one ("...what would you ask the people of" > "This city had covered drains...").
// =====================================================================
CHIP_MAXX = 720;
const SCENES = {}, ME = (o = {}) => phPerson(905, 2010, { who: 'storyteller', s: 1.12, key: 'me', look: -12, ...o });
const KICK = { kicker: 'PAKISTAN HISTORY' };
const day = () => { phSky('#7fb6cf', '#f0dcb0', { h: 1200 }); phSun(860, 470, 74); phCloud(250, 430, 0.9); phCloud(640, 380, 0.6, { v: 9 }); };

SCENES.hook = () => {   // the city on the plain; the date plaque lands on "four"
  const t0 = E0;
  phPush(() => { day(); phRidge(860, '#c9a878', 3, { soft: true, amp: 90, step: 320 }); phCity(1200, { c: '#c07a4e' }); phGround(1210, PH.sand); phFolk(1330, 8, { s: 0.3, seed: 4 }); phTree(120, 1300, 0.7, 'palm'); }, { to: 1.09, x: 470, y: 1000 });
  phYear(4500, 'YEARS AGO', 330, 560, VW('hook', 'four').t0, { s: 1.12 });
  ME({ mood: TT > VW('hook', 'four').t0 ? 'wow' : 'happy', arm2: 2.1 * phIn(t0 + 0.2, 0.4) });
  prSign('4,500-YEAR-OLD DRAINS', KICK); prChips();
};
SCENES.where = () => {   // the river, the city on its bank, a pin on the name
  const tp = VW('where', 'mohenjodaro').t0 || E0 + 0.2;
  phPush(() => { phSky('#8fc0d4', '#f3e3bd', { h: 900 }); phRidge(620, '#d8bb8c', 7, { soft: true, amp: 60, step: 360 }); phGround(660, '#cfae78'); phRiver(660, 1960, { x: 800, w0: 60, w1: 620, sway: 60, bank: '#e3cc97' }); for (const [x, y, w, h, s] of [[90, 930, 130, 110, 11], [210, 960, 150, 140, 12], [340, 930, 120, 100, 13], [60, 1080, 170, 150, 14], [220, 1100, 190, 170, 15], [400, 1070, 130, 120, 16]]) phHouse(x, y, w, h, PH.brick, s, { top: s % 2 }); phTree(560, 1130, 0.45, 'palm'); phTree(60, 1250, 0.6, 'palm'); phFolk(1230, 4, { s: 0.2, seed: 9 }); }, { to: 1.08, x: 300, y: 980 });
  phPin(300, 830, 'MOHENJO-DARO', tp, { s: 1.15 });
  ME({ arm2: 1.9, mood: 'happy' });
  prSign('SINDH, PAKISTAN', KICK); prChips();
};
SCENES.brick = () => {   // the city plan draws itself, then one brick with its sides 1 : 2 : 4
  const t0 = E0, ts = VW('brick', 'streets').t0, tb = VW('brick', 'bricks').t0, tr = VW('brick', 'same').t0;
  prWall('#8a6a4a', { panels: false, streak: 300 }); prFloor(1560, PR.woodD, { trim: false });
  withT(420, 720, -0.03, 1, () => { pp(pR(-360, -300, 720, 600, 6), '#ead9b2', { key: 'plan', sb: 22, sy: 11, tex: 0.8 }); const cols = [[-320, 200], [-90, 180], [120, 200]], rows = [[-260, 150], [-90, 150], [80, 170]]; cols.forEach(([x, w], i) => rows.forEach(([y, h], j) => { const k = phIn(ts + 0.12 * (i + j), 0.3); if (k <= 0) return; withT(x + w / 2, y + h / 2, 0, k, () => pp(pR(-w / 2, -h / 2, w - 34, h - 34, 4), shadeHex('#c08457', (i + j) % 2 ? 0.08 : -0.04), { key: 'blk' + i + j, sb: 7, sy: 4, tex: 0.7 })); })); chalkLine([[-350, -108], [350, -108]], ev(ts, 0.4), { color: 'rgba(94,58,34,0.55)', w: 5, dash: [18, 14] }); chalkLine([[-108, -290], [-108, 290]], ev(ts + 0.2, 0.4), { color: 'rgba(94,58,34,0.55)', w: 5, dash: [18, 14] }); });
  withT(400, 1230, 0, phIn(tb, 0.35), () => { const c = '#c27a4a'; pp(pG([[-250, -46], [-150, -122], [250, -122], [150, -46]]), shadeHex(c, 0.12), { key: 'bk1', sb: 14, sy: 8 }); pp(pG([[150, -46], [250, -122], [250, -24], [150, 54]]), shadeHex(c, -0.16), { key: 'bk2', sb: 6, sy: 3 }); pp(pR(-250, -46, 400, 100, 4), c, { key: 'bk3', sb: 10, sy: 6 }); if (TT > tr) { const k = phIn(tr, 0.3); ctx.globalAlpha = clamp(k); txt('4', -60, 34, 84, PR.creamL, { align: 'center', weight: 800 }); txt('2', 44, -74, 66, PR.creamL, { align: 'center', weight: 800 }); txt('1', 200, 30, 66, PR.creamL, { align: 'center', weight: 800 }); ctx.globalAlpha = 1; } });
  prStamp('1 : 2 : 4', 420, 1000, PR.redD, tr + 0.05, { size: 62, rot: -0.06 });
  ME({ arm2: 1.7 + 0.12 * Math.sin(TT * 5), mood: 'proud' });
  prSign('ONE PLAN, ONE BRICK', KICK); prChips();
};
SCENES.wells = () => {   // a woman draws water; the counter runs to 700
  const tw = VW('wells', 'seven').t0;
  phPush(() => { phSky('#e6c99a', '#f3e3c2', { h: 900 }); for (const [x, y, w, h, s] of [[-40, 1010, 300, 420, 21], [250, 1010, 260, 520, 22], [520, 1010, 300, 440, 23], [810, 1010, 320, 520, 24]]) phHouse(x, y, w, h, PH.mud, s, { top: s % 2 }); phGround(1010, '#d3ad78'); const up = Math.sin(TT * 3.2); ctx.save(); ctx.strokeStyle = '#6b4a2f'; ctx.lineWidth = 7; ctx.beginPath(); ctx.moveTo(560, 860 + 30 * up); ctx.lineTo(560, 1190); ctx.stroke(); ctx.restore(); phPerson(730, 1240, { who: 'woman', s: 0.78, key: 'wm', flip: true, arm: 1.1 + 0.25 * up, arm2: 1.0 + 0.25 * up, talk: false, mood: 'happy' }); phWell(560, 1200, 1.35); phPot(280, 1240, 0.9, '#b5653c'); phPot(180, 1270, 0.7, '#8a4a2f'); }, { to: 1.07, x: 480, y: 1050 });
  prCounter('WELLS', countUp(tw - 0.1, 0.9, 0, 700), 300, 620, { w: 380, h: 220, s: phIn(tw - 0.2, 0.35), rot: -0.05, big: 120 });
  ME({ arm2: 1.6, mood: TT > tw ? 'wow' : 'happy' });
  prSign('ABOUT 700 WELLS', KICK); prChips();
};
SCENES.drain = () => {   // the street cut open: the water runs, one cover lifts off, a boy looks in
  const tl = VW('drain', 'lift').t0, tc = VW('drain', 'clean').t0;
  phPush(() => { phSky('#e6c99a', '#f3e3c2', { h: 900 }); for (const [x, y, w, h, s] of [[-40, 860, 280, 360, 31], [230, 860, 300, 450, 32], [530, 860, 280, 380, 33], [800, 860, 320, 450, 34]]) phHouse(x, y, w, h, PH.mudL, s, { top: s % 2 }); phDrain(60, 900, 720, { h: 330, open: ev(tl, 0.35), lift: 3 }); phPerson(180, 890, { who: 'boy', s: 0.5, key: 'by', talk: false, look: 14, arm: 0.9 * ev(tl, 0.3), mood: TT > tl ? 'wow' : 'neutral' }); }, { to: 1.06, x: 420, y: 980 });
  if (TT > tc) { const k = phIn(tc, 0.3); withT(690, 740, 0.12, k, () => { pp(pR(-9, -150, 18, 230, 6), PR.wood, { key: 'brsh', sb: 6, sy: 3 }); pp(pR(-46, 70, 92, 44, 6), PH.sandL, { key: 'brs2', sb: 6, sy: 3 }); }); }
  ME({ arm2: 2.0 - 0.6 * ev(tl, 0.3), mood: TT > tl ? 'happy' : 'neutral' });
  prSign('LIFT IT OFF, CLEAN IT', KICK); prChips();
};
SCENES.pool = () => {   // the great bath, a swimmer, 12 m
  const tm = VW('pool', 'twelve').t0;
  phPush(() => { day(); for (const [x, y, w, h, s] of [[-40, 880, 300, 330, 41], [250, 880, 280, 260, 42], [520, 880, 300, 300, 43], [810, 880, 320, 340, 44]]) phHouse(x, y, w, h, PH.mud, s, { door: false }); phGround(880, '#d9b27c'); phTree(70, 980, 0.9, 'palm'); phBath(450, 1000, 800); const sx = 330 + 60 * Math.sin(TT * 1.6); pp(pE(sx, 1150, 34, 36), PH.skin, { key: 'swh', sb: 5, sy: 3 }); pp(pA(sx, 1142, 36, Math.PI, TAU), PH.hair, { key: 'swh2', shadow: false }); ctx.save(); ctx.strokeStyle = 'rgba(255,255,255,0.8)'; ctx.lineWidth = 6; ctx.lineCap = 'round'; ctx.beginPath(); ctx.ellipse(sx, 1172, 66, 13, 0, 0, TAU); ctx.stroke(); ctx.restore(); }, { to: 1.07, x: 440, y: 1020 });
  phYear('12 m', 'LONG', 300, 620, tm, { s: 1.0 });
  ME({ arm2: 1.8, mood: 'happy' });
  prSign('A PUBLIC POOL', KICK); prChips();
};
SCENES.unread = () => {   // an old seal in the dark; the stamp lands on "nobody"
  const tn = VW('unread', 'nobody').t0;
  phPush(() => { phSky('#1e2440', '#3b3350', { h: 1500, stars: 46, seed: 5 }); phRidge(1240, '#2b2a44', 6, { soft: true, amp: 80 }); phSeal(410, 830, 1.35 * phIn(E0 + 0.05, 0.4), { rot: -0.05 + 0.02 * Math.sin(TT * 1.4) }); }, { to: 1.1, x: 410, y: 830 });
  for (const [x, y, s, d] of [[120, 560, 90, 0], [720, 620, 110, 0.15], [150, 1130, 100, 0.3], [690, 1080, 80, 0.45]]) withT(x, y + 10 * Math.sin(TT * 2 + d * 9), 0.1, phIn(tn + d, 0.3), () => txt('?', 0, 0, s, '#f2c94c', { align: 'center', weight: 800 }));
  prStamp('UNREAD', 420, 1180, PR.red, tn, { size: 78, rot: -0.09 });
  ME({ arm2: 1.5, mood: 'wow' });
  prSign('NOBODY CAN READ IT', KICK); prChips();
};
SCENES.ask = () => {   // the storyteller turns to you, the speech bubble asks
  phPush(() => { day(); phRidge(860, '#c9a878', 3, { soft: true, amp: 90, step: 320 }); phCity(1200, { c: '#c07a4e' }); phGround(1210, PH.sand); phTree(120, 1300, 0.7, 'palm'); }, { from: 1.09, to: 1, x: 470, y: 1000 });
  phBubble(420, 780, 640, 'WHAT WOULD YOU ASK?', E0 + 0.1, { h: 170, tx: 220, tail: 90, size: 60 });
  ME({ arm2: 0.9, look: -4, mood: 'happy' });
  prSign('YOUR TURN', KICK); prChips();
};

// =====================================================================
//  SHOTS + TIMELINE: one shot per line (in script order); SPLITS = [[lineId, word, n, sceneKey]] cut again on a word
// =====================================================================
const SPLITS = [];
function SFX_CUES() {
  const c = [{ k: 'thud', t: VW('hook', 'four').t0 + 0.1 }, { k: 'pop', t: VW('where', 'mohenjodaro').t0 }, { k: 'thud', t: VW('brick', 'same').t0 + 0.2 }];
  for (let i = 0; i < 9; i++) c.push({ k: 'pop', t: VW('brick', 'streets').t0 + 0.12 * (i % 5) });
  for (let i = 1; i < 10; i++) c.push({ k: 'tick', t: VW('wells', 'seven').t0 - 0.1 + 0.9 * (1 - Math.cbrt(1 - i / 10)) });
  c.push({ k: 'pop', t: VW('drain', 'lift').t0 }, { k: 'thud', t: VW('pool', 'twelve').t0 + 0.1 }, { k: 'thud', t: VW('unread', 'nobody').t0 + 0.16 }, { k: 'pop', t: VL('ask').t0 });
  return c.filter((q) => Number.isFinite(q.t));
}
const SHOT_LIST = VOICE.lines.map((l, i) => [i === 0 ? 0 : CUT(l.id), l.id])
  .concat(SPLITS.map(([id, w, n, key]) => [VW(id, w, n).t0 - 0.08, key])).sort((a, b) => a[0] - b[0]);
const ERA_LIST = SHOT_LIST.map(([t0, sc], i) => [t0, i + 1 < SHOT_LIST.length ? SHOT_LIST[i + 1][0] : DURATION, () => SCENES[sc]()]);
const TIMELINE = {
  width: W, height: H, fps: FPS, duration: DURATION, frames: NFRAMES, loop: LOOP_T, safe: SAFE, format: 'voice-cut',
  shots: SHOT_LIST.map(([t0, sc], i) => ({ id: i + 1, key: sc, era: i, t0, t1: ERA_LIST[i][1], title: sc })),
  cuts: SHOT_LIST.slice(1).map(([t0]) => t0), morphs: [], cues: {},
  acts: [{ name: 'reel', role: 'journey', t0: 0, t1: DURATION }],
  board: SHOT_LIST.map(([t0, sc], i) => ({ t: (t0 + ERA_LIST[i][1]) / 2 + 0.3, title: sc, sound: '', next: 'cut' })),
  narration: VOICE.lines.map((l) => ({ t0: l.t0, t1: l.t1, text: l.text })),
};
window.TIMELINE = TIMELINE;
