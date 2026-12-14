#!/usr/bin/env node
// Offline test bench for the microphone detector of music/golden-hour.
// It runs the detector and the game's own matching code (both read straight from the lesson's
// index.html) against audio with known content, so changes can be judged without anyone playing.
//
//   node scripts/mic-bench/bench.js                 all suites, both splits
//   node scripts/mic-bench/bench.js --suite player  one suite: own | player | video | guitarset | negatives | strum
//   node scripts/mic-bench/bench.js --detector f.js  try a detector variant (class PluckDetector between DETECTOR markers)
//   node scripts/mic-bench/bench.js --json out.json  also write the numbers as JSON
//
// Data (all optional, missing parts are skipped):
//   scripts/mic-bench/raw/               public audio, fetched by fetch.py (GuitarSet, ESC-50, LibriSpeech)
//   music/golden-hour/raw/calib/         the 21 local calibration takes (speech, typing, single notes, ...)
//   music/golden-hour/_local/truth.json  onsets in those takes whose measured pitch is the intended note
const fs = require('fs'), path = require('path');
const ROOT = path.join(__dirname, '../..'), LESSON = path.join(ROOT, 'music/golden-hour'), RAW = path.join(__dirname, 'raw'), OWN = path.join(LESSON, 'raw/calib');
const arg = (k, d) => { const i = process.argv.indexOf(k); return i < 0 ? d : process.argv[i + 1]; };
const SUITES = (arg('--suite', 'own,player,video,guitarset,negatives,strum')).split(','), VERBOSE = process.argv.includes('-v');
const SR = 44100, html = fs.readFileSync(path.join(LESSON, 'index.html'), 'utf8');
const cut = (a, b) => html.slice(html.indexOf(a), html.indexOf(b));
// Lesson code: musical data and chart builder, detector, and the pure matching helpers.
const music = new Function(cut('const TUNING', '/* ───────────── Persistence') + '; return { TUNING, CAPO, CH, STAGES, ALLQ, buildChart, segAt, chordMidis, mf };')();
const { TUNING, CAPO, CH, ALLQ, buildChart, segAt, chordMidis, mf } = music;
const hearing = new Function('TUNING', 'CAPO', 'chordMidis', cut('class PluckDetector {', 'async function micStart()') + '; return { PluckDetector, matchHeard: typeof matchHeard === "function" ? matchHeard : null };')(TUNING, CAPO, chordMidis);
let PluckDetector = hearing.PluckDetector;
if (arg('--detector')) { const s = fs.readFileSync(arg('--detector'), 'utf8'); PluckDetector = new Function(s.split('/*DETECTOR-START*/')[1].split('/*DETECTOR-END*/')[0] + '; return PluckDetector')(); }
const OLD = !PluckDetector.prototype.setFocus;      // detector before "hear first": needs candidates, reports only those

/* ── small helpers ── */
function rng(seed) { let a = seed >>> 0; return () => { a |= 0; a = a + 0x6D2B79F5 | 0; let t = Math.imul(a ^ a >>> 15, 1 | a); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; }; }
const gauss = r => Math.sqrt(-2 * Math.log(r() + 1e-12)) * Math.cos(2 * Math.PI * r());
const f32 = p => { const b = fs.readFileSync(p); return new Float32Array(b.buffer, b.byteOffset, b.length / 4); };
const rms = x => { let s = 0; for (let i = 0; i < x.length; i++) s += x[i] * x[i]; return Math.sqrt(s / Math.max(1, x.length)); };
const db = v => 20 * Math.log10(v + 1e-12);
const has = p => fs.existsSync(p);
const own = n => f32(path.join(OWN, n + '.f32'));
const HAVE_OWN = has(path.join(OWN, 'n_silence.f32'));
const room = HAVE_OWN ? own('n_silence') : Float32Array.from({ length: SR * 6 }, () => (Math.random() * 2 - 1) * 1e-3);
const roomRms = rms(room);
const manifest = has(path.join(RAW, 'manifest.json')) ? JSON.parse(fs.readFileSync(path.join(RAW, 'manifest.json'), 'utf8')) : {};
const clips = (kind, split, f) => Object.entries(manifest).filter(([n, m]) => m.kind === kind && (!split || m.split === split) && (!f || f(m, n))).map(([n, m]) => Object.assign({ name: n }, m));
function resample(x, ratio) { const n = Math.floor(x.length / ratio), y = new Float32Array(n); for (let i = 0; i < n; i++) { const p = i * ratio, k = Math.floor(p), f = p - k; y[i] = x[k] * (1 - f) + (x[k + 1] || 0) * f; } return y; }
function highpass(x, fc) { const y = new Float32Array(x.length), w = 2 * Math.PI * fc / SR, al = Math.sin(w) / 1.414, c = Math.cos(w), b0 = (1 + c) / 2, b1 = -(1 + c), a0 = 1 + al, a1 = -2 * c, a2 = 1 - al; let x1 = 0, x2 = 0, y1 = 0, y2 = 0; for (let i = 0; i < x.length; i++) { const v = (b0 * x[i] + b1 * x1 + b0 * x2 - a1 * y1 - a2 * y2) / a0; x2 = x1; x1 = x[i]; y2 = y1; y1 = v; y[i] = v; } return y; }
function mixAt(x, noise, snrDb, r) {      // add `noise` (looped from a random position) so that guitar rms / noise rms = snr
  const y = Float32Array.from(x), g = rms(x) / (rms(noise) + 1e-12) * Math.pow(10, -snrDb / 20), o = Math.floor(r() * noise.length);
  for (let i = 0; i < y.length; i++) y[i] += noise[(o + i) % noise.length] * g; return y;
}

