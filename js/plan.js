/* الأسئلة وبناء الروتين وجدول المذاكرة. القاعدة: كل بند من كلام الشخص، وما عداه اقتراح لا يدخل إلا بموافقته. */
(function (root) {
  'use strict';
  const St = root.Store, P = root.Parse, Bk = root.Book, ALL = [0, 1, 2, 3, 4, 5, 6];
  const AIM = [['study', 'الدراسة', 'جدول مذاكرة على موادك واختباراتك'], ['work', 'الدوام والمشاريع', 'وقت محمي لأهم شيء في شغلك'], ['day', 'أرتّب يومي', 'يوم واضح من الصحوة للنوم'], ['habits', 'أبني عادات', 'عادات صغيرة في وقتها المناسب'], ['calm', 'أخفف الضغط والتشتت', 'هدوء وتركيز ومساحة لنفسك'], ['sleep', 'أضبط نومي', 'نوم ثابت وليل أهدأ']];
  const CHANGE = [['late', 'أنام متأخر'], ['full', 'يومي مزحوم'], ['drop', 'أبدأ وما أكمل'], ['forget', 'أنسى الأشياء'], ['self', 'ما عندي وقت لنفسي'], ['mess', 'كل يوم مختلف']];
  const WASTE = [['phone', 'الجوال'], ['delay', 'التأجيل'], ['games', 'الألعاب والمسلسلات'], ['noise', 'المقاطعات'], ['think', 'التفكير الزايد']];
  const PART = [['morning', 'الصبح'], ['noon', 'الظهر'], ['evening', 'العصر والمغرب'], ['night', 'الليل']];
  const SMODE = [['now', 'أنا في فترة اختبارات'], ['soon', 'عندي اختبارات قريبة'], ['gpa', 'أرفع معدلي بدون اختبارات الآن'], ['keep', 'أنظم مذاكرتي فقط']];
  const DIFF = [['3', 'صعبة'], ['2', 'متوسطة'], ['1', 'سهلة']];
  const SHOW = [['water', 'الماء'], ['sleep', 'النوم'], ['habits', 'العادات'], ['mood', 'المزاج والطاقة'], ['ch', 'التحديات'], ['move', 'الحركة'], ['read', 'القراءة'], ['todos', 'المهام'], ['notes', 'الملاحظات'], ['year', 'خطة السنة'], ['map', 'خريطة الأفكار']];
  const EST = { exam: { 3: 10, 2: 6, 1: 3 }, week: { 3: 3, 2: 2, 1: 1 } };
  const PAGE = { 3: 6, 2: 4, 1: 2.5 }; // دقائق تقديرية للصفحة حسب الصعوبة
  const bookNeed = (pages, diff, end) => Math.round(pages * PAGE[diff] * (end ? 1.25 : 1)); // الربع الزائد للمراجعة
  const exams = a => a.smode === 'now' || a.smode === 'soon';
  const nameOf = (list, id) => (list.find(x => x[0] === id) || [])[1] || '';

  const blankAns = () => ({ aim: [], wake: St.S.wake, sleep: St.S.sleep, name: St.S.name, free: '', fixed: [], now: '', change: [], waste: [], peak: '', low: '', habits: [], ease: [], smode: '', subjects: [], sdays: [], sfrom: '', sto: '', smax: 3, slen: 50, sbrk: 10, focus: { t: '', dur: 60, days: [] }, show: SHOW.map(x => x[0]), keepOld: true, picks: [], drop: [], only: '' });
  // ترتيب الشاشات يتغيّر مع الإجابات
  function steps(a) {
    if (a.only === 'study') return ['smode', 'swhen', 'subjects', 'review'];
    const has = k => a.aim.includes(k), q = ['aim', 'times', 'fixed', 'now', 'change', 'energy'];
    if (has('study')) q.push('smode', 'swhen', 'subjects');
    if (has('work')) q.push('focus');
    if (has('habits') || has('day') || has('sleep')) q.push('habits');
    if (has('calm')) q.push('calm');
    return q.concat('look', 'review');
  }

  /* ---------- الروتين من الإجابات ---------- */
  const clock = a => { const w = St.toMin(a.wake), s = St.toMin(a.sleep), cross = s <= w; return { w, s: s + (cross ? 1440 : 0), n: t => { const m = St.toMin(t); return cross && m < s ? m + 1440 : m; } }; };
  const partRange = (part, w, s) => { const R = { morning: [w + 15, 720], noon: [720, 990], evening: [990, 1200], night: [1200, s] }[part] || [w + 15, s]; return [Math.max(w + 15, R[0]), Math.min(s, R[1])]; };
  function build(a) {
    const { w, s, n } = clock(a), items = [], events = [], unplaced = [], clash = [], soft = [];
    const window = a.aim.includes('study') && a.sfrom && a.sto && a.sdays.length ? { days: a.sdays, s: n(a.sfrom), e: n(a.sto) } : null;
    const put = (title, t, dur, days, o = {}) => { const i = { title: title.trim().slice(0, 120), time: St.toTime(t), dur, days: [...days].sort(), cat: o.cat || P.guessCat(title), flex: o.flex !== false, s: t, e: t + dur, src: o.src || 'you' }; items.push(i); return i; };
    const hit = (t, dur, days, avoid) => items.some(i => i.days.some(d => days.includes(d)) && t < i.e && t + dur > i.s) || (avoid && window && window.days.some(d => days.includes(d)) && t < window.e && t + dur > window.s);
    const find = (dur, days, part) => {
      for (const [p, avoid] of [[part, true], [part, false], ['', true], ['', false]]) { const [x, y] = partRange(p, w, s); for (let t = Math.ceil(x / 15) * 15; t + dur <= y; t += 15) if (!hit(t, dur, days, avoid)) return { t, moved: !!part && p !== part }; }
      return null;
    };
    const place = (title, dur, days, part, o) => { const f = find(dur, days, part); if (!f) { unplaced.push({ title, dur }); return null; } if (f.moved) soft.push(title); return put(title, f.t, dur, days, o); };

    const gone = t => a.drop.includes(t.trim());
    if (a.keepOld) for (const r of St.S.routine) if (!gone(r.title)) items.push({ ...r, s: n(r.time), e: n(r.time) + r.dur, src: 'old' });
    const seen = t => gone(t) || items.some(i => P.norm(i.title) === P.norm(t));
    if (!a.free) for (const f of a.fixed) if (f.t.trim() && St.isTime(f.from) && St.isTime(f.to) && f.days.length && !seen(f.t)) { const x = n(f.from); let y = n(f.to); if (y <= x) y += 1440; put(f.t, x, Math.min(1440, y - x), f.days, { flex: false }); }
    const wait = [];
    for (const l of a.now.split(/\n+/).map(x => x.trim()).filter(Boolean)) {
      const p = P.parse(l); if (!p.title || seen(p.title)) continue;
      const dur = p.dur || 30;
      if (p.dated && p.time) events.push({ title: p.title, date: p.date, time: p.time, dur, cat: p.cat });
      else if (p.time) put(p.title, n(p.time), dur, p.days || ALL, { cat: p.cat });
      else wait.push([p.title, dur, p.days || (p.dated ? [St.fromKey(p.date).getDay()] : ALL), '', { cat: p.cat }]);
    }
    if (a.aim.includes('work') && a.focus.t.trim() && !seen(a.focus.t)) wait.unshift([a.focus.t, +a.focus.dur || 60, a.focus.days.length ? a.focus.days : ALL, a.peak, { cat: 'work' }]);
    for (const h of a.habits) if (h.t.trim() && +h.dur > 0 && !seen(h.t)) wait.push([h.t, +h.dur, ALL, h.part || '', {}]);
    if (a.aim.includes('calm')) for (const h of a.ease) if (h.t.trim() && !seen(h.t)) wait.push([h.t, +h.dur || 20, ALL, a.low || 'evening', { cat: P.guessCat(h.t) }]);
    wait.forEach(x => place(...x));
    for (let i = 0; i < items.length; i++) for (let j = i + 1; j < items.length; j++) { const x = items[i], y = items[j]; if (x.s < y.e && x.e > y.s && x.days.some(d => y.days.includes(d))) clash.push([x.title, y.title]); }

    // اقتراحات: كل واحد مربوط بإجابة محددة، ولا يدخل إلا إذا اختاره
    const sug = [], tryS = (id, title, dur, days, part, why, cat, at) => { if (seen(title)) return; let t = at; if (t == null || t < w || t + dur > s || hit(t, dur, days, false)) { const f = find(dur, days, part); if (!f) return; t = f.t; } sug.push({ id, title, dur, days, time: St.toTime(t), cat, why, s: t, e: t + dur }); };
    const ch = k => a.change.includes(k), ws = k => a.waste.includes(k);
    if (ch('late') || a.aim.includes('sleep')) tryS('calmnight', 'أبعد الجوال وأهدأ', 30, ALL, 'night', ch('late') ? 'لأنك قلت إنك تنام متأخر' : 'لأن هدفك ضبط النوم', 'sleep', s - 30);
    if (ch('forget') || ch('mess')) tryS('prep', 'أرتّب بكرة', 10, ALL, 'night', ch('forget') ? 'لأنك قلت إنك تنسى الأشياء' : 'لأن أيامك تختلف', 'home', s - 45);
    if (ch('self')) tryS('me', 'وقت لي أنا', 30, ALL, a.low || 'evening', 'لأنك قلت ما عندك وقت لنفسك', 'fun');
    if (ws('phone')) tryS('nophone', 'ساعة بلا جوال', 60, ALL, a.peak || 'evening', 'لأن الجوال أكثر شيء يضيّع وقتك', 'soul');
    if (ws('delay') || ch('drop')) tryS('start', 'أبدأ بأصعب شيء، 10 دقائق فقط', 10, ALL, a.peak || 'morning', ws('delay') ? 'لأنك قلت إنك تأجّل' : 'لأنك تبدأ وما تكمل، والبداية الصغيرة أسهل', 'work');
    if (ws('think')) tryS('dump', 'أكتب اللي في بالي', 10, ALL, 'night', 'لأن التفكير الزايد يتعبك', 'soul');
    if (ch('full')) tryS('gap', 'فراغ مقصود، بدون خطة', 20, ALL, a.low || 'evening', 'لأن يومك مزحوم', 'sleep');
    if (a.aim.includes('study') && a.smode === 'now') tryS('walk', 'مشي خفيف بين المذاكرة', 15, a.sdays.length ? a.sdays : ALL, 'evening', 'لأنك في فترة اختبارات وتحتاج فاصل حركة', 'body');
    // كل اقتراح يُحسب وحده؛ إن اختار اثنين متعارضين نزحزح الثاني عند الاعتماد
    const chosen = [];
    for (const g of sug.filter(x => a.picks.includes(x.id))) { let t = g.s; if (hit(t, g.dur, g.days, false)) { const f = find(g.dur, g.days, ''); if (!f) { unplaced.push(g); continue; } t = f.t; } chosen.push(put(g.title, t, g.dur, g.days, { cat: g.cat, src: 'sug' })); }

    const out = { items, events, unplaced, clash, soft, sug, study: null };
    if (a.aim.includes('study') && a.subjects.some(x => x.name.trim())) {
      const cfg = cfgOf(a), busy = d => { const wd = St.fromKey(d).getDay(); return items.filter(i => i.days.includes(wd) && !(i.from && d < i.from)).map(i => [i.s, i.e]).concat(St.S.events.concat(events).filter(e => e.date === d && !e.sub).concat(St.externOf(d)).map(e => [n(e.time), n(e.time) + e.dur])); };
      const hm = new Date(); out.study = { cfg, ...schedule(cfg, { busy, w, s, n, done: doneMin, today: St.today(), now: n(St.toTime(hm.getHours() * 60 + hm.getMinutes())) }) }; paged(cfg, out.study.add, St.S.events.filter(e => (St.S.done[e.date] || {})[e.id]));
    }
    return out;
  }
  function cfgOf(a) {
    const T = St.today(), now = St.nowMin(), old = (St.S.study || {}).subjects || [];
    return { mode: a.smode || 'keep', days: a.sdays, from: a.sfrom, to: a.sto, max: Math.max(.5, +a.smax || 3), len: +a.slen || 50, brk: +a.sbrk || 0,
      subjects: a.subjects.filter(x => x.name.trim()).map(x => { const diff = +x.diff || 2, v = need(a, x, T, now); const prev = old.find(o => P.norm(o.name) === P.norm(x.name)); return { id: x.id || (prev && prev.id) || (x.id = St.uid()), name: x.name.trim().slice(0, 60), diff, date: v.date, till: v.till, hpd: +x.hpd > 0 ? +x.hpd : 0, need: v.min, guess: v.guess, book: v.book }; }) };
  }
  // المطلوب لكل مادة: ساعات اليوم × أيام المذاكرة، أو تقدير من صفحات الكتاب والصعوبة
  function need(a, x, T = St.today(), now = St.nowMin()) {
    const ex = exams(a), diff = +x.diff || 2, h = +x.hpd, b = x.book && Bk.parse(x.book.text, x.book.last), has = !!(b && b.pages), date = ex && St.isDate(x.date) ? x.date : '', till = !date && has && +x.book.days > 0 ? St.addDays(T, Math.min(365, Math.round(+x.book.days))) : '', end = date || till;
    let n = a.sdays.length;
    if (end) { n = 0; for (let d = T, k = 0; d < end && k < 400; d = St.addDays(d, 1), k++) if (a.sdays.includes(St.fromKey(d).getDay()) && !(d === T && St.isTime(a.sto) && St.toMin(a.sto) > St.toMin(a.sfrom || '00:00') && now + h * 60 > St.toMin(a.sto))) n++; }
    else if (ex) n *= 2;
    const min = h > 0 && n ? h * 60 * n : +x.hours > 0 ? +x.hours * 60 : has && (end || ex) ? bookNeed(b.pages, diff, end) : EST[ex ? 'exam' : 'week'][diff] * 60;
    return { date, till, days: n, min: Math.max(5, Math.round(min)), guess: !(h > 0 && n) && !(+x.hours > 0), book: has ? { parts: b.parts, pages: b.pages, text: String(x.book.text || '').slice(0, 8000), last: x.book.last || '' } : null };
  }

  /* ---------- جدول المذاكرة ---------- */
  const weekStart = d => St.addDays(d, -St.fromKey(d).getDay());
  function jobsOf(cfg, T, done) {
    const J = [], byWeek = [];
    for (const x of cfg.subjects) {
      const end = x.date || x.till;
      if (end) { if (end > T) J.push({ x, rem: Math.max(0, x.need - done(x.id, '', T)), from: T, end }); }
      else if (cfg.mode !== 'now' && cfg.mode !== 'soon') byWeek.push(x);
      else J.push({ x, rem: Math.max(0, x.need - done(x.id, '', T)), from: T, end: St.addDays(T, 14), open: true });
    }
    for (let k = 0; k < 2 && byWeek.length; k++) {
      const s0 = St.addDays(weekStart(T), k * 7), left = cfg.days.filter(d => St.addDays(s0, d) >= T).length;
      for (const x of byWeek) { const quota = k ? x.need : Math.round(x.need * left / Math.max(1, cfg.days.length) / 5) * 5 + done(x.id, s0, T); J.push({ x, rem: Math.max(0, Math.min(x.need, quota) - done(x.id, s0, St.addDays(s0, 6))), from: k ? s0 : T, end: St.addDays(s0, 7) }); }
    }
    return J.filter(j => j.rem > 0);
  }
  // env: busy(date)→[[بداية،نهاية]]، w/s الصحوة والنوم، n(وقت)، done(مادة، من، إلى)، today، now
  function schedule(cfg, env) {
    const T = env.today, jobs = jobsOf(cfg, T, env.done), add = [], len = cfg.len;
    const asked = jobs.reduce((a, j) => a + j.rem, 0);
    if (!cfg.days.length || !St.isTime(cfg.from) || !St.isTime(cfg.to)) return { add, asked, planned: 0, short: jobs.map(j => ({ id: j.x.id, name: j.x.name, min: j.rem })), noTime: true };
    const x0 = Math.max(env.w, env.n(cfg.from)); let y0 = env.n(cfg.to); if (y0 <= env.n(cfg.from)) y0 = env.s; y0 = Math.min(y0, env.s);
    const last = jobs.reduce((m, j) => j.end > m ? j.end : m, T), slots = [];
    for (let d = T, k = 0; d < last && k < 180; d = St.addDays(d, 1), k++) {
      if (!cfg.days.includes(St.fromKey(d).getDay())) continue;
      const B = env.busy(d).filter(b => b[1] > x0 && b[0] < y0).sort((a, b) => a[0] - b[0]); let t = Math.max(x0, d === T && env.now != null ? env.now + 5 : 0), day = cfg.max * 60;
      t = Math.ceil(t / 5) * 5;
      for (const b of [...B, [y0, y0]]) {
        while (day >= 15) { const l = Math.min(len, day, Math.min(b[0], y0) - t); if (l < Math.min(day < 25 ? 15 : 25, len)) break; slots.push({ d, t, l }); day -= l; t += l + cfg.brk; }
        t = Math.max(t, Math.ceil(b[1] / 5) * 5);
      }
    }
    const full = m => Math.ceil(m / len) * len, ends = [...new Set(jobs.map(j => j.end))].sort();
    let day = {}; const used = new Set(), mins = {}, room = (j, d) => j.x.hpd ? j.x.hpd * 60 - (mins[d + j.x.id] || 0) : 1e9;
    // الجولة الأولى تلتزم بساعات اليوم التي كتبها الشخص لكل مادة، والثانية تعوّض الباقي فقط إن بقي شيء
    for (const strict of [true, false]) slots.forEach((sl, i) => {
      if (used.has(i)) return;
      const can = jobs.filter(j => j.rem > 0 && j.from <= sl.d && j.end > sl.d && (!strict || room(j, sl.d) >= Math.min(15, len))); if (!can.length) return;
      // إن ضاق الوقت قبل أي موعد نقدّم الأقرب، وإلا نوزّع حسب الصعوبة والقرب مع تنويع المواد
      let pick = null;
      for (const e of ends) { if (e <= sl.d) continue; const need = jobs.filter(j => j.end <= e && j.end > sl.d && j.rem > 0).reduce((a, j) => a + full(j.rem), 0), cap = slots.slice(i + 1).reduce((a, z) => z.d < e ? a + z.l : a, 0); const c = can.filter(j => j.end <= e); if (need > cap && c.length) { pick = c.sort((a, b) => a.end < b.end ? -1 : a.end > b.end ? 1 : b.x.diff - a.x.diff || (a.x.id < b.x.id ? -1 : 1))[0]; break; } }
      if (!pick) { const sc = j => j.x.diff * j.rem / Math.max(1, (St.fromKey(j.end) - St.fromKey(sl.d)) / 864e5) * .4 ** (day.d === sl.d ? day[j.x.id] || 0 : 0); pick = can.sort((a, b) => sc(b) - sc(a) || (a.x.id < b.x.id ? -1 : 1))[0]; }
      const m = Math.min(sl.l, pick.rem, strict ? room(pick, sl.d) : 1e9), nx = slots[i + 1], tail = Math.min(pick.rem - m, strict ? room(pick, sl.d) - m : 1e9);
      // بقية قصيرة نضمها لهذه الجلسة بدل جلسة من دقائق
      let m2 = m; if (tail > 0 && tail < 15 && m === sl.l && nx && nx.d === sl.d && nx.t === sl.t + sl.l + cfg.brk && nx.l >= tail && !used.has(i + 1)) { m2 += tail; nx.t += tail; nx.l -= tail; if (nx.l < 15) used.add(i + 1); }
      pick.rem -= m2; used.add(i); mins[sl.d + pick.x.id] = (mins[sl.d + pick.x.id] || 0) + m2; if (day.d !== sl.d) day = { d: sl.d }; day[pick.x.id] = (day[pick.x.id] || 0) + 1;
      add.push({ title: 'مذاكرة ' + pick.x.name, date: sl.d, time: St.toTime(sl.t), dur: Math.max(5, m2), cat: 'work', sub: pick.x.id, flex: true });
    });
    add.sort((a, b) => a.date < b.date ? -1 : a.date > b.date ? 1 : env.n(a.time) - env.n(b.time));
    const short = []; for (const j of jobs) if (j.rem > 0) { const o = short.find(z => z.id === j.x.id); if (o) o.min += j.rem; else short.push({ id: j.x.id, name: j.x.name, min: j.rem }); }
    return { add, asked, planned: add.reduce((a, e) => a + e.dur, 0), short };
  }
  // يوزّع صفحات الكتاب بالترتيب على الجلسات حسب طولها، وآخر خُمس الجلسات قبل الموعد مراجعة
  function paged(cfg, add, kept) {
    for (const x of cfg.subjects) {
      if (!x.book) continue; const S = add.filter(e => e.sub === x.id), read = new Set(kept.filter(e => e.sub === x.id && e.seg).flatMap(e => Bk.pages(e.seg.map(([a, b]) => ({ a, b }))))), left = Bk.pages(x.book.parts).filter(p => !read.has(p));
      const rev = (x.date || x.till) && S.length >= 5 ? Math.floor(S.length * .2) : 0, L = S.slice(0, S.length - rev), total = L.reduce((q, e) => q + e.dur, 0), R = x.date || x.till ? left.length : Math.min(left.length, Math.max(1, Math.round(total / PAGE[x.diff]))); let m = 0;
      S.forEach((e, i) => { const a = Math.round(R * m / (total || 1)); if (i < L.length) m += e.dur; const seg = i < L.length ? Bk.ranges(left.slice(a, Math.round(R * m / (total || 1)))) : []; if (seg.length) { e.seg = seg; e.title = `مذاكرة ${x.name}: ${Bk.label(seg)}`; e.pt = Bk.names(x.book.parts, seg).slice(0, 3).join('، '); } else { e.title = 'مراجعة ' + x.name; e.rev = true; } });
    }
  }
  const readPages = x => { if (!x.book) return 0; const S = St.S, s = new Set(S.events.filter(e => e.sub === x.id && e.seg && (S.done[e.date] || {})[e.id]).flatMap(e => Bk.pages(e.seg.map(([a, b]) => ({ a, b }))))); return Bk.pages(x.book.parts).filter(p => s.has(p)).length; };
  const doneMin = (id, from, to) => St.S.events.reduce((a, e) => e.sub === id && e.date >= from && (!to || e.date <= to) && (St.S.done[e.date] || {})[e.id] ? a + e.dur : a, 0);
  // يعيد توزيع القادم فقط: المنجز والفائت يبقيان في السجل، وما نقله الشخص بيده يبقى مكانه
  function replan(now = new Date()) {
    const S = St.S; if (!S.study) return null;
    const T = St.today(now), m = St.nowMin(now), stay = e => !e.sub || e.lock || e.date < T || (e.date === T && St.dayMin(e.time) <= m) || !!(S.done[e.date] || {})[e.id];
    const lockAhead = S.events.filter(e => e.sub && e.lock && !(S.done[e.date] || {})[e.id] && (e.date > T || (e.date === T && St.dayMin(e.time) > m)));
    const done = (id, a, b) => doneMin(id, a, b) + lockAhead.reduce((x, e) => e.sub === id && (!a || (e.date >= a && e.date <= St.addDays(a, 6))) ? x + e.dur : x, 0);
    const keep = S.events.filter(stay), ids = new Set(S.events.filter(e => !stay(e)).map(e => e.id));
    const busy = d => St.itemsFor(d).filter(i => !ids.has(i.id)).map(i => [i.start, i.end]);
    const r = schedule(S.study, { busy, w: St.toMin(S.wake), s: St.sleepMin(), n: St.dayMin, done, today: T, now: m }); paged(S.study, r.add, S.events.filter(e => (S.done[e.date] || {})[e.id]).concat(lockAhead)); return { keep, ...r };
  }
  const missed = () => { const T = St.today(), m = St.nowMin(), S = St.S; return S.events.filter(e => e.sub && !e.missed && !(S.done[e.date] || {})[e.id] && (e.date < T || (e.date === T && St.dayMin(e.time) + e.dur < m))); };
  const ahead = () => { const T = St.today(), m = St.nowMin(); return St.S.events.filter(e => e.sub && !(St.S.done[e.date] || {})[e.id] && (e.date > T || (e.date === T && St.dayMin(e.time) + e.dur > m))).sort((a, b) => a.date < b.date ? -1 : a.date > b.date ? 1 : St.dayMin(a.time) - St.dayMin(b.time)); };
  function applyReplan(s) {
    const old = new Set(missed().map(e => e.id)), r = replan(); if (!r) return false;
    s.events = r.keep.concat(r.add.map(e => ({ ...e, id: St.uid() }))); for (const e of s.events) if (old.has(e.id)) e.missed = true;
    s.study.short = r.short; s.study.at = St.today(); return true;
  }
  const progress = x => { const wk = weekStart(St.today()), m = x.date || x.till ? doneMin(x.id, '') : (St.S.study.mode === 'now' || St.S.study.mode === 'soon') ? doneMin(x.id, '') : doneMin(x.id, wk, St.addDays(wk, 6)); return { done: m, need: x.need, k: x.need ? Math.min(1, m / x.need) : 0 }; };

  /* ---------- الاعتماد ---------- */
  function commit(a) {
    St.change(s => {
      const T = St.today(), r = build(a), strip = i => ({ id: i.id || St.uid(), title: i.title, time: i.time, dur: i.dur, cat: s.cats.some(c => c.id === i.cat) ? i.cat : s.cats[0].id, days: i.days, flex: i.flex, from: i.from || (i.s < St.nowMin() ? St.addDays(T, 1) : T) }); // ما فات وقته اليوم يبدأ بكرة
      s.wake = a.wake; s.sleep = a.sleep; s.name = (a.name || '').trim(); s.aim = a.aim; s.ans = JSON.parse(JSON.stringify(a.only && s.ans ? { ...s.ans, aim: a.aim, smode: a.smode, subjects: a.subjects, sdays: a.sdays, sfrom: a.sfrom, sto: a.sto, smax: a.smax, slen: a.slen, sbrk: a.sbrk } : { ...a, only: '' })); if (!a.only) s.self = false; s.onboarded = true; s.draft = null; s.show = [...a.show];
      s.routine = r.items.map(strip);
      s.events = s.events.filter(e => !e.sub || e.date < T || (s.done[e.date] || {})[e.id]).concat(r.events.filter(e => !s.events.some(x => x.date === e.date && x.title === e.title && x.time === e.time)).map(e => ({ ...e, id: St.uid(), flex: true })));
      for (const h of a.habits) if (h.t.trim() && !(+h.dur > 0) && !s.habits.some(x => P.norm(x.title) === P.norm(h.t))) s.habits.push({ id: St.uid(), title: h.t.trim(), cat: P.guessCat(h.t) });
      if (r.study) s.study = r.study.cfg; else if (!a.aim.includes('study')) s.study = null;
      if (s.study) applyReplan(s);
    });
  }
  root.Plan = { AIM, CHANGE, WASTE, PART, SMODE, DIFF, SHOW, EST, ALL, exams, nameOf, blankAns, steps, build, schedule, replan, applyReplan, missed, ahead, progress, commit, cfgOf, need, bookNeed, readPages, PAGE };
})(typeof window !== 'undefined' ? window : globalThis);
