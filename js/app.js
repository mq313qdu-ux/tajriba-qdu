/* QDU app shell: boot, router, pages (home, favorites, mistakes, incomplete, history, achievements). */
(function (g) {
  const QDU = g.QDU, U = QDU.util, C = QDU.core, S = QDU.Storage, esc = U.esc;
  const $ = (s) => document.querySelector(s);
  const App = (QDU.App = { actions: {}, route: null });

  /* ---------- helpers ---------- */
  App.toast = function (msg, kind, ms) {
    const el = document.createElement('div'); el.className = 'toast ' + (kind || ''); el.textContent = msg;
    $('#toasts').appendChild(el); setTimeout(() => el.remove(), ms || 2600);
  };
  App.save = function () {
    const ok = App.store.save();
    if (!ok && !App._saveWarned) { App._saveWarned = true; App.toast(App.store.readOnly ? 'البيانات المحفوظة من إصدار أحدث: لن يتم الحفظ' : 'تعذّر الحفظ في المتصفح', 'bad', 4000); }
    return ok;
  };
  // dialog({icon,title,name,text,done,total,time,buttons:[{id,label,cls,icon}]}) -> Promise<id|null>
  const D = (d) => `<svg class="ri" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${d}</svg>`;
  const DI = { door: D('<path d="M13 4H6.500A1.500 1.500 0 0 0 5 5.500v13A1.500 1.500 0 0 0 6.500 20H13M10.500 12H20M16.500 8l4 4-4 4"/>'), play: D('<path fill="currentColor" d="M8 5.500v13l10.500-6.500z"/>'), save: D('<path d="M7 4h10a1.500 1.500 0 0 1 1.500 1.500V20L12 16l-6.500 4V5.500A1.500 1.500 0 0 1 7 4z"/>'),
    again: D('<path d="M4 12a8 8 0 0 1 13.700-5.600L20 8.500M20 4v4.500h-4.500M20 12a8 8 0 0 1-13.700 5.600L4 15.500M4 20v-4.500h4.500"/>'), bin: D('<path d="M5 7h14M9.500 7V4.500h5V7M7 7l1 13h8l1-13M10.500 11v5M13.500 11v5"/>'), x: D('<path d="M6.500 6.500l11 11M17.500 6.500l-11 11"/>') };
  App.dialog = function (o) {
    return new Promise((resolve) => {
      const root = $('#modalRoot'), back = document.activeElement, dark = $('#app').classList.contains('dark-mode');
      root.innerHTML = `<div class="modal-back dlg-back ${dark ? 'dark' : ''}" role="dialog" aria-modal="true" aria-labelledby="dlgTitle"><div class="modal dlg ${o.tone || ''}"><button class="dlg-x" data-x aria-label="إغلاق">${DI.x}</button>
        <span class="dlg-ico">${DI[o.icon] || DI.play}</span><h3 id="dlgTitle">${esc(o.title)}</h3>${o.name ? `<div class="dlg-name" dir="auto">${esc(o.name)}</div>` : ''}<p>${esc(o.text)}</p>
        ${o.total ? `<div class="dlg-prog"><div><span>جاوبت <b>${o.done}</b> من <b>${o.total}</b></span>${o.time != null ? `<span>الوقت <b>${U.fmtDur(o.time)}</b></span>` : `<span>باقي <b>${o.total - o.done}</b></span>`}</div><div class="dlg-bar"><i style="width:${U.pct(o.done, o.total)}%"></i></div></div>` : ''}
        <div class="actions">${o.buttons.map((b) => `<button class="dlg-btn ${b.cls || 'soft'}" data-id="${esc(b.id)}">${b.icon ? DI[b.icon] : ''}<span>${esc(b.label)}</span></button>`).join('')}</div></div></div>`;
      const btns = [...root.querySelectorAll('button')], box = root.firstChild;
      const done = (v) => { root.innerHTML = ''; document.removeEventListener('keydown', onKey, true); if (back && back.isConnected && back.focus) back.focus({ preventScroll: true }); resolve(v); };
      const onKey = (e) => {
        if (e.key === 'Escape') { e.preventDefault(); done(null); }
        if (e.key === 'Tab') { const i = btns.indexOf(document.activeElement), n = btns.length; e.preventDefault(); btns[(i + (e.shiftKey ? n - 1 : 1)) % n].focus(); }
      };
      document.addEventListener('keydown', onKey, true);
      btns.forEach((b) => b.addEventListener('click', () => done('x' in b.dataset ? null : b.dataset.id)));
      box.addEventListener('click', (e) => { if (e.target === box) done(null); });
      root.querySelector('[data-id]').focus();
    });
  };
  App.modalOpen = () => !!$('#modalRoot').firstChild;
  App.go = (hash) => { if (location.hash === hash) App.render(); else location.hash = hash; };
  App.lectureTitle = (id) => { const l = App.content.lectureById.get(id); return l ? l.title : null; };

  function applyTheme() {
    const dark = App.state.settings.dark, app = $('#app');
    app.classList.toggle('dark-mode', dark); app.classList.toggle('light-mode', !dark);
    $('#input').checked = dark;
  }
  function toggleStudy() {
    const app = $('#app'), on = !app.classList.contains('study-mode');
    app.classList.toggle('study-mode', on);
    try {
      if (on && document.documentElement.requestFullscreen && !document.fullscreenElement) document.documentElement.requestFullscreen().catch(() => {});
      if (!on && document.fullscreenElement) document.exitFullscreen();
    } catch (e) {}
  }

  /* ---------- nav ---------- */
  function renderNav(r) {
    const st = App.state, c = App.content;
    const tabs = [['', '🏠 الرئيسية', 0], ['favorites', '⭐ المفضلة', C.favoriteIds(st, c).length], ['mistakes', '❌ الأخطاء', C.activeMistakeIds(st, c).length],
      ['incomplete', '⏸ غير المكتملة', Object.keys(st.sessions).length], ['history', '🕘 السجل', st.attempts.length], ['achievements', '🏅 الإنجازات', Object.keys(st.achievements).length]];
    const nav = $('#nav');
    nav.classList.toggle('hidden', r.name === 'quiz');
    nav.innerHTML = tabs.map(([n, l, k]) => `<a class="nav-tab ${(r.name === 'home' ? '' : r.name) === n ? 'active' : ''}" href="#/${n}">${l}${k ? `<span class="cnt">${k}</span>` : ''}</a>`).join('');
  }
  App.renderNav = () => renderNav(App.route || { name: 'home' });

  /* ---------- pages ---------- */
  function emptyState(icon, title, text, extra) {
    return `<div class="panel empty-state"><div class="big">${icon}</div><h3>${esc(title)}</h3><p>${text}</p>${extra || ''}</div>`;
  }
  function homePage() {
    const { state: st, content: c } = App, sk = C.streaks(st, Date.now());
    if (!c.lectures.length) {
      return emptyState('📭', 'لا توجد محاضرات بعد', 'لم تُضف محاضرات لهذه المادة بعد.');
    }
    const distinct = Object.keys(st.latest).length;
    const strip = `<div class="stats-strip">
      <div class="stat-pill"><b>🔥 ${sk.current}</b><span>Current Streak (أيام)</span></div>
      <div class="stat-pill"><b>🏆 ${sk.best}</b><span>Best Streak (أيام)</span></div>
      <div class="stat-pill"><b>📚 ${distinct}</b><span>أسئلة مختلفة تم حلها</span></div>
      <div class="stat-pill"><b>🎯 ${st.runs.correct}</b><span>صحيحة متتالية (الأفضل ${st.runs.best})</span></div></div>`;
    const card = (l, i) => {
      const s = C.lectureStats(st, c, l.id), sess = Object.values(st.sessions).find((x) => x.kind === 'lecture' && x.lectureId === l.id);
      const empty = !s.total;
      return `<div class="lecture-card ${empty ? 'is-empty' : ''}" ${empty ? '' : `data-act="startLecture" data-id="${esc(l.id)}"`}>
        <div class="lecture-icon">${esc(l.icon)}</div><div class="lecture-number">${esc(l.label || `المحاضرة ${i + 1}`)}</div><div class="lecture-title">${esc(l.title)}</div>
        <div class="lecture-meta">${empty ? 'لا توجد أسئلة بعد' : `${s.total} سؤال`}</div>
        ${empty ? '' : `<div class="meter" title="نسبة الأسئلة المختلفة التي حللتها"><div class="meter-row"><span>التغطية</span><b>${s.coveragePct}% (${s.answered}/${s.total})</b></div><div class="meter-track"><div class="meter-fill cov" style="width:${s.coveragePct}%"></div></div></div>
        <div class="meter" title="الأسئلة التي كانت آخر إجابة عنها صحيحة"><div class="meter-row"><span>الإتقان — ${esc(s.level)}</span><b>${s.masteryPct}% (${s.correct}/${s.total})</b></div><div class="meter-track"><div class="meter-fill mas" style="width:${s.masteryPct}%"></div></div></div>
        <div class="card-actions">${sess ? `<button class="btn primary sm" data-act="resume" data-id="${esc(sess.id)}">استكمال</button><button class="btn ghost sm" data-act="startLecture" data-id="${esc(l.id)}">جديد</button>` : `<button class="btn primary sm" data-act="startLecture" data-id="${esc(l.id)}">ابدأ الاختبار</button>`}</div>`}
      </div>`;
    };
    // consecutive lectures sharing the same (optional) `section` are grouped under one heading
    const groups = [];
    c.lectures.forEach((l, i) => {
      let g = groups[groups.length - 1];
      if (!g || g.name !== l.section) groups.push((g = { name: l.section, cards: [] }));
      g.cards.push(card(l, i));
    });
    return strip + (QDU.Preview ? QDU.Preview.panel() : '') + groups.map((g) => `${g.name ? `<div class="section-head"><h2>📚 ${esc(g.name)}</h2></div>` : ''}<div class="lecture-grid">${g.cards.join('')}</div>`).join('');
  }

  /* ---------- actions ---------- */
  Object.assign(App.actions, {
    startLecture: (b) => QDU.Quiz.start('lecture', b.dataset.id),
    startFav: () => QDU.Quiz.start('favorites'),
    startMistakes: () => QDU.Quiz.start('mistakes'),
    resume: (b) => App.go('#/quiz/' + b.dataset.id),
    unfav: (b) => { delete App.state.favorites[b.dataset.id]; App.save(); App.render(); },
    clearRemovedFav: () => { for (const id of Object.keys(App.state.favorites)) if (!App.content.qById.has(id)) delete App.state.favorites[id]; App.save(); App.render(); },
    deleteSession: async (b) => {
      const s = App.state.sessions[b.dataset.id]; if (!s) return;
      const r = await App.dialog({ icon: 'bin', tone: 'danger', title: 'تحذف هذا الاختبار؟', name: s.title, text: 'راح ينمسح تقدمك بهذا الاختبار. إنجازاتك وأخطاؤك المحفوظة تبقى مثل ما هي.', done: Object.keys(s.answers).length, total: s.qids.length,
        buttons: [{ id: 'no', label: 'لا، خليه', cls: 'soft' }, { id: 'yes', label: 'احذفه', cls: 'danger', icon: 'bin' }] });
      if (r === 'yes') { delete App.state.sessions[s.id]; App.save(); App.render(); }
    }
  });

  /* ---------- router ---------- */
  function parse() {
    const p = (location.hash.replace(/^#\/?/, '') || '').split('/');
    const n = p[0];
    if (n === 'quiz' && p[1]) return { name: 'quiz', id: p[1] };
    if (n === 'results' && p[1]) return { name: 'results', id: p[1] };
    return { name: ['favorites', 'mistakes', 'incomplete', 'history', 'achievements'].includes(n) ? n : 'home' };
  }
  App.render = function () {
    QDU.Quiz.leave();
    const r = (App.route = parse()), view = $('#view');
    $('#app').dataset.page = r.name;
    renderNav(r);
    if (r.name === 'quiz') { if (!QDU.Quiz.view(r.id)) { App.go('#/'); } return; }
    if (r.name === 'results') { if (!QDU.Quiz.results(r.id)) { App.go('#/history'); } return; }
    view.innerHTML = r.name === 'home' ? homePage() : QDU.Pages.render(r.name); // pages: js/pages.js
    window.scrollTo(0, 0);
  };

  function showError(msg) { $('#view').innerHTML = emptyState('⚠️', 'تعذّر تحميل المحتوى', msg); }

  /* ---------- boot ---------- */
  async function boot() {
    let site = { platformTitle: 'منصة QDU للاختبار التفاعلي', dataPath: 'data/', repoId: '', protectContent: true };
    try { const r = await fetch('site.config.json', { cache: 'no-cache' }); if (r.ok) site = Object.assign(site, await r.json()); } catch (e) {}
    App.site = site;
    $('#view').addEventListener('click', (e) => { const b = e.target.closest('[data-act]'); if (b && App.actions[b.dataset.act]) { e.preventDefault(); App.actions[b.dataset.act](b); } });
    $('#input').addEventListener('change', (e) => { App.state.settings.dark = e.target.checked; applyTheme(); App.save(); });
    // social links: on phones try the native app first, fall back to the web page if the app did not take over
    document.addEventListener('click', (e) => {
      const l = e.target.closest('a[data-app]');
      if (!l || !/Android|iPhone|iPad|iPod/i.test(navigator.userAgent)) return;   // desktop: normal link in a new tab
      e.preventDefault();
      let left = false; const onVis = () => { if (document.hidden) left = true; };
      document.addEventListener('visibilitychange', onVis);
      window.location.href = l.dataset.app;
      setTimeout(() => { document.removeEventListener('visibilitychange', onVis); if (!left && !document.hidden) window.open(l.href, '_blank', 'noopener'); }, 1500);
    });
    $('#fullscreenToggle').addEventListener('click', toggleStudy);
    document.addEventListener('fullscreenchange', () => { if (!document.fullscreenElement) $('#app').classList.remove('study-mode'); });

    let content;
    try { content = await QDU.Loader.loadContent(site.dataPath); }
    catch (e) {
      const why = e.kind === 'network' && location.protocol === 'file:' ? 'لا يمكن قراءة ملفات JSON عند فتح الصفحة مباشرة من القرص (file://). شغّل الموقع عبر خادم محلي أو GitHub Pages، مثال: <code>python -m http.server</code>'
        : e.kind === 'parse' ? 'ملف JSON غير صالح: <code>' + esc(e.url) + '</code>' : 'تعذّر الوصول إلى الملفات. تحقق من الاتصال والمسارات.';
      App.state = S.emptyState(); App.store = { save: () => false }; return showError(why);
    }
    App.content = content;
    const subj = content.subject, title = subj.platformTitle || site.platformTitle;
    $('#platformTitle').textContent = title;
    if (subj.name) { const el = $('#subjectName'); el.textContent = subj.name; el.classList.remove('hidden'); }
    if (subj.author) { $('#authorName').textContent = subj.author; $('#authorLine').classList.remove('hidden'); }
    document.title = (subj.name ? subj.name + ' — ' : '') + title;
    const store = (App.store = S.createStore(S.storageKey(S.deriveRepoId(site.repoId), subj.id)));
    App.state = store.state;
    C.reconcile(App.state, content); App.state.meta.contentVersion = subj.contentVersion; App.save();
    applyTheme();
    const notes = [];
    if (content.warnings.length) { console.warn('[QDU] data warnings:', content.warnings); notes.push(`تم تجاهل ${content.warnings.length} عنصر بسبب أخطاء في ملفات البيانات (التفاصيل في console).`); }
    if (store.readOnly) notes.push('البيانات المحفوظة أحدث من هذا الإصدار؛ لن يتم تعديلها.');
    if (!store.persistent) notes.push('التخزين المحلي غير متاح (وضع خاص؟): لن يُحفظ التقدم بعد إغلاق الصفحة.');
    if (store.recovered) notes.push('تعذّرت قراءة بيانات محفوظة تالفة؛ تم حفظ نسخة منها وبدأنا ببيانات جديدة.');
    $('#notices').innerHTML = notes.map((n) => `<div class="notice">${esc(n)}</div>`).join('');

    if (site.protectContent) QDU.Quiz.protect();
    QDU.Quiz.init();
    window.addEventListener('hashchange', App.render);
    window.addEventListener('storage', (e) => {
      if (e.key !== store.key) return;
      store.reload(); App.state = store.state; C.reconcile(App.state, content); App.render();
    });
    App.render();
  }
  QDU.boot = boot;
  if (typeof document !== 'undefined') document.addEventListener('DOMContentLoaded', boot);
})(window);
