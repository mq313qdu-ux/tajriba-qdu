// End-to-end UI tests against production content and isolated quiz fixtures, with mocked TTS.
const fs = require('fs'), path = require('path'), assert = require('assert');
const { JSDOM } = require('jsdom');
const ROOT = path.resolve(__dirname, '..');
const html = fs.readFileSync(path.join(ROOT, 'index.html'), 'utf8');
const scripts = [...html.matchAll(/<script src="([^"?]+)[^"]*"/g)].map((m) => m[1]);
const stripped = html.replace(/<script[^>]*src[^>]*><\/script>/g, '');
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
let pass = 0;
const openWindows = new Set();
const t = async (n, f) => {
  try { await f(); pass++; console.log('  ✓', n); }
  catch (e) { console.error('  ✗', n, '\n   ', e.stack.split('\n').slice(0, 3).join('\n    ')); process.exitCode = 1; }
  finally { for (const w of openWindows) w.close(); openWindows.clear(); }
};

async function open(query, store, voices, contentMode = 'fixture') {
  const dom = new JSDOM(stripped, { url: 'http://localhost/repoX/' + (query || ''), runScripts: 'outside-only', pretendToBeVisual: true });
  const w = dom.window; w.__errors = [];
  openWindows.add(w);
  w.HTMLCanvasElement.prototype.getContext = () => null;
  w.addEventListener('error', (e) => w.__errors.push(e.message));
  if (store) for (const [k, v] of Object.entries(store)) w.localStorage.setItem(k, v);
  w.fetch = async (u) => {
    let file = u.split('?')[0];
    if (file.startsWith('data/')) {
      if (contentMode === 'empty') return { status: 404, ok: false };
      if (contentMode === 'fixture') file = 'tools/fixtures/quiz/' + file.slice(5);
    }
    const p = path.join(ROOT, file);
    return fs.existsSync(p) ? { status: 200, ok: true, json: async () => JSON.parse(fs.readFileSync(p, 'utf8')) } : { status: 404, ok: false };
  };
  const st = w.document.createElement('style'); st.textContent = fs.readFileSync(path.join(ROOT, 'css/theme.css'), 'utf8') + fs.readFileSync(path.join(ROOT, 'css/app.css'), 'utf8'); w.document.head.appendChild(st);
  w.scrollTo = () => {}; w.HTMLElement.prototype.scrollIntoView = () => {};
  w.__spoken = [];
  if (voices !== null) {
    class U { constructor(t) { this.text = t; } }
    w.SpeechSynthesisUtterance = U;
    w.speechSynthesis = { getVoices: () => voices || [{ name: 'Male Guy', lang: 'en-GB', voiceURI: 'guy' }, { name: 'Microsoft Zira', lang: 'en-US', voiceURI: 'zira' }, { name: 'Google UK English Female', lang: 'en-GB', voiceURI: 'Google UK English Female' }], speak: (u) => { w.__spoken.push(u); setTimeout(() => u.onend && u.onend(), 5); }, cancel() {}, addEventListener() {} };
  }
  await new Promise((r) => (w.document.readyState === 'complete' ? r() : w.addEventListener('load', r)));
  for (const s of scripts) { try { w.eval(fs.readFileSync(path.join(ROOT, s), 'utf8')); } catch (e) { throw new Error(s + ': ' + e.message); } }
  await w.QDU.boot(); await sleep(20);
  const $ = (s) => w.document.querySelector(s), $$ = (s) => [...w.document.querySelectorAll(s)];
  const key = (k, o) => { const e = new w.KeyboardEvent('keydown', Object.assign({ key: k, bubbles: true, cancelable: true }, o)); w.document.dispatchEvent(e); return e; };
  const keyup = (k) => w.document.dispatchEvent(new w.KeyboardEvent('keyup', { key: k, bubbles: true }));
  const click = (el) => { assert.ok(el, 'element to click not found'); el.dispatchEvent(new w.MouseEvent('click', { bubbles: true, cancelable: true })); };
  const act = (name, sel) => click($(`[data-act="${name}"]${sel || ''}`));
  const counter = () => ($('.quiz-meta span') || {}).textContent;
  const storeDump = () => { const o = {}; for (let i = 0; i < w.localStorage.length; i++) { const k = w.localStorage.key(i); if (k === 'qdu-insta' && !w.__keepInsta) continue; o[k] = w.localStorage.getItem(k); } return o; };
  const state = () => w.QDU.App.state;
  return { w, $, $$, key, keyup, click, act, counter, storeDump, state, sleep };
}
const startLec = async (p, n) => { p.click(p.$$('.lecture-card')[n - 1]); await p.sleep(20); };
const gear = (p) => { if (!p.$('.settings-panel')) p.act('qSettings'); };
const setSel = (p, k, v) => { const el = p.$(`select[data-set="${k}"]`); el.value = v; el.dispatchEvent(new p.w.Event('change', { bubbles: true })); };
const ansIdx = (p, i) => p.click(p.$$('.option-btn')[i]);

