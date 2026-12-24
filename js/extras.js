/* QDU trial features: keyword, twin question note, memory hook, tap-a-word, clues, formula symbols, location. Pure HTML builders. */
(function (g) {
  const QDU = (g.QDU = g.QDU || {}), esc = QDU.util.esc;
  const rx = (list) => new RegExp('(' + list.slice().sort((a, b) => b.length - a.length).map((s) => s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')).join('|') + ')', 'g');
  const words = (text, gloss, open) => {
    const keys = Object.keys(gloss || {}); if (!keys.length) return esc(text);
    return text.split(rx(keys)).map((p) => (gloss[p] ? `<button type="button" class="x-word ${open === p ? 'on' : ''}" data-act="qGloss" data-t="${esc(p)}">${esc(p)}</button>` : esc(p))).join('');
  };
  const box = (cls, title, body) => `<div class="x-box ${cls}"><b>${title}</b><div>${body}</div></div>`;
  QDU.Extras = {
    text(text, x, answered, open) {
      if (!answered || !(x.key || []).length) return words(text, x.gloss, open);
      return text.split(rx(x.key)).map((p) => (x.key.includes(p) ? `<mark class="x-key">${words(p, x.gloss, open)}</mark>` : words(p, x.gloss, open))).join('');
    },
    gloss: (x, open) => (open && x.gloss[open] ? `<div class="x-gloss" aria-live="polite"><b dir="ltr">${esc(open)}</b> ${esc(x.gloss[open])}</div>` : x.gloss ? '<div class="x-tip">👆 المس الكلمة اللي تحتها خط حتى تعرف معناها</div>' : ''),
    clues(x, n, answered) {
      const k = answered ? x.clues.length : Math.min(n, x.clues.length);
      return `<div class="x-clues">${x.clues.slice(0, k).map((c, i) => `<div class="x-clue"><span>${i + 1}</span>${esc(c)}</div>`).join('')}${!answered && k < x.clues.length ? `<button class="btn ghost sm" data-act="qClue">🕵️ انطيني تلميح ثاني (${k}/${x.clues.length})</button>` : ''}</div>`;
    },
    after(x, ans, ui, q) {
      let h = '';
      if (ans.guess && ans.isCorrect) h += box('guess', '🎲 صح، بس بالتخمين', 'راح يرجعلك السؤال بعد شوية حتى تثبته.');
      else if (!ans.isCorrect && !q.retryOf) h += box('guess', '🔁 رجعة الغلط', 'راح يرجعلك هذا السؤال بعد شوية حتى تصححه.');
      if ((x.key || []).length) h += box('key', '🔑 الكلمة المفتاح', 'ملونة بالأصفر داخل السؤال، هي اللي تدلك على الجواب.');
      if (x.formula) {
        const s = x.formula[ui.sym];
        h += box('formula', '⚛️ اضغط على أي رمز', `<div class="x-formula" dir="ltr">${x.formula.map((f, i) => (f.length > 1 ? `<button type="button" class="${ui.sym === i ? 'on' : ''}" data-act="qSym" data-i="${i}">${esc(f[0])}</button>` : `<span>${esc(f[0])}</span>`)).join('')}</div><div class="x-sym" aria-live="polite">${s ? `<b dir="ltr">${esc(s[0])}</b> = ${esc(s[1])}، ووحدته: ${esc(s[2])}` : ''}</div>`);
      }
      if (x.place) h += box('place', `📍 وين مكان <span dir="ltr">${esc(x.place.name)}</span>؟`, `<div class="x-place">${x.place.rows.map((r) => `<div><span>${r[0]} ${esc(r[1])}</span><b dir="ltr">${esc(r[2])}</b></div>`).join('')}</div>`);
      if (x.twin) h += box('twin', '👯 السؤال التوأم', 'دير بالك: ' + esc(x.twin));
      if (x.memo) h += box('memo', '🧷 ثبّتها براسك', esc(x.memo));
      return h;
    }
  };
})(window);
