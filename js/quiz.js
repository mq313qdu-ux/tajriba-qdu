/* QDU quiz engine UI: question view, keyboard, translation, hints, TTS, results. Subject-agnostic. */
(function (g) {
  const X = g.QDU.Extras;
  const QDU = g.QDU, U = QDU.util, C = QDU.core, TTS = QDU.TTS, esc = U.esc;
  const $ = (s) => document.querySelector(s);
  const Quiz = (QDU.Quiz = {});
  const ADVANCE_MS = 550; // within the required 450–700ms window
  let session = null, ui = {}, advanceTimer = null, tickTimer = null, lastTick = null, ticks = 0, ctrlSolo = false;
  const App = () => QDU.App;
  const st = () => App().state, content = () => App().content;
  const curQ = () => content().qById.get(session.qids[session.idx]);
  const svg = (d) => `<svg class="ri" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${d}</svg>`;
  const ic = { ok: svg('<path d="M4.5 12.5l5 5L19.5 7"/>'), no: svg('<path d="M6.5 6.5l11 11M17.5 6.5l-11 11"/>'), again: svg('<path d="M4 12a8 8 0 0 1 13.700-5.600L20 8.500M20 4v4.500h-4.500M20 12a8 8 0 0 1-13.700 5.600L4 15.500M4 20v-4.500h4.500"/>'),
    key: svg('<circle cx="8" cy="15.500" r="4.500"/><path d="M11.500 12.500L20 4M16 8l3 3"/>'), bulb: svg('<path d="M9 18h6M10 21h4M12 3a6 6 0 0 0-3.500 10.900c.6.500 1 1.200 1 2.100h5c0-.9.4-1.600 1-2.100A6 6 0 0 0 12 3z"/>'), save: svg('<path d="M7 4h10a1.500 1.500 0 0 1 1.500 1.500V20L12 16l-6.500 4V5.500A1.500 1.500 0 0 1 7 4z"/>') };
  const resetUi = () => { ui = { gl: null, sym: -1, sel: -1, why: false, fresh: false, settingsOpen: ui.settingsOpen || false }; };

  /* ---------- time / autosave ---------- */
  function tick() { const now = Date.now(); if (session && lastTick) session.elapsedMs = (session.elapsedMs || 0) + Math.min(now - lastTick, 5000); lastTick = now; }
  function persist() { if (session) { tick(); App().save(); } }
  function startTimers() {
    clearInterval(tickTimer); lastTick = Date.now(); ticks = 0;
    tickTimer = setInterval(() => {
      if (!session || document.visibilityState !== 'visible') return;
      tick(); const el = $('#quizTimer'); if (el) el.textContent = '⏱ ' + U.fmtDur(session.elapsedMs);
      if (++ticks % 5 === 0) App().save();
    }, 1000);
  }
  function cancelAdvance() { if (advanceTimer) { clearTimeout(advanceTimer); advanceTimer = null; } }

  /* ---------- starting sessions ---------- */
  Quiz.startWith = async function (kind, lectureId, qids, title) {
    const A = App();
    if (!qids.length) return A.toast('لا توجد أسئلة متاحة لهذا الاختبار', 'bad');
    const lid = lectureId == null ? null : lectureId;
    const ex = Object.values(st().sessions).find((s) => s.kind === kind && s.lectureId === lid);
    if (ex) {
      const r = await A.dialog({ icon: 'play', title: 'عندك اختبار ما كملته', name: ex.title, text: 'تكمله من نفس السؤال، لو تبدأ من جديد؟ البداية الجديدة تمسح تقدمك بهذا الاختبار.', done: Object.keys(ex.answers).length, total: ex.qids.length, time: ex.elapsedMs,
        buttons: [{ id: 'resume', label: 'كمّل من وين ما وگفت', cls: 'primary', icon: 'play' }, { id: 'new', label: 'ابدأ من جديد', cls: 'soft', icon: 'again' }, { id: 'cancel', label: 'إلغاء', cls: 'plain' }] });
      if (r === 'resume') return A.go('#/quiz/' + ex.id);
      if (r !== 'new') return;
      delete st().sessions[ex.id];
    }
    const s = C.newSession(content(), kind, lid, qids, Date.now(), title);
    st().sessions[s.id] = s; A.save(); A.go('#/quiz/' + s.id);
  };
  Quiz.start = function (kind, lectureId) {
    const c = content(), s = st();
    if (kind === 'lecture') { const l = c.lectureById.get(lectureId); return Quiz.startWith('lecture', lectureId, (c.byLecture.get(lectureId) || []).map((q) => q.id), l ? l.title : ''); }
    if (kind === 'favorites') return Quiz.startWith('favorites', null, C.favoriteIds(s, c), 'اختبار من المفضلة');
    return Quiz.startWith('mistakes', null, C.activeMistakeIds(s, c), 'اختبار من الأخطاء');
  };

  /* ---------- quiz view ---------- */
  Quiz.view = function (sid) {
    const s = st().sessions[sid]; if (!s) return false;
    session = s; resetUi(); ui.settingsOpen = false; startTimers(); renderQuiz(); window.scrollTo(0, 0); return true;
  };
  Quiz.leave = function () {
    if (session) persist();
    cancelAdvance(); TTS.stop(); clearInterval(tickTimer); tickTimer = null; session = null; lastTick = null;
    const cv = $('#confettiCanvas'); if (cv) cv.remove();
  };
  Quiz.hasUnsaved = () => !!session && Object.keys(session.answers).length > 0;
  Quiz.active = () => session;

  function trData(en) { const t = en && en.translation; return t && typeof t === 'object' ? t : null; }

  function lectureHead() {
    if (session.kind !== 'lecture') return { num: null, title: session.title };
    const c = content(), lec = c.lectureById.get(session.lectureId);
    if (!lec) return { num: null, title: session.title };
    return { num: lec.number != null ? lec.number : c.lectures.indexOf(lec) + 1, label: lec.label, title: lec.title };
  }
  const removedOf = (q) => (session.hints || {})[q.id] || [];
  const selectable = (q) => q.options.map((_, i) => i).filter((i) => !removedOf(q).includes(i));

  function settingsPanel(set) {
    const lang = set.tts.lang, vs = TTS.voicesFor(lang), sel = (set.tts.voices || {})[lang] || '', ttsOk = TTS.supported();
    const isSel = (v) => v.voiceURI === sel || v.name === sel;
    const msg = !ttsOk ? 'القراءة الصوتية غير مدعومة في هذا المتصفح.' : !vs.length ? (lang === 'ar' ? 'لا يتوفر صوت عربي على هذا الجهاز؛ جرّب القراءة بالإنجليزية أو ثبّت صوتًا عربيًا من إعدادات النظام.' : 'لم يُعثر على صوت إنجليزي مخصص؛ سيُستخدم الصوت الافتراضي.')
      : (sel && !vs.some(isSel) ? 'الصوت المفضل غير متوفر على هذا الجهاز، سيُستخدم أقرب صوت متاح.' : '');
    return `<div class="tts-panel settings-panel"><b>⚙️ إعدادات القراءة الصوتية</b>
      <div class="field"><label>المحتوى</label><select data-set="scope"><option value="question" ${set.tts.scope === 'question' ? 'selected' : ''}>السؤال فقط</option><option value="all" ${set.tts.scope === 'all' ? 'selected' : ''}>السؤال مع الاختيارات</option></select></div>
      <div class="field"><label>اللغة</label><select data-set="lang"><option value="en" ${lang === 'en' ? 'selected' : ''}>English (النص الأصلي)</option><option value="ar" ${lang === 'ar' ? 'selected' : ''}>العربية (الترجمة)</option></select></div>
      <div class="field"><label>الصوت</label><select data-set="voice" ${vs.length ? '' : 'disabled'}><option value="">تلقائي (صوت نسائي إن وُجد)</option>${vs.map((v) => `<option value="${esc(v.voiceURI)}" ${isSel(v) ? 'selected' : ''}>${esc(v.name)} (${esc(v.lang)})</option>`).join('')}</select></div>
      <div class="field"><label>السرعة</label><input type="range" data-set="rate" min="0.6" max="1.4" step="0.1" value="${set.tts.rate}"><span>x${set.tts.rate}</span></div>
      ${msg ? `<div class="msg">${msg}</div>` : ''}
      <div class="field"><button class="btn ghost sm" data-act="qTtsReset">استعادة الإعدادات الافتراضية</button></div></div>`;
  }

  function renderQuiz() {
    const q = curQ(), s = st(), set = s.settings, en = content().enrichment.get(q.id) || {};
    const fresh = ui.fresh; ui.fresh = false;
    const ans = session.answers[q.id], n = session.qids.length, idx = session.idx, last = idx === n - 1;
    const tr = trData(en), mode = set.translate, showQ = mode === 'question' || mode === 'both', showO = mode === 'options' || mode === 'both';
    const x = en.x || null, isFav = !!s.favorites[q.retryOf || q.id], removed = removedOf(q), head = lectureHead();
    const keys = en.key || (x && x.key) || [], marked = !!ans && keys.length > 0 && (!ans.isCorrect || !!x); // the key phrase lights up after a wrong answer
    const optHtml = q.options.map((o, i) => {
      const cls = ['option-btn'], isRem = removed.includes(i);
      if (isRem) cls.push('removed');
      if (ans) { if (i === q.correct) cls.push('correct'); if (i === ans.choice && !ans.isCorrect) cls.push('incorrect'); } else if (i === ui.sel) cls.push('selected');
      const t = showO && tr && Array.isArray(tr.options) && tr.options[i] ? `<span class="opt-tr">${esc(tr.options[i])}</span>` : '';
      return `<button class="${cls.join(' ')}" data-act="qAnswer" data-i="${i}" ${ans || isRem ? 'disabled' : ''} aria-pressed="${i === ui.sel}"><span class="opt-main"><span class="opt-letter">${U.letter(i)})</span><span>${esc(o)}</span></span>${t}${fresh && ans && ans.isCorrect && i === q.correct ? '<span class="burst">✨</span>' : ''}</button>`;
    }).join('');

    let trBlock = '';
    if (showQ) trBlock = tr && tr.q ? `<div class="translation" lang="ar" dir="rtl">${esc(tr.q)}</div>` : `<div class="tr-note">لا تتوفر ترجمة لهذا السؤال بعد.</div>`;
    if (showO && !(tr && Array.isArray(tr.options) && tr.options.length)) trBlock += `<div class="tr-note">لا تتوفر ترجمة للاختيارات بعد.</div>`;

    let extra = '';
    if (ans && !ans.isCorrect) extra += feedbackHtml(q, en, marked);
    if (ans && x) extra += X.after(x, ans, ui, q);
    if (ans && ui.why) extra += whyHtml(q, en);

    const left = C.MAX_HINTS - (session.hintsUsed || 0), usedHere = removed.length > 0, canHint = !usedHere && left > 0 && q.options.length > 2;
    const hintChip = `<button class="chip ${usedHere ? 'on' : ''}" data-act="qHint" ${canHint ? '' : 'disabled'} title="يحذف خيارين خاطئين — ${C.MAX_HINTS} مرات فقط لكل اختبار">💡 ${usedHere ? 'تم حذف خيارين' : 'حذف خيارين'} (${left}/${C.MAX_HINTS})</button>`;
    const ttsOk = TTS.supported(), playing = TTS.isPlaying();

    $('#view').innerHTML = `<div class="quiz-container">
      <div class="quiz-header">
        <div class="quiz-top">
          <button class="icon-btn gear ${ui.settingsOpen ? 'on' : ''}" data-act="qSettings" aria-label="إعدادات القراءة الصوتية" aria-expanded="${!!ui.settingsOpen}" title="إعدادات القراءة الصوتية">⚙️</button>
          <div class="quiz-heading">${head.num != null ? `<div class="lecture-number">${esc(head.label || `المحاضرة ${head.num}`)}</div>` : ''}<h2 class="quiz-title">${esc(head.title)}</h2></div>
          <button class="btn ghost sm" data-act="qExit">✕ خروج</button>
        </div>
        ${ui.settingsOpen ? settingsPanel(set) : ''}
        <div class="progress-bar"><div class="progress-fill" style="width:${((idx + 1) / n) * 100}%"></div></div>
        <div class="quiz-meta"><span>السؤال ${idx + 1} من ${n}</span><span class="timer" id="quizTimer">⏱ ${U.fmtDur(session.elapsedMs)}</span></div>
      </div>
      <div class="toolbar">
        <button class="chip ${isFav ? 'on' : ''}" data-act="qFav" aria-pressed="${isFav}">${isFav ? '⭐ في المفضلة' : '☆ مفضلة'}</button>
        ${ans ? `<button class="chip ${ui.why ? 'on' : ''}" data-act="qWhy">🧠 لماذا هذه الإجابة؟</button>` : hintChip}
        ${x && !ans && !q.retryOf ? `<button class="chip ${(session.guess || {})[q.id] ? 'on' : ''}" data-act="qGuess" aria-pressed="${!!(session.guess || {})[q.id]}" title="أشّرها إذا مو متأكد">🎲 دا أخمّن</button>` : ''}
        <span class="seg" role="group" aria-label="الترجمة">${[['off', 'بدون ترجمة'], ['question', 'السؤال'], ['options', 'الاختيارات'], ['both', 'الكل']].map(([v, l]) => `<button class="${mode === v ? 'on' : ''}" data-act="qTr" data-v="${v}">${l}</button>`).join('')}</span>
        <button class="chip ${playing ? 'on' : ''}" data-act="qTts" ${ttsOk ? '' : 'disabled'}>${playing ? '⏹ إيقاف' : '🔊 قراءة'}</button>
      </div>
      <div class="question-section">
        ${q.retryOf ? `<div class="x-retry">${ic.again}<span>رجعلك هذا السؤال، ركّز عليه هالمرة</span></div>` : ''}
        <div class="question-header"><div class="question-text q-text" dir="ltr" lang="en"><span class="q-num">${idx + 1}.</span> ${X.text(q.text, { key: keys, gloss: x && x.gloss }, marked, ui.gl)}</div></div>
        ${x ? X.gloss(x, ui.gl) : ''}${x && x.clues ? X.clues(x, (session.clues || {})[q.id] || 1, !!ans) : ''}
        ${trBlock}
        <div class="options-container">${optHtml}</div>
        ${extra}
        <div class="nav-row"><button class="prev-btn" data-act="qPrev" ${idx === 0 ? 'disabled' : ''}>→ السابق</button>
          <button class="next-btn" data-act="qNext" ${ans ? '' : 'disabled'}>${last ? 'إنهاء وعرض النتيجة' : 'التالي ←'}</button></div>
      </div></div>`;
  }

  function whyHtml(q, en) {
    const why = en.why || {}, wrong = why.wrong || {};
    const given = session.answers[q.id], same = !!given && !given.isCorrect && corrIs(why.correct, en.explanation); // the box above already says it
    const corr = why.correct || en.explanation, wr = q.options.map((o, i) => [o, i]).filter(([, i]) => i !== q.correct && wrong[i]), miss = q.options.length - 1 - wr.length;
    return `<div class="why-box"><h4>${ic.bulb}لماذا هذه الإجابة؟</h4>
      <div class="why-ok"><i>${ic.ok}</i><div><small>الإجابة الصحيحة</small><b dir="ltr">${U.letter(q.correct)}) ${esc(q.options[q.correct])}</b>${same ? '' : `<p>${corr ? esc(corr) : 'لا يتوفر تعليل لهذه الإجابة بعد.'}</p>`}</div></div>
      ${wr.length ? `<h5>ليش الباقي غلط؟</h5><ul>${wr.map(([o, i]) => `<li><i>${U.letter(i)}</i><div><b dir="ltr">${esc(o)}</b><p>${esc(wrong[i])}</p></div></li>`).join('')}</ul>` : ''}
      ${miss ? `<p class="why-miss">${wr.length ? 'لم يُضف شرح لباقي البدائل بعد.' : 'لم يُضف شرح للبدائل الأخرى بعد.'}</p>` : ''}</div>`;
  }

  const corrIs = (w, e) => !!e && (!w || w.trim() === e.trim());
  function feedbackHtml(q, en, marked) {
    const first = session.qids.find((id) => session.answers[id] && !session.answers[id].isCorrect) === q.id; // explain the yellow colour once per quiz
    const back = session.qids.includes(q.id + '~r') && !session.answers[q.id + '~r'];
    return `<div class="fx" role="status"><div class="fx-ans"><i>${ic.ok}</i><div><small>الإجابة الصحيحة</small><b dir="ltr">${U.letter(q.correct)}) ${esc(q.options[q.correct])}</b></div></div>
      <div class="fx-ex"><h4>${ic.bulb}الشرح</h4><p>${en.explanation ? esc(en.explanation) : 'لا يتوفر شرح لهذا السؤال بعد.'}</p></div>
      ${marked && first ? `<div class="fx-note key">${ic.key}<span>الكلمة <mark class="x-key">المفتاح</mark> ملونة بالسؤال، هي اللي تدلك على الجواب.</span></div>` : ''}
      ${q.retryOf ? `<div class="fx-note">${ic.save}<span>بقى بقسم الأخطاء، تدرب عليه من هناك بأي وقت.</span></div>` : back ? `<div class="fx-note">${ic.again}<span>راح يرجعلك هذا السؤال بعد شوية حتى تصححه.</span></div>` : ''}</div>`;
  }

  /* ---------- navigation inside quiz ---------- */
  function answer(i) {
    if (!session || App().modalOpen()) return;
    const q = curQ(); if (session.answers[q.id]) return;
    const r = C.recordAnswer(st(), content(), session, q.id, i, Date.now());
    if (!r.ok) return;
    const x = (content().enrichment.get(q.id) || {}).x;
    if (!q.retryOf) { // a wrong answer returns the question once, two questions later; the first answer is the one that counts
      const guess = !!x && !!(session.guess || {})[q.id]; if (guess) session.answers[q.id].guess = true;
      if ((!r.isCorrect && App().site.retryWrong !== false) || guess) session.qids.splice(Math.min(session.idx + 3, session.qids.length), 0, q.id + '~r');
    }
    ui.sel = i; ui.fresh = true; ui.gl = null; persist();
    if (!r.isCorrect && QDU.Sound) QDU.Sound.play('wrong');
    QDU.Pages.unlock(r.newAchievements);
    renderQuiz(); App().renderNav();
    if (r.isCorrect && !x) { // questions with extra notes wait for the student to read them
      const sid = session.id, at = session.idx;
      cancelAdvance();
      advanceTimer = setTimeout(() => { advanceTimer = null; if (session && session.id === sid && session.idx === at) next(); }, ADVANCE_MS);
    }
  }
  function go(i) { cancelAdvance(); TTS.stop(); session.idx = i; session.updatedAt = Date.now(); resetUi(); persist(); renderQuiz(); }
  function prev() { if (session && session.idx > 0) go(session.idx - 1); }
  function next() {
    if (!session) return;
    const q = curQ();
    if (!session.answers[q.id]) return App().toast('اختر إجابة أولًا', '');
    if (session.idx < session.qids.length - 1) go(session.idx + 1); else finish();
  }
  function finish() {
    cancelAdvance(); TTS.stop(); tick();
    const un = session.qids.findIndex((id) => !session.answers[id]);
    if (un >= 0) { go(un); return App().toast('بقيت أسئلة بلا إجابة', ''); }
    const r = C.finalizeSession(st(), content(), session, Date.now());
    App().save(); clearInterval(tickTimer); session = null;
    QDU.Pages.unlock(r.newAchievements);
    App().go('#/results/' + r.attempt.id);
  }

  /* ---------- TTS ---------- */
  function ttsSegments(q, en) {
    const set = st().settings.tts, all = set.scope === 'all';
    if (set.lang === 'en') { const segs = [{ text: q.text, lang: 'en' }]; if (all) q.options.forEach((o, i) => segs.push({ text: U.letter(i) + '. ' + o, lang: 'en' })); return { segs }; }
    const tr = trData(en); if (!tr || !tr.q) return { error: 'لا توجد ترجمة عربية لقراءتها لهذا السؤال.' };
    const segs = [{ text: tr.q, lang: 'ar' }];
    if (all && Array.isArray(tr.options)) tr.options.forEach((o, i) => segs.push({ text: 'الخيار ' + TTS.ordinal(i) + ': ' + o, lang: 'ar' }));
    return { segs };
  }
  function toggleTts() {
    if (TTS.isPlaying()) { TTS.stop(); return renderQuiz(); }
    const set = st().settings.tts, q = curQ(), r = ttsSegments(q, content().enrichment.get(q.id));
    if (r.error) return App().toast(r.error, 'bad', 3500);
    const res = TTS.speak(r.segs, { voices: set.voices || {}, rate: set.rate, onEnd: () => { if (session) renderQuiz(); } });
    if (!res.ok) return App().toast(res.reason === 'unsupported' ? 'القراءة الصوتية غير مدعومة في هذا المتصفح' : res.reason === 'novoice-ar' ? 'لا يتوفر صوت عربي على هذا الجهاز' : 'لا يوجد نص للقراءة', 'bad', 3500);
    renderQuiz();
  }

  /* ---------- actions ---------- */
  function registerActions() {
    Object.assign(App().actions, {
      qAnswer: (b) => answer(+b.dataset.i),
      qPrev: prev, qNext: next,
      qGuess: () => { const q = curQ(); session.guess = session.guess || {}; session.guess[q.id] = !session.guess[q.id]; persist(); renderQuiz(); },
      qGloss: (b) => { ui.gl = ui.gl === b.dataset.t ? null : b.dataset.t; renderQuiz(); },
      qSym: (b) => { ui.sym = ui.sym === +b.dataset.i ? -1 : +b.dataset.i; renderQuiz(); },
      qClue: () => { const q = curQ(); session.clues = session.clues || {}; session.clues[q.id] = (session.clues[q.id] || 1) + 1; persist(); renderQuiz(); },
      qFav: () => { let q = curQ(); if (q.retryOf) q = content().qById.get(q.retryOf); const on = C.toggleFavorite(st(), q, Date.now()); App().save(); renderQuiz(); App().renderNav(); App().toast(on ? '⭐ أُضيف إلى المفضلة' : 'أُزيل من المفضلة'); },
      qHint: () => {
        const q = curQ(), r = C.useHint(session, q);
        if (!r.ok) return App().toast({ exhausted: 'استُهلكت التلميحات الثلاثة لهذا الاختبار', used: 'استخدمت التلميح لهذا السؤال', toofew: 'لا يمكن حذف خيارات من سؤال بخيارين' }[r.reason] || '', '');
        if (r.removed.includes(ui.sel)) ui.sel = -1;
        persist(); renderQuiz(); App().toast(`💡 حُذف خيارين — بقي ${r.left} من ${C.MAX_HINTS}`);
      },
      qSettings: () => { ui.settingsOpen = !ui.settingsOpen; renderQuiz(); },
      qTtsReset: () => { TTS.stop(); st().settings.tts = QDU.Storage.emptyState().settings.tts; App().save(); renderQuiz(); },
      qWhy: () => { cancelAdvance(); ui.why = !ui.why; renderQuiz(); },  // opening the explanation pauses the auto-advance
      qTr: (b) => { st().settings.translate = b.dataset.v; App().save(); renderQuiz(); },
      qTts: toggleTts,
      qExit: async () => {
        cancelAdvance();
        if (!Quiz.hasUnsaved()) { delete st().sessions[session.id]; App().save(); session = null; return App().go('#/'); }
        const d = session.qids.filter((id) => session.answers[id]).length;
        const r = await App().dialog({ icon: 'door', title: 'تريد تطلع من الاختبار؟', text: 'تقدمك محفوظ، وتلگاه بصفحة «غير المكتملة» ترجعله بأي وقت.', done: d, total: session.qids.length,
          buttons: [{ id: 'stay', label: 'أكمل الاختبار', cls: 'primary', icon: 'play' }, { id: 'exit', label: 'احفظ واطلع', cls: 'soft', icon: 'save' }] });
        if (r === 'exit') App().go('#/');
      },
      retake: (b) => {
        const a = st().attempts.find((x) => x.id === b.dataset.id); if (!a) return;
        const c = content();
        if (a.kind === 'lecture') { const l = c.lectureById.get(a.lectureId); if (!l) return App().toast('هذه المحاضرة لم تعد موجودة في المحتوى', 'bad'); return Quiz.start('lecture', a.lectureId); }
        const ids = a.items.map((i) => i.qid).filter((id) => c.qById.has(id));
        return Quiz.startWith(a.kind, null, ids, a.title);
      },
      toggleReview: (b) => { const el = $('#reviewContainer'); el.classList.toggle('hidden'); b.textContent = el.classList.contains('hidden') ? 'مراجعة كاملة' : 'إخفاء المراجعة'; },
      toggleWrongOnly: (b) => { $('#reviewContainer').classList.toggle('only-wrong'); b.classList.toggle('on'); }
    });
  }

  /* ---------- global input: keyboard, protect, lifecycle ---------- */
  const isEditable = (t) => !!t && t.nodeType === 1 && (/^(INPUT|TEXTAREA|SELECT)$/.test(t.tagName) || t.isContentEditable);
  Quiz.init = function () {
    registerActions();
    const view = $('#view');
    view.addEventListener('change', (e) => {
      const k = e.target.dataset && e.target.dataset.set; if (!k) return;
      const t = st().settings.tts; TTS.stop();
      if (k === 'rate') t.rate = +e.target.value; else if (k === 'voice') { t.voices = t.voices || {}; t.voices[t.lang] = e.target.value; } else t[k] = e.target.value;
      App().save(); if (session) renderQuiz();
    });

    document.addEventListener('keydown', (e) => {
      if (e.key === 'Control') { ctrlSolo = !e.repeat; return; }
      ctrlSolo = false;
      if (!session || !App().route || App().route.name !== 'quiz' || App().modalOpen() || isEditable(e.target)) return;
      if (e.ctrlKey || e.metaKey || e.altKey) return;
      const cq = curQ(), answered = !!session.answers[cq.id], pool = selectable(cq);
      const interactive = e.target.closest && e.target.closest('button,a,summary,[tabindex]');
      switch (e.key) {
        case 'ArrowDown': case 'ArrowUp':
          if (answered) return; e.preventDefault();
          { const p = pool.indexOf(ui.sel), m = pool.length; ui.sel = pool[p < 0 ? (e.key === 'ArrowDown' ? 0 : m - 1) : (p + (e.key === 'ArrowDown' ? 1 : m - 1)) % m]; }
          renderQuiz(); { const el = document.querySelector('.option-btn.selected'); el && el.scrollIntoView && el.scrollIntoView({ block: 'nearest' }); }
          break;
        case ' ':
          if (interactive && !e.target.classList.contains('option-btn')) return;
          e.preventDefault(); confirmSel(); break;
        case 'ArrowRight': e.preventDefault(); next(); break;
        case 'ArrowLeft': e.preventDefault(); prev(); break;
      }
    });
    document.addEventListener('keyup', (e) => {
      if (e.key !== 'Control') return;
      const ok = ctrlSolo; ctrlSolo = false;
      if (ok && session && App().route.name === 'quiz' && !App().modalOpen() && !isEditable(e.target)) confirmSel();
    });
    ['mousedown', 'wheel', 'touchstart'].forEach((ev) => g.addEventListener(ev, () => { ctrlSolo = false; }, { passive: true }));
    g.addEventListener('blur', () => { ctrlSolo = false; });

    g.addEventListener('beforeunload', (e) => { if (Quiz.hasUnsaved() && App().route.name === 'quiz') { persist(); e.preventDefault(); e.returnValue = ''; return ''; } });
    g.addEventListener('pagehide', () => { persist(); TTS.stop(); });
    document.addEventListener('visibilitychange', () => { if (document.visibilityState === 'hidden') { persist(); lastTick = null; } else lastTick = Date.now(); });
    if (TTS.supported()) { try { g.speechSynthesis.addEventListener('voiceschanged', () => { if (session && !TTS.isPlaying()) renderQuiz(); }); } catch (e) {} }
  };
  function confirmSel() {
    if (!session) return;
    if (session.answers[curQ().id]) return;
    if (ui.sel < 0) return App().toast('حدّد اختيارًا بالأسهم ↑ ↓ أولًا', '');
    answer(ui.sel);
  }

  Quiz.protect = function () {
    const stop = (e) => { if (!isEditable(e.target)) e.preventDefault(); };
    ['contextmenu', 'copy', 'cut', 'paste', 'selectstart'].forEach((ev) => document.addEventListener(ev, (e) => { const t = e.target.nodeType === 1 ? e.target : e.target.parentElement; if (!isEditable(t)) e.preventDefault(); }));
    document.addEventListener('keydown', (e) => {
      if (isEditable(e.target)) return;
      if (((e.ctrlKey || e.metaKey) && ['c', 'x', 'a', 'u', 's'].includes(e.key.toLowerCase())) || e.key === 'F12' || (e.ctrlKey && e.shiftKey && e.key === 'I')) e.preventDefault();
    });
  };

  // results page: js/results.js
})(window);