/* ── running the detector ── */
// Returns heard events {t, kind: 'note'|'strum', midi} with t relative to the start of `x`. The take always
// starts after the recorded room silence, as in real use where the microphone is on before anyone plays.
function listen(x, { focus = [], filter = null, mode = 'pluck', careful = false, strumGap = 0.11, modeAt = null, why = null, probe = null } = {}) {
  const det = new PluckDetector(SR); det.careful = careful; det.strumGap = strumGap;
  const cand = focus.map(m => ({ id: m, f: mf(m) }));
  if (OLD) det.setCandidates(cand.length ? cand : det.notes && det.notes.length ? det.notes : Array.from({ length: 37 }, (_, k) => ({ id: 40 + k, f: mf(40 + k) })));
  else det.setFocus(cand);
  det.setMode(mode);
  for (let i = 0; i < room.length; i += 128) det.push(room.subarray(i, i + 128), () => {});
  const off = det.w / SR, out = [];
  if (filter) det.filter = (t, id) => filter(t - off, id);
  if (probe) det.probe = (t, midi, x, ok) => probe.push({ t: t - off, midi, ok, x: Array.from(x) });
  if (why) det.why = (t, r, b, w, ev) => why.push({ t: t - off, r, best: b && b.id, win: w && w.id, ev });
  const emit = e => out.push(OLD ? { t: e.t - off, kind: e.string === null ? 'strum' : 'note', midi: e.string, sure: true } : { t: e.t - off, kind: e.kind, midi: e.midi, cents: e.cents, sure: e.kind === 'strum' || e.sure });
  const t0 = process.hrtime.bigint();
  for (let i = 0; i < x.length; i += 128) { if (modeAt) det.setMode(modeAt(i / SR)); det.push(x.subarray(i, Math.min(x.length, i + 128)), emit); }
  for (let i = 0; i < SR / 2; i += 128) det.push(room.subarray(i, i + 128), emit);
  listen.cpu += Number(process.hrtime.bigint() - t0) / 1e9; listen.audio += x.length / SR;
  return out;
}
listen.cpu = 0; listen.audio = 0;
const out = {}, rows = [];
const row = (suite, name, value, note = '') => { rows.push([suite, name, value, note]); (out[suite] = out[suite] || {})[name] = value; };
const pct = (a, b) => b ? Math.round(100 * a / b) + ' %' : 'n/a';

/* ── suite: own takes (regression) ── */
function suiteOwn() {
  if (!HAVE_OWN || !has(path.join(LESSON, '_local/truth.json'))) return row('own', 'skipped', 'no local takes');
  const T = JSON.parse(fs.readFileSync(path.join(LESSON, '_local/truth.json'), 'utf8'));
  // file -> [chord context for the focus, note actually played]. s_le3 and s_d2 were fretted one fret low.
  const SING = { s_d0: ['open', 53], s_g0: ['open', 58], s_b0: ['open', 62], s_e0: ['open', 67], s_a0: ['A7', 48], s_g2: ['Dsus2', 60], s_b3: ['Dsus2', 65], s_b2: ['Dmaj7', 64], s_e2: ['Dmaj7', 69], s_le3: ['Gp', 45], s_d2: ['A7', 54] };
  let hit = 0, tot = 0, wrong = 0, extra = 0;
  for (const [n, [ck, played]] of Object.entries(SING)) {
    if (OLD && !chordMidis(ck).some(c => c.midi === played)) continue;      // the old detector cannot report an unexpected note
    const ev = listen(own(n), { focus: chordMidis(ck).map(c => c.midi), careful: true }), used = new Set();
    for (const t of T[n]) { const c = ev.find(e => !used.has(e) && Math.abs(e.t - t) < 0.15); if (c) { used.add(c); if (c.midi === played) hit++; else wrong++; } }
    tot += T[n].length; extra += ev.length - used.size;
    if (VERBOSE) console.log('  own', n, ev.map(e => e.midi).join(' '));
  }
  row('own', 'single plucks identified', `${hit}/${tot}`, `${wrong} as another note, ${extra} events outside the plucks`);
  for (const careful of [true, false]) {
    let n = 0, s = 0, dur = 0;
    for (const f of ['n_speech', 'n_typing', 'n_noise']) { const x = own(f); n += listen(x, { focus: [53, 58, 62, 67], careful }).length; s += listen(x, { mode: 'strum' }).length; dur += x.length / SR; }
    row('own', `false notes in ${Math.round(dur)} s talk/typing/noise, ${careful ? 'careful' : 'timed'}`, n, careful ? `false strums ${s}` : '');
  }
}

