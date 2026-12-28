/* البابان: «اسألني وابنِ معي» أسئلة متفرعة ثم ملخص يعتمده الشخص، و«أبني روتيني بنفسي» بلا أي سؤال. */
(function (root) {
  'use strict';
  const St = root.Store, Pl = root.Plan, Ad = root.Advisor, P = root.Parse, Bk = root.Book;
  const SHORT = ['أحد', 'اثنين', 'ثلاثاء', 'أربعاء', 'خميس', 'جمعة', 'سبت'];
  const { fmt, fmtDur, count, hours, dateName } = Ad;
  root.Doors = ({ esc, ic, open, close, toast, themes, applyLook, done, mic }) => {
    let D = null; // { a: الإجابات، id: الشاشة الحالية }
    const save = () => St.change(s => { s.draft = JSON.parse(JSON.stringify(D)); }, false);
    const get = path => path.split('.').reduce((o, k) => o[k], D.a);
    const set = (path, v) => { const k = path.split('.'), l = k.pop(); k.reduce((o, x) => o[x], D.a)[l] = v; save(); };
    const F = (path, attr = '') => `data-in="q" data-id="${path}" value="${esc(get(path))}" ${attr}`;
    const pick = (path, list, multi, big) => `<div class="${big ? 'bigpick' : 'chips'}" role="group">${list.map(([id, t, d]) => { const v = get(path), on = multi ? v.includes(id) : String(v) === String(id); return `<button type="button" data-act="${multi ? 'qMulti' : 'qOne'}" data-id="${path}" data-n="${id}" aria-pressed="${on}">${big ? `<b>${t}</b>${d ? `<small>${d}</small>` : ''}` : t}</button>`; }).join('')}</div>`;
    const days = path => `<div class="daypick" role="group" aria-label="الأيام">${SHORT.map((d, i) => `<button type="button" data-act="qDay" data-id="${path}" data-n="${i}" aria-pressed="${get(path).includes(i)}">${d}</button>`).join('')}<button type="button" class="all" data-act="qDays" data-id="${path}" data-n="0,1,2,3,4">أحد إلى خميس</button><button type="button" class="all" data-act="qDays" data-id="${path}" data-n="0,1,2,3,4,5,6">كل الأيام</button></div>`;
    const G = (path, attr = '') => `data-in="q" data-id="${path}" ${attr}`; // حقل نص يلتف ويكبر، قيمته بين الوسمين
    const rows = (path, one, label) => `<div class="qrows">${get(path).map((_, i) => `<div class="qrow">${one(`${path}.${i}`, i)}<button type="button" class="btn round sm" data-act="qDel" data-id="${path}" data-n="${i}" aria-label="احذف هذا السطر">${ic('x')}</button></div>`).join('')}</div><button type="button" class="btn" data-act="qAdd" data-id="${path}">${ic('plus')}${label}</button>`;
    const NEW = { fixed: () => ({ t: '', days: [], from: '', to: '' }), habits: () => ({ t: '', dur: '', part: '' }), ease: () => ({ t: '', dur: 20 }), subjects: () => ({ name: '', diff: '2', date: '', hpd: '', hours: '', book: null }) };
    const n1 = v => String(Math.round(v * 10) / 10);
    // السطر تحت كل مادة: الحساب التلقائي من ساعات اليوم
    const hint = i => {
      const a = D.a, x = a.subjects[i], v = Pl.need(a, x), H = n1(v.min / 60), d = +x.hpd > 0;
      if (d && !a.sdays.length) return 'اختر أيام المذاكرة في السؤال السابق لأحسب الأسبوع.';
      const wk = n1(+x.hpd * a.sdays.length);
      if (d && (v.date || v.till)) return `يعني ${wk} ساعة بالأسبوع، و${H} ساعة حتى ${v.date ? 'الاختبار' : 'تخلّص الكتاب'}.`;
      if (d) return `يعني ${wk} ساعة بالأسبوع.`;
      return `${v.guess ? 'تقديري' : 'المحفوظ عندك'}: ${H} ساعة ${Pl.exams(a) || v.till ? 'في المجموع' : 'بالأسبوع'}${v.guess ? `، حسب ${v.book && (Pl.exams(a) || v.till) ? 'الصفحات والصعوبة' : 'الصعوبة'}` : ''}. اكتب ساعاتك باليوم وأحسبها أنا.`;
    };
    const over = () => { const a = D.a, t = a.subjects.reduce((q, x) => q + (x.name.trim() && +x.hpd > 0 ? +x.hpd : 0), 0); return t > (+a.smax || 3) ? `<p class="warn">مجموع موادك ${n1(t)} ساعة باليوم، وأقصى ما اخترته ${n1(+a.smax || 3)}. <button type="button" class="link" data-act="qMax" data-n="${Math.min(14, t)}">خلّ الأقصى ${n1(Math.min(14, t))}</button></p>` : ''; };
    const bread = i => {
      const b = D.a.subjects[i].book, r = Bk.parse(b.text, b.last); if (!r.pages) return b.text.trim() ? '<p class="warn">ما لقيت أرقام صفحات. اكتب رقم أول صفحة بعد اسم كل فصل.</p>' : '';
      return `<p class="okay">${ic('check')}${count(r.parts.length, 'فصل واحد', 'فصلان', 'فصول', 'فصلاً')}، ${count(r.pages, 'صفحة واحدة', 'صفحتان', 'صفحات', 'صفحة')}</p>${r.open ? '<p class="warn">اكتب آخر صفحة في الكتاب حتى أعرف أين ينتهي آخر فصل.</p>' : ''}${r.skipped.length ? `<p class="mut">ما دخل في الخطة لأنه بلا رقم صفحة: ${r.skipped.slice(0, 3).map(esc).join('، ')}${r.skipped.length > 3 ? ' وغيرها' : ''}.</p>` : ''}`;
    };
    const book = (p, i) => {
      const x = get(p); if (!x.book) return `<button type="button" class="btn sm wide" data-act="qBook" data-n="${i}">${ic('study')}أضف الكتاب أو المنهج</button>`;
      return `<div class="qbook wide"><div class="row"><b>الكتاب</b><label class="btn sm">${ic('plus')}اختر ملف PDF<input type="file" accept="application/pdf,.pdf" class="sr" data-in="qPdf" data-n="${i}"></label><button type="button" class="link" data-act="qNoBook" data-n="${i}">شيل الكتاب</button></div>
        <p id="qs${i}" role="status">${esc(x.book.note || 'أقرأ الفهرس من الملف على جهازك ولا أرفعه. أو اكتب الفصول بنفسك.')}</p>
        <label>الفصول، كل فصل في سطر مع رقم أول صفحة<textarea rows="5" maxlength="8000" data-in="q" data-id="${p}.book.text" placeholder="الفصل الأول: الدوال 5&#10;الفصل الثاني: المشتقات 38&#10;الفصل الثالث: التكامل 71-104">${esc(x.book.text)}</textarea></label>
        <div class="two"><label>آخر صفحة<input type="number" min="1" max="3000" inputmode="numeric" ${F(p + '.book.last')}></label>${Pl.exams(D.a) && x.date ? '' : `<label>أخلّصه خلال كم يوم<input type="number" min="1" max="365" inputmode="numeric" ${F(p + '.book.days', 'placeholder="مثل: 30"')}></label>`}</div><div id="qb${i}" aria-live="polite">${bread(i)}</div></div>`;
    };
    const lab = (t, inner) => `<label>${t}${inner}</label>`;
    const read = () => { const l = D.a.now.split(/\n+/).map(x => x.trim()).filter(Boolean).map(x => P.parse(x)).filter(p => p.title); return l.length ? `<ul class="qread">${l.map(p => `<li><b>${esc(p.title)}</b><small>${p.time ? fmt(p.time) : 'أدوّر له وقتاً'}، ${fmtDur(p.dur || 30)}، ${p.days ? (p.days.length === 7 ? 'كل يوم' : p.days.map(d => SHORT[d]).join('، ')) : p.dated ? dateName(p.date) + ' فقط' : 'كل يوم'}</small></li>`).join('')}</ul>` : ''; };

    const Q = {
      aim: () => ['وش تبي يساعدك فيه PERSONAL OS؟', 'اختر واحداً أو أكثر. أسئلتي بعدها تتغيّر حسب اختيارك.', pick('aim', Pl.AIM, true, true)],
      times: () => ['متى يبدأ يومك ومتى ينتهي؟', 'كما هو الآن فعلاً، لا كما تتمناه.', `<div class="three">${lab('اسمك (اختياري)', `<input ${F('name', 'maxlength="30"')}>`)}${lab('أصحى', `<input type="time" ${F('wake')}>`)}${lab('أنام', `<input type="time" ${F('sleep')}>`)}</div>`],
      fixed: () => ['وش الثابت في أسبوعك؟', 'مدرسة، جامعة، دوام، نادي. هذه الأوقات محمية ولا أضع شيئاً فوقها.', pick('free', [['', 'عندي أوقات ثابتة', 'أكتبها تحت مع أيامها'], ['free', 'ما عندي شيء ثابت', 'فاضي 24 ساعة طول الأسبوع']], false, true) + (D.a.free ? '<p>تمام، كل وقتك متاح من صحوتك إلى نومك. النوم وحده يبقى محمياً.</p>' : rows('fixed', p => `<textarea rows="1" class="g grow" ${G(p + '.t', 'maxlength="60" placeholder="مثل: المدرسة" aria-label="الاسم"')}>${esc(get(p + '.t'))}</textarea><label class="mini">من<input type="time" ${F(p + '.from')}></label><label class="mini">إلى<input type="time" ${F(p + '.to')}></label>${days(p + '.days')}`, 'أضف شيئاً ثابتاً'))],
      now: () => ['وش تسويه الآن وتبيه يبقى؟', 'اكتبه بكلامك، كل شيء في سطر. اللي بلا وقت أدوّر له وقتاً فاضياً.', `<textarea name="t" data-in="q" data-id="now" rows="5" maxlength="2000" aria-label="روتينك الحالي" placeholder="غداء 2 الظهر&#10;نادي كل أحد وثلاثاء 5 العصر لمدة ساعة&#10;قراءة 20 دقيقة">${esc(D.a.now)}</textarea>${mic(true)}<div id="qread" aria-live="polite">${read()}</div>`],
      change: () => ['وش تبي يتغيّر؟', 'اختر كل ما ينطبق عليك.', `<h3>يضايقني في يومي</h3>${pick('change', Pl.CHANGE, true)}<h3>يضيّع وقتي</h3>${pick('waste', Pl.WASTE, true)}`],
      energy: () => ['متى تكون نشيطاً؟', 'أضع الصعب في وقت نشاطك، والخفيف في وقت تعبك.', `<h3>أنشط وقت</h3>${pick('peak', Pl.PART)}<h3>أكثر وقت أتعب فيه</h3>${pick('low', Pl.PART)}`],
      smode: () => ['وضع دراستك الآن؟', '', pick('smode', Pl.SMODE, false, true)],
      subjects: () => ['وش موادك؟', Pl.exams(D.a) ? 'الأصعب والأقرب يأخذ وقتاً أكثر. اترك الساعات فارغة وأقدّرها لك، وتقدر تغيّرها.' : 'اكتب ساعات كل مادة باليوم وأحسب الأسبوع لك، أو اتركها وأقدّرها حسب الصعوبة.', rows('subjects', (p, i) => `<textarea rows="1" class="g grow" ${G(p + '.name', 'maxlength="60" placeholder="اسم المادة" aria-label="المادة"')}>${esc(get(p + '.name'))}</textarea><label class="mini">الصعوبة<select data-in="q" data-id="${p}.diff">${Pl.DIFF.map(([v, t]) => `<option value="${v}" ${String(get(p + '.diff')) === v ? 'selected' : ''}>${t}</option>`).join('')}</select></label>${Pl.exams(D.a) ? `<label class="mini">الاختبار<input type="date" min="${St.addDays(St.today(), 1)}" ${F(p + '.date')}></label>` : ''}<label class="mini">ساعات باليوم<input type="number" min="0.25" max="14" step="0.25" inputmode="decimal" ${F(p + '.hpd', 'placeholder="تلقائي"')}></label><p class="hint wide" id="qh${i}">${hint(i)}</p>${book(p, i)}`, 'أضف مادة') + `<div id="qover" aria-live="polite">${over()}</div>`],
      swhen: () => ['متى تقدر تذاكر؟', 'لا أضع مذاكرة خارج هذا الوقت ولا فوق الثابت.', `${days('sdays')}<button type="button" class="btn sm" data-act="qAny">أي وقت بين صحوتي ونومي، كل الأيام</button><div class="three">${lab('من', `<input type="time" ${F('sfrom')}>`)}${lab('إلى', `<input type="time" ${F('sto')}>`)}${lab('أقصى ساعات باليوم', `<input type="number" min="0.5" max="14" step="0.5" ${F('smax')}>`)}</div><div class="two">${lab('طول الجلسة بالدقائق', `<input type="number" min="15" max="180" step="5" ${F('slen')}>`)}${lab('الراحة بينها', `<input type="number" min="0" max="60" step="5" ${F('sbrk')}>`)}</div>`],
      focus: () => ['وش أهم شيء في شغلك يحتاج وقتاً محمياً؟', 'شيء واحد فقط. أضعه في وقت نشاطك.', `${lab('الاسم', `<textarea rows="1" class="g" ${G('focus.t', 'maxlength="80" placeholder="مثل: مشروع التخرج"')}>${esc(get('focus.t'))}</textarea>`)}${lab('كم دقيقة', `<input type="number" min="15" max="240" step="15" ${F('focus.dur')}>`)}${days('focus.days')}`],
      habits: () => ['وش العادات اللي تبيها؟', 'ابدأ بواحدة أو اثنتين. اترك المدة فارغة إن كنت تبيها علامة صح فقط بلا موعد.', rows('habits', p => `<textarea rows="1" class="g grow" ${G(p + '.t', 'maxlength="80" placeholder="مثل: قراءة" aria-label="العادة"')}>${esc(get(p + '.t'))}</textarea><label class="mini">دقيقة<input type="number" min="5" max="180" step="5" ${F(p + '.dur')}></label><label class="mini">متى<select data-in="q" data-id="${p}.part"><option value="">أي وقت</option>${Pl.PART.map(([v, t]) => `<option value="${v}" ${get(p + '.part') === v ? 'selected' : ''}>${t}</option>`).join('')}</select></label>`, 'أضف عادة')],
      calm: () => ['وش يهدّيك ويرجّع لك طاقتك؟', 'أشياء تحبها أنت: مشي، رسم، جلسة مع الأهل. أحجز لها وقتاً حين تتعب.', rows('ease', p => `<textarea rows="1" class="g grow" ${G(p + '.t', 'maxlength="80" placeholder="مثل: مشي مع أخوي" aria-label="الشيء"')}>${esc(get(p + '.t'))}</textarea><label class="mini">دقيقة<input type="number" min="5" max="180" step="5" ${F(p + '.dur')}></label>`, 'أضف شيئاً')],
      look: () => ['وش تبي تشوف في صفحتك؟', 'اللي تشيله يختفي، وتقدر ترجّعه من صفحة «أنا».', `${pick('show', Pl.SHOW, true)}<h3>لونك</h3><div class="chips tone">${themes.map(t => `<button type="button" data-act="qTheme" data-id="${t[0]}" aria-pressed="${St.S.look.theme === t[0]}"><i style="--c:${t[3]}"></i>${t[1]}</button>`).join('')}</div>`],
      review: () => {
        const a = D.a, r = Pl.build(a), all = [...r.items].sort((x, y) => x.s - y.s), H = m => fmtDur(m), names = q => [...new Set(q)].map(t => `«${esc(t)}»`).join('، ');
        const row = (i, x) => `<li><time>${fmt(i.time)}</time><span><b>${esc(i.title)}</b><small>${fmtDur(i.dur)}، ${i.days ? (i.days.length === 7 ? 'كل يوم' : i.days.map(d => SHORT[d]).join('، ')) : dateName(i.date)}${i.src === 'old' ? '، من روتينك الحالي' : i.src === 'sug' ? '، اقتراح وافقت عليه' : ''}</small></span>${x}</li>`;
        const w = [];
        if (r.clash.length) w.push(`يتعارض ${r.clash.slice(0, 3).map(c => `«${esc(c[0])}» مع «${esc(c[1])}»`).join('، و')}. عدّل وقت أحدهما أو احذفه.`);
        if (r.unplaced.length) w.push(`ما لقيت وقتاً يكفي ${names(r.unplaced.map(x => x.title))}. قصّر المدة أو احذف شيئاً.`);
        if (r.soft.length) w.push(`وقتك المختار ممتلئ، فوضعت ${names(r.soft)} في أقرب وقت فاضي.`);
        const s = r.study, sum = s && (s.noTime ? 'حدد أيام المذاكرة ووقتها حتى أوزّع الجلسات.' : `${count(s.add.length, 'جلسة واحدة', 'جلستان', 'جلسات', 'جلسة')}، مجموعها ${H(s.planned)} من ${H(s.asked)} تحتاجها.`);
        return [a.only ? 'هذا جدول مذاكرتك' : 'هذا روتينك من إجاباتك', 'لا شيء يُحفظ قبل موافقتك. احذف ما لا تريده، أو ارجع وعدّل.',
          `${w.map(x => `<p class="warn">${x}</p>`).join('')}
          ${a.only ? '' : `<section class="qsec"><h3>روتينك</h3>${all.length ? `<ul class="qlist">${all.map(i => row(i, i.src === 'sug' ? '' : `<button type="button" class="btn round sm" data-act="qDrop" data-id="${esc(i.title)}" aria-label="احذف ${esc(i.title)}">${ic('x')}</button>`)).join('')}${r.events.map(e => row(e, '')).join('')}</ul>` : '<p>ما كتبت شيئاً له وقت، فروتينك فارغ. تقدر تضيف من التقويم.</p>'}${St.S.routine.length ? `<label class="sw"><input type="checkbox" data-in="qKeep" ${a.keepOld ? 'checked' : ''}><span>أبقِ روتيني الحالي وأضف إليه</span></label>` : ''}${a.drop.length ? '<button type="button" class="link" data-act="qUndrop">أرجع ما حذفته</button>' : ''}</section>`}
          ${s ? `<section class="qsec"><h3>جدول المذاكرة</h3><p>${sum}</p>${s.short.length && !s.noTime ? `<p class="warn">بصراحة، الوقت لا يكفي. ينقصك ${s.short.map(x => `${H(x.min)} في «${esc(x.name)}»`).join('، و')}. زد وقت المذاكرة أو قلّل الساعات المطلوبة.</p>` : ''}${s.cfg.subjects.some(x => x.guess) ? `<p class="mut">قدّرت الساعات لـ ${names(s.cfg.subjects.filter(x => x.guess).map(x => x.name))} حسب الصعوبة وعدد الصفحات، وهي تقدير مني لا حقيقة.</p>` : ''}${s.cfg.subjects.filter(x => x.book).map(x => { const S = s.add.filter(e => e.sub === x.id), L = S.filter(e => e.seg), rv = S.length - L.length, pg = L.reduce((q, e) => q + e.seg.reduce((z, [m, n]) => z + n - m + 1, 0), 0), mp = L.reduce((q, e) => q + e.dur, 0) / (pg || 1); return L.length ? `<p><b class="ink">${esc(x.name)}</b>: ${count(pg, 'صفحة واحدة', 'صفحتان', 'صفحات', 'صفحة')}، حوالي ${count(Math.max(1, Math.round(pg / L.length)), 'صفحة', 'صفحتين', 'صفحات', 'صفحة')} في الجلسة${rv ? `، وآخر ${count(rv, 'جلسة', 'جلستين', 'جلسات', 'جلسة')} مراجعة` : ''}.</p>${mp < Pl.PAGE[x.diff] / 2 ? `<p class="warn">هذا سريع على «${esc(x.name)}»: أقل من ${Math.max(1, Math.ceil(mp))} دقيقة للصفحة. زد الساعات أو الأيام، أو احذف فصولاً لا تحتاجها.</p>` : ''}` : ''; }).join('')}<ul class="qlist">${s.add.slice(0, 8).map(e => `<li><time>${fmt(e.time)}</time><span><b>${esc(e.title)}</b><small>${dateName(e.date)}، ${fmtDur(e.dur)}${e.pt ? '، ' + esc(e.pt) : ''}</small></span></li>`).join('')}</ul>${s.add.length > 8 ? `<p class="mut">و${count(s.add.length - 8, 'جلسة أخرى', 'جلستان أخريان', 'جلسات أخرى', 'جلسة أخرى')} بعدها.</p>` : ''}</section>` : ''}
          ${!a.only && r.sug.length ? `<section class="qsec"><h3>اقتراحات</h3><p>ليست من إجاباتك، فلا تدخل إلا إذا اخترتها.</p><div class="qsug">${r.sug.map(x => `<button type="button" data-act="qMulti" data-id="picks" data-n="${x.id}" aria-pressed="${a.picks.includes(x.id)}"><span class="tag">اقتراح</span><b>${esc(x.title)}</b><small>${fmt(x.time)}، ${fmtDur(x.dur)}</small><small>${x.why}</small></button>`).join('')}</div></section>` : ''}`];
      }
    };
    // سبب المنع قبل الانتقال، إن وُجد
    const block = id => {
      const a = D.a;
      if (id === 'times' && (!St.isTime(a.wake) || !St.isTime(a.sleep) || a.wake === a.sleep)) return 'اكتب وقت صحوة ووقت نوم مختلفين.';
      if (id === 'fixed' && !a.free) { const x = a.fixed.find(f => f.t.trim() && !(f.from && f.to && f.from !== f.to && f.days.length)); if (x) return `كمّل وقت «${x.t}» وأيامه، أو احذفه.`; }
      if (id === 'subjects' && Pl.exams(a)) { const x = a.subjects.find(f => f.name.trim() && f.date && f.date <= St.today()); if (x) return `تاريخ اختبار «${x.name}» فات. صحّحه.`; }
      return '';
    };
    const seq = () => Pl.steps(D.a);
    function draw(focus) {
      const L = seq(); if (!L.includes(D.id)) D.id = L[0];
      const i = L.indexOf(D.id), [h, p, body] = Q[D.id](), end = D.id === 'review', box = document.querySelector('#layer .sheet'), y = box ? box.parentElement.scrollTop : 0;
      const k = !focus && document.activeElement && document.activeElement.dataset.act ? document.activeElement.dataset : null;
      open(`<form class="qwrap" data-sub="qNext"><div class="qtop"><div class="qbar" role="progressbar" aria-valuemin="1" aria-valuemax="${L.length}" aria-valuenow="${i + 1}" aria-label="تقدّم الأسئلة"><i style="--k:${(i + 1) / L.length}"></i></div><button type="button" class="btn sm" data-act="qExit">${St.S.onboarded ? 'إغلاق' : 'رجوع للبداية'}</button></div><div class="qbody"><h2 tabindex="-1">${h}</h2>${p ? `<p>${p}</p>` : ''}${body}</div><footer>${i ? '<button type="button" class="btn" data-act="qBack">السابق</button>' : ''}<button class="btn main">${end ? 'اعتمده وابدأ' : 'التالي'}</button>${end ? '' : '<button type="button" class="btn ghost" data-act="qSkip">تخطَّ</button>'}</footer></form>`, 'full ask');
      const sc = document.querySelector('#layer .scrim'); sc.scrollTop = focus ? 0 : y;
      if (focus) document.querySelector('#layer h2').focus({ preventScroll: true });
      else if (k) { const e = [...document.querySelectorAll('#layer [data-act]')].find(b => b.dataset.act === k.act && b.dataset.id === k.id && b.dataset.n === k.n); if (e) e.focus({ preventScroll: true }); }
    }
    const step = n => { document.querySelector('#toast').classList.remove('on'); const L = seq(); D.id = L[Math.min(L.length - 1, Math.max(0, L.indexOf(D.id) + n))]; save(); draw(true); };
    function fresh(only) {
      const S = St.S, a = Pl.blankAns(); a.show = [...S.show];
      if (S.ans) { const o = S.ans; for (const k of Object.keys(a)) if (k in o && (!only || /^s[a-z]*$/.test(k) || k === 'subjects')) a[k] = JSON.parse(JSON.stringify(o[k])); }
      Object.assign(a, { wake: S.wake, sleep: S.sleep, name: S.name, show: [...S.show], keepOld: true, drop: [], picks: [], only: only || '' });
      if (S.study) a.subjects = S.study.subjects.map(x => ({ id: x.id, name: x.name, diff: String(x.diff), date: x.date > St.today() ? x.date : '', hpd: x.hpd || '', hours: x.guess || x.hpd ? '' : x.need / 60, book: x.book ? { text: x.book.text, last: x.book.last, days: x.till > St.today() ? Math.round((St.fromKey(x.till) - St.fromKey(St.today())) / 864e5) : '' } : null }));
      if (only) a.aim = [...new Set([...S.aim, 'study'])];
      return a;
    }
    const fill = a => { a.subjects = a.subjects.map(x => ({ ...NEW.subjects(), ...x })); return a; };
    function start() {
      open(`<div class="doors"><div class="dhead"><h1>PERSONAL OS</h1><p>يومك يُبنى من كلامك أنت. كيف تحب تبدأ؟</p></div><div class="dpair"><button data-act="door" data-id="ask"><canvas data-d3="peak" data-key="door" data-v="1" aria-hidden="true"></canvas><b>اسألني وابنِ معي</b><span>أسألك عن هدفك ويومك وطاقتك، ثم أعرض روتيناً من إجاباتك توافق عليه.</span></button><button data-act="door" data-id="self"><span class="mini-week" aria-hidden="true">${Array.from({ length: 21 }, (_, i) => `<i class="${[2, 8, 9, 15, 18].includes(i) ? 'on' : ''}"></i>`).join('')}</span><b>أبني روتيني بنفسي</b><span>جدول فارغ بلا أي سؤال. تضغط أو تكتب، وتسحب وتعدّل كما تريد.</span></button></div>${St.S.draft ? '<button class="btn" data-act="door" data-id="resume">أكمل أسئلتي من حيث وقفت</button>' : ''}${window.Install && Install.can() ? `<details class="inst"><summary class="btn" data-act="install">ثبّت التطبيق على جهازك</summary>${Install.list(false)}</details>` : ''}<p class="mut">${window.POS_NOSAVE ? 'هذا المتصفح لا يحفظ من الملفات. ما تكتبه يضيع إذا أغلقت الصفحة.' : window.POS_PUBLIC ? 'نسخة تجربة. ما تكتبه يبقى في متصفحك ولا يراه أحد.' : window.POS_HOSTED ? 'خطتك خاصة بك، وتظهر في جوالك وكمبيوترك بنفس الحساب.' : 'بياناتك تبقى في هذا المتصفح فقط.'}</p></div>`, 'full start');
      if (root.Scene3D) root.Scene3D.mount(document.querySelector('#layer'));
    }
    const act = {
      door: e => {
        const id = e.dataset.id;
        if (id === 'self') { St.change(s => { s.onboarded = true; s.self = true; }, false); close(); return done('self'); }
        if (id === 'resume' && St.S.draft && St.S.draft.a) D = { id: St.S.draft.id, a: fill({ ...Pl.blankAns(), ...St.S.draft.a }) };
        else { const a = fill(fresh(id === 'study' ? 'study' : '')); D = { a, id: Pl.steps(a)[0] }; }
        draw(true);
      },
      qMulti: e => { const v = get(e.dataset.id), n = e.dataset.n, i = v.indexOf(n); i < 0 ? v.push(n) : v.splice(i, 1); save(); draw(); },
      qOne: e => { set(e.dataset.id, get(e.dataset.id) === e.dataset.n ? '' : e.dataset.n); draw(); },
      qDay: e => { const v = get(e.dataset.id), n = +e.dataset.n, i = v.indexOf(n); i < 0 ? v.push(n) : v.splice(i, 1); v.sort(); save(); draw(); },
      qDays: e => { set(e.dataset.id, e.dataset.n.split(',').map(Number)); draw(); },
      qAdd: e => { get(e.dataset.id).push(NEW[e.dataset.id]()); save(); draw(); const x = document.querySelectorAll('#layer .qrow .grow'); if (x.length) x[x.length - 1].focus(); },
      qDel: e => { get(e.dataset.id).splice(+e.dataset.n, 1); save(); draw(); },
      qDrop: e => { D.a.drop.push(e.dataset.id.trim()); save(); draw(); }, qUndrop: () => { D.a.drop = []; save(); draw(); },
      qTheme: e => { St.change(s => { s.look.theme = e.dataset.id; }, false); applyLook(); draw(); },
      qAny: () => { D.a.sdays = [0, 1, 2, 3, 4, 5, 6]; D.a.sfrom = D.a.wake; D.a.sto = D.a.sleep; save(); draw(); }, qMax: e => { D.a.smax = +e.dataset.n; save(); draw(); },
      qBook: e => { D.a.subjects[+e.dataset.n].book = { text: '', last: '', days: '' }; save(); draw(); }, qNoBook: e => { D.a.subjects[+e.dataset.n].book = null; save(); draw(); },
      qBack: () => step(-1), qSkip: () => step(1),
      qExit: () => { if (St.S.onboarded) { D = null; close(); } else start(); }
    };
    // شاشات القوائم تبدأ بسطر جاهز للكتابة
    const seed = { fixed: 'fixed', habits: 'habits', calm: 'ease', subjects: 'subjects' };
    const draw0 = draw; draw = f => { const k = seed[D.id]; if (f && k && !D.a[k].length) D.a[k].push(NEW[k]()); draw0(f); };
    return {
      start, act, live: e => { set(e.dataset.id, e.value); if (e.dataset.id === 'now') document.querySelector('#qread').innerHTML = read(); const m = /^subjects\.(\d+)\.(.+)$/.exec(e.dataset.id); if (!m) return; const i = +m[1]; if (m[2] === 'hpd') { D.a.subjects[i].hours = ''; save(); }
        document.querySelector('#qh' + i).innerHTML = hint(i); document.querySelector('#qover').innerHTML = over(); if (D.a.subjects[i].book && document.querySelector('#qb' + i)) document.querySelector('#qb' + i).innerHTML = bread(i); },
      pdf: async e => {
        const f = e.files[0], x = D && D.a.subjects[+e.dataset.n], say = t => { const s = document.querySelector('#qs' + e.dataset.n); if (s) s.textContent = t; }; if (!f || !x || !x.book) return;
        if (f.size > 3e8) return say('الملف أكبر من 300 ميجا. اكتب الفصول بنفسك.');
        say('أقرأ الفهرس...'); let r; try { r = await Bk.fromPdf(f); } catch (err) { r = { err: err && err.name === 'PasswordException' ? 'الملف مقفل بكلمة مرور. اكتب الفصول بنفسك.' : 'ما قدرت أفتح الملف. تأكد أنه PDF، أو اكتب الفصول بنفسك.' }; }
        if (!D || !D.a.subjects.includes(x) || !x.book) return;
        if (r.err) x.book.note = r.err; else { x.book.last = r.last; if (r.text) x.book.text = r.text; x.book.note = r.how === 'outline' ? 'قرأت الفصول من فهرس الملف. أرقام الصفحات حسب ترتيبها في الملف، راجعها.' : r.how === 'toc' ? 'قرأت الفصول من صفحة الفهرس. راجع الأسماء والأرقام قبل ما تكمل.' : r.how === 'scan' ? `الملف صور ممسوحة، وما أقدر أقرأ الكلام داخلها. عرفت عدد الصفحات فقط (${r.last}). اكتب الفصول من الفهرس، أو اتركها وأقسّم الصفحات بالتساوي.` : `ما لقيت فهرساً واضحاً، وعرفت عدد الصفحات (${r.last}). اكتب الفصول من الفهرس، أو اتركها وأقسّم الصفحات بالتساوي.`; }
        save(); if (D.id === 'subjects') draw();
      },
      keep: e => { D.a.keepOld = e.checked; save(); draw(); },
      next: () => { const m = block(D.id); if (m) return toast(m); if (D.id !== 'review') return step(1); const only = D.a.only; Pl.commit(D.a); D = null; close(); done(only ? 'study' : 'ask'); }
    };
  };
})(window);
