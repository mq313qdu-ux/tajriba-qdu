/* Trial platform only: sample results, sample pages and buttons to look at every design. Saves nothing. */
(function (g) {
  const QDU = g.QDU, U = QDU.util, C = QDU.core, S = QDU.Storage, Quiz = QDU.Quiz, Pages = QDU.Pages, App = () => QDU.App;
  const lectures = () => App().content.lectures.filter((l) => (App().content.byLecture.get(l.id) || []).length);
  const PREVIEW = { 100: 1, 92: .92, 62: .62, 31: .31 };
  // sample attempt for looking at each tier; it is never saved
  function attempt(id) {
    const f = PREVIEW[id.replace('demo-', '')]; if (!f) return null;
    const c = App().content, qs = c.questions, ok = Math.round(f * qs.length), miss = new Set(); for (let i = 0; miss.size < qs.length - ok; i++) miss.add((i * 5 + 2) % qs.length);
    const items = qs.map((q, i) => ({ qid: q.id, lectureId: q.lectureId, text: q.text, options: q.options, correct: q.correct, choice: miss.has(i) ? (q.correct + 1) % q.options.length : q.correct, isCorrect: !miss.has(i), explanation: '' }));
    return { id, preview: true, title: 'معاينة شكل النتيجة', kind: 'preview', correct: ok, wrong: qs.length - ok, total: qs.length, pct: U.pct(ok, qs.length), durationMs: 312000, completedAt: Date.now(), hintsUsed: f < .9 ? 2 : 0, retry: { total: qs.length - ok, fixed: Math.ceil((qs.length - ok) * .7) }, items };
  }
  /* ---------- sample data for looking at the pages; lives in memory only ---------- */
  function state() {
    const c = App().content, s = S.emptyState(), now = Date.now(), DAY = 864e5, L = lectures(), q = c.questions;
    const at = (d, h) => now - d * DAY - h * 36e5;
    [[0, 9, 50], [1, 8, 33], [0, 6, 75], [2, 5, 67], [3, 3, 100], [1, 2, 100], [2, 1, 100], [0, 0, 100]].forEach(([li, d, want], i) => {
      const l = L[li % L.length], qq = c.byLecture.get(l.id), ok = Math.round(want * qq.length / 100), pct = U.pct(ok, qq.length);
      s.attempts.push({ id: 'demo-' + (pct >= 100 ? 100 : pct >= 90 ? 92 : pct >= 50 ? 62 : 31), kind: 'lecture', full: true, lectureId: l.id, title: l.title, completedAt: at(d, 1), durationMs: 420000 - i * 32000, correct: ok, wrong: qq.length - ok, total: qq.length, pct, items: [] });
    });
    s.attempts.push({ id: 'demo-92', kind: 'mistakes', full: false, lectureId: null, title: 'تدريب على الأخطاء', completedAt: at(1, 3), durationMs: 95000, correct: 3, wrong: 0, total: 3, pct: 100, items: [] });
    q.forEach((x, i) => { if (i < 11) s.latest[x.id] = { choice: i % 4 === 1 ? (x.correct + 1) % x.options.length : x.correct, isCorrect: i % 4 !== 1, at: at(1, 1) }; });
    [[1, 4], [5, 2], [9, 1]].forEach(([i, n]) => { if (q[i]) s.mistakes[q[i].id] = { status: 'active', wrongCount: n, text: q[i].text, lectureId: q[i].lectureId }; });
    [0, 3, 6, 8, 10].forEach((i, k) => { if (q[i]) s.mistakes[q[i].id] = { status: 'resolved', wrongCount: 1, resolvedAt: at(k, 1) }; });
    [0, 5, 7, 9, 12].forEach((i) => { if (q[i]) s.favorites[q[i].id] = { at: now }; });
    [0, 1, 2, 3, 5, 6, 8, 9].forEach((d) => C.addActivity(s, now - d * DAY)); s.runs.best = 18;
    L.slice(0, 3).forEach((l, i) => { const qq = c.byLecture.get(l.id), a = {}; qq.slice(0, Math.max(1, qq.length - 1 - (i % 2))).forEach((x, j) => { a[x.id] = { choice: x.correct, isCorrect: j !== 1 }; }); s.sessions['demo' + i] = { id: 'demo' + i, title: l.title, kind: 'lecture', qids: qq.map((x) => x.id), answers: a, elapsedMs: 74000 + i * 21000, updatedAt: at(i, 1) }; });
    C.evaluateAchievements(s, now); Object.values(s.achievements).forEach((a, i) => { a.at = at(i % 8, 1); });
    return s;
  }

  const soundPanel = () => { const on = QDU.Sound.on; return `<div class="panel rs-preview"><b>اسمع الأصوات</b><span>${on ? 'اضغط على أي صوت حتى تسمعه' : 'الصوت مطفي'}</span><div>${[['perfect', 'كاملة'], ['excellent', 'متفوق'], ['pass', 'ناجح'], ['fail', 'تحتاج مراجعة'], ['unlock', 'فتح إنجاز'], ['wrong', 'جواب غلط'], ['insta', 'نافذة الانستا']].map(([v, l]) => `<button class="btn ghost sm" data-act="pvSound" data-v="${v}" ${on ? '' : 'disabled'}>${l}</button>`).join('')}<button class="btn primary sm" data-act="pvMute" aria-pressed="${!on}">${on ? 'طفّي الصوت' : 'شغّل الصوت'}</button></div></div>`; };
  const panel = () => soundPanel() + `<div class="panel rs-preview"><b>شوف شكل النتيجة النهائية</b><span>للمعاينة بس، وما تنحسب بالسجل</span><div>${[['100', 'كاملة'], ['92', 'متفوق'], ['62', 'ناجح'], ['31', 'تحتاج مراجعة']].map(([v, l]) => `<button class="btn ghost sm" data-act="rsPreview" data-v="${v}">${l}</button>`).join('')}</div></div>`
    + `<div class="panel rs-preview"><b>شوف الصفحات الجديدة</b><span>ببيانات تجريبية، وما تأثر على بياناتك</span><div>${[['achievements', 'الإنجازات'], ['history', 'السجل'], ['mistakes', 'الأخطاء'], ['favorites', 'المفضلة'], ['incomplete', 'غير المكتملة']].map(([v, l]) => `<button class="btn ghost sm" data-act="pgDemo" data-v="${v}">${l}</button>`).join('')}<button class="btn ghost sm" data-act="pgInsta">نافذة الانستا</button><button class="btn ghost sm" data-act="pvUnlock">فتح إنجاز</button><button class="btn ghost sm" data-act="pvExit">نافذة الخروج</button><button class="btn ghost sm" data-act="pvResume">نافذة الاستكمال</button></div></div>`;
  QDU.Preview = { attempt, state, panel };
  const baseInit = Quiz.init; let turn = 0;
  Quiz.init = function () {
    baseInit();
    const by = (...ids) => C.ACHIEVEMENTS.filter((a) => ids.includes(a.id)), title = () => lectures()[0].title;
    Object.assign(App().actions, {
      rsPreview: (b) => App().go('#/results/demo-' + b.dataset.v),
      pgDemo: (b) => { Pages.demo = true; App().go('#/' + b.dataset.v); },
      pgInsta: () => Pages.insta(),
      pvSound: (b) => QDU.Sound.play(b.dataset.v),
      pvMute: () => { QDU.Sound.toggle(); App().render(); },
      pvUnlock: () => Pages.unlock([by('perfect'), by('first1', 'run10', 'perfect3'), by('consistency7'), by('days3')][turn++ % 4]),
      pvExit: () => App().dialog({ icon: 'door', title: 'تريد تطلع من الاختبار؟', text: 'تقدمك محفوظ، وتلگاه بصفحة «غير المكتملة» ترجعله بأي وقت.', done: 12, total: 28, buttons: [{ id: 'stay', label: 'أكمل الاختبار', cls: 'primary', icon: 'play' }, { id: 'exit', label: 'احفظ واطلع', cls: 'soft', icon: 'save' }] }),
      pvResume: () => App().dialog({ icon: 'play', title: 'عندك اختبار ما كملته', name: title(), text: 'تكمله من نفس السؤال، لو تبدأ من جديد؟ البداية الجديدة تمسح تقدمك بهذا الاختبار.', done: 12, total: 28, time: 312000, buttons: [{ id: 'resume', label: 'كمّل من وين ما وگفت', cls: 'primary', icon: 'play' }, { id: 'new', label: 'ابدأ من جديد', cls: 'soft', icon: 'again' }, { id: 'cancel', label: 'إلغاء', cls: 'plain' }] })
    });
  };
})(window);
