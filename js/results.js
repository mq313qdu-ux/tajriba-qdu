/* QDU trial results page: tiered hero, segmented ring, question map, redesigned review, layered celebrations. */
(function (g) {
  const QDU = g.QDU, U = QDU.util, C = QDU.core, Quiz = QDU.Quiz, esc = U.esc;
  const $ = (s) => document.querySelector(s), App = () => QDU.App;
  const calm = () => !!(g.matchMedia && g.matchMedia('(prefers-reduced-motion: reduce)').matches);

  const ic = (d, x) => `<svg class="ri" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" ${x || ''}>${d}</svg>`;
  const I = {
    ok: ic('<path d="M4.5 12.5l5 5L19.5 7"/>'), no: ic('<path d="M6.5 6.5l11 11M17.5 6.5l-11 11"/>'), all: ic('<path d="M12 3l9 5-9 5-9-5zM3.5 12.5L12 17l8.5-4.5M3.5 16.5L12 21l8.5-4.5"/>'),
    time: ic('<circle cx="12" cy="13" r="8"/><path d="M12 9v4l2.5 2M9.5 2.5h5"/>'), pace: ic('<path d="M13 2.5L5 13.5h6l-1 8 8-11h-6z"/>'), run: ic('<path d="M12 3c1 4 5 5.500 5 10a5 5 0 0 1-10 0c0-2 1-3 2-4 .3 1.500 1 2 1.800 2C11.500 8.500 10.500 6 12 3z"/>'),
    hint: ic('<path d="M9 18h6M10 21h4M12 3a6 6 0 0 0-3.500 10.900c.6.500 1 1.200 1 2.100h5c0-.9.4-1.600 1-2.100A6 6 0 0 0 12 3z"/>'), again: ic('<path d="M4 12a8 8 0 0 1 13.700-5.600L20 8.500M20 4v4.500h-4.500M20 12a8 8 0 0 1-13.700 5.600L4 15.500M4 20v-4.500h4.500"/>'),
    list: ic('<path d="M9 6h11M9 12h11M9 18h11M4 6h.01M4 12h.01M4 18h.01"/>'), aim: ic('<circle cx="12" cy="12" r="8.500"/><circle cx="12" cy="12" r="4"/><path d="M12 12h.01"/>'), home: ic('<path d="M4 11l8-7 8 7v8a1.500 1.500 0 0 1-1.500 1.500h-13A1.500 1.500 0 0 1 4 19zM10 20v-5.500h4V20"/>'),
    log: ic('<path d="M4 12a8 8 0 1 0 2.500-5.800L4 8.500M4 4v4.500h4.500M12 8v4.500l3 1.500"/>'), up: ic('<path d="M4 16l5.500-5.500 4 4L20 8M15 8h5v5"/>'), down: ic('<path d="M4 8l5.500 5.500 4-4L20 16M15 16h5v-5"/>'), same: ic('<path d="M5 9.500h14M5 14.500h14"/>'), party: ic('<path d="M4 20l4.500-12L16 15.500zM14 7c0-2 1-3 3-3M17 11c1.500-1.500 3-1 4 0M12 3v1.500M19.500 6.500l1-1M20 15.500h1.500"/>')
  };
  const star = (x, y, r, f) => `<path fill="${f}" d="${Array.from({ length: 10 }, (_, i) => { const a = -Math.PI / 2 + i * Math.PI / 5, q = i % 2 ? r * .45 : r; return (i ? 'L' : 'M') + (x + q * Math.cos(a)).toFixed(1) + ' ' + (y + q * Math.sin(a)).toFixed(1); }).join('')}Z"/>`;
  const defs = (a, b, c) => `<defs><linearGradient id="eA" x1="0" y1="0" x2="1" y2="1"><stop stop-color="${a}"/><stop offset="1" stop-color="${b}"/></linearGradient><linearGradient id="eB" x1="0" y1="0" x2="0" y2="1"><stop stop-color="${b}"/><stop offset="1" stop-color="${c}"/></linearGradient></defs>`;
  const leaves = [0, 1, 2, 3, 4].map((i) => { const a = (125 + i * 27) * Math.PI / 180, x = 70 + 57 * Math.cos(a), y = 66 + 57 * Math.sin(a); return `<ellipse cx="${x.toFixed(1)}" cy="${y.toFixed(1)}" rx="5" ry="11.500" transform="rotate(${125 + i * 27 - 22} ${x.toFixed(1)} ${y.toFixed(1)})"/>`; }).join('');
  const EMBLEM = {
    perfect: `<svg viewBox="0 0 140 140" aria-hidden="true">${defs('#fff3b0', '#fbbf24', '#b45309')}<g fill="#fde68a">${leaves}<g transform="matrix(-1 0 0 1 140 0)">${leaves}</g></g><path d="M44 38H30c-2 19 6 31 21 33M96 38h14c2 19-6 31-21 33" fill="none" stroke="url(#eB)" stroke-width="7" stroke-linecap="round"/><path d="M41 27h58c1 33-8 55-29 58-21-3-30-25-29-58z" fill="url(#eA)"/><path d="M83 27h16c1 33-8 55-29 58 11-9 14-31 13-58z" fill="#b45309" opacity=".28"/><path d="M49 33c0 19 3 30 9 38" fill="none" stroke="#fff" stroke-width="5" stroke-linecap="round" opacity=".75"/><rect x="37" y="22" width="66" height="9" rx="4.500" fill="#fef3c7"/><path d="M65 84h10l3 17H62z" fill="url(#eB)"/><rect x="49" y="100" width="42" height="9" rx="4" fill="#fcd34d"/><rect x="43" y="108" width="54" height="14" rx="5" fill="#7c2d12"/><rect x="58" y="112" width="24" height="6" rx="3" fill="#fcd34d"/>${star(71, 53, 15, '#fff')}</svg>`,
    excellent: `<svg viewBox="0 0 140 140" aria-hidden="true">${defs('#d9fff0', '#34d399', '#047857')}<path d="M48 72L30 124l20-6 11 15 13-42zM92 72l18 52-20-6-11 15-13-42z" fill="#fbbf24"/><path d="M66 91l-5 42 13-42zM74 91l5 42 11-15z" fill="#b45309" opacity=".35"/><circle cx="70" cy="56" r="44" fill="url(#eB)"/><circle cx="70" cy="56" r="35" fill="url(#eA)"/><path d="M46 42a30 30 0 0 1 21-15" fill="none" stroke="#fff" stroke-width="5" stroke-linecap="round" opacity=".8"/>${star(70, 57, 23, '#fff')}</svg>`,
    pass: `<svg viewBox="0 0 140 140" aria-hidden="true">${defs('#e4ecff', '#7ea6ff', '#1d4ed8')}<path d="M70 12l46 16v36c0 30-20 50-46 62-26-12-46-32-46-62V28z" fill="url(#eB)"/><path d="M70 23l36 12.500V64c0 24-15 40-36 50-21-10-36-26-36-50V35.500z" fill="url(#eA)"/><path d="M70 23l36 12.500V64c0 24-15 40-36 50z" fill="#1d4ed8" opacity=".16"/><path d="M50 67l14 14 27-30" fill="none" stroke="#1e3a8a" stroke-width="10" stroke-linecap="round" stroke-linejoin="round"/></svg>`,
    fail: `<svg viewBox="0 0 140 140" aria-hidden="true">${defs('#fff1e6', '#ffb088', '#c2410c')}<path d="M14 46c20-8 40-6 56 6 16-12 36-14 56-6v66c-20-7-40-5-56 6-16-11-36-13-56-6z" fill="url(#eB)"/><path d="M22 42c18-6 34-4 48 6v60c-14-9-30-11-48-6z" fill="#fff7ed"/><path d="M118 42c-18-6-34-4-48 6v60c14-9 30-11 48-6z" fill="url(#eA)"/><path d="M32 57c10-2 19-1 28 3M32 71c10-2 19-1 28 3M32 85c10-2 19-1 28 3M108 57c-10-2-19-1-28 3M108 71c-10-2-19-1-28 3" fill="none" stroke="#c2410c" stroke-width="4" stroke-linecap="round" opacity=".55"/>${star(97, 24, 13, '#fde047')}</svg>`
  };
  const TIER = {
    perfect: { name: 'الدرجة الكاملة', say: ['برافو عليك! مبهورين بمستواك، تستاهل كل درجة.', 'عاشت إيدك يا بطل! هذا تعبك، وبيّن بالنتيجة.', 'إبداع! شغلك يرفع الراس، وفخورين بيك.', 'الله عليك! مستوى يخبّل، كمّل بهذا الحماس.'] },
    excellent: { name: 'متفوق', say: ['مستوى عالي، باقيلك خطوة وتقفلها.', 'شغل مرتب كلش. راجع الغلط وتصير كاملة.', 'قريب كلش من الكاملة، كمّل بنفس النفس.'] },
    pass: { name: 'ناجح', say: ['أساسك زين، وشوية مراجعة ترفعك هواي.', 'ماشي صح. ركّز على أخطائك وارجع جرّب.', 'خوش بداية، المحاولة الجاية أعلى إن شاء الله.'] },
    fail: { name: 'تحتاج مراجعة', say: ['عادي، الغلط هنا أحسن من الغلط بالامتحان.', 'اقرا شرح أخطائك وارجع جرّب، راح تشوف الفرق.', 'كل سؤال غلطت بيه صار عندك شرحه، ابدي منه.'] }
  };
  const PREVIEW = { 100: 1, 92: .92, 62: .62, 31: .31 };
  // sample attempt for looking at each tier; it is never saved
  function sample(id) {
    const f = PREVIEW[id.replace('demo-', '')]; if (!f) return null;
    const c = App().content, qs = c.questions, ok = Math.round(f * qs.length), miss = new Set(); for (let i = 0; miss.size < qs.length - ok; i++) miss.add((i * 5 + 2) % qs.length);
    const items = qs.map((q, i) => ({ qid: q.id, lectureId: q.lectureId, text: q.text, options: q.options, correct: q.correct, choice: miss.has(i) ? (q.correct + 1) % q.options.length : q.correct, isCorrect: !miss.has(i), explanation: '' }));
    return { id, preview: true, title: 'معاينة شكل النتيجة', kind: 'preview', correct: ok, wrong: qs.length - ok, total: qs.length, pct: U.pct(ok, qs.length), durationMs: 312000, completedAt: Date.now(), hintsUsed: f < .9 ? 2 : 0, retry: { total: qs.length - ok, fixed: Math.ceil((qs.length - ok) * .7) }, items };
  }
  let shown = 0; // the preview walks through the sentences one by one
  const plural = (n, one, two, few, many) => (n === 1 ? one : n === 2 ? two : n >= 3 && n <= 10 ? `${n} ${few}` : `${n} ${many}`);

  function ring(a) {
    const n = a.total, seg = n <= 60, gap = n === 1 ? 0 : Math.min(.16, .012 * n + .04);
    const arc = (i, len, cls, d) => `<circle class="rs-seg ${cls}" cx="110" cy="110" r="92" pathLength="${n}" stroke-dasharray="${len} ${n}" stroke-dashoffset="${-i}" style="animation-delay:${d}ms"/>`;
    const body = seg ? Array.from({ length: n }, (_, i) => arc(i + gap / 2, 1 - gap, i < a.correct ? 'ok' : 'no', 250 + Math.round(i * 1100 / n))).join('') : arc(0, a.correct, 'ok', 250) + (a.wrong ? arc(a.correct, a.wrong, 'no', 700) : '');
    return `<div class="rs-ring" role="img" aria-label="النسبة ${a.pct}%، ${a.correct} صحيحة من ${a.total}"><svg viewBox="0 0 220 220" aria-hidden="true"><g transform="rotate(-90 110 110)">${body}</g></svg><div class="rs-center"><div class="rs-pct" id="finalScore">0%</div><div class="rs-frac" dir="ltr">${a.correct} / ${a.total}</div></div></div>`;
  }

  Quiz.results = function (id) {
    const A = App(), a = A.state.attempts.find((x) => x.id === id) || sample(id); if (!a) return false;
    const c = A.content, tier = C.rating(a.pct).key, T = TIER[tier], say = T.say[a.preview ? shown++ % T.say.length : [...String(a.id)].reduce((s, ch) => s + ch.charCodeAt(0), 0) % T.say.length];
    let run = 0, best = 0; a.items.forEach((i) => { run = i.isCorrect ? run + 1 : 0; best = Math.max(best, run); });
    const prev = a.full ? A.state.attempts.filter((x) => x.full && x.lectureId === a.lectureId && x.completedAt < a.completedAt).sort((x, y) => y.completedAt - x.completedAt)[0] : null;
    const d = prev ? Math.round((a.pct - prev.pct) * 10) / 10 : 0;
    const delta = prev ? `<div class="rs-delta">${d > 0 ? I.up : d < 0 ? I.down : I.same}<span>${d > 0 ? `أعلى من محاولتك السابقة بـ ${d}%` : d < 0 ? `أقل من محاولتك السابقة بـ ${-d}%` : 'نفس نتيجة محاولتك السابقة'}</span></div>` : '';
    const tile = (cls, icon, el, n, label) => `<div class="rs-tile ${cls}"><span class="rs-ico">${icon}</span><div class="rs-num" id="${el}">0</div><div class="rs-lab">${label}</div><div class="rs-bar"><i style="width:${U.pct(n, a.total)}%"></i></div></div>`;
    const fact = (icon, label, v) => `<div class="rs-fact">${icon}<span>${label}</span><b>${v}</b></div>`;
    const review = a.items.map((it, i) => {
      const live = c.qById.has(it.qid), en = c.enrichment.get(it.qid), ex = (en && en.explanation) || it.explanation;
      return `<article class="review-q ${it.isCorrect ? 'ok' : 'no'}" id="rq${i}"><header><span class="rs-badge">${it.isCorrect ? I.ok : I.no}</span><b>سؤال ${i + 1}</b>${live ? '' : '<span class="badge warn">محذوف من المحتوى الحالي</span>'}</header>
        <div class="q">${esc(it.text)}</div>
        ${it.isCorrect ? '' : `<div class="a u">${I.no}<span>${U.letter(it.choice)}) ${esc(it.options[it.choice])}</span></div>`}
        <div class="a c">${I.ok}<span>${U.letter(it.correct)}) ${esc(it.options[it.correct])}</span></div>
        <div class="ex">${ex ? esc(ex) : 'لا يتوفر شرح لهذا السؤال.'}</div></article>`;
    }).join('');
    const btn = (act, icon, label, cls, extra) => `<button class="rs-btn ${cls || ''}" data-act="${act}" ${extra || ''}>${icon}<span>${label}</span></button>`;
    const link = (href, icon, label) => `<a class="rs-btn" href="${href}">${icon}<span>${label}</span></a>`;
    const wrong = a.wrong > 0;
    $('#view').innerHTML = `<section class="rs rs-${tier}" data-tier="${tier}">
      <div class="rs-hero"><div class="rs-sky" aria-hidden="true"><i></i><i></i><i></i></div>
        <div class="rs-top"><span class="rs-title" dir="auto">${esc(a.title)}</span><span class="rs-date">${esc(U.fmtDate(a.completedAt))}</span></div>
        <div class="rs-main">${ring(a)}
          <div class="rs-words"><div class="rs-emblem">${tier === 'perfect' ? '<span class="rs-rays" aria-hidden="true"></span>' : ''}${EMBLEM[tier]}</div>
            <h2>${T.name}</h2><p class="results-message">${say}</p>${delta}
            ${tier === 'perfect' || tier === 'excellent' ? btn('rsParty', I.party, 'عيد الاحتفال', 'glass') : ''}</div></div></div>
      <div class="rs-tiles">${tile('ok', I.ok, 'rc', a.correct, 'إجابات صحيحة')}${tile('no', I.no, 'rw', a.wrong, 'إجابات خاطئة')}${tile('all', I.all, 'rt', a.total, 'مجموع الأسئلة')}</div>
      <div class="results-meta rs-facts">${fact(I.time, 'الوقت', U.fmtDur(a.durationMs))}${fact(I.pace, 'معدل السؤال', plural(Math.max(1, Math.round((a.durationMs || 0) / 1000 / a.total)), 'ثانية', 'ثانيتين', 'ثواني', 'ثانية'))}${fact(I.run, 'أطول سلسلة صح', best)}${a.hintsUsed ? fact(I.hint, 'حذف خيارين', plural(a.hintsUsed, 'مرة', 'مرتين', 'مرات', 'مرة')) : ''}${a.retry && a.retry.total ? fact(I.again, 'رجعة الغلط', `صححت ${a.retry.fixed} من ${a.retry.total}`) : ''}</div>
      <div class="rs-map"><h3>خريطة إجاباتك</h3><p>اضغط على أي رقم حتى تشوف السؤال وشرحه</p><div class="rs-dots">${a.items.map((it, i) => `<button class="${it.isCorrect ? 'ok' : 'no'}" data-act="rsJump" data-i="${i}" aria-label="سؤال ${i + 1}، ${it.isCorrect ? 'صح' : 'غلط'}">${i + 1}</button>`).join('')}</div></div>
      <div class="rs-actions">${a.preview ? '' : wrong ? btn('rsFix', I.aim, 'درّبني على أخطائي', 'main', `data-id="${esc(a.id)}"`) + btn('retake', I.again, 'إعادة الاختبار', '', `data-id="${esc(a.id)}"`) : btn('retake', I.again, 'إعادة الاختبار', 'main', `data-id="${esc(a.id)}"`)}
        ${btn('toggleReview', I.list, 'مراجعة كاملة', '', 'aria-expanded="false"')}${link('#/history', I.log, 'السجل')}${link('#/', I.home, 'الرئيسية')}</div>
      <div id="reviewContainer" class="hidden rs-review"><div class="rs-revhead"><h3>مراجعة الأسئلة</h3>${wrong ? '<button class="chip" data-act="toggleWrongOnly" aria-pressed="false">الأخطاء فقط</button>' : ''}</div>${review}</div>
    </section>`;
    count($('#rc'), a.correct); count($('#rw'), a.wrong); count($('#rt'), a.total); count($('#finalScore'), Math.round(a.pct), '%');
    if (a.preview || !a.celebrated) { if (!a.preview) { a.celebrated = true; A.save(); } celebrate(tier); }
    g.scrollTo(0, 0);
    return true;
  };
  function count(el, to, unit) {
    unit = unit || ''; if (!el) return; if (calm()) { el.textContent = to + unit; return; }
    const t0 = performance.now(), D = 1300;
    (function step(t) { if (el.isConnected === false) return; const p = Math.min(Math.max(0, t - t0) / D, 1); el.textContent = Math.round(to * (1 - Math.pow(1 - p, 4))) + unit; if (p < 1) requestAnimationFrame(step); })(t0);
  }

  /* ---------- celebrations: one canvas, removed when finished or when leaving the page ---------- */
  function celebrate(tier) {
    if (calm() || tier === 'fail') return;
    const old = $('#confettiCanvas'); if (old) old.remove();
    const cv = document.createElement('canvas'), ctx = cv.getContext && cv.getContext('2d'); if (!ctx) return;
    cv.id = 'confettiCanvas'; cv.className = 'confetti-canvas'; cv.setAttribute('aria-hidden', 'true');
    const W = g.innerWidth, H = g.innerHeight, dpr = Math.min(2, g.devicePixelRatio || 1); cv.width = W * dpr; cv.height = H * dpr; cv.style.width = W + 'px'; cv.style.height = H + 'px'; document.body.appendChild(cv); ctx.scale(dpr, dpr);
    const PAL = { perfect: ['#fde047', '#fbbf24', '#fff7d6', '#f472b6', '#a78bfa', '#38bdf8'], excellent: ['#34d399', '#a7f3d0', '#fde047', '#38bdf8', '#ffffff'], pass: ['#93c5fd', '#c4b5fd', '#ffffff', '#fde047'] }[tier];
    const R = (a, b) => a + Math.random() * (b - a), pick = () => PAL[Math.floor(Math.random() * PAL.length)], P = [], k = Math.min(1, W / 900) * .45 + .55;
    const paper = (x, y, a, v) => P.push({ t: Math.random() < .16 ? 'ribbon' : Math.random() < .25 ? 'dot' : 'paper', x, y, vx: Math.cos(a) * v, vy: Math.sin(a) * v, w: R(6, 11), h: R(9, 16), r: R(0, 6.3), vr: R(-.16, .16), f: R(0, 6.3), vf: R(.08, .22), c: pick(), life: 1, dec: R(.0028, .005), ph: R(0, 6.3) });
    const cannon = (n) => { for (let i = 0; i < n * k; i++) { const v = R(.013, .027) * H; paper(-8, H * .82, R(-1.35, -.75), v); paper(W + 8, H * .82, Math.PI + R(.75, 1.35), v); } };
    const spark = (x, y, n, v, c) => { for (let i = 0; i < n; i++) { const a = i / n * 6.283 + R(-.05, .05), q = v * R(.75, 1.05); P.push({ t: 'spark', x, y, px: x, py: y, vx: Math.cos(a) * q, vy: Math.sin(a) * q, c: c || pick(), life: 1, dec: R(.014, .022) }); } P.push({ t: 'flash', x, y, c: c || '#fff', life: 1, dec: .07, s: v * 13 }); };
    const rocket = (x, y) => P.push({ t: 'rocket', x, y: H + 10, px: x, py: H + 10, ty: y, vy: -H * .021, c: pick(), life: 1, dec: 0 });
    const rain = (n) => { for (let i = 0; i < n * k; i++) paper(R(0, W), R(-H * .5, -20), Math.PI / 2, R(1, 3)); };
    const show = tier === 'perfect' ? [[250, () => cannon(60)], [500, () => rocket(W * .24, H * .24)], [950, () => rocket(W * .76, H * .2)], [1400, () => { cannon(40); rocket(W * .5, H * .15); }], [2000, () => rocket(W * .36, H * .3)], [2350, () => rocket(W * .66, H * .28)], [2600, () => rain(80)]]
      : tier === 'excellent' ? [[250, () => cannon(48)], [1100, () => cannon(26)]] : [[350, () => { const e = $('.rs-emblem'), b = e ? e.getBoundingClientRect() : { left: W / 2, top: H / 3, width: 0, height: 0 }; spark(b.left + b.width / 2, b.top + b.height / 2, 34, 6); }]];
    const t0 = performance.now(); let last = t0;
    (function draw(t) {
      if (!cv.isConnected) return; const s = Math.min(2.5, Math.max(.2, (t - last) / 16.7)); last = t;
      while (show.length && t - t0 >= show[0][0]) show.shift()[1]();
      ctx.clearRect(0, 0, W, H);
      for (let i = P.length - 1; i >= 0; i--) {
        const p = P[i]; p.life -= p.dec * s;
        if (p.life <= 0 || p.y > H + 40) { if (p.t !== 'rocket') { P.splice(i, 1); continue; } }
        ctx.globalAlpha = Math.max(0, Math.min(1, p.life * 2.4)); ctx.fillStyle = ctx.strokeStyle = p.c;
        if (p.t === 'rocket') { p.px = p.x; p.py = p.y; p.y += p.vy * s; p.vy *= Math.pow(.985, s); ctx.lineWidth = 3; ctx.lineCap = 'round'; ctx.beginPath(); ctx.moveTo(p.x, p.y + 26); ctx.lineTo(p.x, p.y); ctx.stroke(); if (p.y <= p.ty || p.vy > -1.2) { P.splice(i, 1); spark(p.x, p.y, Math.round(64 * k), 7.5 * k, p.c); spark(p.x, p.y, Math.round(30 * k), 4 * k, '#ffffff'); } continue; }
        if (p.t === 'flash') { ctx.globalAlpha = p.life * .3; ctx.beginPath(); ctx.arc(p.x, p.y, p.s * (1.3 - p.life), 0, 7); ctx.fill(); continue; }
        if (p.t === 'spark') { p.px = p.x; p.py = p.y; p.x += p.vx * s; p.y += p.vy * s; p.vx *= Math.pow(.955, s); p.vy = p.vy * Math.pow(.955, s) + .06 * s; ctx.lineWidth = 2.6 * p.life + .4; ctx.lineCap = 'round'; ctx.beginPath(); ctx.moveTo(p.x - p.vx * 2.4, p.y - p.vy * 2.4); ctx.lineTo(p.x, p.y); ctx.stroke(); continue; }
        p.vx *= Math.pow(.982, s); p.vy = p.vy * Math.pow(.982, s) + .17 * s; if (p.vy > 3.4) p.vy = 3.4; p.x += (p.vx + Math.sin(t / 420 + p.ph) * .8) * s; p.y += p.vy * s; p.r += p.vr * s; p.f += p.vf * s;
        ctx.save(); ctx.translate(p.x, p.y); ctx.rotate(p.r);
        if (p.t === 'dot') { ctx.scale(1, Math.abs(Math.cos(p.f)) * .8 + .2); ctx.beginPath(); ctx.arc(0, 0, p.w / 2, 0, 7); ctx.fill(); }
        else if (p.t === 'ribbon') { ctx.lineWidth = 3.2; ctx.lineCap = 'round'; ctx.beginPath(); for (let q = 0; q <= 10; q++) ctx.lineTo(Math.sin(q * .9 + p.f) * 5, q * 3.4 - 17); ctx.stroke(); }
        else { const z = Math.cos(p.f); ctx.scale(1, z); ctx.fillRect(-p.w / 2, -p.h / 2, p.w, p.h); if (z < 0) { ctx.fillStyle = 'rgba(0,0,0,.22)'; ctx.fillRect(-p.w / 2, -p.h / 2, p.w, p.h); } }
        ctx.restore();
      }
      if ((show.length || P.length) && t - t0 < 9000) requestAnimationFrame(draw); else cv.remove();
    })(t0);
    if (tier === 'perfect' && g.navigator.vibrate && g.navigator.userActivation && g.navigator.userActivation.hasBeenActive) { try { g.navigator.vibrate([40, 60, 40, 60, 120]); } catch (e) {} }
  }

  Quiz.icons = { ic, I };
  const baseInit = Quiz.init;
  Quiz.init = function () {
    baseInit();
    const openReview = (on) => { $('#reviewContainer').classList.toggle('hidden', !on); const b = $('[data-act="toggleReview"]'); b.setAttribute('aria-expanded', on); b.querySelector('span').textContent = on ? 'إخفاء المراجعة' : 'مراجعة كاملة'; };
    const onlyWrong = (on) => { $('#reviewContainer').classList.toggle('only-wrong', on); const b = $('[data-act="toggleWrongOnly"]'); if (b) { b.classList.toggle('on', on); b.setAttribute('aria-pressed', on); } };
    Object.assign(App().actions, {
      toggleReview: () => { const on = $('#reviewContainer').classList.contains('hidden'); openReview(on); if (on) $('#reviewContainer').scrollIntoView({ block: 'start', behavior: calm() ? 'auto' : 'smooth' }); },
      toggleWrongOnly: () => onlyWrong(!$('#reviewContainer').classList.contains('only-wrong')),
      rsJump: (b) => { openReview(true); onlyWrong(false); const el = $('#rq' + b.dataset.i); el.scrollIntoView({ block: 'center', behavior: calm() ? 'auto' : 'smooth' }); el.classList.remove('hit'); void el.offsetWidth; el.classList.add('hit'); },
      rsParty: () => { const r = $('.rs'), e = $('.rs-emblem'); e.classList.remove('pop'); void e.offsetWidth; e.classList.add('pop'); celebrate(r.dataset.tier); },
      rsFix: (b) => { const a = App().state.attempts.find((x) => x.id === b.dataset.id); if (a) Quiz.startWith('mistakes', null, a.items.filter((i) => !i.isCorrect && App().content.qById.has(i.qid)).map((i) => i.qid), 'تدريب على الأخطاء'); },
      rsPreview: (b) => App().go('#/results/demo-' + b.dataset.v)
    });
  };
  Quiz.previewPanel = () => `<div class="panel rs-preview"><b>شوف شكل النتيجة النهائية</b><span>للمعاينة بس، وما تنحسب بالسجل</span><div>${[['100', 'كاملة'], ['92', 'متفوق'], ['62', 'ناجح'], ['31', 'تحتاج مراجعة']].map(([v, l]) => `<button class="btn ghost sm" data-act="rsPreview" data-v="${v}">${l}</button>`).join('')}</div></div>`;
})(window);