/* ── the virtual player: lesson charts rendered from real plucks of the local guitar ── */
let BANK = null;
function bank() {
  if (BANK) return BANK;
  const T = JSON.parse(fs.readFileSync(path.join(LESSON, '_local/truth.json'), 'utf8')), src = { 53: 's_d0', 58: 's_g0', 62: 's_b0', 67: 's_e0', 48: 's_a0', 60: 's_g2', 65: 's_b3', 64: 's_b2', 69: 's_e2', 45: 's_le3', 54: 's_d2' };
  BANK = {};
  for (const [m, f] of Object.entries(src)) {
    const x = own(f), on = T[f]; BANK[m] = [];
    on.forEach((t, k) => {
      const a = Math.round((t - 0.015) * SR), b = Math.min(x.length, k + 1 < on.length ? Math.round((on[k + 1] - 0.05) * SR) : x.length, a + Math.round(1.3 * SR));
      if (b - a < SR * 0.4) return;
      const s = Float32Array.from(x.subarray(a, b)), fade = Math.round(0.04 * SR);
      for (let i = 0; i < fade; i++) s[s.length - 1 - i] *= i / fade;
      BANK[m].push(s);
    });
  }
  // The single-note takes were plucked with very different force. In the pattern takes the strings are within a few dB
  // of each other, except the open G string, which sits on the body resonance and comes out about 12 dB louder.
  // Bring every note to that balance (loudness of the first 0.3 s).
  const head = x => rms(x.subarray(0, Math.round(0.3 * SR)));
  for (const m of Object.keys(BANK)) for (const smp of BANK[m]) { const g = 0.035 * (m === '58' ? 4 : 1) / (head(smp) + 1e-9); for (let i = 0; i < smp.length; i++) smp[i] *= g; }
  return BANK;
}
// A pluck of any note: a recorded one if available, otherwise the nearest recorded note resampled (at most 2 semitones).
function pluckSample(m, r) {
  const B = bank(); if (B[m] && B[m].length) return B[m][Math.floor(r() * B[m].length)];
  let best = null; for (const k of Object.keys(B)) if (B[k].length && (best === null || Math.abs(k - m) < Math.abs(best - m))) best = +k;
  return resample(B[best][Math.floor(r() * B[best].length)], Math.pow(2, (m - best) / 12));
}
// Renders a chart as a player would sound. mistakes: probability per pick of {fret: one fret low, string: neighbouring
// chord string, skip: nothing}. Returns the audio and what was really played.
function perform(chart, bpm, { seed = 1, jitter = 0.012, mistakes = {}, lead = 1.5 } = {}) {
  const r = rng(seed), slot = 60 / bpm / 4, x = new Float32Array(Math.round((lead + chart.slots * slot + 1.6) * SR)), played = [], tail = {};
  for (let i = 0; i < x.length; i++) x[i] = room[i % room.length];
  const put = (m, string, t, gain) => {
    const s = pluckSample(m, r), a = Math.round(t * SR);
    if (tail[string]) { const [pa, ps, pg] = tail[string], f = Math.round(0.015 * SR); for (let i = Math.max(0, a - pa); i < ps.length && pa + i < x.length; i++) x[pa + i] -= ps[i] * pg * Math.min(1, (pa + i - a) / f); }   // re-plucked string: the old note stops
    for (let i = 0; i < s.length && a + i < x.length; i++) x[a + i] += s[i] * gain;
    tail[string] = [a, s, gain];
  };
  for (const e of chart.ev) {
    e.t = lead + e.slot * slot; e.state = 0;
    const t = e.t + gauss(r) * jitter, g = Math.pow(10, gauss(r) * 2 / 20);
    if (e.kind === 'pick') {
      const u = r(); let m = e.midi, string = e.string, what = 'right';
      if (u < (mistakes.skip || 0)) { played.push({ t, e, what: 'skip' }); continue; }
      if (u < (mistakes.skip || 0) + (mistakes.fret || 0) && e.fret > 0) { m = e.midi - 1; what = 'fret'; }
      else if (u < (mistakes.skip || 0) + (mistakes.fret || 0) + (mistakes.string || 0)) { const o = chordMidis(e.chord).filter(c => Math.abs(c.string - e.string) === 1 && c.midi !== e.midi); if (o.length) { const c = o[Math.floor(r() * o.length)]; m = c.midi; string = c.string; what = 'string'; } }
      put(m, string, t, g); played.push({ t, e, midi: m, string, what });
    } else {
      let notes = chordMidis(e.chord); if (e.dir === 'U') notes = notes.slice(-4).reverse();
      notes.forEach((c, k) => put(c.midi, c.string, t + k * (0.008 + r() * 0.006), g * (e.dir === 'U' ? 0.55 : 0.9)));
      played.push({ t, e, what: 'right' });
    }
  }
  return { x, played, slot };
}
// Plays the heard events through the game's own matching (matchHeard) and counts what the player would see.
function judge(chart, heard, slot, lagAdapt = true) {
  const win = k => Math.min(k === 'strum' ? 0.13 : 0.11, 0.46 * slot); let lag = 0.02; const res = { hit: 0, fret: 0, string: 0, other: 0, stray: 0, errs: [] };
  for (const h of heard.slice().sort((a, b) => a.t - b.t)) {
    const hh = Object.assign({}, h, { t: h.t - lag });
    let m;
    if (hearing.matchHeard && !OLD) m = hearing.matchHeard(chart, hh, 0, win);
    else { m = { e: null, verdict: 'none' }; for (const e of chart.ev) { const d = Math.abs(e.t - hh.t); if (e.state === 0 && d <= win(e.kind) && (e.kind === 'strum' ? h.kind === 'strum' : h.kind === 'note' && h.midi === e.midi) && (!m.e || d < Math.abs(m.e.t - hh.t))) m = { e, verdict: 'hit' }; } }
    if (m.e && (m.verdict === 'hit' || m.verdict === 'fret')) { m.e.state = 1; m.e.verdict = m.verdict; res[m.verdict]++; const err = hh.t - m.e.t; res.errs.push(err); if (lagAdapt) lag = Math.min(0.22, Math.max(-0.03, lag + 0.2 * err)); }
    else if (m.verdict === 'string') res.string++; else if (m.verdict === 'other') res.other++; else res.stray++;
  }
  return res;
}
function suitePlayer() {
  if (!HAVE_OWN || !has(path.join(LESSON, '_local/truth.json'))) return row('player', 'skipped', 'no local takes');
  const speech = clips('speech', 'test').slice(0, 6).map(c => f32(path.join(RAW, c.name + '.f32'))), typing = clips('noise', 'test', m => m.category === 'keyboard_typing').slice(0, 6).map(c => f32(path.join(RAW, c.name + '.f32')));
  const cat = a => { const n = a.reduce((s, x) => s + x.length, 0), y = new Float32Array(n); let o = 0; for (const x of a) { y.set(x, o); o += x.length; } return y; };
  const SP = speech.length ? cat(speech) : null, TY = typing.length ? cat(typing) : null;
  // Timed picking quests at their own tempo and at the original 81 BPM, as the lesson plays them.
  const quests = ALLQ.filter(q => q.type !== 'free' && q.parts.every(p => p.kind === 'pick')), strumQ = ALLQ.filter(q => q.parts.some(p => p.kind === 'strum'));
  const cents = c => x => resample(x, Math.pow(2, c / 1200));
  const conds = [['clean', x => x], ['guitar 30 cents flat', cents(-30)], ['guitar 45 cents flat', cents(-45)], ['guitar 30 cents sharp', cents(30)], ['bass cut below 250 Hz', x => highpass(x, 250)]];
  if (SP) conds.push(['someone talking, 10 dB below the guitar', (x, r) => mixAt(x, SP, 10, r)], ['someone talking as loud as the guitar', (x, r) => mixAt(x, SP, 0, r)]);
  if (TY) conds.push(['typing, 10 dB below the guitar', (x, r) => mixAt(x, TY, 10, r)]);
  const play = (q, bpm, seed, fx, mistakes, ratio = 1) => {
    const chart = buildChart(q.parts, q.reps || 1), p = perform(chart, bpm, { seed, mistakes }), r = rng(seed * 7 + 1), x = fx(p.x, r);
    const ids = [...new Set(chart.ev.filter(e => e.kind === 'pick').map(e => e.midi))];
    const slotAt = t => (t * ratio - 1.5) / p.slot;
    const why = process.env.DBG === q.id + ':' + bpm ? [] : null;
    const heard = listen(x, { why, focus: ids, filter: (t, id) => chordMidis(segAt(chart, slotAt(t) + 0.3).chord).some(c => c.midi === id), modeAt: t => segAt(chart, slotAt(t) + 0.5).kind === 'strum' ? 'strum' : 'pluck', strumGap: Math.min(0.22, Math.max(0.09, 0.6 * p.slot)) });
    heard.forEach(h => { h.t *= ratio; });
    const res = judge(chart, heard, p.slot);
    if (why) { console.log('DEBUG', q.id, bpm, 'bpm'); const N = ['C','C#','D','D#','E','F','F#','G','G#','A','A#','B'], nm = m => m == null ? '-' : N[m % 12] + (Math.floor(m / 12) - 1);
      for (const e of chart.ev) { const near = heard.filter(h => Math.abs(h.t - e.t) < 0.1).map(h => h.kind === 'strum' ? 'strum' : nm(h.midi) + '@' + Math.round((h.t - e.t) * 1000)), rj = why.filter(w => Math.abs(w.t - e.t) < 0.1).map(w => { const x = w.ev && w.ev.get(e.midi); return w.r + ':' + nm(w.best) + '@' + Math.round((w.t - e.t) * 1000) + (x ? '[exp ' + (x.why || 'ok') + ' rise ' + (10 * Math.log10((x.cPost + 1e-15) / (x.cPre + 1e-15))).toFixed(0) + 'dB sus ' + (x.cLate / (x.cPost + 1e-15)).toFixed(2) + ']' : '[exp not looked at]'); });
        console.log(' ', String(e.slot).padStart(3), e.kind === 'pick' ? e.finger + ' ' + nm(e.midi).padEnd(4) : e.dir + ' strum', e.state === 1 ? 'OK  ' : 'MISS', 'heard', near.join(' ') || '-', '| rejects', rj.join(' ') || '-'); } }
    return { chart, p, res };
  };
  for (const [cname, fx] of conds) {
    let hit = 0, tot = 0, stray = 0, wrongMsg = 0; const errs = [];
    const cm = /(\d+) cents (flat|sharp)/.exec(cname), ratio = cm ? Math.pow(2, (cm[2] === 'flat' ? -1 : 1) * cm[1] / 1200) : 1;
    quests.forEach((q, k) => { for (const bpm of [q.bpm, 81]) { const { chart, res } = play(q, bpm, 100 + k, fx, {}, ratio); hit += res.hit + res.fret; tot += chart.ev.length; stray += res.stray; wrongMsg += res.string + res.other + res.fret; errs.push(...res.errs); } });
    const mean = errs.reduce((a, b) => a + b, 0) / Math.max(1, errs.length), sd = Math.sqrt(errs.reduce((a, b) => a + (b - mean) ** 2, 0) / Math.max(1, errs.length));
    row('player', `picking quests, ${cname}`, `${hit}/${tot} (${pct(hit, tot)})`, `${wrongMsg} false "wrong note" messages, timing spread ${Math.round(sd * 1000)} ms`);
  }
  // Step quests have no clock: the detector pays closest attention to the one note that is next.
  { let heardN = 0, tot = 0;
    for (const q of ALLQ.filter(q => q.type === 'step')) for (const bpm of [40, 56]) {
      const chart = buildChart(q.parts, q.reps || 1), p = perform(chart, bpm, { seed: 31 + bpm, jitter: 0.03 }), notes = p.played.filter(n => n.midi);
      const next = t => { let b = notes[0]; for (const n of notes) if (Math.abs(n.t - t) < Math.abs(b.t - t)) b = n; return b.midi; };
      const heard = listen(p.x, { focus: [...new Set(chart.ev.map(e => e.midi))], filter: (t, id) => id === next(t) });
      for (const n of notes) { tot++; if (heard.some(h => h.midi === n.midi && Math.abs(h.t - n.t) < 0.1)) heardN++; }
    }
    row('player', 'step quests (no clock): pattern notes heard', `${heardN}/${tot} (${pct(heardN, tot)})`);
    const sp = clips('speech', 'test'); let fa = 0, dur = 0;
    for (const c of sp) { let x = f32(path.join(RAW, c.name + '.f32')); const k = roomRms * Math.pow(10, 33 / 20) / rms(x); x = x.map((v, i) => v * k + room[i % room.length]); fa += listen(x, { focus: [53], filter: (t, id) => id === 53 }).filter(h => h.midi === 53).length; dur += x.length / SR; }
    if (dur) row('player', 'step quests: false advances per minute of loud talking', (fa / dur * 60).toFixed(1)); }
  // Mistakes on purpose: does the game see them for what they are?
  { let fretSeen = 0, fretMade = 0, strSeen = 0, strMade = 0, rightHit = 0, rightTot = 0;
    quests.forEach((q, k) => { const { chart, p, res } = play(q, q.bpm, 500 + k, x => x, { fret: 0.12, string: 0.1 });
      for (const pl of p.played) { if (pl.what === 'fret') { fretMade++; if (pl.e.verdict === 'fret') fretSeen++; } else if (pl.what === 'string') strMade++; else if (pl.what === 'right') { rightTot++; if (pl.e.verdict === 'hit') rightHit++; } }
      strSeen += res.string; });
    row('player', 'with mistakes: right notes counted', `${rightHit}/${rightTot} (${pct(rightHit, rightTot)})`);
    row('player', 'with mistakes: wrong fret recognised as such', `${fretSeen}/${fretMade}`, OLD ? 'old detector cannot report this' : '');
    row('player', 'with mistakes: wrong string recognised as such', `${strSeen}/${strMade}`, OLD ? 'old detector cannot report this' : ''); }
  // Strumming and the full song with the change from picking to strumming.
  { let hit = 0, tot = 0, stray = 0, lastPick = 0, lastPickTot = 0;
    strumQ.forEach((q, k) => { for (const bpm of [q.bpm, 81]) { const { chart, res } = play(q, bpm, 900 + k, x => x, {});
      hit += res.hit; tot += chart.ev.length; stray += res.stray + res.other + res.string;
      chart.ev.forEach((e, i) => { if (e.kind === 'pick' && chart.ev[i + 1] && chart.ev[i + 1].kind === 'strum') { lastPickTot++; if (e.state === 1) lastPick++; } }); } });
    row('player', 'strumming and full-song quests', `${hit}/${tot} (${pct(hit, tot)})`, `${stray} other reports`);
    if (lastPickTot) row('player', 'last picked note before the strumming starts', `${lastPick}/${lastPickTot}`); }
}