const lec = async (i) => { const p = await open('', null, null, 'production'); await startLec(p, i); return p; };
const right = (p) => { const s = p.w.QDU.Quiz.active(); return p.w.QDU.App.content.qById.get(s.qids[s.idx]).correct; };
(async () => {
  await t('keyword, twin and memo appear only after answering, and a correct answer waits', async () => {
    const p = await lec(1); assert.ok(!p.$('.x-key') && !p.$('.x-box')); ansIdx(p, right(p)); await p.sleep(800);
    assert.ok(p.counter().includes('1 من 4')); for (const c of ['key', 'twin', 'memo']) assert.ok(p.$('.x-box.' + c), c);
    assert.equal(p.$('.x-key').textContent, 'skull AP vs lateral'); assert.ok(!p.$('.x-box.guess'));
  });
  await t('tapping a word opens and closes its meaning', async () => {
    const p = await lec(1); p.click(p.$('.x-word[data-t="IR"]')); assert.ok(p.$('.x-gloss').textContent.includes('الكاسيت')); p.click(p.$('.x-word[data-t="IR"]')); assert.ok(!p.$('.x-gloss')); assert.equal(p.$$('.option-btn:disabled').length, 0);
  });
  await t('wrong answer returns two questions later once, keeps the first score, and resolves the mistake', async () => {
    const p = await lec(1); ansIdx(p, 3); assert.ok(p.counter().includes('من 5')); assert.equal(p.state().mistakes['img-2-q021'].status, 'active');
    for (let i = 0; i < 2; i++) { p.act('qNext'); assert.ok(!p.$('.x-retry')); ansIdx(p, right(p)); }
    p.act('qNext'); assert.ok(p.$('.x-retry')); assert.ok(p.$('.q-text').textContent.includes('IR size')); assert.ok(!p.$('[data-act="qGuess"]'));
    ansIdx(p, right(p)); assert.equal(p.state().mistakes['img-2-q021'].status, 'resolved'); assert.equal(Object.keys(p.state().latest).length, 3);
    p.act('qNext'); ansIdx(p, right(p)); p.act('qNext'); await p.sleep(20);
    const a = p.state().attempts[0]; assert.equal(a.total, 4); assert.equal(a.correct, 3); assert.equal(a.full, true); assert.equal(a.retry.fixed, 1); assert.ok(p.$('.results-meta').textContent.includes('صححت 1 من 1'));
    assert.equal(p.w.__errors.length, 0);
  });
  await t('last question answered wrong still returns, and a second miss does not loop', async () => {
    const p = await lec(2); for (let i = 0; i < 2; i++) { ansIdx(p, right(p)); p.act('qNext'); }
    ansIdx(p, (right(p) + 1) % 4); p.act('qNext'); assert.ok(p.$('.x-retry')); ansIdx(p, (right(p) + 1) % 4); p.act('qNext'); await p.sleep(20); assert.equal(p.state().attempts[0].total, 3);
  });
  await t('guessed correct answer returns; unfinished quiz with a returned question survives reload', async () => {
    const p = await lec(1); p.act('qGuess'); assert.ok(p.$('[data-act="qGuess"]').classList.contains('on')); ansIdx(p, right(p)); assert.ok(p.$('.x-box.guess')); assert.ok(p.counter().includes('من 5'));
    p.w.QDU.App.save(); const q = await open('', p.storeDump(), null, 'production'); assert.equal(Object.values(q.state().sessions)[0].qids.filter((i) => i.endsWith('~r')).length, 1);
  });
  await t('formula symbols explain themselves', async () => {
    const p = await lec(2); assert.ok(!p.$('.x-formula')); ansIdx(p, right(p)); p.click(p.$('.x-formula button')); assert.ok(p.$('.x-sym').textContent.includes('معدل الجريان'));
  });
  await t('clues open one by one, all after answering', async () => {
    const p = await lec(3); assert.equal(p.$$('.x-clue').length, 1); p.act('qClue'); p.act('qClue'); assert.equal(p.$$('.x-clue').length, 3); ansIdx(p, right(p)); assert.equal(p.$$('.x-clue').length, 4); assert.ok(!p.$('[data-act="qClue"]'));
  });
  await t('location card shows after answering', async () => { const p = await lec(4); assert.ok(!p.$('.x-place')); ansIdx(p, right(p)); assert.equal(p.$$('.x-place > div').length, 3); });
  await t('results preview: every tier renders its own look and saves nothing', async () => {
    const p = await open('', null, null, 'production'); assert.equal(p.$$('[data-act="rsPreview"]').length, 4);
    for (const [v, tier] of [['100', 'perfect'], ['92', 'excellent'], ['62', 'pass'], ['31', 'fail']]) {
      p.w.location.hash = '#/results/demo-' + v; await p.sleep(30); assert.equal(p.$('.rs').dataset.tier, tier); assert.equal(p.$$('.rs-seg').length, 13); assert.equal(p.$$('.rs-seg.ok').length, +p.$('.rs-frac').textContent.split(' / ')[0]); assert.ok(!p.$('[data-act="retake"]'));
    }
    assert.equal(p.state().attempts.length, 0); assert.equal(p.w.__errors.length, 0);
    p.w.location.hash = '#/results/demo-77'; await p.sleep(30); assert.equal(p.w.location.hash, '#/history');
  });
  await t('results: map opens the question, training starts with only the wrong ones, second attempt is compared', async () => {
    const p = await lec(2); ansIdx(p, (right(p) + 1) % 4); while (p.w.QDU.Quiz.active()) { p.act('qNext'); if (p.w.QDU.Quiz.active()) ansIdx(p, right(p)); } await p.sleep(20);
    assert.ok(!p.$('.rs-delta')); p.click(p.$$('.rs-dots button')[0]); assert.ok(!p.$('#reviewContainer').classList.contains('hidden')); assert.ok(p.$('#rq0').classList.contains('hit')); assert.ok(p.$('.review-q.no'));
    p.act('retake'); await p.sleep(20); while (p.w.QDU.Quiz.active()) { ansIdx(p, right(p)); p.act('qNext'); } await p.sleep(20);
    assert.equal(p.$('.rs').dataset.tier, 'perfect'); assert.ok(p.$('.rs-delta').textContent.includes('أعلى')); assert.ok(!p.$('[data-act="rsFix"]'));
    p.w.location.hash = '#/results/' + p.state().attempts[0].id; await p.sleep(20); p.act('rsFix'); await p.sleep(20); assert.ok(p.counter().includes('1 من 1')); assert.equal(p.w.__errors.length, 0);
  });
  await t('sounds: each event asks for its own sound, muting is remembered, and no audio support is harmless', async () => {
    const p = await open('', null, null, 'production'), S = p.w.QDU.Sound, got = []; assert.equal(await S.play('wrong'), undefined); S.play = (n) => got.push(n);
    for (const v of ['100', '92', '62', '31']) { p.w.location.hash = '#/results/demo-' + v; await p.sleep(30); } p.w.location.hash = '#/'; await p.sleep(20); p.act('pvUnlock'); p.act('pgInsta');
    assert.deepEqual(got, ['perfect', 'excellent', 'pass', 'fail', 'unlock', 'insta']); got.length = 0;
    await startLec(p, 1); ansIdx(p, right(p)); assert.ok(!got.includes('wrong')); p.act('qNext'); ansIdx(p, (right(p) + 1) % 4); assert.equal(got.filter((n) => n === 'wrong').length, 1);
    p.w.location.hash = '#/'; await p.sleep(20); assert.equal(p.$$('[data-act="pvSound"]:not(:disabled)').length, 7); p.act('pvMute'); assert.equal(p.$$('[data-act="pvSound"]:disabled').length, 7);
    const q = await open('', p.storeDump(), null, 'production'); assert.equal(q.w.QDU.Sound.on, false); q.act('pvMute'); assert.equal(q.w.QDU.Sound.on, true); assert.equal(p.w.__errors.length + q.w.__errors.length, 0);
  });
  await t('pages preview: every page renders sample data, buttons are inert and nothing is saved', async () => {
    const p = await open('', null, null, 'production'), before = JSON.stringify(p.state());
    for (const n of ['achievements', 'history', 'mistakes', 'favorites', 'incomplete']) {
      p.w.location.hash = '#/'; await p.sleep(20); p.click(p.$(`[data-act="pgDemo"][data-v="${n}"]`)); await p.sleep(20); assert.ok(p.$('.pg-' + n), n); assert.ok(p.$('.pg-demo')); assert.ok(!/undefined|NaN|null/.test(p.$('#view').textContent), n);
      const b = p.$('#view [data-act="startMistakes"], #view [data-act="unfav"], #view [data-act="resume"]'); if (b) { p.click(b); await p.sleep(10); assert.equal(p.w.location.hash, '#/' + n); }
    }
    assert.equal(JSON.stringify(p.state()), before); p.act('pgExit'); assert.ok(p.$('.pg-empty')); assert.equal(p.w.__errors.length, 0);
  });
  await t('mistakes: lecture filter limits the list and the training', async () => {
    const p = await lec(1); ansIdx(p, (right(p) + 1) % 4); p.w.location.hash = '#/'; await p.sleep(20); await startLec(p, 2); ansIdx(p, (right(p) + 1) % 4); p.w.location.hash = '#/mistakes'; await p.sleep(20);
    assert.equal(p.$$('.pg-q').length, 2); p.click(p.$('.pg-chips [data-v="t-phy"]')); assert.equal(p.$$('.pg-q:not(.hidden)').length, 1); p.act('startMistakes'); await p.sleep(20); assert.ok(p.counter().includes('1 من 1')); assert.equal(p.w.QDU.Quiz.active().qids[0].slice(0, 3), 'phy');
  });
  await t('instagram card: once for a new visitor, never during a quiz, not for a returning student', async () => {
    const p = await open('', null, null, 'production'); assert.ok(!p.$('#igCard')); await p.sleep(5200); assert.ok(p.$('#igCard .ig-go').href.includes('instagram.com/mm22.qq')); p.click(p.$('#igCard .ig-x')); await p.sleep(320); assert.ok(!p.$('#igCard'));
    p.w.__keepInsta = true; const r = await open('', p.storeDump(), null, 'production'), q = await lec(1); await q.sleep(5400); assert.ok(!r.$('#igCard')); assert.ok(!q.$('#igCard')); q.w.location.hash = '#/'; await q.sleep(2200); assert.ok(q.$('#igCard'));
    const d = q.storeDump(); delete d['qdu-insta']; const o = await open('', d, null, 'production'); assert.equal(o.w.localStorage.getItem('qdu-insta'), 'seen');
  });
  console.log('\n' + pass + ' passed'); process.exit(process.exitCode || 0);
})();
