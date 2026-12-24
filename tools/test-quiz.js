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
  await t('wrong answer: key phrase lights up, explanation box, and the question returns once two questions later', async () => {
    const p = await lec(1), n = p.w.QDU.Quiz.active().qids.length, id = p.w.QDU.Quiz.active().qids[0], c = right(p); assert.ok(!p.$('.x-key'));
    ansIdx(p, c ? 0 : 1); assert.ok(p.$('.q-text .x-key')); assert.ok(p.$('.fx-ans').textContent.includes(p.w.QDU.App.content.qById.get(id).options[c])); assert.ok(p.$('.fx').textContent.includes('راح يرجعلك'));
    assert.equal(p.w.QDU.Quiz.active().qids.length, n + 1); assert.equal(p.w.QDU.Quiz.active().qids[3], id + '~r'); assert.equal(p.state().mistakes[id].wrongCount, 1);
    for (let i = 0; i < 2; i++) { p.act('qNext'); assert.ok(!p.$('.x-retry')); ansIdx(p, right(p)); } p.act('qNext'); await p.sleep(20);
    assert.ok(p.$('.x-retry').textContent.includes('رجعلك هذا السؤال')); ansIdx(p, c ? 0 : 1);
    assert.equal(p.w.QDU.Quiz.active().qids.length, n + 1, 'does not return a second time'); assert.equal(p.state().mistakes[id].status, 'active'); assert.equal(p.state().mistakes[id].wrongCount, 2); assert.ok(p.$('.fx').textContent.includes('بقى بقسم الأخطاء'));
    p.w.location.hash = '#/mistakes'; await p.sleep(20); assert.equal(p.$$('.pg-q').length, 1); assert.equal(p.w.__errors.length, 0);
  });
  await t('returned question answered right resolves the mistake; the first answer keeps the score', async () => {
    const p = await lec(1), n = p.w.QDU.Quiz.active().qids.length, id = p.w.QDU.Quiz.active().qids[0]; ansIdx(p, right(p) ? 0 : 1);
    while (p.w.QDU.Quiz.active()) { p.act('qNext'); if (p.w.QDU.Quiz.active()) ansIdx(p, right(p)); } await p.sleep(20);
    const a = p.state().attempts[0]; assert.equal(a.total, n); assert.equal(a.correct, n - 1); assert.equal(a.full, true); assert.equal(a.retry.fixed, 1); assert.equal(p.state().mistakes[id].status, 'resolved'); assert.equal(p.w.__errors.length, 0);
  });
  await t('exit and resume dialogs: progress, close button, Escape', async () => {
    const p = await lec(1); ansIdx(p, right(p)); p.act('qExit'); await p.sleep(10); assert.ok(p.$('.dlg-prog').textContent.includes('جاوبت 1')); p.click(p.$('.dlg-x')); await p.sleep(10); assert.ok(!p.$('.modal') && p.$('.quiz-container'));
    p.act('qExit'); await p.sleep(10); p.click(p.$('.modal [data-id="exit"]')); await p.sleep(30); await startLec(p, 1); assert.equal(p.$$('.modal [data-id]').length, 3); p.key('Escape'); await p.sleep(10); assert.ok(!p.$('.modal') && !p.$('.quiz-container'));
    await startLec(p, 1); p.click(p.$('.modal [data-id="new"]')); await p.sleep(30); assert.equal(Object.keys(p.w.QDU.Quiz.active().answers).length, 0); assert.equal(p.w.__errors.length, 0);
  });
  await t('achievement card: one at a time, grouped, closes on tap', async () => {
    const p = await open('', null, null, 'production'), A = p.w.QDU.core.ACHIEVEMENTS, by = (...i) => A.filter((a) => i.includes(a.id));
    p.w.QDU.Pages.unlock(by('perfect')); p.w.QDU.Pages.unlock(by('first1', 'run10')); assert.equal(p.$$('.pg-unlock').length, 1); assert.ok(!/undefined/.test(p.$('.pg-unlock').textContent));
    p.click(p.$('.pg-unlock')); await p.sleep(320); assert.ok(p.$('.pg-unlock.many')); p.click(p.$('.pu-x')); await p.sleep(320); assert.ok(!p.$('.pg-unlock')); assert.equal(p.w.__errors.length, 0);
  });
  await t('instagram card shows once', async () => {
    const p = await open('', null, null, 'production'); assert.ok(!p.$('#igCard')); await p.sleep(5200); assert.ok(p.$('#igCard .ig-go')); p.click(p.$('#igCard .ig-x')); await p.sleep(320); assert.ok(!p.$('#igCard'));
  });
  console.log('\n' + pass + ' passed'); process.exit(process.exitCode || 0);
})();