/* ── suite: GuitarSet, other players and another guitar ── */
function suiteGuitarset() {
  for (const split of ['dev', 'test']) {
    const cs = clips('guitar', split, m => m.style === 'solo'); if (!cs.length) { row('guitarset', `${split}: skipped`, 'no data'); continue; }
    for (const level of [30, 40]) {
      let hit = 0, tot = 0, rep = 0, okRep = 0, onsetOnly = 0;
      for (const c of cs) {
        const x = f32(path.join(RAW, c.name + '.f32')), g = roomRms * Math.pow(10, level / 20) / rms(x), y = new Float32Array(x.length); for (let i = 0; i < x.length; i++) y[i] = x[i] * g + room[i % room.length];
        const notes = c.notes.map(([t, v]) => ({ t, m: Math.round(v) })).filter(n => n.m >= 40 && n.m <= 76);
        const ev = listen(y, { focus: [...new Set(notes.map(n => n.m))] }).filter(e => e.kind === 'note'), used = new Set();
        for (const n of notes) { const e = ev.find(e => !used.has(e) && e.midi === n.m && Math.abs(e.t - n.t) <= 0.085); if (e) { used.add(e); hit++; } else if (ev.some(e => Math.abs(e.t - n.t) <= 0.085)) onsetOnly++; }
        tot += notes.length; rep += ev.length; okRep += used.size;
      }
      row('guitarset', `${split}, solos at ${level} dB over the room: notes found`, `${hit}/${tot} (${pct(hit, tot)})`, `${pct(okRep, rep)} of ${rep} reports correct; ${onsetOnly} more heard with another pitch`);
    }
  }
}

