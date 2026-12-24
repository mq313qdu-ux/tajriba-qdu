/* QDU trial pages: achievements, history, mistakes, favorites, incomplete + one-time Instagram card. */
(function (g) {
  const QDU = g.QDU, U = QDU.util, C = QDU.core, S = QDU.Storage, Quiz = QDU.Quiz, esc = U.esc, { ic, I } = Quiz.icons;
  const $ = (s) => document.querySelector(s), $$ = (s) => [...document.querySelectorAll(s)], App = () => QDU.App;
  const KIND = { lecture: 'محاضرة', favorites: 'المفضلة', mistakes: 'الأخطاء' };
  const Pages = (QDU.Pages = {});
  const num = (n, one, two, few, many) => (n === 1 ? one : n === 2 ? two : n >= 3 && n <= 10 ? `${n} ${few}` : `${n} ${many}`);
  const qs = (n) => num(n, 'سؤال واحد', 'سؤالين', 'أسئلة', 'سؤال');
  Object.assign(I, {
    star: ic('<path d="M12 3.200l2.700 5.600 6.100.8-4.500 4.200 1.100 6.100L12 17l-5.400 2.900 1.100-6.100-4.500-4.200 6.100-.8z"/>'), starOn: ic('<path fill="currentColor" d="M12 3.200l2.700 5.600 6.100.8-4.500 4.200 1.100 6.100L12 17l-5.400 2.900 1.100-6.100-4.500-4.200 6.100-.8z"/>'),
    flag: ic('<path d="M6 21V4M6 5c4-3 7 2 12 0v9c-5 2-8-3-12 0"/>'), book: ic('<path d="M12 6.500C9.500 4.500 6.500 4 3.500 4.500v13c3-.5 6 0 8.500 2 2.500-2 5.500-2.500 8.500-2v-13c-3-.5-6 0-8.500 2zM12 6.500v13"/>'), day: ic('<rect x="4" y="5.500" width="16" height="15" rx="3"/><path d="M8 3v4M16 3v4M4 10.500h16M9 15l2 2 4-4"/>'),
    cup: ic('<path d="M8 4h8v6a4 4 0 0 1-8 0zM8 5.500H4.500C4.500 9 6 10.500 8 10.500M16 5.500h3.500c0 3.500-1.500 5-3.500 5M12 14v3.500M8.500 20.500h7"/>'), fix: ic('<path d="M20.500 11.500V12a8.500 8.500 0 1 1-5-7.700M21 5l-9 9-3-3"/>'), crown: ic('<path d="M4 18h16M4.500 15L3 7l5 3.500L12 5l4 5.500L21 7l-1.500 8z"/>'),
    lock: ic('<rect x="5.500" y="11" width="13" height="9.500" rx="2.500"/><path d="M8.500 11V8a3.500 3.500 0 0 1 7 0v3"/>'), play: ic('<path fill="currentColor" d="M8 5.500v13l10.500-6.500z"/>'), bin: ic('<path d="M5 7h14M9.500 7V4.500h5V7M7 7l1 13h8l1-13M10.500 11v5M13.500 11v5"/>'), eye: ic('<path d="M2.500 12S6 5.500 12 5.500 21.500 12 21.500 12 18 18.500 12 18.500 2.500 12 2.500 12z"/><circle cx="12" cy="12" r="2.800"/>'),
    x: ic('<path d="M6.500 6.500l11 11M17.500 6.500l-11 11"/>')
  });

  /* ---------- achievements: the five originals keep their ids; new ones are appended to the same list ---------- */
  const fullOf = (s) => s.attempts.filter((a) => a.kind === 'lecture' && a.full), streak = (s) => C.streaks(s, Date.now()).best, fixed = (s) => Object.values(s.mistakes).filter((m) => m.status === 'resolved').length;
  const lectures = () => (App().content ? App().content.lectures.filter((l) => (App().content.byLecture.get(l.id) || []).length) : []);
  const add = (id, title, target, progress) => C.ACHIEVEMENTS.push({ id, icon: '', title, target, progress });
  add('first1', 'أول خطوة', 1, (s) => s.attempts.length);
  add('attempts30', '30 اختبار', 30, (s) => s.attempts.length);
  add('allLectures', 'لفّيت المادة', 100, (s) => { const l = lectures(), d = new Set(fullOf(s).map((a) => a.lectureId)); return l.length ? Math.floor(100 * l.filter((x) => d.has(x.id)).length / l.length) : 0; });
  add('distinct50', '50 سؤال مختلف', 50, (s) => Object.keys(s.latest).length);
  add('cover100', 'ختمت المادة', 100, (s) => { const q = App().content ? App().content.questions : []; return q.length ? Math.floor(100 * q.filter((x) => s.latest[x.id]).length / q.length) : 0; });
  add('run10', '10 صح ورا بعض', 10, (s) => s.runs.best);
  add('run25', '25 صح ورا بعض', 25, (s) => s.runs.best);
  add('perfect3', 'ملك الكاملة', 3, (s) => new Set(fullOf(s).filter((a) => a.correct === a.total).map((a) => a.lectureId)).size);
  add('days3', '3 أيام متتالية', 3, streak);
  add('days14', '14 يوم متتالي', 14, streak);
  add('fix10', 'مصلّح الأخطاء', 10, fixed);
  add('fix50', 'ما يعبر عليك غلط', 50, fixed);
  add('comeback', 'رجعة قوية', 20, (s) => { const first = {}; let b = 0; fullOf(s).slice().sort((x, y) => x.completedAt - y.completedAt).forEach((a) => { if (a.lectureId in first) b = Math.max(b, Math.floor(a.pct - first[a.lectureId])); else first[a.lectureId] = a.pct; }); return b; });
  const CATS = [
    ['رحلتك بالمنصة', [['first1', 1, I.flag, 'كمّل أول اختبار إلك'], ['attempts10', 2, I.list, 'كمّل 10 اختبارات', '10 اختبارات'], ['attempts30', 3, I.list, 'كمّل 30 اختبار'], ['allLectures', 4, I.crown, 'اختبر كل محاضرات المادة كاملة', 0, '%']]],
    ['كمية الأسئلة', [['distinct50', 1, I.book, 'حل 50 سؤال مختلف'], ['distinct100', 2, I.book, 'حل 100 سؤال مختلف', '100 سؤال مختلف'], ['cover100', 3, I.all, 'جاوب كل أسئلة المادة', 0, '%']]],
    ['الدقة', [['run10', 1, I.aim, 'جاوب 10 أسئلة صح بدون غلطة بينهم'], ['run25', 2, I.aim, 'جاوب 25 سؤال صح بدون غلطة بينهم'], ['perfect', 3, I.cup, 'جيب الدرجة الكاملة باختبار واحد'], ['perfect3', 4, I.crown, 'جيب الكاملة بـ 3 محاضرات مختلفة'], ['run100', 4, I.aim, 'جاوب 100 سؤال صح بدون غلطة بينهم', '100 صح ورا بعض']]],
    ['الاستمرارية', [['days3', 1, I.run, 'ادرس 3 أيام ورا بعض'], ['consistency7', 2, I.day, 'ادرس أسبوع كامل بدون انقطاع', '7 أيام متتالية'], ['days14', 3, I.day, 'ادرس أسبوعين بدون انقطاع']]],
    ['التطور وتصحيح الأخطاء', [['fix10', 1, I.fix, 'صحح 10 أخطاء من بنك الأخطاء'], ['comeback', 2, I.up, 'ارفع درجتك 20% بنفس المحاضرة', 0, '%'], ['fix50', 3, I.fix, 'صحح 50 خطأ من بنك الأخطاء']]]
  ];
  const META = {}; CATS.forEach(([, l]) => l.forEach(([id, tier, icon, desc, title, unit]) => { META[id] = { tier, icon, desc, title, unit: unit || '' }; }));
  const TIERS = ['', 'برونزي', 'فضي', 'ذهبي', 'ماسي'];
  const nameOf = (a) => (META[a.id] && META[a.id].title) || a.title;
  const medal = (id, got) => { const m = META[id]; return `<span class="pg-medal t${m.tier} ${got ? '' : 'off'}"><svg viewBox="0 0 100 100" aria-hidden="true"><path class="m1" d="M50 4c3 0 6 1 8 2l27 15c5 3 8 8 8 14v30c0 6-3 11-8 14L58 94c-5 3-11 3-16 0L15 79c-5-3-8-8-8-14V35c0-6 3-11 8-14L42 6c2-1 5-2 8-2z"/><path class="m2" d="M50 14l31 18v36L50 86 19 68V32z"/><path class="m3" d="M50 14l31 18L19 68V32z"/></svg>${got ? m.icon : I.lock}</span>`; };
  Pages.unlock = function (list) {
    if (!list.length) return;
    const el = document.createElement('div'); el.className = 'toast pg-unlock';
    const top = list.slice().sort((a, b) => META[b.id].tier - META[a.id].tier)[0];
    el.innerHTML = `${medal(top.id, true)}<div><small>إنجاز جديد، عاشت إيدك</small><b>${esc(nameOf(top))}</b>${list.length > 1 ? `<small>و${num(list.length - 1, 'إنجاز ثاني', 'إنجازين غيره', 'إنجازات غيره', 'إنجاز غيره')}</small>` : ''}</div>`;
    $('#toasts').appendChild(el); setTimeout(() => el.remove(), 4500);
  };

  /* ---------- small builders ---------- */
  const ring = (pct, inner, cls) => `<span class="pg-ring ${cls || ''}"><svg viewBox="0 0 100 100" aria-hidden="true"><circle cx="50" cy="50" r="42"/><circle class="v" cx="50" cy="50" r="42" pathLength="100" stroke-dasharray="${Math.max(0, Math.min(100, pct))} 100"/></svg><span>${inner}</span></span>`;
  const hero = (body) => `<div class="rs-hero"><div class="rs-sky" aria-hidden="true"><i></i><i></i><i></i></div>${body}</div>`;
  const stats = (list) => `<div class="pg-stats">${list.map(([v, l]) => `<div><b>${v}</b><span>${l}</span></div>`).join('')}</div>`;
  const btn = (act, icon, label, cls, x) => `<button class="rs-btn ${cls || ''}" data-act="${act}" ${x || ''}>${icon}<span>${label}</span></button>`;
  const chips = (list, sel) => `<div class="pg-chips" role="group" aria-label="تصفية">${list.map(([v, l, n]) => `<button data-act="pgFilter" data-v="${esc(v)}" class="${v === sel ? 'on' : ''}" aria-pressed="${v === sel}"><span dir="auto">${esc(l)}</span><i>${n}</i></button>`).join('')}</div>`;
  const wrap = (name, html) => `<section class="rs pg pg-${name}">${Pages.demo ? '<div class="pg-demo"><span>بيانات تجريبية للمعاينة</span><button data-act="pgExit">شوف بياناتي</button></div>' : ''}${html}</section>`;
  const ART = {
    achievements: '<path d="M44 26h52v26c0 18-11 30-26 30S44 70 44 52z" fill="#fcd34d"/><path d="M80 26h16v26c0 18-11 30-26 30 9-8 11-26 10-56z" fill="#d97706" opacity=".45"/><path d="M44 34H28c0 18 7 27 19 27M96 34h16c0 18-7 27-19 27" fill="none" stroke="#fcd34d" stroke-width="7"/><path d="M65 81h10v18H65z" fill="#d97706"/><rect x="48" y="98" width="44" height="13" rx="5" fill="#92400e"/>',
    history: '<circle cx="70" cy="68" r="46" fill="#a5f3fc"/><path d="M70 22a46 46 0 0 1 0 92c20-12 30-28 30-46S90 34 70 22z" fill="#0891b2" opacity=".35"/><circle cx="70" cy="68" r="35" fill="#fff"/><path d="M70 46v23l15 10" fill="none" stroke="#155e75" stroke-width="7" stroke-linecap="round" stroke-linejoin="round"/>',
    mistakes: '<path d="M70 18c14 12 28 14 42 14 2 40-12 66-42 82-30-16-44-42-42-82 14 0 28-2 42-14z" fill="#fda4af"/><path d="M70 18c14 12 28 14 42 14 2 40-12 66-42 82z" fill="#be123c" opacity=".35"/><path d="M50 66l14 14 27-29" fill="none" stroke="#fff" stroke-width="10" stroke-linecap="round" stroke-linejoin="round"/>',
    favorites: '<path d="M70 16l16 34 37 5-27 26 7 37-33-18-33 18 7-37-27-26 37-5z" fill="#fde047"/><path d="M70 16l16 34 37 5-27 26 7 37-33-18z" fill="#d97706" opacity=".4"/>',
    incomplete: '<rect x="32" y="20" width="76" height="98" rx="14" fill="#c7d2fe"/><path d="M80 20h14a14 14 0 0 1 14 14v70a14 14 0 0 1-14 14H60c18-16 24-60 20-98z" fill="#4338ca" opacity=".3"/><path d="M48 44h44M48 60h30" stroke="#fff" stroke-width="7" stroke-linecap="round"/><circle cx="70" cy="88" r="17" fill="#fff"/><path d="M65 79v18l14-9z" fill="#4338ca"/>'
  };
  const art = (n) => `<svg class="pg-art" viewBox="0 0 140 134" aria-hidden="true">${ART[n]}</svg>`;
  const head = (n, title, text, extra) => hero(`<div class="pg-head"><div><h2>${title}</h2><p>${text}</p></div>${art(n)}</div>${extra || ''}`);
  const none = (n, title, text) => wrap(n, hero(`<div class="pg-empty">${art(n)}<h2>${title}</h2><p>${text}</p><a class="rs-btn glass" href="#/">${I.play}<span>ابدأ اختبار</span></a></div>`));
  const lecName = (id, alt) => App().lectureTitle(id) || alt || 'محاضرة محذوفة';
  const ago = (ts) => { const d = U.dayNum(U.dayKey(Date.now())) - U.dayNum(U.dayKey(ts)); return d <= 0 ? 'اليوم' : d === 1 ? 'أمس' : d === 2 ? 'قبل يومين' : d <= 10 ? `قبل ${d} أيام` : new Date(ts).toLocaleDateString('ar-IQ-u-nu-latn', { day: 'numeric', month: 'long', year: 'numeric' }); };
  const clock = (ts) => new Date(ts).toLocaleTimeString('ar-IQ-u-nu-latn', { hour: 'numeric', minute: '2-digit' });
  const human = (ms) => { const m = Math.round(ms / 60000), h = Math.floor(m / 60); return m < 1 ? 'أقل من دقيقة' : h ? `${h} س ${m % 60 ? m % 60 + ' د' : ''}` : `${m} د`; };
  const tone = (p) => C.rating(p).key;

  // one question card used by mistakes and favorites; the answer stays folded so it does not spoil the training
  function card(q, snap, top, side) {
    const lid = q ? q.lectureId : snap.lectureId, en = q && App().content.enrichment.get(q.id);
    return `<article class="item pg-q" data-k="${esc(lid)}"><div class="pg-qtop">${top}<span class="pg-lec" dir="auto">${esc(lecName(lid))}</span>${side || ''}</div><div class="pg-text ltr">${esc(q ? q.text : snap.text)}</div>${en && en.x && en.x.clues ? `<ul class="pg-clues">${en.x.clues.map((t) => `<li>${esc(t)}</li>`).join('')}</ul>` : ''}
      ${q ? `<details><summary>${I.eye}<span>شوف الجواب</span></summary><div class="pg-ans">${I.ok}<span class="ltr">${U.letter(q.correct)}) ${esc(q.options[q.correct])}</span></div>${en && en.explanation ? `<p>${esc(en.explanation)}</p>` : ''}</details>` : '<span class="badge warn">محذوف من المحتوى</span>'}</article>`;
  }
  const lecChips = (list) => { const m = new Map(); list.forEach((q) => m.set(q.lectureId, (m.get(q.lectureId) || 0) + 1)); return m.size > 1 ? chips([['all', 'الكل', list.length], ...[...m].map(([id, n]) => [id, lecName(id), n])], 'all') : ''; };

  /* ---------- pages ---------- */
  const P = {
    achievements(st) {
      const all = C.ACHIEVEMENTS, got = all.filter((a) => st.achievements[a.id]).length, sk = C.streaks(st, Date.now());
      const rank = got === all.length ? 'أسطورة المنصة' : got >= 12 ? 'محترف' : got >= 7 ? 'متميز' : got >= 3 ? 'مجتهد' : got ? 'بداية قوية' : 'جاهز للانطلاق';
      const today = U.dayNum(U.dayKey(Date.now())), days = new Set(st.activity.days.map(U.dayNum)), wk = ['أحد', 'اثنين', 'ثلاثاء', 'أربعاء', 'خميس', 'جمعة', 'سبت'];
      const week = Array.from({ length: 7 }, (_, i) => { const n = today - 6 + i, on = days.has(n); return `<div class="${on ? 'on' : ''} ${i === 6 ? 'now' : ''}"><span>${on ? I.ok : ''}</span>${i === 6 ? 'اليوم' : wk[new Date(n * 864e5).getUTCDay()]}</div>`; }).join('');
      const next = all.filter((a) => !st.achievements[a.id]).map((a) => ({ a, p: Math.min(a.progress(st), a.target) })).map((x) => ({ ...x, f: x.p / x.a.target })).sort((x, y) => y.f - x.f || META[x.a.id].tier - META[y.a.id].tier)[0];
      const by = new Map(all.map((a) => [a.id, a]));
      const box = (id) => {
        const a = by.get(id), m = META[id], g1 = st.achievements[id], p = Math.min(a.progress(st), a.target), f = U.pct(p, a.target);
        return `<div class="achv pg-ach ${g1 ? 'earned' : 'locked'} t${m.tier}">${medal(id, g1)}<h4>${esc(nameOf(a))}</h4><p>${m.desc}</p>${g1 ? `<div class="pg-got">${I.ok}<span>${ago(g1.at)}</span></div>` : `<div class="pg-prog"><div class="rs-bar"><i style="width:${f}%"></i></div><span dir="ltr">${p}${m.unit} / ${a.target}${m.unit}</span></div>`}<em>${TIERS[m.tier]}</em></div>`;
      };
      return wrap('achievements', hero(`<div class="pg-head"><div><h2>${rank}</h2><p>${got ? `جمعت ${got} من ${all.length} إنجاز` : 'كمّل أول اختبار وراح يفتح أول وسام إلك'}</p></div>${ring(U.pct(got, all.length), `<b>${got}</b><small>من ${all.length}</small>`, 'big')}</div>${stats([[sk.current, 'سلسلة أيامك الحالية'], [sk.best, 'أطول سلسلة أيام'], [st.runs.best, 'أطول سلسلة صح']])}`)
        + `<div class="pg-two"><div class="pg-box"><h3>آخر 7 أيام</h3><div class="pg-week">${week}</div></div>${next ? `<div class="pg-box pg-next">${medal(next.a.id, true)}<div><h3>أقرب إنجاز إلك</h3><b>${esc(nameOf(next.a))}</b><p>${META[next.a.id].desc}</p><div class="rs-bar"><i style="width:${U.pct(next.p, next.a.target)}%"></i></div></div></div>` : ''}</div>`
        + CATS.map(([t, l]) => `<div class="pg-cat"><h3>${t}<i dir="ltr">${l.filter(([id]) => st.achievements[id]).length} / ${l.length}</i></h3><div class="pg-grid">${l.map(([id]) => box(id)).join('')}</div></div>`).join(''));
    },
    history(st) {
      const list = st.attempts.slice().sort((a, b) => b.completedAt - a.completedAt), c = App().content;
      if (!list.length) return none('history', 'سجلك بعده فارغ', 'كل اختبار تكمله ينحفظ هنا بتاريخه ودرجته.');
      const avg = Math.round(list.reduce((s, a) => s + a.pct, 0) / list.length), last = list.slice(0, 10).reverse();
      const bars = `<div class="pg-bars" aria-label="آخر ${last.length} نتائج، من الأقدم للأحدث">${last.map((a) => `<a href="#/results/${esc(a.id)}" title="${esc(a.title)}"><b>${Math.round(a.pct)}</b><span><i class="${tone(a.pct)}" style="height:${Math.max(4, a.pct)}%"></i></span></a>`).join('')}</div><div class="pg-axis"><span>الأقدم</span><span>آخر ${last.length === 1 ? 'نتيجة' : last.length === 2 ? 'نتيجتين' : 'النتائج'} بالمية</span><span>الأحدث</span></div>`;
      const ids = [...new Set(fullOf(st).map((a) => a.lectureId))], pairs = ids.map((id) => [id, C.compareFull(st, id)]).filter(([, x]) => x.last), single = ids.length - pairs.length;
      const cmp = pairs.map(([id, x]) => {
        const v = { improved: [I.up, 'تحسّن', 'ok'], regressed: [I.down, 'تراجع', 'no'], same: [I.same, 'ثبات', ''] }[x.verdict], row = (l, a, k) => `<div class="pg-cmp ${k}"><span>${l}</span><div class="rs-bar"><i style="width:${a.pct}%"></i></div><b>${a.pct}%</b></div>`;
        return `<div class="panel pg-box"><div class="pg-row"><h4 dir="auto">${esc(lecName(id, x.first.title))}</h4><span class="pg-tag ${v[2]}">${v[0]}${v[1]}${x.dPct ? ` ${Math.abs(x.dPct)}%` : ''}</span></div><div class="cmp-table">${row('أول مرة', x.first, '')}${row('آخر مرة', x.last, 'last')}</div>
          <div class="pg-mini"><span>الأخطاء <b>${x.first.wrong}</b> صارت <b>${x.last.wrong}</b></span><span>الوقت <b>${U.fmtDur(x.first.durationMs)}</b> صار <b>${U.fmtDur(x.last.durationMs)}</b></span></div>${x.sameTotal ? '' : '<div class="pg-mini">عدد أسئلة المحاضرة تغيّر بين المحاولتين</div>'}</div>`;
      }).join('');
      const kinds = ['lecture', 'mistakes', 'favorites'].map((k) => [k, k === 'lecture' ? 'المحاضرات' : KIND[k], list.filter((a) => a.kind === k).length]).filter((x) => x[2]);
      const days = new Map(); list.forEach((a) => { const k = ago(a.completedAt); if (!days.has(k)) days.set(k, []); days.get(k).push(a); });
      const row = (a) => { const gone = a.items.filter((i) => !c.qById.has(i.qid)).length; return `<a class="item pg-att" data-k="${esc(a.kind)}" href="#/results/${esc(a.id)}">${ring(a.pct, `<b>${Math.round(a.pct)}</b>`, tone(a.pct))}<div class="pg-grow"><h4 dir="auto">${esc(a.title)}</h4><p><span>${a.kind === 'lecture' ? (a.full ? 'اختبار كامل' : 'اختبار جزئي') : KIND[a.kind] || esc(a.kind)}</span><span>${clock(a.completedAt)}</span><span>${U.fmtDur(a.durationMs)}</span>${gone ? `<span>${gone} محذوف</span>` : ''}</p></div><div class="pg-score"><b dir="ltr">${a.correct}/${a.total}</b><small>${a.pct}%</small></div></a>`; };
      return wrap('history', head('history', 'سجلك وتطورك', `كملت ${num(list.length, 'اختبار واحد', 'اختبارين', 'اختبارات', 'اختبار')} لحد الآن`, stats([[avg + '%', 'معدلك'], [Math.max(...list.map((a) => Math.round(a.pct))) + '%', 'أعلى درجة'], [human(list.reduce((s, a) => s + (a.durationMs || 0), 0)), 'وقت الدراسة']]) + bars)
        + (cmp ? `<div class="pg-cat"><h3>شكد تطورت؟</h3><div class="compare-grid">${cmp}</div></div>` : '') + (single && !Pages.demo ? `<p class="pg-note">${I.hint}<span>عيد أي محاضرة كاملة مرة ثانية وتطلعلك المقارنة بين أول وآخر مرة.</span></p>` : '')
        + `<div class="pg-cat"><h3>كل المحاولات</h3>${kinds.length > 1 ? chips([['all', 'الكل', list.length], ...kinds], 'all') : ''}${[...days].map(([d, l]) => `<div class="pg-day"><h5>${d}</h5><div class="pg-box pg-list">${l.map(row).join('')}</div></div>`).join('')}</div>`);
    },
    mistakes(st) {
      const c = App().content, act = C.activeMistakeIds(st, c).sort((a, b) => st.mistakes[b].wrongCount - st.mistakes[a].wrongCount).map((id) => c.qById.get(id));
      const done = c.questions.filter((q) => st.mistakes[q.id] && st.mistakes[q.id].status === 'resolved'), orphan = Object.keys(st.mistakes).filter((id) => !c.qById.has(id)).length, all = act.length + done.length;
      if (!all && !orphan) return none('mistakes', 'ماكو أخطاء مسجلة', 'أي سؤال تغلط بيه ينحفظ هنا وحده، حتى ترجع تتدرب عليه.');
      const label = (n) => (n >= 3 ? '<span class="pg-tag no">سؤال عنيد</span>' : ''), times = (n) => `<span class="pg-times" title="عدد مرات الغلط">${I.no}غلطت بيه ${num(n, 'مرة', 'مرتين', 'مرات', 'مرة')}</span>`;
      return wrap('mistakes', hero(`<div class="pg-head"><div><h2>بنك الأخطاء</h2><p>${act.length ? 'كل غلط تصححه هنا، ما يرجعلك بالامتحان إن شاء الله.' : 'صححت كل أخطائك، عاشت إيدك!'}</p></div>${ring(U.pct(done.length, all), `<b>${Math.round(U.pct(done.length, all))}%</b><small>تصحّح</small>`, 'big')}</div>${stats([[act.length, act.length === 0 ? '0 خطأ نشط' : 'ينتظرك'], [done.length, 'تم تصحيحها'], [act.filter((q) => st.mistakes[q.id].wrongCount >= 3).length, 'أسئلة عنيدة']])}${act.length ? `<div class="pg-cta">${btn('startMistakes', I.aim, `<span id="pgCount">درّبني على ${act.length === 1 ? 'هذا السؤال' : qs(act.length)}</span>`, 'light')}</div>` : ''}`)
        + (act.length ? `<div class="pg-cat"><h3>تحتاج تدريب</h3>${lecChips(act)}<div class="pg-cards">${act.map((q) => card(q, null, times(st.mistakes[q.id].wrongCount) + label(st.mistakes[q.id].wrongCount))).join('')}</div></div>` : '')
        + (done.length ? `<details class="pg-box pg-done"><summary>${I.fix}<span>أخطاء تم تصحيحها</span><i>${done.length}</i></summary>${done.map((q) => `<div class="pg-fixed">${I.ok}<div><div class="ltr">${esc(q.text)}</div><small>تصحّح ${ago(st.mistakes[q.id].resolvedAt)}</small></div></div>`).join('')}</details>` : '')
        + (orphan ? `<p class="pg-note">${I.hint}<span>${qs(orphan)} من أخطائك انحذفت من المنصة، وبقت محفوظة بالسجل.</span></p>` : ''));
    },
    favorites(st) {
      const c = App().content, list = C.favoriteIds(st, c).map((id) => c.qById.get(id)), removed = Object.keys(st.favorites).filter((id) => !c.qById.has(id)).length;
      if (!list.length && !removed) return none('favorites', 'لا توجد أسئلة مفضلة', 'اضغط النجمة على أي سؤال مهم أثناء الاختبار، وتلگاه هنا وقت المراجعة.');
      const ok = list.filter((q) => st.latest[q.id] && st.latest[q.id].isCorrect).length, no = list.filter((q) => st.latest[q.id] && !st.latest[q.id].isCorrect).length;
      const state = (q) => { const l = st.latest[q.id]; return l ? (l.isCorrect ? `<span class="pg-tag ok">${I.ok}آخر مرة صح</span>` : `<span class="pg-tag no">${I.no}آخر مرة غلط</span>`) : '<span class="pg-tag">بعدك ما محلّه</span>'; };
      return wrap('favorites', head('favorites', 'أسئلتك المهمة', `جمعت ${qs(list.length)} للمراجعة قبل الامتحان`, stats([[ok, 'حافظهن'], [no, 'يحتاجن مراجعة'], [list.length - ok - no, 'بعدك ما محلّهن']]) + (list.length ? `<div class="pg-cta">${btn('startFav', I.play, '<span id="pgCount">اختبرني بالمفضلة</span>', 'light')}</div>` : ''))
        + (list.length ? `<div class="pg-cat">${lecChips(list)}<div class="pg-cards">${list.map((q) => card(q, null, state(q), `<button class="pg-star" data-act="unfav" data-id="${esc(q.id)}" aria-label="إزالة من المفضلة" title="إزالة من المفضلة">${I.starOn}</button>`)).join('')}</div></div>` : '')
        + (removed ? `<p class="pg-note">${I.hint}<span>${qs(removed)} من المفضلة انحذفت من المنصة.</span><button class="rs-btn" data-act="clearRemovedFav">شيلها</button></p>` : ''));
    },
    incomplete(st) {
      const list = Object.values(st.sessions).sort((a, b) => b.updatedAt - a.updatedAt);
      if (!list.length) return none('incomplete', 'لا توجد اختبارات غير مكتملة', 'إذا طلعت من اختبار قبل ما تكمله، ينحفظ هنا وترجعله من نفس السؤال.');
      const info = (s) => { const a = Object.values(s.answers), n = s.qids.length; return { d: a.length, n, ok: a.filter((x) => x.isCorrect).length, left: n - a.length, p: U.pct(a.length, n) }; };
      const f = list[0], x = info(f), left = (n) => (n ? `باقيلك ${qs(n)}` : 'جاوبت الكل، باقي بس تنهيه');
      const del = (s, cls) => `<button class="pg-del ${cls}" data-act="deleteSession" data-id="${esc(s.id)}" aria-label="حذف ${esc(s.title)}" title="حذف">${I.bin}</button>`;
      return wrap('incomplete', hero(`<div class="pg-head"><div><small>كمّل من وين ما وگفت</small><h2 dir="auto">${esc(f.title)}</h2><p>${left(x.left)}، وآخر مرة فتحته ${ago(f.updatedAt)}</p></div>${ring(x.p, `<b>${Math.round(x.p)}%</b><small dir="ltr">${x.d} / ${x.n}</small>`, 'big')}</div>${stats([[x.ok, 'صح لحد الآن'], [x.d - x.ok, 'غلط لحد الآن'], [U.fmtDur(f.elapsedMs), 'الوقت']])}<div class="pg-cta">${btn('resume', I.play, 'كمّل الاختبار', 'light', `data-id="${esc(f.id)}"`)}${del(f, 'on')}</div>`)
        + (list.length > 1 ? `<div class="pg-cat"><h3>اختبارات ثانية تنتظرك</h3><div class="pg-cards">${list.slice(1).map((s) => { const y = info(s); return `<div class="item pg-ses">${ring(y.p, `<b>${Math.round(y.p)}%</b>`, 'pass')}<div class="pg-grow"><h4 dir="auto">${esc(s.title)}</h4><p><span>${left(y.left)}</span><span>${ago(s.updatedAt)}</span></p></div><div class="pg-sesbtn">${btn('resume', I.play, 'كمّل', 'main', `data-id="${esc(s.id)}"`)}${del(s, '')}</div></div>`; }).join('')}</div></div>` : ''));
    }
  };
  Pages.render = (name) => P[name](Pages.demo ? sample() : App().state);

  /* ---------- sample data for looking at the pages; lives in memory only ---------- */
  function sample() {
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

  /* ---------- Instagram card: shown once per device to a new visitor, on the home page only ---------- */
  const KEY = 'qdu-insta', flag = (v) => { try { if (v === undefined) return localStorage.getItem(KEY); localStorage.setItem(KEY, v); return v; } catch (e) { return 'seen'; } };
  Pages.insta = function () {
    const old = $('#igCard'); if (old) old.remove();
    const a = $('.site-footer a[data-social="instagram"]'); if (!a) return;
    const el = document.createElement('aside'); el.id = 'igCard'; el.className = 'ig'; el.setAttribute('aria-label', 'حساب الانستغرام');
    el.innerHTML = `<button class="ig-x" aria-label="إغلاق">${I.x}</button><span class="ig-logo"><svg viewBox="0 0 100 100" aria-hidden="true"><rect x="20" y="20" width="60" height="60" rx="19" fill="none" stroke="#fff" stroke-width="7"/><circle cx="50" cy="50" r="14.500" fill="none" stroke="#fff" stroke-width="7"/><circle cx="67" cy="33" r="4.500" fill="#fff"/></svg></span>
      <div class="ig-text"><b>تابعنا على الانستا</b><span dir="ltr">@${esc(a.href.split('/').filter(Boolean).pop())}</span></div><a class="ig-go" data-app="${esc(a.dataset.app)}" href="${esc(a.href)}" target="_blank" rel="noopener noreferrer">متابعة</a>`;
    const close = () => { el.classList.add('out'); setTimeout(() => el.remove(), 260); };
    el.querySelector('.ig-x').addEventListener('click', close); el.querySelector('.ig-go').addEventListener('click', () => setTimeout(close, 300));
    el.addEventListener('keydown', (e) => { if (e.key === 'Escape') close(); });
    $('#app').appendChild(el);
  };
  function instaOnce() {
    const st = App().state;
    if (!flag()) flag(st.attempts.length || Object.keys(st.latest).length || Object.keys(st.sessions).length ? 'seen' : 'new');
    if (flag() !== 'new') return;
    const tick = () => { if (flag() !== 'new') return; if (App().route.name === 'home' && !App().modalOpen() && !document.hidden) { flag('seen'); Pages.insta(); } else setTimeout(tick, 2000); };
    setTimeout(tick, 5000);
  }

  /* ---------- wiring ---------- */
  const baseInit = Quiz.init, NAMES = Object.keys(P);
  Quiz.init = function () {
    baseInit();
    const A = App();
    if (C.evaluateAchievements(A.state, Date.now()).length) A.save();   // progress made before these achievements existed counts silently
    const picked = () => { const on = $('.pg-chips .on'); return on ? on.dataset.v : 'all'; }, only = (ids) => { const k = picked(); return k === 'all' ? ids : ids.filter((id) => A.content.qById.get(id).lectureId === k); };
    Object.assign(A.actions, {
      startMistakes: () => Quiz.startWith('mistakes', null, only(C.activeMistakeIds(A.state, A.content)), 'تدريب على الأخطاء'),
      startFav: () => Quiz.startWith('favorites', null, only(C.favoriteIds(A.state, A.content)), 'اختبار المفضلة'),
      pgFilter: (b) => {
        $$('.pg-chips button').forEach((x) => { x.classList.toggle('on', x === b); x.setAttribute('aria-pressed', x === b); });
        $$('.pg [data-k]').forEach((x) => x.classList.toggle('hidden', b.dataset.v !== 'all' && x.dataset.k !== b.dataset.v));
        $$('.pg-day').forEach((d) => d.classList.toggle('hidden', !d.querySelector('.item:not(.hidden)')));
        const n = $('#pgCount'), k = $$('.pg-q:not(.hidden)').length; if (n) n.textContent = A.route.name === 'mistakes' ? `درّبني على ${k === 1 ? 'سؤال واحد' : qs(k)}` : b.dataset.v === 'all' ? 'اختبرني بالمفضلة' : `اختبرني بـ ${qs(k)}`;
      },
      pgDemo: (b) => { Pages.demo = true; A.go('#/' + b.dataset.v); },
      pgExit: () => { Pages.demo = false; A.render(); },
      pgInsta: () => Pages.insta()
    });
    $('#view').addEventListener('click', (e) => {
      const b = e.target.closest('[data-act]');
      if (Pages.demo && b && NAMES.includes(A.route.name) && !['pgFilter', 'pgExit'].includes(b.dataset.act)) { e.stopImmediatePropagation(); e.preventDefault(); A.toast('هاي معاينة، والزر يشتغل ويا بياناتك'); }
    }, true);
    $('#nav').addEventListener('click', () => { Pages.demo = false; });
    window.addEventListener('hashchange', () => { if (/^#?\/?$/.test(location.hash)) Pages.demo = false; const ig = $('#igCard'); if (ig && location.hash.includes('/quiz/')) ig.remove(); });
    instaOnce();
  };
  const basePanel = Quiz.previewPanel;
  Quiz.previewPanel = () => basePanel() + `<div class="panel rs-preview"><b>شوف الصفحات الجديدة</b><span>ببيانات تجريبية، وما تأثر على بياناتك</span><div>${[['achievements', 'الإنجازات'], ['history', 'السجل'], ['mistakes', 'الأخطاء'], ['favorites', 'المفضلة'], ['incomplete', 'غير المكتملة']].map(([v, l]) => `<button class="btn ghost sm" data-act="pgDemo" data-v="${v}">${l}</button>`).join('')}<button class="btn ghost sm" data-act="pgInsta">نافذة الانستا</button></div></div>`;
})(window);
