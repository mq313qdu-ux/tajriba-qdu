/* Trial platform only: sounds for the results tiers, achievements, wrong answers and the Instagram card.
   Every sound is composed here and rendered once into a buffer (no files to download). All share the key of C, so two together still agree. */
(function (g) {
  const QDU = g.QDU, KEY = 'qdu-sound', AC = g.AudioContext || g.webkitAudioContext, OC = g.OfflineAudioContext || g.webkitOfflineAudioContext, SR = 44100;
  const N = { C: 0, D: 2, E: 4, F: 5, G: 7, A: 9, B: 11 }, hz = (n) => 440 * Math.pow(2, (N[n[0]] + 12 * (+n.slice(-1) + 1) + (n[1] === 'b' ? -1 : 0) - 69) / 12);
  // [length, peak level, reverb amount, composer]
  const SONGS = {
    perfect: [5.2, .8, .3, (k) => {
      k.rise(0, .72, .16); ['G4', 'C5', 'E5', 'G5', 'C6', 'E6'].forEach((n, i) => { k.mallet(n, .06 + i * .105, .34 + i * .04); k.bell(n, .06 + i * .105, .09, 1); });
      k.drum(.74, .9); k.cymbal(.74, .2, 2.2);
      k.brass(['C4', 'E4', 'G4', 'C5'], .74, .5, .2); k.brass(['F4', 'A4', 'C5'], 1.28, .3, .17); k.brass(['G4', 'B4', 'D5'], 1.6, .3, .18); k.drum(1.94, 1); k.cymbal(1.94, .24, 2.8); k.brass(['C4', 'G4', 'C5', 'E5'], 1.94, 1.5, .24); k.strings(['C3', 'G3', 'E4', 'C5'], .74, 3.2, .1);
      [['C6', .74], ['A5', 1.28], ['B5', 1.6], ['C6', 1.94], ['E6', 2.1], ['G6', 2.26]].forEach(([n, t]) => k.bell(n, t, .26, 1.8));
      ['G6', 'E7', 'C7', 'G7', 'D7', 'E7', 'C8'].forEach((n, i) => k.bell(n, 2.5 + i * .13, .1 - i * .008, 1.6, -.7 + (i % 3) * .7));
    }],
    excellent: [3.6, .7, .28, (k) => {
      k.rise(0, .5, .09); ['C5', 'E5', 'G5'].forEach((n, i) => { k.mallet(n, .05 + i * .13, .4); k.bell(n, .05 + i * .13, .1, 1); });
      k.drum(.5, .55); k.cymbal(.5, .1, 1.5); k.brass(['C4', 'G4', 'C5', 'E5'], .5, .8, .14); k.strings(['C3', 'G3', 'E4'], .5, 1.7, .1);
      k.mallet('C6', .5, .5); k.bell('C6', .5, .28, 1.8); k.bell('E6', .68, .22, 1.8); ['G6', 'C7', 'E7'].forEach((n, i) => k.bell(n, .95 + i * .12, .09, 1.4, i - 1));
    }],
    pass: [2.8, .58, .26, (k) => {
      [['F4', 0], ['A4', .02], ['C5', .04], ['G4', .3], ['C5', .32], ['E5', .34]].forEach(([n, t]) => k.mallet(n, t + .02, .36)); k.mallet('G5', .52, .42); k.bell('G5', .52, .16, 1.5); k.bell('C6', .66, .12, 1.5); k.strings(['C3', 'G3', 'E4'], .3, 1.1, .1);
    }],
    fail: [3, .46, .3, (k) => { // calm and kind: rises at the end, "try again"
      k.strings(['F2', 'C3', 'A3'], 0, .7, .1); k.strings(['C3', 'G3', 'E4'], .75, 1.1, .1); [['E4', .04], ['C4', .3], ['D4', .72], ['G4', .98]].forEach(([n, t]) => k.mallet(n, t, .4)); k.bell('G5', .98, .06, 1.4);
    }],
    unlock: [3, .66, .3, (k) => {
      k.rise(0, .24, .1); k.drum(.24, .4); [['G5', .24], ['C6', .34], ['E6', .44]].forEach(([n, t]) => { k.mallet(n, t, .34); k.bell(n, t, .2, 1.5); }); k.bell('G6', .6, .32, 2.1); k.bell('C7', .6, .1, 1.8);
      k.strings(['C4', 'G4', 'E5'], .3, .9, .09); ['C7', 'G7', 'E7', 'C8'].forEach((n, i) => k.bell(n, .82 + i * .075, .055, 1, i % 2 ? .7 : -.7)); k.cymbal(.6, .05, 1.1);
    }],
    wrong: [.75, .4, .1, (k) => { k.mallet('E4', .005, .5, .5); k.mallet('B3', .125, .55, .5); }], // two soft low taps, not a buzzer
    insta: [1.7, .42, .22, (k) => { k.pop(0, 380, 760, .3); k.pop(.1, 520, 1050, .3); k.bell('G6', .2, .16, 1.1, -.3); k.bell('C7', .31, .16, 1.2, .3); }]
  };
  // instruments; random numbers are seeded so the sound is always the same
  function band(c, wet) {
    let seed = 7; const rnd = () => (seed = (seed * 16807) % 2147483647) / 1073741823.5 - 1;
    const noise = (sec) => { const b = c.createBuffer(1, Math.ceil(sec * SR), SR), d = b.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = rnd(); return b; };
    const out = c.createGain(), rev = c.createConvolver(), send = c.createGain(), ir = c.createBuffer(2, SR * 1.9, SR); out.connect(c.destination); send.gain.value = wet; out.connect(send); const cut = c.createBiquadFilter(); cut.type = 'highpass'; cut.frequency.value = 320; send.connect(cut); cut.connect(rev); /* no low rumble in the echo */ rev.connect(c.destination);
    for (let ch = 0; ch < 2; ch++) { const d = ir.getChannelData(ch); let y = 0; for (let i = 0; i < d.length; i++) { const t = i / SR, a = .55 - .42 * Math.min(1, t / 1.4); y += a * (rnd() - y); d[i] = i < 500 ? 0 : y * Math.exp(-t * 3.4); } } rev.buffer = ir;
    const pan = (p) => { if (!p || !c.createStereoPanner) return out; const n = c.createStereoPanner(); n.pan.value = p; n.connect(out); return n; };
    const env = (t, a, peak, len, to) => { const e = c.createGain(); e.gain.setValueAtTime(0, t); e.gain.linearRampToValueAtTime(peak, t + a); e.gain.exponentialRampToValueAtTime(.0001, t + a + len); e.connect(to || out); return e; };
    const osc = (type, f, t, len, to, det) => { const o = c.createOscillator(); o.type = type; o.frequency.setValueAtTime(f, t); if (det) o.detune.value = det; o.connect(to); o.start(t); o.stop(t + len); return o; };
    const nz = (t, len, type, f, q, to) => { const s = c.createBufferSource(), b = c.createBiquadFilter(); s.buffer = noise(len); b.type = type; b.frequency.setValueAtTime(f, t); b.Q.value = q; s.connect(b); b.connect(to); s.start(t); return b; };
    const chord = (ns, t, len, v, atk, rel, lo, hi) => { const e = c.createGain(), b = c.createBiquadFilter(); b.type = 'lowpass'; b.Q.value = .6; b.frequency.setValueAtTime(lo, t); b.frequency.linearRampToValueAtTime(hi, t + atk * 1.6); b.frequency.exponentialRampToValueAtTime(lo, t + len + rel);
      e.gain.setValueAtTime(0, t); e.gain.linearRampToValueAtTime(v, t + atk); e.gain.setValueAtTime(v * .9, t + len); e.gain.exponentialRampToValueAtTime(.0001, t + len + rel); b.connect(e); e.connect(out); ns.forEach((n) => [-9, 0, 8].forEach((d) => { const a = c.createGain(); a.gain.value = 1 / ns.length; a.connect(b); osc('sawtooth', hz(n), t, len + rel, a, d); })); };
    return {
      bell(n, t, v, len, p) { const f = hz(n), to = pan(p); [[1, 1, 1], [2.001, .42, .7], [3.01, .2, .42], [4.17, .12, .26], [5.43, .07, .16]].forEach(([m, a, l]) => { if (f * m < 17000) osc('sine', f * m, t, len * l + .05, env(t, .003, v * a, len * l, to)); }); },
      mallet(n, t, v, short) { const f = hz(n), s = short || 1; osc('sine', f, t, .75 * s, env(t, .003, v, .62 * s)); osc('sine', f * 2, t, .3, env(t, .003, v * .16, .22 * s)); osc('sine', f * 3.93, t, .2, env(t, .002, v * .2, .1)); nz(t, .03, 'bandpass', 1900, .8, env(t, .001, v * .22, .02)); },
      brass(ns, t, len, v) { chord(ns, t, len, v, .035, .35, 700, 3600); },
      strings(ns, t, len, v) { chord(ns, t, len, v, .22, .8, 500, 1500); },
      drum(t, v) { const o = osc('sine', 130, t, .7, env(t, .004, v * .55, .55)); o.frequency.exponentialRampToValueAtTime(49, t + .16); nz(t, .12, 'lowpass', 900, .5, env(t, .002, v * .25, .1)); },
      cymbal(t, v, len) { nz(t, len, 'highpass', 6200, .3, env(t, .012, v, len * .8)); },
      rise(t, len, v) { const e = c.createGain(); e.gain.setValueAtTime(.0001, t); e.gain.exponentialRampToValueAtTime(v, t + len * .92); e.gain.linearRampToValueAtTime(0, t + len); e.connect(out); nz(t, len, 'bandpass', 700, 1.1, e).frequency.exponentialRampToValueAtTime(7000, t + len); },
      pop(t, a, b, v) { osc('sine', a, t, .16, env(t, .006, v, .11)).frequency.exponentialRampToValueAtTime(b, t + .07); }
    };
  }
  const cache = {};
  const render = (name) => cache[name] || (cache[name] = (async () => {
    const [sec, peak, wet, play] = SONGS[name], c = new OC(2, Math.ceil(sec * SR), SR); play(band(c, wet));
    const buf = await new Promise((ok, no) => { c.oncomplete = (e) => ok(e.renderedBuffer); const p = c.startRendering(); if (p && p.catch) p.catch(no); });
    let max = 0; const chs = [0, 1].map((i) => buf.getChannelData(i)); chs.forEach((d) => { for (let i = 0; i < d.length; i++) max = Math.max(max, Math.abs(d[i])); });
    const fade = Math.min(SR * .25, buf.length / 5) | 0; chs.forEach((d) => { for (let i = 0; i < d.length; i++) d[i] *= peak / (max || 1) * Math.min(1, (d.length - 1 - i) / fade); });
    return buf;
  })());

  let ctx = null, now = {}, muted = false; try { muted = localStorage.getItem(KEY) === 'off'; } catch (e) {}
  const ready = AC && OC;
  // the sounds are prepared quietly after the page opens; browsers allow playing only after the first touch, so the audio opens then
  const prepare = async () => { if (!ready || muted) return; for (const n of ['perfect', 'wrong', 'unlock', 'insta', 'pass', 'excellent', 'fail']) { try { await render(n); } catch (e) {} await new Promise((r) => setTimeout(r, 40)); } };
  setTimeout(prepare, 600);
  const wake = () => { if (!ready || muted) return; if (!ctx) { try { ctx = new AC(); } catch (e) { return; } } if (ctx.state !== 'running') ctx.resume().catch(() => {}); };
  ['pointerdown', 'pointerup', 'click', 'keydown'].forEach((e) => document.addEventListener(e, wake, { capture: true, passive: true }));
  const stop = (n) => { const p = now[n]; if (!p) return; delete now[n]; try { p.gain.gain.setTargetAtTime(0, ctx.currentTime, .04); p.src.stop(ctx.currentTime + .25); } catch (e) {} };
  const RESULTS = ['perfect', 'excellent', 'pass', 'fail'], HIT = { perfect: 2.6, excellent: 1.1, pass: .95, fail: 1.4 };
  async function play(name) {
    if (!ready || muted || !SONGS[name]) return; const asked = performance.now();
    const act = g.navigator.userActivation; if (!ctx && act && !act.hasBeenActive) return; wake(); if (!ctx) return;
    let delay = 0, vol = 1; const late = (n, ms) => now[n] && asked - now[n].asked < ms;
    if (RESULTS.includes(name)) { RESULTS.forEach(stop); if (late('unlock', 700)) { stop('unlock'); setTimeout(() => play('unlock'), HIT[name] * 1000); } } // the result speaks first, the achievement follows it
    else if (name === 'unlock') { stop('unlock'); if (late('wrong', 400)) delay = .32; if (RESULTS.some((n) => late(n, 2600))) vol = .7; }
    else stop(name);
    const mine = now[name] = { asked, gain: ctx.createGain() }; let buf; try { buf = await render(name); } catch (e) { return; }
    if (ctx.state !== 'running') await Promise.race([ctx.resume().catch(() => {}), new Promise((r) => setTimeout(r, 300))]);
    if (muted || now[name] !== mine || ctx.state !== 'running' || performance.now() - asked > 1500) return; // never play long after its moment
    const src = mine.src = ctx.createBufferSource(); src.buffer = buf; mine.gain.gain.value = vol; src.connect(mine.gain); mine.gain.connect(ctx.destination); src.onended = () => { if (now[name] === mine) delete now[name]; }; src.start(ctx.currentTime + delay); Sound.last = name;
  }
  // leaving the results page or the browser tab ends a long celebration
  g.addEventListener('hashchange', () => { if (!/^#\/results\//.test(location.hash)) RESULTS.forEach(stop); });
  document.addEventListener('visibilitychange', () => { if (document.hidden) Object.keys(now).forEach(stop); });
  const Sound = QDU.Sound = { play, render, names: Object.keys(SONGS), last: null, get on() { return !muted; },
    toggle() { muted = !muted; if (muted) Object.keys(now).forEach(stop); else { wake(); prepare(); } try { localStorage.setItem(KEY, muted ? 'off' : 'on'); } catch (e) {} return !muted; } };
})(window);