/* ── suite: sounds that are not a guitar ── */
function suiteNegatives() {
  for (const split of ['dev', 'test']) {
    const groups = { speech: clips('speech', split) }; for (const c of clips('noise', split)) (groups[c.category] = groups[c.category] || []).push(c);
    for (const [g, cs] of Object.entries(groups)) {
      if (!cs.length) continue; let careful = 0, timed = 0, strum = 0, dur = 0;
      for (const c of cs) {
        let x = f32(path.join(RAW, c.name + '.f32')); if (g === 'speech') { const k = roomRms * Math.pow(10, 33 / 20) / rms(x); x = x.map(v => v * k); }
        const y = new Float32Array(x.length); for (let i = 0; i < x.length; i++) y[i] = x[i] + room[i % room.length];
        careful += listen(y, { focus: [53, 58, 62, 67], careful: true }).length; timed += listen(y, { focus: [53, 58, 62, 67] }).length; strum += listen(y, { mode: 'strum' }).length; dur += x.length / SR;
      }
      const pm = n => (n / dur * 60).toFixed(1);
      row('negatives', `${split}, ${g.replace(/_/g, ' ')} (${Math.round(dur)} s): false per minute`, `notes ${pm(careful)} careful / ${pm(timed)} timed, strums ${pm(strum)}`);
    }
  }
}

/* ── suite: strumming ── */
function suiteStrum() {
  if (HAVE_OWN) {
    const TD = [1.64, 4.18, 6.20, 8.08, 9.50], ev = listen(own('t_down'), { mode: 'strum', strumGap: 0.22 }), used = new Set(); let th = 0;
    for (const p of TD) { const c = ev.find(e => !used.has(e) && Math.abs(e.t - p) < 0.2); if (c) { used.add(c); th++; } }
    row('strum', 'own slow strokes found', `${th}/5`, `${ev.length - th} extra`);
    row('strum', 'own strumming pattern, strokes reported', listen(own('t_pattern'), { mode: 'strum' }).length, 'about 44 played');
    // five decaying 440 Hz beeps must not pass as strums
    const beep = new Float32Array(SR * 6); for (let k = 0; k < 5; k++) for (let i = 0; i < SR * 0.6; i++) beep[SR * (0.5 + k) + i] += 0.2 * Math.exp(-i / (SR * 0.25)) * Math.sin(2 * Math.PI * 440 * i / SR);
    for (let i = 0; i < beep.length; i++) beep[i] += room[i % room.length];
    row('strum', 'five 440 Hz beeps taken for strums', listen(beep, { mode: 'strum' }).length, 'should be 0');
  }
  for (const split of ['dev', 'test']) {
    const cs = clips('guitar', split, m => m.style === 'comp'); if (!cs.length) continue; let hit = 0, tot = 0, rep = 0;
    for (const c of cs) {
      const x = f32(path.join(RAW, c.name + '.f32')), g = roomRms * Math.pow(10, 35 / 20) / rms(x), y = new Float32Array(x.length); for (let i = 0; i < x.length; i++) y[i] = x[i] * g + room[i % room.length];
      // a stroke: at least three strings starting within 60 ms
      const on = c.notes.map(n => ({ t: n[0], s: n[2] })).sort((a, b) => a.t - b.t), strokes = [];
      for (let i = 0; i < on.length;) { let j = i; const ss = new Set(); while (j < on.length && on[j].t - on[i].t <= 0.06) ss.add(on[j++].s); if (ss.size >= 3) strokes.push(on[i].t); i = j; }
      const ev = listen(y, { mode: 'strum' }), used = new Set();
      for (const t of strokes) { const e = ev.find(e => !used.has(e) && Math.abs(e.t - t) <= 0.1); if (e) { used.add(e); hit++; } }
      tot += strokes.length; rep += ev.length;
    }
    row('strum', `${split}, GuitarSet chord strokes found`, `${hit}/${tot} (${pct(hit, tot)})`, `${rep - hit} other reports (single notes between the chords count here)`);
  }
}

/* ── suite: the cover video the lesson is based on (studio recording, another guitar and player) ── */
function suiteVideo() {
  const p = path.join(RAW, 'yt_cover.f32'); if (!has(p)) return row('video', 'skipped', 'no data');
  const x = f32(p);
  // Intro: two bars of the picking pattern exactly as in the on-screen tab. First note at 3.264 s, a sixteenth lasts 0.1867 s.
  { const chart = buildChart([{ kind: 'pick', bars: 'Dsus2 Dmaj7 | Dsus2 Dmaj7' }]), slot = 0.1867, t0 = 3.264;
    chart.ev.forEach(e => { e.t = t0 + e.slot * slot; e.state = 0; });
    const heard = listen(x.subarray(0, Math.round(9.7 * SR)), { focus: [...new Set(chart.ev.map(e => e.midi))], filter: (t, id) => chordMidis(segAt(chart, (t - t0) / slot + 0.3).chord).some(c => c.midi === id) });
    const res = judge(chart, heard, slot);
    row('video', 'intro, picked notes counted', `${res.hit + res.fret}/${chart.ev.length} (${pct(res.hit + res.fret, chart.ev.length)})`, `${res.string + res.other + res.stray} other reports`); }
  // Chorus: four bars of the strumming pattern, bar starts at 42.285 s, a bar lasts 2.96 s.
  { const chart = buildChart([{ kind: 'strum', bars: 'Em G | D A' }, { kind: 'strum', bars: 'Em G | D A' }]), slot = 2.96 / 16, a = 40;
    chart.ev.forEach(e => { e.t = 42.285 - a + e.slot * slot; e.state = 0; });
    const heard = listen(x.subarray(a * SR, Math.round(54.6 * SR)), { mode: 'strum', strumGap: Math.min(0.22, Math.max(0.09, 0.6 * slot)) });
    // The player's tempo breathes, so a fixed grid loses track after two bars: count the strokes instead.
    const n = heard.filter(h => h.kind === 'strum' && h.t > 42.2 - a && h.t < 42.285 - a + 4 * 2.96 + 0.1).length;
    row('video', 'chorus, strokes reported', `${n}`, `${chart.ev.length} played`); }
}

/* ── labelled decisions for fitting the final weights (train.py) ── */
// Every onset the detector looked at, with its features, and whether a note of that pitch really started there.
function dump(file) {
  const NF = process.argv.includes('--nofocus');      // listen without telling the detector what to expect
  const T = JSON.parse(fs.readFileSync(path.join(LESSON, '_local/truth.json'), 'utf8')), fd = fs.openSync(file, 'w');
  const emit = (split, group, probes, truth, seconds) => {
    // y = 1: a note of that pitch really started there and had not been reported yet. A second look at a note
    // that was already accepted is a duplicate (y = 0); a second look after a rejection is still the note (y = 1).
    const done = new Set(), seen = new Set(); emit.take = (emit.take || 0) + 1;
    for (const p of probes.sort((a, b) => a.t - b.t)) {
      const k = truth.findIndex((n, i) => n.m === p.midi && Math.abs(n.t - p.t) <= 0.07), y = k >= 0 && !done.has(k) ? 1 : 0;
      if (k >= 0) { seen.add(k); if (p.ok) done.add(k); }
      fs.writeSync(fd, JSON.stringify({ s: split, g: group, take: emit.take, y, k, x: p.x.map(v => +v.toFixed(4)) }) + '\n');
    }
    fs.writeSync(fd, JSON.stringify({ s: split, g: group, seconds, truth: truth.length, found: seen.size }) + '\n');
  };
  const cat = a => { const n = a.reduce((s, x) => s + x.length, 0), y = new Float32Array(n); let o = 0; for (const x of a) { y.set(x, o); o += x.length; } return y; };
  for (const split of ['dev', 'test']) {
    const SP = cat(clips('speech', split).slice(0, 6).map(c => f32(path.join(RAW, c.name + '.f32')))), TY = cat(clips('noise', split, m => m.category === 'keyboard_typing').slice(0, 6).map(c => f32(path.join(RAW, c.name + '.f32'))));
    const quests = ALLQ.filter(q => q.type !== 'free' && q.parts.every(p => p.kind === 'pick'));
    for (const seed of split === 'dev' ? [1, 2] : [11]) quests.forEach((q, k) => { for (const bpm of seed === 2 ? [96] : [q.bpm, 81]) for (const [cn, fx, mis] of [['clean', x => x, {}], ['mistakes', x => x, { fret: 0.12, string: 0.1 }], ['talk', (x, r) => mixAt(x, SP, 10, r), {}], ['typing', (x, r) => mixAt(x, TY, 10, r), {}]].slice(0, NF ? 3 : 4)) {
      const chart = buildChart(q.parts, q.reps || 1), p = perform(chart, bpm, { seed: seed * 1000 + k * 10 + bpm, mistakes: mis }), probes = [], x = fx(p.x, rng(seed + k));
      listen(x, NF ? { probe: probes } : { probe: probes, focus: [...new Set(chart.ev.map(e => e.midi))], filter: (t, id) => chordMidis(segAt(chart, (t - 1.5) / p.slot + 0.3).chord).some(c => c.midi === id) });
      emit(split, 'player-' + cn, probes, p.played.filter(n => n.midi).map(n => ({ t: n.t, m: n.midi })), x.length / SR);
    } });
    for (const c of clips('guitar', split, m => m.style === 'solo')) for (const level of [30, 40]) {
      const x = f32(path.join(RAW, c.name + '.f32')), g = roomRms * Math.pow(10, level / 20) / rms(x), y = new Float32Array(x.length); for (let i = 0; i < x.length; i++) y[i] = x[i] * g + room[i % room.length];
      const notes = c.notes.map(([t, v]) => ({ t, m: Math.round(v) })).filter(n => n.m >= 40 && n.m <= 76), probes = [];
      listen(y, { probe: probes, focus: NF ? [] : [...new Set(notes.map(n => n.m))] }); emit(split, 'guitarset', probes, notes, x.length / SR);
    }
    const groups = { speech: clips('speech', split) }; for (const c of clips('noise', split)) (groups[c.category] = groups[c.category] || []).push(c);
    for (const [g, cs] of Object.entries(groups)) for (const c of cs) {
      let x = f32(path.join(RAW, c.name + '.f32')); if (g === 'speech') { const k = roomRms * Math.pow(10, 33 / 20) / rms(x); x = x.map(v => v * k); }
      const y = new Float32Array(x.length); for (let i = 0; i < x.length; i++) y[i] = x[i] + room[i % room.length];
      const probes = []; listen(y, { probe: probes, focus: NF ? [] : [53, 58, 62, 67] }); emit(split, 'neg-' + g, probes, [], x.length / SR);
    }
  }
  // the local takes: dev only (thresholds have seen them before)
  const SING = { s_d0: 53, s_g0: 58, s_b0: 62, s_e0: 67, s_a0: 48, s_g2: 60, s_b3: 65, s_b2: 64, s_e2: 69, s_le3: 45, s_d2: 54 };
  for (const [n, m] of Object.entries(SING)) { const probes = [], x = own(n); listen(x, { probe: probes, focus: NF ? [] : [53, 58, 62, 67] }); emit('dev', 'own-single', probes, T[n].map(t => ({ t, m })), x.length / SR); }
  for (const n of ['n_speech', 'n_typing', 'n_noise']) { const probes = [], x = own(n); listen(x, { probe: probes, focus: NF ? [] : [53, 58, 62, 67] }); emit('dev', 'neg-own', probes, [], x.length / SR); }
  fs.closeSync(fd);
}
if (arg('--dump')) { dump(arg('--dump')); process.exit(0); }
// --render questId:bpm:leadSeconds:out.wav[:mistakes]  the virtual player as a 16-bit wav (for feeding a browser's fake microphone)
if (arg('--render')) {
  const [qid, bpm, lead, file, mis] = arg('--render').split(':'), q = ALLQ.find(x => x.id === qid), chart = buildChart(q.parts, q.reps || 1);
  const p = perform(chart, +bpm, { seed: 4242, lead: +lead, mistakes: mis ? { fret: 0.15, string: 0.12 } : {} }), n = p.x.length, buf = Buffer.alloc(44 + n * 2);
  buf.write('RIFF', 0); buf.writeUInt32LE(36 + n * 2, 4); buf.write('WAVEfmt ', 8); buf.writeUInt32LE(16, 16); buf.writeUInt16LE(1, 20); buf.writeUInt16LE(1, 22); buf.writeUInt32LE(SR, 24); buf.writeUInt32LE(SR * 2, 28); buf.writeUInt16LE(2, 32); buf.writeUInt16LE(16, 34); buf.write('data', 36); buf.writeUInt32LE(n * 2, 40);
  for (let i = 0; i < n; i++) buf.writeInt16LE(Math.round(Math.max(-1, Math.min(1, p.x[i])) * 32767), 44 + i * 2);
  fs.writeFileSync(file, buf);
  console.log(JSON.stringify({ notes: chart.ev.length, seconds: +(n / SR).toFixed(1), mistakes: p.played.filter(x => x.what !== 'right').map(x => x.what + '@' + x.e.slot) }));
  process.exit(0);
}
const run = { own: suiteOwn, player: suitePlayer, video: suiteVideo, guitarset: suiteGuitarset, negatives: suiteNegatives, strum: suiteStrum };
for (const s of SUITES) if (run[s]) run[s]();
row('cost', 'detector CPU', (100 * listen.cpu / Math.max(1e-9, listen.audio)).toFixed(1) + ' % of real time', `${Math.round(listen.audio / 60)} min of audio`);
const w = Math.max(...rows.map(r => r[1].length));
let last = ''; for (const [s, n, v, note] of rows) { if (s !== last) console.log('\n' + s.toUpperCase()); last = s; console.log('  ' + n.padEnd(w + 2) + String(v) + (note ? '   (' + note + ')' : '')); }
if (arg('--json')) fs.writeFileSync(arg('--json'), JSON.stringify(out, null, 1));
