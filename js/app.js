/* الواجهة */
(function () {
  'use strict';
  const St = Store, Ad = Advisor, $ = s => document.querySelector(s);
  const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const { fmt, fmtDur, DN, count, hours, cups } = Ad;
  const nItems = n => count(n, 'بنداً واحداً', 'بندين', 'بنود', 'بنداً'), nDays = n => count(n, 'يوم واحد', 'يومان', 'أيام', 'يوماً');
  const SHORT = ['أحد', 'اثنين', 'ثلاثاء', 'أربعاء', 'خميس', 'جمعة', 'سبت'];
  const longDate = k => St.fromKey(k).toLocaleDateString('ar-EG-u-nu-latn', { weekday: 'long', day: 'numeric', month: 'long' });

  const U = { view: 'today', date: null, week: null, modal: null, node: null, note: null, focus: null };
  const I = {
    get: '<path d="M12 3v11M7.500 10l4.500 4.500 4.500-4.500M4 17v2a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2v-2"/>',
    move: '<path d="M12 3v18M3 12h18M9 6l3-3 3 3M9 18l3 3 3-3M6 9l-3 3 3 3M18 9l3 3-3 3"/>', grip: '<path d="M9 5v.01M15 5v.01M9 12v.01M15 12v.01M9 19v.01M15 19v.01" stroke-width="3.500"/>', down: '<path d="M12 5v13M6 13l6 6 6-6"/>',
    home: '<rect x="3" y="3" width="8" height="10" rx="2.5"/><rect x="13" y="3" width="8" height="6" rx="2.5"/><rect x="3" y="15" width="8" height="6" rx="2.5"/><rect x="13" y="11" width="8" height="10" rx="2.5"/>', link: '<path d="M10 14a4 4 0 0 0 6 0l3-3a4 4 0 0 0-6-6l-1 1M14 10a4 4 0 0 0-6 0l-3 3a4 4 0 0 0 6 6l1-1"/>', star: '<path d="M12 4l2.500 5 5.500.8-4 3.900 1 5.500-5-2.700-5 2.700 1-5.500-4-3.900 5.500-.8z"/>',
    today: '<path d="M4 18a8 8 0 0 1 16 0M12 3v3M3.5 9.5l2 1.5M20.5 9.5l-2 1.5M2 21h20"/>', week: '<rect x="3" y="5" width="18" height="16" rx="3"/><path d="M3 10h18M8 3v4M16 3v4"/>',
    routine: '<path d="M4 12a8 8 0 0 1 14-5l2 2M20 12a8 8 0 0 1-14 5l-2-2M20 4v5h-5M4 20v-5h5"/>', coach: '<path d="M4 5h16v11H11l-5 4v-4H4z"/><path d="M9 10h.01M12 10h.01M15 10h.01"/>',
    study: '<path d="M2 9l10-5 10 5-10 5zM6 11.500v5c3 3 9 3 12 0v-5M22 9v6"/>', google: '<rect x="3" y="5" width="18" height="16" rx="3"/><path d="M3 10h18M8 3v4M16 3v4M9 15.500l2 2 4-4"/>',
    goals: '<circle cx="12" cy="12" r="9"/><circle cx="12" cy="12" r="4.5"/><path d="M12 12h.01"/>', map: '<circle cx="12" cy="12" r="3.5"/><circle cx="4.5" cy="5" r="2"/><circle cx="19.5" cy="6" r="2"/><circle cx="18" cy="19.5" r="2"/><path d="M6 6.5l3.4 3M17.8 7.2l-3 2.4M16.8 17.8l-2.4-3"/>',
    notes: '<path d="M6 3h9l4 4v14H6zM9 11h7M9 15h5"/>', me: '<circle cx="12" cy="8" r="4"/><path d="M4 21a8 8 0 0 1 16 0"/>', more: '<path d="M5 12h.01M12 12h.01M19 12h.01"/>',
    plus: '<path d="M12 5v14M5 12h14"/>', minus: '<path d="M5 12h14"/>', check: '<path d="M5 12.5l4.5 4.5L19 7.5"/>', x: '<path d="M6 6l12 12M18 6L6 18"/>', tone: '<path d="M12 3a9 9 0 1 0 0 18c2 0 2-1.500 1.500-2.500-.6-1.300.2-2.500 1.700-2.500H18a3 3 0 0 0 3-3c0-5.500-4-10-9-10z"/><path d="M7.500 12h.01M10 7.500h.01M15 7.500h.01"/>', up: '<path d="M12 19V5M6 11l6-6 6 6"/>', mic: '<rect x="9" y="3" width="6" height="11" rx="3"/><path d="M5 11a7 7 0 0 0 14 0M12 18v3"/>',
    next: '<path d="M15 5l-7 7 7 7"/>', prev: '<path d="M9 5l7 7-7 7"/>', play: '<path d="M17 5L7 12l10 7z" fill="currentColor"/>', shift: '<path d="M12 7v5l3 2"/><circle cx="12" cy="12" r="9"/>', trash: '<path d="M4 7h16M9 7V4h6v3M6 7l1 14h10l1-14"/>',
    drop: '<path d="M12 3s7 7.5 7 12a7 7 0 0 1-14 0c0-4.500 7-12 7-12z"/>', moon: '<path d="M20 14A8.500 8.500 0 0 1 10 4a8.500 8.500 0 1 0 10 10z"/>', body: '<path d="M4 9v6M7 6v12M17 6v12M20 9v6M7 12h10"/>', book: '<path d="M12 6c-2-2-5-2-8-2v14c3 0 6 0 8 2 2-2 5-2 8-2V4c-3 0-6 0-8 2zM12 6v14"/>'
  };
  const ic = n => `<svg class="ic" viewBox="0 0 24 24" aria-hidden="true">${I[n]}</svg>`;

  // أرقام منقّطة 5×7
  const F = { 0: '0E11131519110E', 1: '040C040404040E', 2: '0E11010204081F', 3: '1F02040201110E', 4: '02060A121F0202', 5: '1F101E0101110E', 6: '0608101E11110E', 7: '1F010204080808', 8: '0E11110E11110E', 9: '0E11110F01020C', ':': '00040000000400', '.': '00000000000004', '%': '18190204081303', '-': '0000001F000000' };
  function dots(text, label) {
    let x = 0, out = '';
    for (const ch of String(text)) {
      const g = F[ch]; if (!g) continue; const thin = ch === ':' || ch === '.';
      for (let r = 0; r < 7; r++) { const v = parseInt(g.substr(r * 2, 2), 16); for (let c = 0; c < 5; c++) if (v & (16 >> c)) out += `<circle cx="${x + (thin ? 0 : c) + .5}" cy="${r + .5}" r=".42"/>`; }
      x += thin ? 2 : 6;
    }
    return `<svg class="dots" viewBox="0 0 ${Math.max(1, x - 1)} 7" role="img" aria-label="${esc(label ?? text)}">${out}</svg>`;
  }

  /* ---------- أدوات ---------- */
  let toastT;
  function toast(msg, canUndo) {
    $('#toast').innerHTML = `<span>${esc(msg)}</span>${canUndo ? '<button data-act="undo">تراجع</button>' : ''}`;
    $('#toast').classList.add('on'); clearTimeout(toastT); toastT = setTimeout(() => $('#toast').classList.remove('on'), canUndo ? 7000 : 4000);
  }
  St.onError = m => toast(m);
  function run(ops, msg) { const had = new Set(St.S.events.concat(St.S.routine).map(e => e.id)), n = St.applyOps(ops), mv = new Set(ops.map(o => o && o.op === 'move_item' && o.id)); render(); if (n && U.view === 'week') document.querySelectorAll('.ev').forEach(e => { if (!e.dataset.id.startsWith('g:') && (!had.has(e.dataset.id) || mv.has(e.dataset.id))) e.classList.add('glow'); }); if (n && msg) toast(msg, true); if (!n) toast('لم يتغيّر شيء. تأكد من الاسم والوقت.'); return n; }
  const edit = (fn, msg) => { St.change(fn); render(); if (msg) toast(msg, true); };
  const cv = id => `--c:${id === 'google' ? 'var(--google)' : St.catOf(id).color}`; // مواعيد Google بلون خاص بها
  const check = (act, id, on, title, extra = '') => `<button class="tick ${on ? 'on' : ''}" data-act="${act}" data-id="${esc(id)}" ${extra} aria-pressed="${on}" aria-label="${on ? 'ألغِ إنجاز' : 'أنجزت'} ${esc(title)}">${ic('check')}</button>`;
  const curDate = () => U.date || St.today();

  /* ---------- القوائم ---------- */
  // في ديسمبر نفتح على السنة القادمة، لأنه وقت التخطيط لها
  const planYear = () => { const d = new Date(); return d.getFullYear() + (d.getMonth() === 11 ? 1 : 0); };
  const shown = k => St.S.show.includes(k);
  const nav = () => [['home', 'الرئيسية'], ['today', 'اليوم'], ['week', 'الأسبوع'], ['coach', 'المساعد'], St.S.study && ['study', 'دراستي'], shown('year') && ['goals', String(planYear())], shown('notes') && ['notes', 'الملاحظات'], ['routine', 'روتيني'], shown('map') && ['map', 'الخريطة'], ['me', 'أنا']].filter(Boolean);
  const TITLES = { home: 'الرئيسية', today: 'اليوم', week: 'الأسبوع', coach: 'المساعد', study: 'دراستي', goals: String(planYear()), notes: 'الملاحظات', routine: 'روتيني', map: 'الخريطة', me: 'أنا' };
  function renderNav() {
    const NAV = nav();
    const b = ([id, t], cls = '') => `<button class="nv ${cls}" data-act="go" data-id="${id}" ${U.view === id ? 'aria-current="page"' : ''}>${ic(id)}<span>${t}</span></button>`;
    $('#nav').innerHTML = `<div class="brand"><svg viewBox="0 0 32 32" aria-hidden="true"><path d="M5 23a11 11 0 0 1 22 0"/><circle cx="16" cy="12" r="3.500"/></svg><b dir="ltr">PERSONAL OS</b></div>`
      + NAV.map((n, i) => b(n, i > 3 ? 'extra' : '')).join('') + `<button class="nv more" data-act="more" ${NAV.slice(4).some(n => n[0] === U.view) ? 'aria-current="page"' : ''}>${ic('more')}<span>المزيد</span></button>`;
  }

  /* ---------- قوس اليوم ---------- */
  function arc(date) {
    const items = St.itemsFor(date), isToday = date === St.today();
    const a = Math.min(St.toMin(St.S.wake), ...items.map(i => i.start)), z = Math.max(St.sleepMin(), ...items.map(i => i.end));
    const pt = (m, k = 1) => { const t = (Math.min(z, Math.max(a, m)) - a) / (z - a) * Math.PI; return [500 + 452 * k * Math.cos(t), 372 - 318 * k * Math.sin(t)]; };
    const path = (s, e) => { const n = Math.max(2, Math.ceil((e - s) / 6)); let d = ''; for (let i = 0; i <= n; i++) { const p = pt(s + (e - s) * i / n); d += (i ? 'L' : 'M') + p[0].toFixed(1) + ' ' + p[1].toFixed(1); } return d; };
    const now = St.nowMin(); let g = `<path class="track" d="${path(a, z)}"/>`;
    for (const i of items) {
      const cur = isToday && i.start <= now && i.end > now;
      g += `<path class="seg ${i.done ? 'done' : ''} ${cur ? 'cur' : ''}" style="${cv(i.cat)}" d="${path(i.start + 1, Math.max(i.start + 6, i.end - 1))}" data-act="editItem" data-id="${i.id}"><title>${esc(i.title)}، ${fmt(i.time)}</title></path>`;
    }
    for (let h = Math.ceil(a / 180) * 180; h <= z; h += 180) if (h - a > 45 && z - h > 45) { const p = pt(h, .84); g += `<text x="${p[0].toFixed(0)}" y="${p[1].toFixed(0)}">${(h / 60 % 12) || 12}${h / 60 % 24 < 12 ? 'ص' : 'م'}</text>`; }
    if (isToday && now >= a && now <= z) { const p = pt(now); g += `<g class="sun" transform="translate(${p[0].toFixed(1)} ${p[1].toFixed(1)})"><circle r="30" class="halo"/><circle r="13"/></g>`; }
    return `<svg class="arc" viewBox="0 0 1000 400" role="img" aria-label="قوس اليوم: ${items.length ? nItems(items.length) : 'فارغ'} من ${fmt(St.S.wake)} إلى ${fmt(St.S.sleep)}">${g}</svg>`;
  }
  function hero(date) {
    const isToday = date === St.today(), now = St.nowMin(), items = St.itemsFor(date), n = isToday ? Ad.nextItem() : items.find(i => !i.done);
    let mid;
    if (!items.length) mid = `<p class="lead">يومك مفتوح</p><p>اكتب أول شيء عندك في «قل لي يومك».</p>`;
    else if (!n) mid = `<p class="lead">${isToday && items.some(i => !i.done) ? 'انتهى وقت خطة اليوم' : 'أنجزت كل شيء'}</p><p>${isToday ? 'ارتح، بكرة يوم جديد.' : ''}</p>`;
    else {
      const on = isToday && n.start <= now;
      const c = new Date(), clock = isToday ? `${c.getHours() % 12 || 12}:${St.pad(c.getMinutes())}` : `${St.toMin(n.time) / 60 % 12 | 0 || 12}:${n.time.slice(3)}`;
      mid = `<div class="clock">${dots(clock, 'الساعة ' + clock)}</div><p class="when">${!isToday ? 'يبدأ اليوم بـ' : on ? `الآن، باقي ${fmtDur(n.end - now)}` : `بعد ${fmtDur(n.start - now)}`}</p><p class="lead" style="${cv(n.cat)}"><i></i>${esc(n.title)}</p>`
        + (isToday ? `<button class="btn main" data-act="focus" data-id="${n.id}">${ic('play')}${on ? 'ابدأ الآن' : 'ابدأ قبل الموعد'}</button>` : '');
    }
    return `<section class="hero" aria-label="يومك في قوس">${arc(date)}<div class="mid">${mid}</div></section>`;
  }

  /* ---------- اليوم ---------- */
  const pct = r => r.score === null ? '-' : r.score + '%', pctText = r => r.score === null ? 'لا خطة نقيسها بعد' : `اكتمل ${r.score}% من يومك`;
  function ringSvg(r) {
    const R = [['خطة اليوم', r.plan, 'var(--accent)', 46], ['الماء', r.water, '#58b7ff', 35], ['العادات', r.habits, '#54dfbd', 24]].filter(x => x[1][1] || x[1][0]); if (!R.length) return '<p>أضف بنداً أو عادة ليظهر اكتمالك هنا.</p>';
    return `<div class="rings"><svg viewBox="0 0 110 110" role="img" aria-label="${pctText(r)}">${R.map(([, v, c, rad]) => { const L = 2 * Math.PI * rad, p = v[1] ? Math.min(1, v[0] / v[1]) : 0; return `<circle cx="55" cy="55" r="${rad}" class="rt"/><circle cx="55" cy="55" r="${rad}" style="stroke:${c};stroke-dasharray:${(L * p).toFixed(1)} ${L.toFixed(1)};${p ? '' : 'opacity:0'}" transform="rotate(-90 55 55)"/>`; }).join('')}</svg><ul>${R.map(([t, v, c]) => `<li><i style="background:${c}"></i><span>${t}</span><b>${v[0]} من ${v[1]}</b></li>`).join('')}</ul></div>`;
  }
  function planList(date) {
    const items = St.itemsFor(date);
    if (!items.length) return `<div class="empty"><p>لا شيء في هذا اليوم.</p><button class="btn" data-act="add">${ic('plus')}أضف بنداً</button></div>`;
    return byPart(items, date);
  }
  function byPart(items, date) {
    const part = i => i.start < 720 ? 'الصباح' : i.start < 1020 ? 'الظهيرة' : 'المساء'; let last = '', h = '';
    for (const i of items) {
      if (part(i) !== last) { last = part(i); h += `<h3>${last}</h3>`; }
      h += itemRow(i, date);
    }
    return h;
  }
  function itemRow(i, date) {
      const T = St.today(), now = St.nowMin(), isLate = date === T && !i.done && i.flex !== false && i.end < now, cur = date === T && i.start <= now && i.end > now;
      return `<div class="item ${i.done ? 'done' : ''} ${cur ? 'cur' : ''}" style="${cv(i.cat)}"><time>${fmt(i.time)}</time><button class="body" data-act="editItem" data-id="${i.id}"><b>${esc(i.title)}</b><small>${fmtDur(i.dur)}${i.kind === 'routine' ? '، من الروتين' : i.kind === 'google' ? '، من Google' : ''}${i.flex === false ? '، ثابت' : ''}${isLate ? '، فات وقته' : ''}</small></button>${check('doneItem', i.id, i.done, i.title)}</div>`;
  }
  function nudge(date) {
    if (date !== St.today() || St.S.self) return '';
    const ms = St.S.study ? Plan.missed().length : 0; if (ms) return `<div class="nudge"><p><b>فاتك ${count(ms, 'جلسة مذاكرة', 'جلستا مذاكرة', 'جلسات مذاكرة', 'جلسة مذاكرة')}.</b> أوزّع الباقي على وقتك الفاضي؟</p><button class="btn sm main" data-act="replan">وزّعها</button><button class="btn sm" data-act="dropMissed">اتركها</button></div>`;
    const l = Ad.late()[0]; if (!l) return '';
    const t = St.freeSlot(date, l.dur, St.nowMin() + 5, l.id);
    return `<div class="nudge"><p><b>فاتك «${esc(l.title)}».</b> ${t ? `أنقله إلى ${fmt(t)}؟` : 'ما بقي له مكان اليوم.'}</p>${t ? `<button class="btn sm main" data-act="moveTo" data-id="${l.id}" data-t="${t}">انقله</button>` : ''}<button class="btn sm" data-act="skip" data-id="${l.id}">تخطَّه</button></div>`;
  }
  function weekStrip(date) {
    const s = St.addDays(date, -St.fromKey(date).getDay()), T = St.today(); let h = '';
    for (let i = 0; i < 7; i++) { const k = St.addDays(s, i), its = St.itemsFor(k); h += `<button data-act="day" data-id="${k}" class="${k === T ? 'now' : ''}" ${k === date ? 'aria-current="date"' : ''} aria-label="${longDate(k)}"><small>${SHORT[i]}</small><b>${+k.slice(8)}</b><span>${its.slice(0, 5).map(x => `<i style="${cv(x.cat)}" class="${x.done ? 'on' : ''}"></i>`).join('')}</span></button>`; }
    return `<div class="strip">${h}</div>`;
  }
  const MOOD = [['عاصف', '<path d="M12 26h20a7 7 0 0 0 0-14 10 10 0 0 0-19 2 6 6 0 0 0-1 12z"/><path class="b" d="M23 27l-5 8h5l-3 7"/>'], ['ممطر', '<path d="M12 26h20a7 7 0 0 0 0-14 10 10 0 0 0-19 2 6 6 0 0 0-1 12z"/><path class="w" d="M15 31l-2 5M23 31l-2 5M31 31l-2 5"/>'], ['غائم', '<path d="M12 32h20a7 7 0 0 0 0-14 10 10 0 0 0-19 2 6 6 0 0 0-1 12z"/>'], ['صحو', '<circle class="s" cx="29" cy="15" r="7"/><path d="M12 34h18a6 6 0 0 0 0-12 9 9 0 0 0-17 2 5 5 0 0 0-1 10z"/>'], ['مشمس', '<circle class="s" cx="22" cy="22" r="9"/><path class="r" d="M22 5v4M22 35v4M5 22h4M35 22h4M10 10l3 3M31 31l3 3M34 10l-3 3M13 31l-3 3"/>']];

  function cards(date) {
    const S = St.S, l = St.logOf(date), w = l.water || 0, W = S.targets.water, sl = l.sleep;
    const items = St.itemsFor(date), mv = items.find(i => i.cat === 'body' && !i.done) || items.find(i => i.cat === 'body');
    const wk = St.addDays(date, -St.fromKey(date).getDay()), lvl = Math.min(1, w / W);
    const ticks = Array.from({ length: 49 }, (_, i) => { const t = i / 48 * Math.PI, on = sl && i / 48 <= sl / 12, r = i % 4 ? 84 : 80; return `<path class="${on ? 'on' : ''}" d="M${(100 + r * Math.cos(t)).toFixed(1)} ${(98 - r * Math.sin(t)).toFixed(1)}L${(100 + 94 * Math.cos(t)).toFixed(1)} ${(98 - 94 * Math.sin(t)).toFixed(1)}"/>`; }).join('');
    const todos = S.todos.filter(t => !t.done || t.at === date);
    const C = {
      water: `<section class="card water" style="${cv('food')}"><header>${ic('drop')}<h2>الماء</h2></header><div class="glass-row"><canvas class="c3" data-d3="glass" data-v="${lvl.toFixed(3)}" aria-hidden="true"></canvas><svg class="c2" viewBox="0 0 90 120" aria-hidden="true"><defs><clipPath id="gl"><path d="M8 6h74l-8 104q-1 6-7 6H23q-6 0-7-6z"/></clipPath></defs><g clip-path="url(#gl)"><rect class="lv" x="0" y="0" width="90" height="120" style="transform:translateY(${(116 - 104 * lvl).toFixed(0)}px)"/></g><path class="gl" d="M8 6h74l-8 104q-1 6-7 6H23q-6 0-7-6z"/></svg><div><div class="big">${dots(w)}</div><p>من ${cups(W)}${w >= W ? '، اكتمل' : ''}</p><div class="pips">${Array.from({ length: W }, (_, i) => `<i class="${i < w ? 'on' : ''}"></i>`).join('')}</div></div></div><div class="row"><button class="btn round" data-act="water" data-n="-1" aria-label="أنقص كوباً" ${w ? '' : 'disabled'}>${ic('minus')}</button><button class="btn main" data-act="water" data-n="1">${ic('plus')}كوب</button><button class="btn" data-act="water" data-n="2">${ic('plus')}قارورة نصف لتر</button></div></section>`,
      sleep: `<section class="card sleep" style="${cv('sleep')}"><header>${ic('moon')}<h2>النوم</h2><small>الهدف ${hours(S.targets.sleep)}</small></header><canvas class="c3 moon3" data-d3="moon" data-v="${sl ? Math.min(1, sl / S.targets.sleep).toFixed(3) : 0}" aria-hidden="true"></canvas><div class="gauge"><svg viewBox="0 0 200 104" aria-hidden="true">${ticks}</svg><div class="big">${sl == null ? dots('-', 'لم يُسجَّل') : dots(`${Math.floor(sl)}:${St.pad(sl % 1 * 60)}`, hours(sl))}</div></div><p class="c">${sl == null ? 'كم ساعة نمت الليلة الماضية؟' : sl < S.targets.sleep - 2 ? 'قليل، ارفق بنفسك اليوم' : sl < S.targets.sleep - .5 ? 'قريب من هدفك' : 'نوم ممتاز'}</p><div class="row c"><button class="btn round" data-act="sleep" data-n="-0.25" aria-label="أنقص ربع ساعة">${ic('minus')}</button><button class="btn round main" data-act="sleep" data-n="0.25" aria-label="زد ربع ساعة">${ic('plus')}</button></div><div class="chips hrs5">${[5, 6, 7, 8, 9].map(n => `<button data-act="sleepSet" data-n="${n}" aria-pressed="${sl === n}" aria-label="${hours(n)}">${n}</button>`).join('')}</div><button class="link" data-act="sleepAt">احسبها من وقت نومي وصحوتي</button><p class="nh"><span>آخر 7 ليالٍ</span><b>${nightAvg(date)}</b></p><div class="nights" style="--goal:${(1 - Math.min(1, S.targets.sleep / 12)).toFixed(3)}" role="img" aria-label="نوم آخر 7 ليالٍ، ${nightAvg(date)}">${Array.from({ length: 7 }, (_, i) => { const k = St.addDays(date, i - 6), v = St.logOf(k).sleep || 0; return `<span title="${longDate(k)}: ${v ? hours(v) : 'لم يُسجَّل'}"><i style="height:${Math.min(100, v / 12 * 100)}%"></i><small>${SHORT[St.fromKey(k).getDay()].slice(0, 2)}</small><small class="v">${v ? Math.round(v * 10) / 10 : '-'}</small></span>`; }).join('')}</div></section>`,
      move: `<section class="card move" style="${cv('body')}"><header>${ic('body')}<h2>الحركة</h2><small>الهدف ${fmtDur(S.targets.move)}</small></header>${moveRing(date)}${!mv ? `<button class="link" data-act="ask" data-q="تمرين 10 دقائق بلا أدوات">اقترح لي تمريناً قصيراً</button>` : `<p class="lead">${esc(mv.title)}</p><p>${fmt(mv.time)}، ${fmtDur(mv.dur)}</p>${mv.done ? `<p class="okay">${ic('check')}تم اليوم</p>` : `<div class="slide"><span>اسحب لإتمامها</span><input type="range" min="0" max="100" value="0" data-in="slide" data-id="${mv.id}" aria-label="اسحب إلى النهاية لإتمام ${esc(mv.title)}"></div>`}<button class="link" data-act="ask" data-q="شيء خفيف اليوم">أريد شيئاً أخف</button>`}</section>`,
      habits: `<section class="card habits wide"><header>${ic('routine')}<h2>العادات</h2><small>آخر 7 أيام</small></header>${S.habits.map(h => { const on = !!(l.habits || {})[h.id], n = St.streak(h.id, date); return `<div class="habit" style="${cv(h.cat)}">${check('habit', h.id, on, h.title)}<button class="body" data-act="editHabit" data-id="${h.id}"><b>${esc(h.title)}</b>${n > 1 ? `<small>${nDays(n)} على التوالي</small>` : ''}</button><span class="week7" aria-hidden="true">${Array.from({ length: 7 }, (_, i) => `<i class="${(St.logOf(St.addDays(date, i - 6)).habits || {})[h.id] ? 'on' : ''}"></i>`).join('')}</span></div>`; }).join('') || '<p>أضف عادة صغيرة تكررها كل يوم.</p>'}<form class="inline" data-sub="habit"><textarea rows="1" class="g" name="t" placeholder="عادة جديدة، مثل: قراءة قبل النوم" aria-label="عادة جديدة" maxlength="80" required></textarea><button class="btn">${ic('plus')}أضف</button></form></section>`,
      todos: `<section class="card todos"><header>${ic('check')}<h2>مهام بلا وقت</h2></header>${todos.map(t => `<div class="habit" style="${cv(t.cat)}">${check('todo', t.id, t.done, t.title)}<span class="body ${t.done ? 'cut' : ''}"><b>${esc(t.title)}</b></span>${t.done ? '' : `<button class="btn round sm" data-act="todoPlan" data-id="${t.id}" aria-label="حدد وقتاً لـ ${esc(t.title)}" title="حدد لها وقتاً">${ic('week')}</button>`}<button class="btn round sm" data-act="delTodo" data-id="${t.id}" aria-label="احذف ${esc(t.title)}">${ic('x')}</button></div>`).join('') || '<p>كل مهامك لها وقت.</p>'}<form class="inline" data-sub="todo"><textarea rows="1" class="g" name="t" placeholder="مهمة جديدة" aria-label="مهمة جديدة" maxlength="120" required></textarea><button class="btn">${ic('plus')}أضف</button></form></section>`,
      mood: `<section class="card mood"><header>${ic('today')}<h2>طقس مزاجك</h2></header><div class="moods">${MOOD.map(([t, p], i) => `<button data-act="mood" data-n="${i + 1}" aria-pressed="${l.mood === i + 1}"><svg viewBox="0 0 44 44" aria-hidden="true">${p}</svg><small>${t}</small></button>`).join('')}</div><div class="energy"><span>طاقتك</span>${[1, 2, 3, 4, 5].map(n => `<button data-act="energy" data-n="${n}" class="${n <= (l.energy || 0) ? 'on' : ''}" aria-pressed="${l.energy === n}" aria-label="الطاقة ${n} من 5"></button>`).join('')}</div>${l.mood && l.mood < 3 && date === St.today() ? `<button class="link" data-act="ask" data-q="أنا تعبان، خفف يومي">خفف بقية يومي</button>` : ''}</section>`,
      read: `<section class="card read" style="${cv('fun')}"><header>${ic('book')}<h2>القراءة</h2></header><textarea rows="1" class="g plain" data-in="reading" maxlength="80" aria-label="اسم الكتاب الذي تقرأه" placeholder="اسم الكتاب الذي تقرأه">${esc(S.reading)}</textarea><div class="big">${dots(l.pages || 0)}</div><div class="prog"><i style="--k:${Math.min(1, (l.pages || 0) / S.targets.pages)}"></i></div><p>${(l.pages || 0) >= S.targets.pages ? 'وصلت هدف اليوم' : `باقي ${S.targets.pages - (l.pages || 0)} من ${S.targets.pages} صفحة`}، وهذا الأسبوع ${Array.from({ length: 7 }, (_, i) => St.logOf(St.addDays(wk, i)).pages || 0).reduce((a, b) => a + b, 0)}</p><div class="row"><button class="btn round" data-act="pages" data-n="-1" aria-label="أنقص صفحة" ${l.pages ? '' : 'disabled'}>${ic('minus')}</button><button class="btn main" data-act="pages" data-n="1">${ic('plus')}صفحة</button><button class="btn" data-act="pages" data-n="5">${ic('plus')}5</button></div></section>`,
      line: `<section class="card line"><header>${ic('notes')}<h2>سطر عن اليوم</h2></header><textarea data-in="line" rows="3" maxlength="400" aria-label="سطر عن اليوم" placeholder="ما الشيء الذي تريد أن تتذكره؟">${esc(l.line)}</textarea>${Object.keys(S.log).filter(k => k < date && S.log[k].line).sort().slice(-2).reverse().map(k => `<p class="old"><small>${Ad.dateName(k)}</small>${esc(S.log[k].line)}</p>`).join('')}</section>`
    };
    for (const k of ['water', 'sleep', 'move', 'habits', 'todos', 'mood', 'read']) if (!shown(k)) C[k] = '';
    return C;
  }
  const nightAvg = d => { const v = Array.from({ length: 7 }, (_, i) => St.logOf(St.addDays(d, i - 6)).sleep).filter(Boolean); return v.length ? 'المتوسط ' + hours(Math.round(v.reduce((a, b) => a + b, 0) / v.length * 10) / 10) : 'لا سجل بعد'; };
  // دقائق الحركة: ما سجّله الشخص، ومعه بنود الحركة المنجزة في خطته
  function moveRing(d) {
    const own = St.logOf(d).move || 0, plan = St.itemsFor(d).filter(i => i.cat === 'body' && i.done).reduce((a, i) => a + i.dur, 0), m = own + plan, goal = St.S.targets.move, L = 2 * Math.PI * 44;
    return `<div class="mvrow"><svg class="pct" viewBox="0 0 100 100" role="img" aria-label="تحركت ${fmtDur(m)} من ${fmtDur(goal)}"><circle cx="50" cy="50" r="44"/><circle class="v" cx="50" cy="50" r="44" style="stroke-dasharray:${(L * Math.min(1, m / goal)).toFixed(1)} ${L.toFixed(1)};${m ? '' : 'opacity:0'}" transform="rotate(-90 50 50)"/><text x="50" y="46">${m}</text><text class="s" x="50" y="68">دقيقة</text></svg><div><button class="btn main" data-act="mv" data-n="10">${ic('plus')}10 دقائق</button><button class="btn" data-act="mv" data-n="5">${ic('plus')}5</button><button class="btn" data-act="mv" data-n="-5" aria-label="أنقص 5 دقائق" ${own ? '' : 'disabled'}>${ic('minus')}5</button></div></div>${plan ? `<p class="mut">منها ${fmtDur(plan)} من خطتك.</p>` : ''}`;
  }
  // أيام بلا عادة سيئة: العدّ يبدأ من اليوم، والتعثر يحفظ أفضل رقم
  const quitDays = q => Math.max(0, Math.round((St.fromKey(St.today()) - St.fromKey(q.start)) / 864e5));
  const quitCard = () => `<section class="card quits"><header>${ic('shift')}<h2>أيام بلا</h2><small>عادة تتركها</small></header>${St.S.quits.map(q => { const n = quitDays(q), next = [1, 3, 7, 14, 30, 60, 90, 180, 365].find(x => x > n) || (Math.floor(n / 365) + 1) * 365, best = Math.max(n, q.best || 0); return `<div class="quit"><div class="big">${dots(n)}<small>${n > 2 && n < 11 ? 'أيام' : 'يوم'}</small></div><div><b>${esc(q.title)}</b><div class="prog"><i style="--k:${n / next}"></i></div><small>${next - n === 1 ? 'باقي يوم' : next - n === 2 ? 'باقي يومان' : 'باقي ' + nDays(next - n)} على ${nDays(next)}${best ? '، أفضل رقم ' + best : ''}</small></div><button class="btn sm" data-act="slip" data-id="${q.id}">تعثّرت</button><button class="btn round sm" data-act="delQuit" data-id="${q.id}" aria-label="احذف ${esc(q.title)}">${ic('x')}</button></div>`; }).join('')}<form class="inline" data-sub="quit"><textarea rows="1" class="g" name="t" placeholder="مثل: بلا جوال في السرير" aria-label="عادة تريد تركها" maxlength="60" required></textarea><button class="btn">${ic('plus')}ابدأ</button></form></section>`;
  const tellCard = () => `<section class="card tell"><h2>قل لي يومك</h2><p>بكلامك العادي. كل سطر شيء.</p><form data-sub="tell"><textarea name="t" rows="3" aria-label="اكتب ما عندك" placeholder="أسنان الثلاثاء 4 العصر&#10;مشي كل يوم 6 المغرب" required></textarea><div class="row">${mic()}<button class="btn main">${ic('up')}رتّبها</button></div></form><div class="chips">${['شربت كوبين ماء', 'وش التالي؟', 'رتّب يومي', 'أنا تعبان، خفف يومي'].map(q => `<button data-act="quick" data-q="${q}">${q}</button>`).join('')}</div></section>`;
  const greet = () => { const h = new Date().getHours(); return h >= 4 && h < 12 ? 'صباح الخير' : h >= 12 && h < 17 ? 'نهارك سعيد' : 'مساء الخير'; };
  const topOf = l => Array.from({ length: 3 }, (_, i) => ({ t: '', done: false, ...((l.top || [])[i] || {}) }));
  const yearOf = y => ({ word: '', months: [], ...(St.S.years[y] || {}) });
  const dayOfYear = k => Math.round((St.fromKey(k) - new Date(+k.slice(0, 4), 0, 1)) / 864e5) + 1;
  const daysIn = y => new Date(y, 1, 29).getMonth() === 1 ? 366 : 365;
  const adOf = k => St.S.allday.filter(e => e.date === k).concat(GCal.allday(k));
  const allday = (k, flat) => adOf(k).map(e => e.id && !flat ? `<button class="allday" style="${cv(e.cat)}" data-act="editAd" data-id="${e.id}">${esc(e.title)}</button>` : `<span class="allday">${esc(e.title)}</span>`).join('');
  const MP = Maps({ St, U, esc, ic, count, cv }), vMap = () => MP.view();
  // موضع الشمس في المشهد: من الصحوة إلى النوم
  const sunAt = () => { const w = St.toMin(St.S.wake); return Math.min(.97, Math.max(.03, (St.nowMin() - w) / Math.max(60, St.sleepMin() - w))).toFixed(3); };
  const studyCard = () => { const S = St.S; if (!S.study) return ''; const T = St.today(), x = Plan.ahead(), now = x.filter(e => e.date === T), ex = S.study.subjects.filter(q => q.date > T).sort((a, b) => a.date < b.date ? -1 : 1)[0]; return `<section class="card"><header>${ic('study')}<h2>المذاكرة</h2><button class="btn sm" data-act="go" data-id="study">الجدول</button></header>${ex ? `<p>أقرب اختبار: <b class="ink">${esc(ex.name)}</b>، ${Ad.dateName(ex.date)}</p>` : ''}${(now.length ? now : x.slice(0, 1)).map(e => `<div class="habit" style="${cv(e.cat)}"><span class="body"><b>${esc(e.title)}</b><small>${Ad.dateName(e.date)}، ${fmt(e.time)}، ${fmtDur(e.dur)}</small></span>${e.date === T ? `<button class="btn sm main" data-act="focus" data-id="${e.id}">ابدأ</button>` : ''}</div>`).join('') || '<p>لا جلسات قادمة.</p>'}</section>`; };
  function vHome() {
    const S = St.S, T = St.today(), l = St.logOf(T), C = cards(T), r = St.rings(T), n = Ad.nextItem(), now = St.nowMin(), y = +T.slice(0, 4), dn = dayOfYear(T), dt = daysIn(y), py = planYear(), top = topOf(l), c = new Date();
    const items = St.itemsFor(T), doneN = items.filter(i => i.done).length, left = items.filter(i => !i.done && i.end > now).slice(0, 8), goal = S.goals.find(g => g.steps.some(x => !x.done)), step = goal && goal.steps.find(x => !x.done), L = 2 * Math.PI * 44, on = n && n.start <= now;
    const tm = St.addDays(T, 1), tmN = St.itemsFor(tm).filter(i => i.kind !== 'routine').length;
    const word = yearOf(py).word;
    const K = {
      hero: `<section class="card dhero"><canvas class="c3 sky" data-d3="hero" data-v="${(r.score || 0) / 100}" data-v2="${sunAt()}" aria-hidden="true"></canvas><div class="dtop"><div><p>${longDate(T)}</p><h1>${greet()}${S.name ? ' يا ' + esc(S.name) : ''}</h1></div><svg class="pct" viewBox="0 0 100 100" role="img" aria-label="${pctText(r)}"><circle cx="50" cy="50" r="44"/><circle class="v" cx="50" cy="50" r="44" style="stroke-dasharray:${(L * r.score / 100).toFixed(1)} ${L.toFixed(1)};${r.score ? '' : 'opacity:0'}" transform="rotate(-90 50 50)"/><text x="50" y="50">${pct(r)}</text></svg></div>
      <div class="dclock">${dots(`${c.getHours() % 12 || 12}:${St.pad(c.getMinutes())}`)}<p>${n ? `${on ? 'الآن' : 'التالي ' + fmt(n.time)}: <b>${esc(n.title)}</b>` : 'ما بقي شيء في خطة اليوم.'}</p></div>
      <div class="row">${n ? `<button class="btn main" data-act="focus" data-id="${esc(n.id)}">${ic('play')}ابدأ</button>` : ''}<button class="btn" data-act="go" data-id="coach">${ic('coach')}المساعد</button><button class="btn round" data-act="palette" aria-label="ألوان الموقع" title="ألوان الموقع">${ic('tone')}</button><button class="btn" data-act="arr">${ic('move')}حرّك الخانات</button></div>
      <div class="ybar"><span>اليوم ${dn} من ${dt}</span><span>${Math.floor(dn / dt * 100)}% من ${y}</span><i><b style="width:${dn / dt * 100}%"></b></i></div></section>`,
      plan: `<section class="card dplan"><header>${ic('week')}<h2>خطة اليوم</h2>${items.length ? `<small>${doneN} من ${items.length}</small>` : ''}<button class="btn sm" data-act="go" data-id="today">افتح اليوم</button></header>${allday(T)}${nudge(T)}${byPart(left, T) || `<div class="empty"><p>${items.length ? 'خلصت خطة اليوم.' : 'لا شيء في هذا اليوم.'}</p><button class="btn" data-act="add">${ic('plus')}أضف بنداً</button></div>`}<form class="inline" data-sub="tell" data-id="plan"><textarea rows="1" class="g" name="t" placeholder="أضف لليوم، مثل: قهوة مع سالم 5 العصر" aria-label="أضف لليوم" maxlength="160" required></textarea><button class="btn">${ic('plus')}أضف</button></form><p class="mut">${tmN ? `بكرة عندك ${count(tmN, 'موعد واحد', 'موعدان', 'مواعيد', 'موعداً')} غير الروتين.` : 'لا مواعيد خاصة بكرة.'}</p></section>`,
      study: studyCard(), map: shown('map') ? MP.homeCard() : '', habits: C.habits,
      ch: shown('ch') ? `<section class="card streaks"><canvas class="c3 peak" data-d3="peak" data-v="${chAll()}" aria-hidden="true"></canvas><header>${ic('check')}<h2>التحديات</h2><button class="btn sm" data-act="go" data-id="goals">الكل</button></header>${chList() || `<p>ابدأ تحدياً قصيراً. يوم فائت لا يصفّر العدّ.</p><div class="chips">${chChips(3)}</div>`}</section>` : '', quit: shown('ch') ? quitCard() : '', line: C.line, tell: tellCard(), water: C.water,
      done: `<section class="card"><header>${ic('goals')}<h2>يومك حتى الآن</h2></header>${ringSvg(r)}</section>`, mood: C.mood,
      year: shown('year') ? `<section class="card word"><header>${ic('goals')}<h2>سنتي ${py}</h2></header>${word ? `<p class="bigword">${esc(word)}</p>` : ''}${step ? `<p>خطوتك التالية في «${esc(goal.title)}»</p><div class="habit" style="${cv(goal.cat)}">${check('step', step.id, false, step.title, `data-g="${goal.id}"`)}<span class="body"><b>${esc(step.title)}</b></span></div>` : `<p>${word ? 'أضف هدفاً وقسّمه خطوات صغيرة.' : 'اختر كلمة لسنتك وأول هدف.'}</p>`}<button class="btn" data-act="go" data-id="goals">افتح خطة ${py}</button></section>` : '',
      top: `<section class="card top3"><header>${ic('star')}<h2>أهم 3 اليوم</h2></header>${top.map((t, i) => `<div class="habit">${check('topDone', i, t.done, t.t || 'الأهم ' + (i + 1), t.t ? '' : 'disabled')}<textarea rows="1" class="g ${t.done ? 'cut' : ''}" data-in="top" data-id="${i}" maxlength="200" aria-label="الأهم ${i + 1}" placeholder="${['أهم شيء', 'ثم هذا', 'وهذا إن بقي وقت'][i]}">${esc(t.t)}</textarea></div>`).join('')}</section>`, sleep: C.sleep, move: C.move, read: C.read, todos: C.todos,
      notes: shown('notes') ? `<section class="card dnotes"><header>${ic('notes')}<h2>الملاحظات</h2><button class="btn round sm" data-act="newNote" aria-label="ملاحظة جديدة">${ic('plus')}</button></header>${S.notes.slice(0, 3).map(x => `<button class="nrow" data-act="openNote" data-id="${x.id}"><b>${esc(x.title || 'بلا عنوان')}</b><small>${esc((x.body || '').slice(0, 70))}</small></button>`).join('') || '<p>لا ملاحظات بعد.</p>'}</section>` : ''
    };
    const lay = Arrange.layout(S).map(c => c.filter(k => K[k]));
    if (U.arr) return `<div class="arrbar card"><div><h1>حرّك الخانات</h1><p>${matchMedia('(pointer:coarse)').matches ? 'اسحب من علامة النقاط، أو استخدم الأسهم.' : 'اسحب الخانة لمكانها، أو استخدم الأسهم.'}</p></div><div class="row">${Arrange.changed(S) ? '<button class="btn" data-act="arrReset">الترتيب الأصلي</button>' : ''}<button class="btn main" data-act="arr">${ic('check')}تم</button></div></div>
    <div class="dash arr">${lay.map((c, ci) => `<div class="dcol">${c.map((k, i) => `<section class="card tile" data-id="${k}"><span class="hold" aria-hidden="true">${ic('grip')}</span><b>${Arrange.NAMES[k]}</b><button class="btn round sm" data-act="arrStep" data-id="${k}" data-n="-1" aria-label="ارفع ${Arrange.NAMES[k]}" ${!ci && !i ? 'disabled' : ''}>${ic('up')}</button><button class="btn round sm" data-act="arrStep" data-id="${k}" data-n="1" aria-label="نزّل ${Arrange.NAMES[k]}" ${ci === lay.length - 1 && i === c.length - 1 ? 'disabled' : ''}>${ic('down')}</button></section>`).join('')}</div>`).join('')}</div>`;
    return `${window.Install && Install.card() ? `<section class="card getapp"><img src="icons/app-192.png" width="52" height="52" alt=""><div><h2>خلّه تطبيق على جهازك</h2><p>أيقونة مثل أي برنامج، ويشتغل بلا إنترنت، ويتحدّث لحاله.</p></div><div class="row"><button class="btn main" data-act="install">${ic('get')}ثبّت التطبيق</button><button class="btn" data-act="installNo">لاحقاً</button></div></section>` : ''}<div class="dash">${lay.map(c => `<div class="dcol">${c.map(k => K[k]).join('')}</div>`).join('')}
    </div>${Plan.SHOW.some(([k]) => !shown(k)) ? `<section class="card addcards"><h2>أضف لصفحتك</h2><div class="chips">${Plan.SHOW.filter(([k]) => !shown(k)).map(([k, t]) => `<button data-act="showKey" data-id="${k}">${ic('plus')}${t}</button>`).join('')}</div></section>` : ''}`;
  }
  function vToday() {
    const S = St.S, date = curDate(), T = St.today(), r = St.rings(date), hi = greet(), C = cards(date);
    return `<header class="top"><div><p>${longDate(date)}</p><h1>${date === T ? hi + (S.name ? ' يا ' + esc(S.name) : '') : Ad.dateName(date) === 'بكرة' ? 'بكرة' : DN[St.fromKey(date).getDay()]}</h1></div>${date !== T ? '<button class="btn" data-act="day" data-id="">ارجع لليوم</button>' : ''}<div class="score" title="متوسط الخطة والماء والعادات">${dots(pct(r), pctText(r))}<small>من يومك</small></div></header>
    ${hero(date)}
    <div class="cols"><section class="card plan"><header><h2>خطتك</h2><div class="row"><button class="btn sm" data-act="shift" ${date === T ? '' : 'disabled'}>${ic('shift')}أزِح الباقي</button><button class="btn sm main" data-act="add">${ic('plus')}أضف</button></div></header>${weekStrip(date)}${allday(date)}${nudge(date)}${planList(date)}</section>
    <div class="side">${tellCard()}
    <section class="card"><h2>اكتمال اليوم</h2>${ringSvg(r)}</section></div></div><div class="track-grid">${C.todos}${C.habits}${C.line}</div>`;
  }
  const SR = !window.POS_PUBLIC && window.isSecureContext && (window.SpeechRecognition || window.webkitSpeechRecognition);
  const mic = big => SR ? (big ? `<div class="row"><button type="button" class="btn" data-act="mic" aria-pressed="false">${ic('mic')}<span>تكلّم وأنا أكتب</span></button><small class="mut">يحوّل متصفحك الصوت إلى كتابة عبر خدمته.</small></div>` : `<button type="button" class="btn round" data-act="mic" aria-pressed="false" aria-label="تكلّم بدل الكتابة">${ic('mic')}</button>`) : (big ? `<p class="mut">${window.POS_PUBLIC ? 'تقدر تستخدم المايك الموجود في لوحة مفاتيح جوالك.' : window.isSecureContext ? 'الكتابة بالصوت تعمل في Chrome وEdge.' : 'من رابط الواي فاي استخدم المايك الموجود في لوحة مفاتيح جوالك.'}</p>` : '');

  /* ---------- الأسبوع ---------- */
  const PX = 1.1;
  function citySvg() {
    const used = St.S.cats.filter(c => U.cityDays.some(d => d[c.id]));
    return City.draw({ data: U.cityDays, cats: used, names: SHORT, today: U.cityToday, yaw: U.yaw ?? -.42, picked: U.tower, esc });
  }
  function cityCap() {
    const [d, id] = (U.tower || '').split(/:(.*)/), c = St.S.cats.find(x => x.id === id), m = c && U.cityDays[d][id];
    return m ? `${SHORT[d]}، ${esc(c.name)}: ${fmtDur(m)}` : 'العمود الأطول وقته أكثر. اسحب لتدوّره، واضغط عموداً لترى وقته.';
  }
  const CAL = [['month', 'شهر'], ['week', 'أسبوع'], ['three', '3 أيام'], ['day', 'يوم'], ['list', 'قائمة']];
  const range = (a, b) => { const m = k => St.fromKey(k).toLocaleDateString('ar-EG', { month: 'long' }); return `${+a.slice(8)} ${m(a)} إلى ${+b.slice(8)} ${m(b)}`; };
  const calHead = sub => `<header class="top"><div><p>${sub}</p><h1>${{ month: 'الشهر', three: '3 أيام', day: 'اليوم بالساعات', list: 'المواعيد' }[U.cal] || 'الأسبوع'}</h1></div><div class="row"><button class="btn sm" data-act="gcal">${ic('google')}${GCal.G.src === 'live' ? 'مربوط بـ Google' : 'اربط تقويم Google'}</button><button class="btn round" data-act="wk" data-n="-1" aria-label="السابق">${ic('prev')}</button><button class="btn" data-act="wk" data-n="0">الآن</button><button class="btn round" data-act="wk" data-n="1" aria-label="التالي">${ic('next')}</button></div></header>
    <div class="seg3 calseg" role="group" aria-label="طريقة العرض">${CAL.map(([k, t]) => `<button data-act="cal" data-id="${k}" aria-pressed="${(U.cal || 'week') === k}">${t}</button>`).join('')}</div>`;
  const calAdd = () => `<form class="card quick" data-sub="tell"><textarea rows="1" class="g" name="t" aria-label="أضف بكلامك" placeholder="اكتبها كما تقولها: أسنان الثلاثاء 4 العصر" maxlength="400" required></textarea>${mic()}<button class="btn main">${ic('plus')}أضف</button></form><div class="chips eg"><span>أمثلة:</span>${['بادل الاثنين والأربعاء 6 المغرب', 'اجتماع الخميس 10 الصباح لمدة 45 دقيقة', 'عشاء السبت 8 المساء'].map(q => `<button data-act="fill" data-q="${q}">${q}</button>`).join('')}</div>`;
  function vMonth(base) {
    const T = St.today(), first = base.slice(0, 8) + '01', s = St.addDays(first, -St.fromKey(first).getDay()), rows = Math.ceil((St.fromKey(first).getDay() + new Date(+base.slice(0, 4), +base.slice(5, 7), 0).getDate()) / 7);
    const cell = k => { const its = St.itemsFor(k), own = its.filter(i => i.kind !== 'routine'), ad = adOf(k); return `<button data-act="openDay" data-id="${k}" class="${k === T ? 'now' : ''} ${k.slice(0, 7) !== base.slice(0, 7) ? 'out' : ''}" aria-label="${longDate(k)}، ${its.length ? nItems(its.length) : 'فارغ'}"><b>${+k.slice(8)}</b>${ad.slice(0, 1).map(e => `<em class="ad">${esc(e.title)}</em>`).join('')}${own.slice(0, 3 - Math.min(1, ad.length)).map(i => `<em style="${cv(i.cat)}">${esc(i.title)}</em>`).join('')}${own.length > 3 ? `<small>+${own.length - 3}</small>` : ''}<span>${[...new Set(its.map(i => i.cat))].slice(0, 6).map(c => `<i style="${cv(c)}"></i>`).join('')}</span></button>`; };
    return `${calHead(St.fromKey(first).toLocaleDateString('ar-EG-u-nu-latn', { month: 'long', year: 'numeric' }))}${calAdd()}<section class="card month"><div class="mhead">${SHORT.map(d => `<span>${d}</span>`).join('')}</div><div class="mgrid">${Array.from({ length: rows * 7 }, (_, i) => cell(St.addDays(s, i))).join('')}</div><p class="hint">النقاط ألوان روتينك، والأسماء مواعيدك الخاصة. اضغط يوماً لتفتحه.</p></section>`;
  }
  function vList(base) {
    const D = Array.from({ length: 30 }, (_, i) => St.addDays(base, i)).map(k => [k, St.itemsFor(k).filter(i => i.kind !== 'routine')]).filter(([k, v]) => v.length || adOf(k).length);
    return `${calHead(range(base, St.addDays(base, 29)))}${calAdd()}<section class="card list">${D.map(([k, v]) => `<h3>${longDate(k)}</h3>${allday(k)}${v.map(i => `<button class="ritem" style="${cv(i.cat)}" data-act="editItem" data-id="${esc(i.id)}" data-day="${k}"><time>${fmt(i.time)}</time><span><b>${esc(i.title)}</b><small>${fmtDur(i.dur)}${i.kind === 'google' ? '، من Google' : ''}</small></span></button>`).join('')}`).join('') || '<div class="empty"><p>لا مواعيد في الثلاثين يوماً القادمة. الروتين لا يظهر هنا.</p></div>'}</section>`;
  }
  function weekHabits(s) {
    if (!shown('habits') || !St.S.habits.length) return ''; const T = St.today();
    return `<section class="card whab"><h2>عادات الأسبوع</h2>${St.S.habits.map(h => `<div class="habit" style="${cv(h.cat)}"><span class="body"><b>${esc(h.title)}</b></span><span class="w7">${SHORT.map((d, i) => { const k = St.addDays(s, i), on = !!(St.logOf(k).habits || {})[h.id]; return `<button data-act="habitOn" data-id="${h.id}" data-n="${k}" aria-pressed="${on}" ${k > T ? 'disabled' : ''} aria-label="${esc(h.title)}، ${longDate(k)}">${d.slice(0, 2)}</button>`; }).join('')}</span></div>`).join('')}</section>`;
  }
  function weekNumbers(s) {
    const K = Array.from({ length: 7 }, (_, i) => St.addDays(s, i)), all = K.flatMap(k => St.itemsFor(k)), lg = K.map(k => St.logOf(k)), sl = lg.map(l => l.sleep).filter(Boolean), sum = f => lg.reduce((a, l) => a + (f(l) || 0), 0);
    const N = [[all.filter(i => i.done).length, `من ${nItems(all.length)} أنجزتها`], shown('habits') && [sum(l => Object.keys(l.habits || {}).length), 'مرة أنجزت عادة'], shown('water') && [sum(l => l.water), 'كوب ماء'], shown('sleep') && [sl.length ? Math.round(sl.reduce((a, b) => a + b, 0) / sl.length * 10) / 10 : '-', 'متوسط ساعات النوم'], shown('read') && [sum(l => l.pages), 'صفحة قرأتها']].filter(Boolean);
    return `<section class="card"><h2>الأسبوع بالأرقام</h2><div class="nums">${N.map(([v, t]) => `<div><div class="big">${dots(v)}</div><p>${t}</p></div>`).join('')}</div></section>`;
  }
  function vWeek() {
    const base = U.week || St.today(), s = St.addDays(base, -St.fromKey(base).getDay()), T = St.today(), n = { week: 7, three: 3, day: 1 }[U.cal] || 7;
    if (U.cal === 'month') return vMonth(base); if (U.cal === 'list') return vList(base);
    const s0 = n === 7 ? s : base, days = Array.from({ length: n }, (_, i) => St.addDays(s0, i));
    const all = days.map(k => St.itemsFor(k)), a = Math.floor(Math.min(St.toMin(St.S.wake), ...all.flat().map(i => i.start)) / 60) * 60, z = Math.ceil(Math.max(St.sleepMin(), ...all.flat().map(i => i.end)) / 60) * 60;
    U.wk = { a, z }; U.cityDays = all.map(its => its.reduce((o, i) => (o[i.cat] = (o[i.cat] || 0) + i.dur, o), {})); U.cityToday = days.indexOf(T);
    const col = (k, its) => {
      const lanes = []; for (const i of its) { i.vis = Math.max(i.end, i.start + 20); let n = lanes.findIndex(e => e <= i.start); if (n < 0) n = lanes.length; lanes[n] = i.vis; i.lane = n; }
      for (const i of its) i.of = 1 + Math.max(...its.filter(o => o.start < i.vis && o.vis > i.start).map(o => o.lane));
      return `<div class="col ${k === T ? 'now' : ''}" data-day="${k}" data-act="slot">${its.map(i => `<button class="ev ${i.kind === 'google' ? 'gev' : ''} ${i.done ? 'done' : ''} ${i.dur < 45 || i.of > 1 ? 'tiny' : ''}" style="${cv(i.cat)};top:${(i.start - a) * PX}px;height:${Math.max(20, i.dur * PX - 2)}px;inset-inline-start:${i.lane / i.of * 100}%;width:${100 / i.of}%" data-act="editItem" data-id="${i.id}" data-day="${k}"><b>${esc(i.title)}</b><small>${fmt(i.time)}</small>${i.kind === 'google' ? '' : '<i class="grip"></i>'}</button>`).join('')}${k === T && St.nowMin() < z ? `<i class="nowline" style="top:${(St.nowMin() - a) * PX}px"></i>` : ''}</div>`;
    };
    const hrs = []; for (let m = a; m < z; m += 60) hrs.push(`<span style="top:${(m - a) * PX}px">${(m / 60 % 12) || 12}${m / 60 % 24 < 12 ? 'ص' : 'م'}</span>`);
    const total = {}; all.flat().forEach(i => total[i.cat] = (total[i.cat] || 0) + i.dur); const sum = Object.values(total).reduce((x, y) => x + y, 0) || 1;
    const legend = `<div class="bar">${St.S.cats.filter(c => total[c.id]).map(c => `<i style="--c:${c.color};flex:${total[c.id] / sum}"></i>`).join('')}</div><ul class="legend">${St.S.cats.filter(c => total[c.id]).map(c => `<li style="--c:${c.color}"><i></i>${esc(c.name)} <b>${(total[c.id] / 60).toFixed(1).replace('.0', '')} س</b></li>`).join('') || '<li>أسبوعك فارغ.</li>'}</ul>`;
    return `${calHead(n === 1 ? longDate(s0) : range(s0, days[n - 1]))}
    ${calAdd()}
    <section class="card weekcard"><div class="wk n${n}" style="--n:${n};--h:${(z - a) * PX}px;--hr:${60 * PX}px"><div class="wkhead"><i></i>${days.map(k => `<button data-act="openDay" data-id="${k}" class="${k === T ? 'now' : ''}"><small>${SHORT[St.fromKey(k).getDay()]}</small><b>${+k.slice(8)}</b></button>`).join('')}</div>${days.some(k => adOf(k).length) ? `<div class="wkall"><i></i>${days.map(k => `<div>${allday(k)}</div>`).join('')}</div>` : ''}<div class="wkbody"><div class="hrs">${hrs.join('')}</div>${days.map((k, i) => col(k, all[i])).join('')}</div></div><p class="hint">اضغط مكاناً فارغاً لتضيف، واسحب البند لتنقله، واسحب طرفه السفلي لتغيّر مدته. على الجوال اضغط مطولاً ثم اسحب. النقل يغيّر ذلك اليوم وحده.</p></section>
    ${n === 7 && sum > 1 ? `<section class="card city"><header><h2>أسبوعك مجسّماً</h2><p id="cityCap" aria-live="polite">${cityCap()}</p></header><div id="city">${citySvg()}</div>${legend}</section>` : ''}
    ${n === 7 ? weekHabits(s) : ''}${weekNumbers(s)}`;
  }

  /* ---------- الروتين ---------- */
  const daysText = d => d.length === 7 ? 'كل يوم' : d.join() === '0,1,2,3,4' ? 'أيام الدوام' : d.map(i => SHORT[i]).join('، ');
  function vRoutine() {
    const R = [...St.S.routine].sort((a, b) => St.dayMin(a.time) - St.dayMin(b.time)), parts = [['الصباح', 0, 720], ['الظهيرة', 720, 1020], ['المساء', 1020, 2880]];
    return `<header class="top"><div><p>ما يتكرر في أسبوعك. تعديله هنا يغيّر كل الأيام القادمة.</p><h1>روتيني</h1></div><div class="row"><button class="btn" data-act="door" data-id="ask">${St.S.ans ? 'عدّل إجاباتي' : 'اسألني وابنِ معي'}</button><button class="btn main" data-act="add" data-rep="1">${ic('plus')}أضف للروتين</button></div></header>
    ${R.length ? `<div class="r3">${parts.map(([t, a, z]) => `<section class="card"><h2>${t}</h2>${R.filter(i => St.dayMin(i.time) >= a && St.dayMin(i.time) < z).map(i => `<button class="ritem" style="${cv(i.cat)}" data-act="editRoutine" data-id="${i.id}"><time>${fmt(i.time)}</time><span><b>${esc(i.title)}</b><small>${fmtDur(i.dur)}، ${daysText(i.days)}</small></span></button>`).join('') || '<p class="mut">فارغ</p>'}</section>`).join('')}</div>` : `<section class="card empty"><p>لا روتين بعد. أسألك وأبنيه من إجاباتك، أو أضف بنودك بنفسك.</p><div class="row c"><button class="btn main" data-act="door" data-id="ask">اسألني وابنِ معي</button><button class="btn" data-act="add" data-rep="1">أضيف بنفسي</button></div></section>`}
    <section class="card"><h2>ألوان يومك</h2><p>كل لون جانب من حياتك. غيّر الاسم أو اللون، أو أضف جانباً جديداً.</p><div class="cats">${St.S.cats.map(c => `<div style="--c:${c.color}"><input type="color" value="${c.color}" data-in="catColor" data-id="${esc(c.id)}" aria-label="لون ${esc(c.name)}"><textarea rows="1" class="g" data-in="catName" data-id="${esc(c.id)}" aria-label="اسم الجانب" maxlength="24">${esc(c.name)}</textarea>${St.S.cats.length > 1 ? `<button class="btn round sm" data-act="delCat" data-id="${esc(c.id)}" aria-label="احذف ${esc(c.name)}">${ic('x')}</button>` : ''}</div>`).join('')}<button class="btn" data-act="addCat">${ic('plus')}جانب جديد</button></div></section>`;
  }

  /* ---------- المساعد ---------- */
  function vCoach() {
    const msgs = St.S.chat.map((m, i) => ({ ...m, i })), last = msgs.length - 1;
    return `<header class="top"><div><p>قواعد جاهزة تعمل على جهازك مجاناً. أقترح، وأنت توافق.</p><h1>المساعد</h1></div>${St.S.study ? '' : '<button class="btn" data-act="door" data-id="study">ابنِ جدول مذاكرتي</button>'}</header>
    <div class="coach"><div class="topics">${Ad.TOPICS.map(x => `<section style="${cv(x.cat)}"><h2>${x.name}</h2>${x.ask.map(q => `<button data-act="say" data-q="${q}">${q}</button>`).join('')}</section>`).join('')}</div>
    <section class="card chat"><div class="msgs" id="msgs" aria-live="polite">${msgs.length ? msgs.map(m => bubble(m, m.i === last)).join('') : '<div class="hello"><i class="orb"></i><h2>وش اللي يشغلك؟</h2><p>اختر من الأزرار أو اكتب بكلامك. أقرأ خطتك من هذا الجهاز، ولا أغيّر شيئاً إلا بموافقتك.</p></div>'}</div>
    <form class="ask" data-sub="ask"><textarea rows="1" class="g" name="t" aria-label="رسالتك للمساعد" placeholder="اكتب ما يشغلك" autocomplete="off" maxlength="500" required></textarea>${mic()}<button class="btn round main" aria-label="أرسل">${ic('up')}</button></form>${msgs.length ? '<button class="link" data-act="clearChat">امسح المحادثة</button>' : ''}</section></div>`;
  }
  const chip = c => typeof c === 'string' ? `<button data-act="say" data-q="${esc(c)}">${esc(c)}</button>` : `<button data-act="${esc(c[1])}" data-id="${esc(c[2])}">${esc(c[0])}</button>`;
  const bubble = (m, last) => `<div class="msg ${m.who === 'me' ? 'me' : ''}"><p>${esc(m.text).replace(/\n/g, '<br>')}</p>${m.ops && m.ops.length ? `<div class="offer"><span class="tag">اقتراح</span><ul>${m.ops.map(o => `<li>${esc(m.said && m.said[m.ops.indexOf(o)] || Ad.describe(o))}</li>`).join('')}</ul>${m.state === 'done' ? `<p class="okay">${ic('check')}دخل في خطتك</p>` : m.state === 'no' ? '<p class="mut">تجاهلته</p>' : `<div class="row"><button class="btn sm main" data-act="accept" data-n="${m.i}">طبّقه</button><button class="btn sm" data-act="decline" data-n="${m.i}">لا، شكراً</button></div>`}</div>` : ''}${last && Array.isArray(m.chips) && m.chips.length ? `<div class="chips">${m.chips.map(chip).join('')}</div>` : ''}</div>`;
  function ask(text) {
    if (!text.trim()) return;
    const push = m => St.change(s => { s.chat.push(m); if (s.chat.length > 200) s.chat = s.chat.slice(-200); }, false);
    push({ who: 'me', text: text.trim() });
    const r = Ad.local(text);
    if (r.auto) { const n = St.applyOps(r.ops); push({ who: 'ai', text: n ? r.text : 'ما قدرت أنفذها. تأكد من الاسم والوقت.' }); render(); if (n) toast('تم', true); }
    else { push({ who: 'ai', text: r.text, ops: r.ops, said: r.ops.map(Ad.describe), chips: r.chips }); render(); }
    bottom();
  }
  const bottom = () => { const m = $('#msgs'); if (m) m.scrollTop = m.scrollHeight; if (U.view === 'coach' && matchMedia('(hover:hover)').matches) { const i = $('.ask textarea.g'); if (i) i.focus({ preventScroll: true }); } };

  /* ---------- دراستي ---------- */
  function vStudy() {
    const Y = St.S.study, T = St.today(); if (!Y) return `<header class="top"><div><h1>دراستي</h1></div></header><section class="card empty"><p>أسألك عن موادك ووقتك، وأوزّع الجلسات في وقتك الفاضي.</p><button class="btn main" data-act="door" data-id="study">ابنِ جدول مذاكرتي</button></section>`;
    const next = Plan.ahead(), ms = Plan.missed().length, ex = Plan.exams({ smode: Y.mode }), byDay = {}; for (const e of next.slice(0, 80)) (byDay[e.date] = byDay[e.date] || []).push(e);
    return `<header class="top"><div><p>${Plan.nameOf(Plan.SMODE, Y.mode)}</p><h1>دراستي</h1></div><div class="row"><button class="btn" data-act="replan">أعد التوزيع</button><button class="btn main" data-act="door" data-id="study">عدّل المواد والوقت</button></div></header>
    ${ms ? `<div class="nudge"><p><b>فاتك ${count(ms, 'جلسة واحدة', 'جلستان', 'جلسات', 'جلسة')}.</b> أوزّع الباقي على أيامك القادمة؟</p><button class="btn sm main" data-act="replan">وزّعها</button><button class="btn sm" data-act="dropMissed">اتركها</button></div>` : ''}
    ${Y.short && Y.short.length ? `<div class="nudge"><p><b>الوقت لا يكفي.</b> ينقصك ${Y.short.map(x => `${fmtDur(x.min)} في «${esc(x.name)}»`).join('، و')}. زد وقت المذاكرة أو قلّل الساعات.</p></div>` : ''}
    <div class="goals">${Y.subjects.map(x => { const p = Plan.progress(x), d = x.date ? Math.round((St.fromKey(x.date) - St.fromKey(T)) / 864e5) : null; return `<section class="card" style="${cv('work')}"><header><h2>${esc(x.name)}</h2><small>${Plan.nameOf(Plan.DIFF, String(x.diff))}</small></header>${d === null ? (x.till ? `<p class="lead">تخلّصه ${x.till > T ? Ad.dateName(x.till) : 'اليوم'}</p>` : '') : `<p class="lead">${d > 0 ? `الاختبار ${d === 1 ? 'بكرة' : `بعد ${nDays(d)}`}` : d === 0 ? 'الاختبار اليوم' : 'انتهى الاختبار'}</p>`}<div class="prog"><i style="--k:${p.k}"></i></div><p>${p.done ? `ذاكرت ${fmtDur(p.done)}` : 'لم تبدأ بعد'} من ${fmtDur(p.need)}${ex || x.till ? '' : ' هذا الأسبوع'}${x.guess ? '، تقدير مني' : ''}</p>${x.book ? `<p>خلّصت ${Plan.readPages(x)} من ${x.book.pages} صفحة</p>` : ''}</section>`; }).join('')}</div>
    <section class="card list"><h2>الجلسات القادمة</h2>${Object.entries(byDay).map(([k, v]) => `<h3>${longDate(k)}</h3>${v.map(i => `<button class="ritem" style="${cv(i.cat)}" data-act="editItem" data-id="${i.id}" data-day="${k}"><time>${fmt(i.time)}</time><span><b>${esc(i.title)}</b><small>${fmtDur(i.dur)}${i.pt ? '، ' + esc(i.pt) : ''}</small></span></button>`).join('')}`).join('') || '<div class="empty"><p>لا جلسات قادمة. عدّل المواد أو الوقت لأوزّع جديدة.</p></div>'}</section>`;
  }

  // «قل لي يومك»: كل سطر يُنفَّذ أو يُضاف؛ والأسئلة تذهب للمساعد
  function tell(text) {
    const lines = text.split(/\n+/).map(x => x.trim()).filter(Boolean), ops = []; let talk = null;
    for (const l of lines) {
      const p = Parse.parse(l), r = Ad.local(l);
      if (r.care) { go('coach'); ask(l); return true; }
      if (r.auto) ops.push(...r.ops);
      else if (/ما لقيت بند|أي بند تقصد/.test(r.text) || /(اختبار|امتحان)/.test(Parse.norm(l)) && !p.time) talk = talk || { l, r };
      else if (p.timed && p.title && !/[؟?]$/.test(l)) ops.push(Parse.toOp(p));
      else if (!r.unknown) talk = talk || { l, r };
      else if (p.title) ops.push(Parse.toOp(p));
    }
    if (ops.length) {
      const d = ops.length === 1 ? Ad.describe(ops[0]) : `رتّبت ${nItems(ops.length)}`;
      run(ops, ops.length === 1 ? d.replace(/^أضف /, 'أُضيف ').replace(/^سجّل /, 'سُجّل ').replace(/^انقل /, 'نُقل ').replace(/^أزل /, 'أُزيل ') : d);
    }
    if (talk && !ops.length) { go('coach'); ask(talk.l); }
    return true;
  }

  /* ---------- الأهداف ---------- */
  const CH = [['صباح ثابت', 7, 'سهل', 'home'], ['مشي كل يوم', 21, 'سهل', 'body'], ['10 آلاف خطوة', 30, 'متوسط', 'body'], ['بلا سكر', 14, 'متوسط', 'food'], ['قراءة كل ليلة', 30, 'سهل', 'fun'], ['نوم قبل 12', 14, 'متوسط', 'sleep'], ['ساعة بلا جوال', 21, 'صعب', 'soul']];
  function radar() {
    const W = St.WHEEL, v = W.map(w => St.S.wheel[w[0]] || 0), P = (i, r) => { const t = i / 8 * 2 * Math.PI - Math.PI / 2; return [130 + r * Math.cos(t), 120 + r * Math.sin(t)].map(x => x.toFixed(1)).join(','); };
    return `<svg class="radar" viewBox="0 0 260 240" role="img" aria-label="عجلة الحياة">${[15, 30, 45, 60, 75].map(r => `<polygon points="${W.map((_, i) => P(i, r)).join(' ')}"/>`).join('')}${W.map((_, i) => { const [x, y] = P(i, 75).split(','); return `<line x1="130" y1="120" x2="${x}" y2="${y}"/>`; }).join('')}<polygon class="v" points="${v.map((x, i) => P(i, x * 7.5)).join(' ')}"/>${v.map((x, i) => { const [a, b] = P(i, x * 7.5).split(','); return `<circle class="dot ${U.spoke === i ? 'on' : ''}" cx="${a}" cy="${b}" r="${U.spoke === i ? 6 : 4}"/>`; }).join('')}<circle class="hit" cx="130" cy="120" r="82"/>${W.map((w, i) => { const [x, y] = P(i, 98).split(','); return `<text x="${x}" y="${+y + 4}">${w[1]} ${v[i]}</text>`; }).join('')}</svg>`;
  }
  const chList = () => { const T = St.today(); return St.S.challenges.map(c => { const m = Object.keys(c.marks || {}).length, on = !!(c.marks || {})[T], end = m >= c.days; return `<div class="ch" style="${cv(c.cat)}"><div class="big">${dots(m)}<small>من ${c.days}</small></div><div><b>${esc(c.title)}</b><div class="pips">${Array.from({ length: c.days }, (_, i) => `<i class="${i < m ? 'on' : ''}"></i>`).join('')}</div></div>${end ? '<p class="okay">اكتمل</p>' : `<button class="btn sm ${on ? '' : 'main'}" data-act="markCh" data-id="${c.id}">${on ? 'تم اليوم' : 'أنجزت اليوم'}</button>`}<button class="btn round sm" data-act="delCh" data-id="${c.id}" aria-label="احذف تحدي ${esc(c.title)}">${ic('x')}</button></div>`; }).join(''); };
  const chAll = () => { const c = St.S.challenges; return c.length ? Math.min(1, c.reduce((a, x) => a + Math.min(1, Object.keys(x.marks || {}).length / x.days), 0) / c.length).toFixed(3) : 0; };
  const chChips = m => CH.map((c, i) => St.S.challenges.some(x => x.title === c[0]) ? '' : `<button data-act="startCh" data-n="${i}" style="${cv(c[3])}"><i></i>${c[0]}، ${nDays(c[1])}، ${c[2]}</button>`).filter(Boolean).slice(0, m).join('');
  const MONTHS = ['يناير', 'فبراير', 'مارس', 'أبريل', 'مايو', 'يونيو', 'يوليو', 'أغسطس', 'سبتمبر', 'أكتوبر', 'نوفمبر', 'ديسمبر'];
  const wheelText = () => { const w = St.S.wheel, r = St.WHEEL.filter(x => w[x[0]]).sort((a, b) => w[a[0]] - w[b[0]]); return r.length ? `المتوسط ${(r.reduce((a, x) => a + w[x[0]], 0) / r.length).toFixed(1)}. الأقل الآن: ${r[0][1]}، ابدأ منه.` : 'قيّم كل جانب من 1 إلى 10.'; };
  function setWheel(id, v) { St.change(s => { s.wheel[id] = v; }, false); const e = $(`.wheel [data-id="${id}"]`); if (e) { e.value = v; e.style.setProperty('--v', v * 10 + '%'); e.nextElementSibling.textContent = v; } const t = document.createElement('template'); t.innerHTML = radar(); const now = $('.radar').querySelectorAll('.v,.dot'); t.content.querySelectorAll('.v,.dot').forEach((n, i) => { for (const { name, value } of n.attributes) now[i].setAttribute(name, value); }); $('#wlow').textContent = wheelText(); }
  // نص ينسخه الشخص بنفسه إلى أي مساعد. لا يُرسل من الموقع شيء
  function brief() {
    const S = St.S, y = String(U.year || planYear()), Y = yearOf(y), L = [`هذه خطتي لسنة ${y}. ساعدني أرتبها: اسألني عن الناقص سؤالاً سؤالاً، ثم اقترح خطوات صغيرة لكل هدف، ولا تفترض شيئاً لم أقله.`]; if (Y.word) L.push('', 'كلمة السنة: ' + Y.word);
    const w = St.WHEEL.filter(x => S.wheel[x[0]]); if (w.length) L.push('', 'عجلة حياتي من 10:', ...w.map(x => `- ${x[1]}: ${S.wheel[x[0]]}`));
    if (S.goals.length) L.push('', 'أهدافي:', ...S.goals.flatMap(g => ['- ' + g.title, ...g.steps.map(x => `  - ${x.title}${x.done ? ' (تم)' : ''}`)]));
    const T = (p, d) => MP.kids(p).flatMap(n => [`${'  '.repeat(d)}- ${n.title}${n.done ? ' (تم)' : ''}`, ...T(n.id, d + 1)]), m = T(null, 0); if (m.length) L.push('', 'خريطة تركيزي:', ...m);
    const mo = MONTHS.map((n, i) => Y.months[i] && `- ${n}: ${Y.months[i]}`).filter(Boolean); if (mo.length) L.push('', 'تركيز الشهور:', ...mo); return L.join('\n');
  }
  function vGoals() {
    const S = St.S, T = St.today(), ny = +T.slice(0, 4), y = String(U.year || planYear()), Y = yearOf(y), first = `${y}-01-01`, pad = St.fromKey(first).getDay(); let cells = '', n = 0;
    for (let i = 0; i < pad; i++) cells += '<i class="x"></i>';
    for (let k = first; k.slice(0, 4) === y; k = St.addDays(k, 1)) { const has = k <= T && (S.log[k] || S.done[k]), sc = has ? St.rings(k).score || 0 : 0; if (sc) n++; cells += `<i class="${k === T ? 'now' : ''}" style="--v:${sc / 100}" title="${longDate(k)}: ${sc}%"></i>`; }
    const chs = chList();
    const toGo = Math.round((new Date(+y, 0, 1) - St.fromKey(T)) / 864e5), dt = daysIn(+y), dn = +y === ny ? dayOfYear(T) : +y < ny ? dt : 0;
    return `<header class="top"><div><p>الكبير يصير خطوات</p><h1>سنتي ${y}</h1></div><div class="seg3">${[ny, ny + 1].map(v => `<button data-act="year" data-n="${v}" aria-pressed="${+y === v}">${v}</button>`).join('')}</div><button class="btn" data-act="brief">${ic('notes')}ملخص سنتي</button></header>
    <div class="cols even"><section class="card yword"><h2>كلمة السنة</h2><p>كلمة واحدة ترجع لها كلما احترت.</p><textarea rows="1" class="g" data-in="word" data-id="${y}" maxlength="24" aria-label="كلمة سنة ${y}" placeholder="مثل: ثبات">${esc(Y.word)}</textarea></section><section class="card ycount"><h2>${toGo > 0 ? `باقي على ${y}` : `مضى من ${y}`}</h2><div class="big">${dots(toGo > 0 ? toGo : dn)}</div><p>${toGo > 0 ? 'يوم. جهّز خطتك من الآن.' : `يوماً من ${dt}`}</p><div class="prog"><i style="--k:${dn / dt}"></i></div></section></div>
    <form class="card quick" data-sub="goal"><textarea rows="1" class="g" name="t" aria-label="هدف جديد" placeholder="هدف جديد، مثل: أتعلم الإنجليزية" maxlength="100" required></textarea><button class="btn main">${ic('plus')}أضف هدفاً</button></form>
    <div class="goals">${S.goals.map(g => { const d = g.steps.filter(x => x.done).length; return `<section class="card" style="${cv(g.cat)}"><header><h2>${esc(g.title)}</h2><small>${d} من ${g.steps.length}</small><button class="btn sm" data-act="goalMap" data-id="${g.id}">${ic('map')}تفرعاته</button><button class="btn round sm" data-act="delGoal" data-id="${g.id}" aria-label="احذف هدف ${esc(g.title)}">${ic('trash')}</button></header><div class="prog"><i style="--k:${g.steps.length ? d / g.steps.length : 0}"></i></div>${g.steps.map(x => `<div class="habit">${check('step', x.id, x.done, x.title, `data-g="${g.id}"`)}<span class="body ${x.done ? 'cut' : ''}"><b>${esc(x.title)}</b></span>${x.done ? '' : `<button class="btn sm" data-act="stepToday" data-g="${g.id}" data-id="${x.id}">ضعها اليوم</button>`}</div>`).join('')}<form class="inline" data-sub="step" data-id="${g.id}"><textarea rows="1" class="g" name="t" placeholder="خطوة صغيرة" aria-label="خطوة جديدة" maxlength="120" required></textarea><button class="btn">${ic('plus')}أضف</button></form></section>`; }).join('')}</div>
    <div class="cols even"><section class="card"><h2>عجلة الحياة</h2><p id="wlow">${wheelText()}</p>${radar()}<p class="mut c">اسحب أي نقطة، أو حرّك الأشرطة.</p></section><section class="card wheel"><h2>كم امتلأ كل جانب؟</h2>${St.WHEEL.map(([id, t]) => `<label><span>${t}</span><input type="range" min="0" max="10" value="${S.wheel[id] || 0}" style="--v:${(S.wheel[id] || 0) * 10}%" data-in="wheel" data-id="${id}"><b>${S.wheel[id] || 0}</b></label>`).join('')}</section></div>
    <section class="card"><h2>التحديات</h2><p>يوم فائت لا يصفّر العدّ، تكمل من حيث وقفت.</p>${chs}<div class="chips">${chChips()}</div></section>
    <section class="card"><h2>خطة الشهور</h2><p>تركيز واحد لكل شهر يكفي.</p><div class="months">${MONTHS.map((m, i) => `<label class="${+y === ny && i === St.fromKey(T).getMonth() ? 'now' : ''}"><span>${m}</span><textarea rows="1" class="g" data-in="month" data-id="${y}" data-n="${i}" maxlength="60" placeholder="تركيز الشهر">${esc(Y.months[i])}</textarea></label>`).join('')}</div></section>
    <section class="card"><header><h2>كل أيام ${y}</h2><small>${n ? nDays(n) + ' في السجل' : 'لا سجل بعد'}</small></header><div class="yearwrap"><div class="year">${cells}</div></div></section>`;
  }

  /* ---------- الملاحظات ---------- */
  function vNotes() {
    const N = St.S.notes, n = N.find(x => x.id === U.note) || N[0]; U.note = n ? n.id : null;
    return `<header class="top"><div><p>${N.length ? 'تُحفظ وأنت تكتب' : ''}</p><h1>الملاحظات</h1></div><button class="btn main" data-act="addNote">${ic('plus')}ملاحظة جديدة</button></header>${!n ? '<section class="card empty"><p>فكرة، قائمة مشتريات، أي شيء تخاف تنساه.</p></section>' : `<div class="notes"><div class="nlist">${N.map(x => `<button data-act="note" data-id="${x.id}" ${x.id === n.id ? 'aria-current="true"' : ''}><b>${esc(x.title) || 'بلا عنوان'}</b><small>${esc((x.body || '').slice(0, 50)) || 'فارغة'}</small></button>`).join('')}</div><section class="card note"><textarea rows="1" class="g" data-in="noteTitle" data-id="${n.id}" placeholder="العنوان" aria-label="عنوان الملاحظة" maxlength="100">${esc(n.title)}</textarea><textarea data-in="noteBody" data-id="${n.id}" placeholder="اكتب هنا" aria-label="نص الملاحظة">${esc(n.body)}</textarea><div class="row"><button class="btn sm" data-act="notePlan" data-id="${n.id}">حوّل الأسطر إلى خطة</button><button class="btn sm" data-act="delNote" data-id="${n.id}">${ic('trash')}احذف</button></div></section></div>`}`;
  }

  /* ---------- أنا ---------- */
  const THEMES = [['ember', 'أسود وبرتقالي', '#060504', '#c2440c', '#ff7a35'], ['glow', 'توهّج', '#0c1550', '#9a35c9', '#ff7fd8'], ['plum', 'وردي ليلي', '#2a1a35', '#8d5876', '#ff9fc6'], ['burgundy', 'عنّابي', '#4a0d25', '#8d2145', '#f6b7c6'], ['emerald', 'زمرّد', '#04211d', '#1f8a4c', '#7dffa6'], ['night', 'ليل', '#0a0e1c', '#25304f', '#a9c1ff'], ['graphite', 'جرافيت', '#0b0c0f', '#3a3f48', '#f2f3f5'], ['day', 'نهار', '#f6effa', '#e2c8ea', '#b0307c'], ['sky', 'سماء', '#e6f1fc', '#a9cbf0', '#1f5fbf']];
  const BGS = [['theme', 'توهّج'], ['silk', 'حرير'], ['bubbles', 'فقاعات'], ['grid', 'شبكة'], ['none', 'سادة'], ['photo', 'صورتي']];
  function vMe() {
    const S = St.S, L = S.look, R = (k, t, a, z, u) => `<label class="rng"><span>${t}</span><input type="range" min="${a}" max="${z}" value="${L[k]}" data-in="look" data-id="${k}"><b dir="ltr">${L[k]}${u}</b></label>`;
    return `<header class="top"><div><p>كل شيء محفوظ في هذا المتصفح على هذا الجهاز</p><h1>أنا</h1></div></header>
    <section class="card"><h2>الألوان</h2><p>اختيار واحد يغيّر الموقع كله.</p>${themeBtns()}<h3>الخلفية</h3><div class="chips bgs">${BGS.map(([id, t]) => `<button data-act="bg" data-id="${id}" aria-pressed="${L.bg === id}">${t}</button>`).join('')}</div><input type="file" id="photo" accept="image/*" hidden data-in="photo"><div class="rngs">${R('blur', 'الضبابية', 0, 40, 'px')}${R('bright', 'السطوع', 50, 130, '%')}${R('dim', 'التعتيم', 0, 80, '%')}${R('glass', 'كثافة الزجاج', 20, 100, '%')}</div><button class="link" data-act="resetLook">أرجع الإعداد الأصلي</button></section>
    ${window.Install && Install.web ? `<section class="card"><header>${ic('get')}<h2>التطبيق</h2>${Install.can() ? '<button class="btn main" data-act="install">ثبّت التطبيق</button>' : ''}</header><p>أيقونة على جهازك، ويشتغل بلا إنترنت، وأي تحديث يوصلك لحاله لما تفتحه وفيه نت.</p>${Install.built ? `<p class="mut">نسختك من ${longDate(Install.built)}</p>` : ''}</section>` : ''}
    <section class="card"><header>${ic('link')}<h2>تقويم Google</h2><button class="btn main" data-act="gcal">${GCal.G.at ? 'افتح الربط' : 'اربطه'}</button></header><p>مواعيدك في Google تظهر داخل يومك، وخطتك تنتقل إليه.</p></section>
    <div class="cols even"><section class="card form"><h2>يومك</h2><label>اسمك<textarea rows="1" class="g" data-in="set" data-id="name" maxlength="30">${esc(S.name)}</textarea></label><div class="two"><label>أصحى<input type="time" data-in="set" data-id="wake" value="${S.wake}"></label><label>أنام<input type="time" data-in="set" data-id="sleep" value="${S.sleep}"></label></div><div class="three"><label>أكواب الماء<input type="number" min="1" max="20" data-in="target" data-id="water" value="${S.targets.water}"></label><label>ساعات النوم<input type="number" min="4" max="12" data-in="target" data-id="sleep" value="${S.targets.sleep}"></label><label>صفحات القراءة<input type="number" min="1" max="200" data-in="target" data-id="pages" value="${S.targets.pages}"></label><label>دقائق الحركة<input type="number" min="5" max="300" data-in="target" data-id="move" value="${S.targets.move}"></label></div><label class="sw"><input type="checkbox" data-in="remind" ${S.remind ? 'checked' : ''}><span>نبّهني عند بداية كل بند (والموقع مفتوح)</span></label></section>
    <section class="card form"><h2>ما يظهر لك</h2><p>شيل ما لا تحتاجه، وبياناته تبقى محفوظة.</p><div class="chips">${Plan.SHOW.map(([k, t]) => `<button data-act="showKey" data-id="${k}" aria-pressed="${shown(k)}">${t}</button>`).join('')}</div><label class="sw"><input type="checkbox" data-in="d3" ${L.d3 ? 'checked' : ''}><span>المجسمات ثلاثية الأبعاد (أوقفها إن كان جهازك بطيئاً)</span></label><button class="btn" data-act="door" data-id="ask">${S.ans ? 'عدّل إجاباتي' : 'اسألني وابنِ معي'}</button></section></div>
    <section class="card"><h2>بياناتك</h2><p>${window.POS_SYNC ? 'خطتك تُحفظ في مساحتك الخاصة وتظهر في أجهزتك بنفس الحساب. صورة الخلفية ومواعيد Google تبقى على هذا الجهاز.' : window.POS_PUBLIC ? 'نسخة تجربة: خطتك في هذا المتصفح فقط ولا يراها أحد، ومسح بيانات المتصفح يمسحها.' : 'مسح بيانات المتصفح يمسح خطتك، فنزّل نسخة كل فترة.'}</p><div class="row">${window.POS_PUBLIC ? '' : '<button class="btn main" data-act="export">نزّل نسخة احتياطية</button>'}<button class="btn" data-act="import">استرجع نسخة</button><button class="btn" data-act="wipe">امسح كل شيء</button></div><input type="file" id="imp" accept=".json,application/json" hidden data-in="import"></section>`;
  }

  /* ---------- النوافذ ---------- */
  let lastFocus = null;
  function open(html, cls = '') {
    if (!$('#layer').innerHTML) lastFocus = document.activeElement;
    $('#layer').innerHTML = `<div class="scrim" data-act="scrim"><div class="sheet ${cls}" role="dialog" aria-modal="true" tabindex="-1">${html}</div></div>`;
    document.body.classList.add('locked'); const f = $('#layer [autofocus]') || $('#layer .sheet'); f.focus();
  }
  function close() { if (U.focus) { clearInterval(U.focus.t); U.focus = null; } U.modal = null; $('#layer').innerHTML = ''; document.body.classList.remove('locked'); if (lastFocus && lastFocus.isConnected) lastFocus.focus(); lastFocus = null; }
  const head = t => `<header><h2>${t}</h2><button type="button" class="btn round sm" data-act="close" aria-label="أغلق">${ic('x')}</button></header>`;
  const catPick = cur => `<fieldset class="catpick"><legend>اللون</legend>${St.S.cats.map(c => `<label style="--c:${c.color}"><input type="radio" name="cat" value="${esc(c.id)}" ${c.id === cur ? 'checked' : ''}><span>${esc(c.name)}</span></label>`).join('')}</fieldset>`;
  function itemForm(i, o = {}) { // i: بند موجود أو قيم ابتدائية؛ o.series: تعديل الروتين كله
    U.modal = { i, o }; const isNew = !i.id, rep = isNew ? !!o.rep : i.kind === 'routine' || o.series;
    open(`<form data-sub="item">${head(isNew ? 'أضف إلى يومك' : 'عدّل البند')}<label>ماذا؟<textarea rows="1" class="g" name="title" maxlength="120" required ${isNew ? 'autofocus' : ''} placeholder="مثل: تمرين">${esc(i.title || '')}</textarea></label>
    ${isNew || i.kind === 'event' || i.kind === 'allday' ? `<div class="seg2" role="radiogroup" aria-label="التكرار"><label><input type="radio" name="rep" value="0" ${rep ? '' : 'checked'} data-in="rep"><span>مرة واحدة</span></label><label><input type="radio" name="rep" value="1" ${rep ? 'checked' : ''} data-in="rep"><span>يتكرر كل أسبوع</span></label></div>` : ''}
    ${!isNew && i.kind === 'routine' && !o.series ? `<div class="seg2" role="radiogroup" aria-label="نطاق التعديل"><label><input type="radio" name="scope" value="day" checked data-in="scope"><span>${Ad.dateName(i.date)} فقط</span></label><label><input type="radio" name="scope" value="all" data-in="scope"><span>كل الأيام</span></label></div>` : ''}
    ${!isNew && !o.series && i.kind !== 'allday' ? `<div class="mvq"><span>انقله</span><button type="button" class="btn sm" data-act="mvq" data-id="hour">بعد ساعة</button><button type="button" class="btn sm" data-act="mvq" data-id="1">${i.date === St.today() ? 'بكرة' : 'اليوم التالي'}</button><button type="button" class="btn sm" data-act="mvq" data-id="7">بعد أسبوع</button></div>` : ''}
    <div class="two"><label data-show="date" ${rep ? 'hidden' : ''}>اليوم<input type="date" name="date" value="${i.date || curDate()}"></label><label data-show="time" ${i.kind === 'allday' ? 'hidden' : ''}>الوقت<input type="time" name="time" value="${i.time || ''}" required></label><label data-show="dur" ${i.kind === 'allday' ? 'hidden' : ''}>المدة بالدقائق<input type="number" name="dur" min="5" max="720" step="5" value="${i.dur || 30}" required></label></div>
    ${isNew || i.kind !== 'routine' ? `<label class="sw" data-show="ad" ${rep ? 'hidden' : ''}><input type="checkbox" name="ad" data-in="ad" ${i.kind === 'allday' ? 'checked' : ''}><span>طول اليوم، بلا وقت محدد</span></label>` : ''}
    <fieldset class="dayspick" data-show="days" ${(isNew && rep) || o.series ? '' : 'hidden'}><legend>الأيام</legend>${SHORT.map((d, n) => `<label><input type="checkbox" name="days" value="${n}" ${(i.days || [0, 1, 2, 3, 4, 5, 6]).includes(n) ? 'checked' : ''}><span>${d}</span></label>`).join('')}</fieldset>
    ${catPick(i.cat || St.S.cats[0].id)}<label class="sw"><input type="checkbox" name="fixed" ${i.flex === false ? 'checked' : ''}><span>وقته ثابت، لا يتحرك في الاقتراحات</span></label>
    <footer><button class="btn main">${isNew ? 'أضف' : 'احفظ'}</button>${isNew || o.series || i.kind === 'allday' ? '' : `<button type="button" class="btn" data-act="doneModal">${ic('check')}${i.done ? 'ألغِ الإنجاز' : 'أنجزته'}</button>`}${isNew ? '' : `<button type="button" class="btn" data-act="delItem">${ic('trash')}احذف</button>`}</footer>${isNew || i.kind === 'allday' ? '' : `<a class="glink" href="${esc(GCal.link(i, rep ? i.days : null))}" target="_blank" rel="noopener">أضفه إلى تقويم Google</a>`}</form>`);
  }
  function submitItem(f) {
    const d = new FormData(f), { i, o } = U.modal, v = { title: d.get('title').trim(), time: d.get('time'), dur: +d.get('dur'), cat: d.get('cat') || St.S.cats[0].id, flex: !d.get('fixed') }, days = d.getAll('days').map(Number), date = d.get('date');
    if (!v.title) return toast('اكتب اسم البند.');
    const all = o.series || d.get('scope') === 'all', rep = i.kind === 'event' || i.kind === 'allday' || !i.id ? d.get('rep') === '1' : all, ad = !rep && !!d.get('ad');
    if (rep && !days.length) return toast('اختر يوماً واحداً على الأقل.');
    if (!rep && !(i.kind === 'routine') && !St.isDate(date)) return toast('اختر التاريخ.');
    close(); const drop = s => { if (o.todo) s.todos = s.todos.filter(t => t.id !== o.todo); };
    if (ad) return edit(s => { const id = i.id || St.uid(); s.events = s.events.filter(e => e.id !== i.id); s.allday = s.allday.filter(e => e.id !== i.id); s.allday.push({ id, title: v.title, cat: v.cat, date }); drop(s); }, `«${v.title}» ${Ad.dateName(date)}، طول اليوم`);
    if (i.kind === 'allday') return edit(s => { s.allday = s.allday.filter(e => e.id !== i.id); if (rep) s.routine.push({ id: i.id, ...v, days, from: St.today() }); else s.events.push({ id: i.id, ...v, date }); }, 'حُفظ التعديل');
    if (!i.id) return run([{ op: rep ? 'add_routine' : 'add_event', ...v, days, date }, ...(o.todo ? [{ op: 'delete_todo', id: o.todo }] : [])], `أُضيف «${v.title}»`);
    edit(s => {
      if (i.kind === 'event' && rep) { s.events = s.events.filter(e => e.id !== i.id); s.routine.push({ id: St.uid(), ...v, days, from: St.today() }); return; }
      if (all) { Object.assign(s.routine.find(r => r.id === i.id), v, { days }); return; }
      if (i.kind === 'event') { const e = s.events.find(x => x.id === i.id); if (date !== e.date && s.done[e.date]) delete s.done[e.date][e.id]; if (e.sub && (e.date !== date || e.time !== v.time)) e.lock = true; Object.assign(e, v, { date }); return; }
      const same = v.title === i.title && v.cat === i.cat && v.flex === (i.flex !== false), ov = (s.over[i.date] = s.over[i.date] || {});
      if (same) ov[i.id] = { time: v.time, dur: v.dur };
      else { ov[i.id] = { skip: true }; const id = St.uid(); s.events.push({ id, ...v, date: i.date }); if (i.done) s.done[i.date][id] = true; }
    }, 'حُفظ التعديل');
  }
  function googleItem(i) { open(`${head(esc(i.title))}<p>${longDate(i.date)}، ${fmt(i.time)}، ${fmtDur(i.dur)}</p><p class="mut">هذا الموعد من Google، فتعديله وحذفه هناك.</p>${i.url ? `<footer><a class="btn main" href="${esc(i.url)}" target="_blank" rel="noopener">افتحه في Google</a></footer>` : ''}`); }
  function gcalForm() {
    const G = GCal.G, ago = G.at ? new Date(G.at).toLocaleString('ar-EG-u-nu-latn', { day: 'numeric', month: 'long', hour: 'numeric', minute: '2-digit' }) : '', n = G.events.length + G.allday.length;
    const send = [['push', 'مواعيدي الخاصة'], ['study', 'جلسات المذاكرة'], ['routine', 'روتيني الأسبوعي']].map(([k, t]) => `<label class="sw"><input type="checkbox" data-in="gSend" data-id="${k}" ${G[k] ? 'checked' : ''}><span>${t}</span></label>`).join('');
    const live = window.POS_FILE ? '<p>الربط المباشر لا يعمل من ملف. أدخل مواعيدك بملف من تحت، وكل موعد فيه زر يضيفه إلى Google.</p>' : window.POS_PUBLIC ? '<p>الربط المباشر غير متاح في نسخة التجربة. أدخل مواعيدك بملف من تحت، وكل موعد فيه زر يضيفه إلى Google.</p>' : window.POS_HOSTED ? '<p>الربط المباشر يعمل من نسخة الكمبيوتر فقط. هنا أدخل مواعيدك بملف من تحت، وكل موعد فيه زر يضيفه إلى Google.</p>' : !GCal.canLive() ? location.protocol === 'http:' ? '<p>Google لا يسمح بالربط من رابط الواي فاي. اربطه من الكمبيوتر، أو أدخل مواعيدك بملف من تحت.</p>' : '<p>Google لا يسمح بالربط من ملف مفتوح مباشرة. أغلق هذه الصفحة وافتح الموقع من ملف «تشغيل PERSONAL OS»، ويظهر زر الربط هنا.</p>'
      : G.client ? `<p>تختار حسابك في صفحة Google نفسها. كلمة مرورك لا تمر من هنا.</p><button class="btn main" data-act="gSync">${G.src === 'live' ? 'زامن الآن' : 'سجّل دخولك واربط تقويمك'}</button><h3>أرسل إلى Google</h3>${send}<p class="mut">ما تلغي اختياره يُحذف من Google إن كان الموقع هو من أرسله. مواعيدك الأصلية هناك لا تُمس.</p><button type="button" class="link" data-act="gReset">غيّر المعرّف</button>`
        : `<p>إعداد مجاني لمرة واحدة من صاحب الموقع، وبعده كل شخص يدخل بحسابه.</p><ol><li>افتح <a href="https://console.cloud.google.com/projectcreate" target="_blank" rel="noopener">Google Cloud</a> وأنشئ مشروعاً باسم PERSONAL OS.</li><li>فعّل <a href="https://console.cloud.google.com/apis/library/calendar-json.googleapis.com" target="_blank" rel="noopener">Google Calendar API</a> بزر Enable.</li><li>في <a href="https://console.cloud.google.com/auth/overview" target="_blank" rel="noopener">Google Auth Platform</a> اختر External، ثم أضف بريدك وبريد من يجرّب معك في Audience تحت Test users.</li><li>في <a href="https://console.cloud.google.com/auth/clients" target="_blank" rel="noopener">Clients</a> أنشئ عميلاً نوعه Web application، وفي Authorized JavaScript origins ضع <button type="button" class="link" data-act="gCopy" dir="ltr">${esc(location.origin)}</button></li><li>انسخ Client ID والصقه هنا. لا تلصق Client secret.</li></ol><label>Client ID<input id="gclient" dir="ltr" autocomplete="off" placeholder="....apps.googleusercontent.com"></label><button class="btn main" data-act="gClient">احفظ المعرّف</button>`;
    open(`${head('تقويم Google')}${G.at ? `<p class="okay">${ic('check')}${n} موعد من Google، آخر تحديث ${ago}</p>` : '<p>مواعيدك في Google تظهر بلون مختلف بجانب روتينك.</p>'}
    <section class="gbox"><h3>ربط مباشر</h3>${live}</section>
    <section class="gbox"><h3>بملف، بلا إعداد</h3><p>في Google: الإعدادات، ثم الاستيراد والتصدير، ثم تصدير. فك الضغط واختر ملفات ics هنا. والعكس: نزّل خطتك واستوردها هناك.</p><div class="row"><button class="btn" data-act="icsIn">أدخل مواعيد Google</button>${window.POS_PUBLIC ? '' : '<button class="btn" data-act="icsOut">نزّل خطتي لـ Google</button>'}</div><input type="file" id="ics" accept=".ics,text/calendar" multiple hidden data-in="ics"></section>
    ${n || G.src === 'live' ? '<button class="btn" data-act="gOff">افصل التقويم وأزل مواعيده من هنا</button>' : ''}`, 'gcal');
  }
  async function gSync(quiet) {
    try { if (!quiet) await GCal.connect(); const r = await GCal.sync(); if (!r) return; if (quiet) { if (!$('#layer').innerHTML) render(); return; } close(); render(); toast(`وصل ${r.pulled} موعد من Google${r.sent ? `، وأرسلت ${r.sent}` : ''}${r.removed ? `، وحذفت ${r.removed}` : ''}`); }
    catch (e) { if (quiet) return; if ($('.gcal')) gcalForm(); toast(e instanceof TypeError ? 'تعذّر الوصول إلى Google. تأكد من الإنترنت.' : e.message); }
  }
  setInterval(() => { if (GCal.live()) gSync(true); }, 300000);
  const doors = Doors({ mic, esc, ic, open, close, toast, themes: THEMES, applyLook: () => applyLook(), done: how => { applyLook(); go(how === 'self' ? 'week' : how === 'study' ? 'study' : 'home'); toast(how === 'self' ? 'اضغط أي وقت في التقويم لتضيف أول شيء.' : how === 'study' ? 'جدول مذاكرتك جاهز' : 'روتينك جاهز', how !== 'self'); } });
  /* ---------- دقيقة تنفّس ---------- */
  function breathe() {
    const end = Date.now() + 60000; open(`<div class="focus breath"><button class="btn round" data-act="close" aria-label="أغلق">${ic('x')}</button><h2>دقيقة تنفّس</h2><div class="air" aria-hidden="true"><i></i></div><p id="air" class="lead" aria-live="polite">خذ نفساً بهدوء</p><p class="mut">شهيق 4 ثوانٍ، وزفير 6. توقف إن أحسست بدوخة.</p></div>`, 'full');
    let was = ''; const tick = () => { if (!$('#air')) return clearInterval(U.focus && U.focus.t); const left = end - Date.now(), t = (60000 - left) % 10000, w = left <= 0 ? 'أحسنت. كيف تحس الآن؟' : t < 4000 ? 'شهيق' : 'زفير'; if (w !== was) { was = w; $('#air').textContent = w; } if (left <= 0) { $('.air').classList.add('end'); clearInterval(U.focus.t); } };
    U.focus = { t: setInterval(tick, 200) }; tick();
  }

  /* ---------- وضع المشي على الروتين ---------- */
  function focusMode(id, mins) {
    const T = St.today(), it = St.itemsFor(T).find(i => i.id === id); if (!it) return;
    if (U.focus) clearInterval(U.focus.t);
    const now = St.nowMin(), left = mins || (it.start <= now && it.end > now ? it.end - now : it.dur);
    U.focus = { id, end: Date.now() + left * 60000, total: (mins || it.dur) * 60000, paused: 0 };
    const list = St.itemsFor(T).filter(i => !i.done), nx = list.find(i => i.start > it.start && i.id !== id);
    open(`<div class="focus" style="${cv(it.cat)}"><button class="btn round" data-act="close" aria-label="أغلق">${ic('x')}</button><p>${St.catOf(it.cat).name ? esc(St.catOf(it.cat).name) : ''}</p><h2>${esc(it.title)}</h2><div class="timer"><svg viewBox="0 0 220 220" aria-hidden="true"><circle cx="110" cy="110" r="100"/><circle id="fring" class="v" cx="110" cy="110" r="100" transform="rotate(-90 110 110)"/></svg><div id="fdots"></div></div><div class="row c"><button class="btn" data-act="fpause">توقّف</button><button class="btn main" data-act="fdone" data-id="${id}" data-nx="${nx ? nx.id : ''}">${ic('check')}${nx ? 'تم، التالي' : 'تم'}</button><button class="btn" data-act="fplus">زد 5 دقائق</button></div>${nx ? `<p class="mut">بعده: ${esc(nx.title)}، ${fmt(nx.time)}</p>` : '<p class="mut">هذا آخر بند اليوم.</p>'}</div>`, 'full');
    const tick = () => { const F0 = U.focus; if (!F0) return; const ms = F0.paused || Math.max(0, F0.end - Date.now()), s = Math.ceil(ms / 1000), el = $('#fdots'); if (!el) return; el.innerHTML = dots(s >= 3600 ? `${Math.floor(s / 3600)}:${St.pad(Math.floor(s / 60) % 60)}` : `${Math.floor(s / 60)}:${St.pad(s % 60)}`, 'الوقت الباقي'); $('#fring').style.strokeDasharray = `${628 * Math.min(1, ms / F0.total)} 628`; if (!s && !F0.rang) { F0.rang = true; chime(); toast('انتهى الوقت'); } };
    U.focus.t = setInterval(tick, 500); U.focus.tick = tick; tick();
  }
  function chime() { try { const A = new AudioContext(); [523, 659, 784].forEach((f, i) => { const o = A.createOscillator(), g = A.createGain(); o.frequency.value = f; o.connect(g); g.connect(A.destination); const t = A.currentTime + i * .18; g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(.12, t + .02); g.gain.exponentialRampToValueAtTime(.001, t + .5); o.start(t); o.stop(t + .5); }); setTimeout(() => A.close(), 1500); } catch (e) { /* الصوت غير متاح */ } }

  /* ---------- المظهر ---------- */
  function applyLook() {
    const L = St.S.look, d = document.documentElement; d.dataset.theme = THEMES.some(t => t[0] === L.theme) ? L.theme : 'ember';
    const b = $('#backdrop'), ph = L.bg === 'photo' ? localStorage.getItem(St.PHOTO_KEY) : null; b.dataset.bg = L.bg === 'photo' && !ph ? 'theme' : L.bg;
    b.style.backgroundImage = ph && /^data:image\/jpeg;base64,[A-Za-z0-9+/=]+$/.test(ph) ? `url(${ph})` : ''; b.style.filter = `blur(${+L.blur || 0}px) brightness(${+L.bright || 100}%)`;
    d.style.setProperty('--dim', (+L.dim || 0) / 100); d.style.setProperty('--glass', (+L.glass || 55) + '%');
    if (window.Scene3D) { Scene3D.set(!!L.d3); Scene3D.repaint(); d.classList.toggle('d3', !!L.d3 && Scene3D.ok); }
    $('meta[name=theme-color]').content = (THEMES.find(t => t[0] === d.dataset.theme) || THEMES[0])[2];
  }

  /* ---------- الرسم ---------- */
  const VIEWS = { home: vHome, today: vToday, week: vWeek, routine: vRoutine, coach: vCoach, study: vStudy, goals: vGoals, map: vMap, notes: vNotes, me: vMe };
  function render() {
    const a = document.activeElement, k = a && a.closest('#view') && (a.dataset.act || a.dataset.in) ? `[data-${a.dataset.act ? 'act' : 'in'}="${a.dataset.act || a.dataset.in}"]${a.dataset.id !== undefined ? `[data-id="${CSS.escape(a.dataset.id)}"]` : ''}${a.dataset.n !== undefined ? `[data-n="${a.dataset.n}"]` : ''}` : null;
    const drafts = [...document.querySelectorAll('#view form')].map(f => [f.dataset.sub + (f.dataset.id || ''), f.elements.t && f.elements.t.value]), wk = $('.weekcard') && $('.weekcard').scrollLeft;
    renderNav(); $('#view').innerHTML = VIEWS[U.view](); document.title = TITLES[U.view] + ' | روتيني';
    for (const [id, v] of drafts) if (v) { const f = [...document.querySelectorAll('#view form')].find(x => x.dataset.sub + (x.dataset.id || '') === id); if (f && f.elements.t) f.elements.t.value = v; }
    if (window.Scene3D && !$('#layer .start')) Scene3D.mount($('#view'));
    fitMap(); const y = $('.yearwrap'), ny = $('.year .now'); if (y && ny) y.scrollLeft += ny.getBoundingClientRect().left - y.getBoundingClientRect().left - 12;
    if (wk && $('.weekcard')) $('.weekcard').scrollLeft = wk;
    if (k) { const e = $('#view').querySelector(k); if (e) e.focus({ preventScroll: true }); }
  }
  // الخريطة تصغر لتظهر كاملة، ثم تُمرَّر إن صارت أصغر من أن تُقرأ
  function fitMap() { const w = $('.mapwrap'), b = $('.mapbox'); if (!w) return; b.style.zoom = Math.max(.8, Math.min(1, w.clientWidth / parseFloat(b.style.width))); w.scrollLeft = innerWidth >= 1000 ? (w.scrollWidth - w.clientWidth) / 2 : w.scrollWidth; }
  let wideMap = innerWidth >= 1000; addEventListener('resize', () => { if (U.view === 'map' && wideMap !== innerWidth >= 1000) { wideMap = innerWidth >= 1000; render(); } fitMap(); });
  function go(v) {
    U.view = VIEWS[v] ? v : 'home'; U.arr = false; if (U.view === 'home') U.date = null; if (location.hash.slice(1) !== U.view) history.replaceState(null, '', '#' + U.view);
    $('#view').innerHTML = ''; render(); scrollTo(0, 0);
    if (v === 'coach') bottom();
    const c = $('.weekcard'), n = $('.wkhead .now'); if (c && n && c.scrollWidth > c.clientWidth) c.scrollLeft += n.getBoundingClientRect().right - c.getBoundingClientRect().right + 12;
  }
  const lg = (patch, key) => { const d = curDate(); St.change(() => St.setLog(d, patch(St.logOf(d)))); render(); if (key) pop(key); };
  const pop = s => { const e = $(s); if (e) e.classList.add('pop'); };
  const findItem = (id, day) => St.itemsFor(day || curDate()).find(i => i.id === id);

  async function saveFile(filename, text, type) {
    if (window.POS_HOSTED) { try { const d = await window.claude.use('downloads'); if (!d) throw 0; await d.save({ filename, data: new Blob([text], { type }) }); toast('نزل الملف'); } catch (e) { toast('لم ينزل الملف. جرّب من متصفح الكمبيوتر.'); } return; }
    const a = document.createElement('a'); a.href = URL.createObjectURL(new Blob([text], { type })); a.download = filename; a.click(); setTimeout(() => URL.revokeObjectURL(a.href), 1000); toast('نزل ملف ' + filename);
  }
  const planIt = (title, cat, o = {}) => { const T = St.today(), t = St.freeSlot(T, 30, St.nowMin() + 5), d = t ? T : St.addDays(T, 1); itemForm({ title, cat, date: d, time: t || St.freeSlot(d, 30) || '09:00' }, o); };
  const themeBtns = () => `<div class="themes">${THEMES.map(([id, t, a, b, c]) => `<button data-act="theme" data-id="${id}" aria-pressed="${St.S.look.theme === id}"><i style="background:radial-gradient(circle at 25% 20%,${b},${a} 75%)"><u style="background:${c}"></u></i><span>${t}</span></button>`).join('')}</div>`;
  const palette = () => open(`${head('ألوان الموقع')}${themeBtns()}`, 'pal');
  const A = {
    tower: e => { U.tower = U.tower === e.dataset.id ? null : e.dataset.id; $('#city').innerHTML = citySvg(); $('#cityCap').innerHTML = cityCap(); },
    go: e => { $('#layer').innerHTML && close(); go(e.dataset.id); }, more: () => open(`${head('المزيد')}<div class="moregrid">${nav().slice(4).map(([id, t]) => `<button data-act="go" data-id="${id}">${ic(id)}<span>${t}</span></button>`).join('')}</div>`),
    close, scrim: (e, ev) => { if (ev.target === e && St.S.onboarded) close(); }, undo: () => { if (St.undo()) { applyLook(); render(); toast('تراجعت عن آخر تغيير'); } },
    day: e => { U.date = e.dataset.id && e.dataset.id !== St.today() ? e.dataset.id : null; render(); }, openDay: e => { U.date = e.dataset.id === St.today() ? null : e.dataset.id; go('today'); },
    add: e => { const d = curDate(); itemForm({ time: St.freeSlot(d, 30, d === St.today() ? St.nowMin() : undefined) || '09:00', date: d }, { rep: !!e.dataset.rep }); },
    editItem: e => { const day = e.dataset.day || curDate(), i = findItem(e.dataset.id, day); if (i && i.kind === 'google') return googleItem(i); if (i) itemForm({ ...i, days: (St.S.routine.find(r => r.id === i.id) || {}).days }); },
    editRoutine: e => { const r = St.S.routine.find(x => x.id === e.dataset.id); if (r) itemForm({ ...r, kind: 'routine' }, { series: true }); },
    delItem: () => { const { i, o } = U.modal; if (i.kind === 'allday') { close(); return edit(s => { s.allday = s.allday.filter(e => e.id !== i.id); }, `حُذف «${i.title}»`); } const sc = $('#layer [name=scope]:checked'), all = o.series || (sc && sc.value === 'all'); close(); run([all ? { op: 'delete_routine', id: i.id } : { op: 'skip_item', id: i.id, date: i.date }], `حُذف «${i.title}»`); },
    editAd: e => { const x = St.S.allday.find(q => q.id === e.dataset.id); if (x) itemForm({ ...x, kind: 'allday', time: '09:00', dur: 60 }); },
    doneModal: () => { const { i } = U.modal; close(); run([{ op: 'done_item', id: i.id, date: i.date, value: !i.done }], i.done ? 'أُلغي الإنجاز' : 'أحسنت'); },
    mvq: e => { const { i } = U.modal, k = e.dataset.id, h = k === 'hour'; if (h && i.end + 60 > St.sleepMin()) return toast('بعد ساعة يصير وقت نومك. انقله إلى بكرة.'); const day = h ? i.date : St.addDays(i.date, +k), t = h ? St.toTime(i.start + 60) : i.time; close(); run([{ op: 'move_item', id: i.id, from: i.date, date: day, time: t }], `نُقل إلى ${Ad.dateName(day)} ${fmt(t)}`); },
    todoPlan: e => { const t = St.S.todos.find(x => x.id === e.dataset.id); planIt(t.title, t.cat, { todo: t.id }); },
    fill: e => { const i = $('.quick [name=t]'); i.value = e.dataset.q; i.focus(); }, palette: () => palette(),
    install: (e, ev) => { const help = () => open(`${head('ثبّت التطبيق')}${Install.list(true)}`), door = e.tagName === 'SUMMARY'; if (Install.ready()) { ev.preventDefault(); return Install.prompt(door ? () => { e.parentNode.open = true; } : help); } if (!door) help(); },
    installNo: () => { Install.later(); render(); toast('تلقاه في صفحة «أنا» متى ما بغيت.'); },
    arr: () => { U.arr = !U.arr; render(); scrollTo(0, 0); if (!U.arr) toast('انحفظ ترتيب صفحتك'); }, arrReset: () => { edit(s => Arrange.reset(s), 'رجع الترتيب الأصلي'); },
    arrStep: e => { const k = e.dataset.id, n = e.dataset.n; St.change(s => Arrange.save(s, Arrange.step([...document.querySelectorAll('.dash.arr .dcol')].map(c => [...c.querySelectorAll('.tile')].map(t => t.dataset.id)), k, +n)), false); render(); const q = $(`.tile[data-id="${k}"]`), b = q && (q.querySelector(`[data-n="${n}"]:not(:disabled)`) || q.querySelector('button:not(:disabled)')); if (b) { b.focus({ preventScroll: true }); q.scrollIntoView({ block: 'nearest' }); } },
    sleepSet: e => lg(l => ({ sleep: l.sleep === +e.dataset.n ? null : +e.dataset.n })), sleepAt: () => open(`<form data-sub="sleepAt">${head('كم نمت؟')}<div class="two"><label>نمت الساعة<input type="time" name="a" value="${St.S.sleep}" required></label><label>صحيت الساعة<input type="time" name="b" value="${St.S.wake}" required></label></div><footer><button class="btn main">احسب واحفظ</button></footer></form>`),
    mv: e => lg(l => ({ move: Math.max(0, Math.min(600, (l.move || 0) + +e.dataset.n)) })),
    slip: e => edit(s => { const q = s.quits.find(x => x.id === e.dataset.id); q.best = Math.max(q.best || 0, quitDays(q)); q.start = St.today(); }, 'عادي، نبدأ من جديد. أفضل رقم محفوظ.'), delQuit: e => edit(s => { s.quits = s.quits.filter(q => q.id !== e.dataset.id); }, 'حُذفت'),
    brief: () => open(`${head('ملخص سنتي')}<p>انسخه والصقه في Claude ليسألك ويكمل معك. لا يُرسل شيء من هنا، أنت من ينسخه.</p><textarea id="brieft" rows="12" readonly aria-label="ملخص سنتي">${esc(brief())}</textarea><footer><button class="btn main" data-act="copyBrief">انسخ الملخص</button></footer>`),
    copyBrief: () => { const t = $('#brieft'), old = () => { t.focus(); t.select(); return document.execCommand('copy') ? toast('نُسخ. الصقه في Claude.') : toast('حدّد النص وانسخه يدوياً.'); }; navigator.clipboard && window.isSecureContext ? navigator.clipboard.writeText(t.value).then(() => toast('نُسخ. الصقه في Claude.'), old) : old(); },
    idea: e => { MP.openIdea(e.dataset.id); go('map'); }, goalMap: e => { MP.openIdea(MP.fromGoal(St.S.goals.find(g => g.id === e.dataset.id))); go('map'); },
    ideaNew: () => open(`<form data-sub="idea">${head('فكرة جديدة')}<label>اسمها<textarea rows="1" class="g" name="t" maxlength="40" required autofocus placeholder="مثل: الرياضة"></textarea></label><p class="tag">اقتراح</p><div class="chips">${MP.SUG.filter(x => !MP.kids(null).some(n => n.title === x)).map(x => `<button type="button" data-act="ideaSug" data-q="${x}">${x}</button>`).join('')}</div><footer><button class="btn main">أضفها وافتحها</button></footer></form>`), ideaSug: e => { const i = $('#layer [name=t]'); i.value = e.dataset.q; i.focus(); },
    nodeAdd: e => { const n = MP.find(e.dataset.id); U.modal = { p: n.id }; open(`<form data-sub="nodeAdd">${head('أضف تحت «' + esc(n.title) + '»')}<label>كل سطر فرع<textarea name="t" rows="4" maxlength="600" required autofocus placeholder="${n.parent ? 'خطوة أصغر' : 'مثل:&#10;جري&#10;سباحة'}"></textarea></label><div class="row">${mic()}<button class="btn main">أضف</button></div></form>`); },
    nodeFold: e => { const id = e.dataset.id || U.modal.n; MP.shut.has(id) ? MP.shut.delete(id) : MP.shut.add(id); if ($('#layer').innerHTML) close(); render(); },
    nodeEdit: e => { const n = MP.find(e.dataset.id), k = n && MP.kids(n.id).length; U.modal = { n: n ? n.id : null }; open(`<form data-sub="nodeSave">${head(n ? 'عدّل الفرع' : 'اسم المركز')}<label>الاسم<textarea rows="1" class="g" name="title" maxlength="50" required>${esc(n ? n.title : St.S.map.title)}</textarea></label>${n ? `<div class="acts"><button type="button" class="btn" data-act="nodeAdd" data-id="${n.id}">${ic('plus')}أضف تحته</button><button type="button" class="btn" data-act="nodeDay">${ic('week')}ضعه في يومي</button>${n.parent ? `<button type="button" class="btn" data-act="nodeDone">${ic('check')}${n.done ? 'ألغِ الإنجاز' : 'أنجزته'}</button>` : ''}<button type="button" class="btn" data-act="nodeGoal" data-id="${n.id}">${ic('goals')}حوّله إلى هدف</button>${n.parent && k ? `<button type="button" class="btn" data-act="nodeFold">${MP.shut.has(n.id) ? 'افتح فروعه' : 'اطوِ فروعه'}</button>` : ''}<button type="button" class="btn" data-act="delNode">${ic('trash')}احذفه${k ? ' وما تحته' : ''}</button></div>` : ''}<footer><button class="btn main">احفظ</button></footer></form>`); },
    nodeDay: () => { const n = MP.find(U.modal.n); close(); planIt(n.title, Parse.guessCat(n.title)); }, nodeDone: () => { const id = U.modal.n; close(); edit(s => { const n = s.map.nodes.find(x => x.id === id); n.done = !n.done; }, 'حُفظ'); },
    doneItem: e => { const d = curDate(), i = findItem(e.dataset.id); St.applyOps([{ op: 'done_item', id: i.id, date: d, value: !i.done }]); render(); if (!i.done) pop(`.tick[data-id="${i.id}"]`); },
    moveTo: e => run([{ op: 'move_item', id: e.dataset.id, from: St.today(), time: e.dataset.t }], `نُقل إلى ${fmt(e.dataset.t)}`), skip: e => run([{ op: 'skip_item', id: e.dataset.id, date: St.today() }], 'تخطيته اليوم'),
    shift: () => open(`${head('أزِح الباقي')}<p>أؤخر كل بند مرن لم يبدأ بعد. الثابت يبقى مكانه.</p><div class="row">${[15, 30, 60].map(n => `<button class="btn main" data-act="doShift" data-n="${n}">${fmtDur(n)}</button>`).join('')}</div>`),
    doShift: e => { const n = +e.dataset.n, T = St.today(), ops = St.itemsFor(T).filter(i => !i.done && i.flex !== false && i.start > St.nowMin() && i.start + n + i.dur <= Math.max(St.sleepMin(), 0)).map(i => ({ op: 'move_item', id: i.id, from: T, time: St.toTime(i.start + n) })); close(); ops.length ? run(ops, `أخّرت ${nItems(ops.length)} ${fmtDur(n)}`) : toast('لا يوجد بند مرن باقٍ يمكن تأخيره قبل نومك.'); },
    quick: e => tell(e.dataset.q), ask: e => { go('coach'); ask(e.dataset.q); }, say: e => ask(e.dataset.q),
    replan: () => { const n = St.applyOps([{ op: 'study_plan' }]); render(); if (!n) return; const m = St.S.study.short; toast(m.length ? `وزّعتها، والوقت ينقصه ${fmtDur(m.reduce((a, x) => a + x.min, 0))}` : 'وزّعت الجلسات على وقتك الفاضي', true); }, dropMissed: () => { const x = new Set(Plan.missed().map(e => e.id)); edit(s => { for (const e of s.events) if (x.has(e.id)) e.missed = true; }, 'تركتها كما هي'); },
    habitOn: e => { St.applyOps([{ op: 'done_habit', id: e.dataset.id, date: e.dataset.n, value: e.getAttribute('aria-pressed') !== 'true' }]); render(); }, breathe: () => breathe(), focus5: e => focusMode(e.dataset.id, 5), d3: () => {},
    accept: e => { const m = St.S.chat[+e.dataset.n]; if (!m || m.state) return; const n = St.applyOps(m.ops); if (!n) { St.change(s => { s.chat[+e.dataset.n].state = 'no'; }, false); render(); return toast('لم يعد هذا الاقتراح ممكناً. اطلب غيره.'); } St.change(s => { s.chat[+e.dataset.n].state = 'done'; }, false); render(); toast('طُبّق على خطتك', true); },
    decline: e => { St.change(s => { s.chat[+e.dataset.n].state = 'no'; }, false); render(); }, clearChat: () => edit(s => { s.chat = []; }, 'مُسحت المحادثة'),
    energy: e => lg(l => ({ energy: l.energy === +e.dataset.n ? null : +e.dataset.n })), topDone: e => lg(l => { const t = topOf(l), n = +e.dataset.id; t[n].done = !t[n].done; return { top: t }; }),
    water: e => lg(l => ({ water: Math.max(0, Math.min(30, (l.water || 0) + +e.dataset.n)) })), sleep: e => lg(l => ({ sleep: Math.max(0, Math.min(16, (l.sleep ?? St.S.targets.sleep) + (l.sleep == null ? 0 : +e.dataset.n))) })), pages: e => lg(l => ({ pages: Math.max(0, (l.pages || 0) + +e.dataset.n) })), mood: e => lg(l => ({ mood: l.mood === +e.dataset.n ? null : +e.dataset.n })),
    habit: e => { const d = curDate(), on = !!(St.logOf(d).habits || {})[e.dataset.id]; St.applyOps([{ op: 'done_habit', id: e.dataset.id, date: d, value: !on }]); render(); if (!on) pop(`.tick[data-id="${e.dataset.id}"]`); },
    editHabit: e => { const h = St.S.habits.find(x => x.id === e.dataset.id); U.modal = { h }; open(`<form data-sub="editHabit">${head('عدّل العادة')}<label>الاسم<textarea rows="1" class="g" name="title" maxlength="80" required>${esc(h.title)}</textarea></label>${catPick(h.cat)}<footer><button class="btn main">احفظ</button><button type="button" class="btn" data-act="delHabit">${ic('trash')}احذف</button></footer></form>`); }, delHabit: () => { const id = U.modal.h.id; close(); edit(s => { s.habits = s.habits.filter(h => h.id !== id); }, 'حُذفت العادة'); },
    todo: e => edit(s => { const t = s.todos.find(x => x.id === e.dataset.id); t.done = !t.done; t.at = curDate(); }), delTodo: e => edit(s => { s.todos = s.todos.filter(x => x.id !== e.dataset.id); }, 'حُذفت المهمة'),
    slot: (e, ev) => { if (ev.target !== e) return; const m = Math.floor((ev.clientY - e.getBoundingClientRect().top) / PX / 30) * 30 + U.wk.a; itemForm({ date: e.dataset.day, time: St.toTime(m) }); }, wk: e => { const n = +e.dataset.n, b = U.week || St.today(); if (!n) U.week = null; else if (U.cal === 'month') { const d = St.fromKey(b.slice(0, 8) + '01'); d.setMonth(d.getMonth() + n); U.week = St.dkey(d); } else U.week = St.addDays(b, n * ({ three: 3, day: 1, list: 30 }[U.cal] || 7)); render(); },
    cal: e => { U.cal = e.dataset.id; render(); }, year: e => { U.year = +e.dataset.n; render(); }, gcal: () => gcalForm(),
    newNote: () => { go('notes'); A.addNote(); }, openNote: e => { U.note = e.dataset.id; go('notes'); },
    gClient: () => { const v = $('#gclient').value.trim(); if (!GCal.isClient(v)) return toast('المعرّف ينتهي بـ .apps.googleusercontent.com'); GCal.G.client = v; GCal.save(); gcalForm(); },
    gReset: () => { GCal.off(); GCal.G.client = ''; GCal.save(); render(); gcalForm(); }, gSync: e => { e.disabled = true; e.textContent = 'أزامن...'; gSync(); }, gOff: () => { GCal.off(); render(); gcalForm(); toast('فُصل التقويم. مواعيدك في Google باقية.'); }, gCopy: () => navigator.clipboard.writeText(location.origin).then(() => toast('نُسخ'), () => toast('انسخه يدوياً.')),
    icsOut: () => saveFile('personal-os.ics', GCal.toIcs(), 'text/calendar'), icsIn: () => $('#ics').click(),
    ...doors.act, addCat: () => edit(s => { s.cats.push({ id: St.uid(), name: 'جانب جديد', color: '#7fd4ff' }); }), delCat: e => edit(s => { const id = e.dataset.id; s.cats = s.cats.filter(c => c.id !== id); for (const l of [s.routine, s.events, s.habits, s.todos, s.goals, s.challenges]) for (const x of l) if (x.cat === id) x.cat = s.cats[0].id; }, 'حُذف الجانب وانتقلت بنوده إلى أول لون'),
    step: e => edit(s => { const x = s.goals.find(g => g.id === e.dataset.g).steps.find(p => p.id === e.dataset.id); x.done = !x.done; }), delGoal: e => edit(s => { s.goals = s.goals.filter(g => g.id !== e.dataset.id); }, 'حُذف الهدف'),
    stepToday: e => { const g = St.S.goals.find(x => x.id === e.dataset.g), x = g.steps.find(p => p.id === e.dataset.id), T = St.today(), t = St.freeSlot(T, 30, St.nowMin() + 5); t ? run([{ op: 'add_event', title: x.title, date: T, time: t, dur: 30, cat: g.cat }], `وضعتها اليوم ${fmt(t)}`) : run([{ op: 'add_event', title: x.title, date: St.addDays(T, 1), dur: 30, cat: g.cat }], 'اليوم ممتلئ، وضعتها بكرة'); },
    startCh: e => { const c = CH[+e.dataset.n]; edit(s => { s.challenges.push({ id: St.uid(), title: c[0], days: c[1], cat: s.cats.some(x => x.id === c[3]) ? c[3] : s.cats[0].id, marks: {} }); }, `بدأ تحدي «${c[0]}»`); }, markCh: e => edit(s => { const c = s.challenges.find(x => x.id === e.dataset.id), T = St.today(); if (c.marks[T]) delete c.marks[T]; else c.marks[T] = 1; }), delCh: e => edit(s => { s.challenges = s.challenges.filter(c => c.id !== e.dataset.id); }, 'حُذف التحدي'),
    delNode: () => { const id = U.modal.n; close(); edit(s => { const kill = new Set([id]); let n; do { n = kill.size; s.map.nodes.forEach(x => kill.has(x.parent) && kill.add(x.id)); } while (kill.size > n); s.map.nodes = s.map.nodes.filter(x => !kill.has(x.id)); }, 'حُذف الفرع وما تحته'); },
    nodeGoal: e => { const n = MP.find(e.dataset.id); if ($('#layer').innerHTML) close(); if (St.S.goals.some(g => g.title.trim() === n.title.trim())) return toast('عندك هدف بهذا الاسم في صفحة السنة.'); run([{ op: 'add_goal', title: n.title, cat: Parse.guessCat(n.title), steps: St.S.map.nodes.filter(x => x.parent === n.id).map(x => x.title) }], `صار «${n.title}» هدفاً`); },
    addNote: () => { const id = St.uid(); U.note = id; edit(s => { s.notes.unshift({ id, title: '', body: '', at: Date.now() }); }); $('.note textarea.g').focus(); }, note: e => { U.note = e.dataset.id; render(); }, delNote: e => { U.note = null; edit(s => { s.notes = s.notes.filter(n => n.id !== e.dataset.id); }, 'حُذفت الملاحظة'); },
    notePlan: e => { const n = St.S.notes.find(x => x.id === e.dataset.id), ops = (n.body || '').split('\n').map(x => x.trim()).filter(Boolean).slice(0, 30).map(l => Parse.toOp(Parse.parse(l))).filter(Boolean); ops.length ? run(ops, `أضفت ${nItems(ops.length)} من الملاحظة`) : toast('اكتب كل بند في سطر أولاً.'); },
    theme: e => { St.change(s => { s.look.theme = e.dataset.id; }, false); applyLook(); render(); if ($('#layer .pal')) palette(); }, bg: e => { if (e.dataset.id === 'photo') return $('#photo').click(); St.change(s => { s.look.bg = e.dataset.id; }, false); applyLook(); render(); }, resetLook: () => { St.change(s => { s.look = St.sanitize({}).look; }, false); applyLook(); render(); },
    showKey: e => edit(s => { const k = e.dataset.id, i = s.show.indexOf(k); i < 0 ? s.show.push(k) : s.show.splice(i, 1); }),
    export: () => saveFile(`personal-os-${St.today()}.json`, JSON.stringify(St.S, null, 1), 'application/json'), import: () => $('#imp').click(),
    wipe: () => open(`${head('امسح كل شيء؟')}<p>يُحذف روتينك وسجلك وملاحظاتك ${window.POS_SYNC ? 'من كل أجهزتك' : 'من هذا المتصفح'}، ولا يمكن التراجع. نزّل نسخة أولاً إن كنت تحتاجها.</p><footer><button class="btn danger" data-act="doWipe">امسح كل شيء</button><button class="btn" data-act="close">إلغاء</button></footer>`), doWipe: () => { St.reset(); localStorage.removeItem(St.PHOTO_KEY); close(); GCal.wipe(); applyLook(); go('home'); doors.start(); },
    focus: e => focusMode(e.dataset.id), fdone: e => { const nx = e.dataset.nx; St.applyOps([{ op: 'done_item', id: e.dataset.id, date: St.today() }]); if (nx) { render(); focusMode(nx); } else { close(); render(); toast('أحسنت، انتهيت من آخر بند'); } },
    fpause: e => { const f = U.focus; if (f.paused) { f.end = Date.now() + f.paused; f.paused = 0; e.textContent = 'توقّف'; } else { f.paused = Math.max(1, f.end - Date.now()); e.textContent = 'أكمل'; } f.tick(); }, fplus: () => { const f = U.focus; if (f.paused) f.paused += 300000; else f.end = Math.max(Date.now(), f.end) + 300000; f.total = Math.max(f.total, f.paused || f.end - Date.now()); f.rang = false; f.tick(); },
    // يكتب أثناء الكلام: في المربعات الكبيرة كل جملة سطر، والضغط ثانية يوقف
    mic: e => {
      if (U.rec) return U.rec.stop();
      const inp = e.closest('form').elements.t, big = inp.tagName === 'TEXTAREA', r = U.rec = new SR(), base = inp.value.trim(), sep = big ? '\n' : ' ', lab = e.querySelector('span');
      r.lang = 'ar-SA'; r.interimResults = true; r.continuous = big && !/Android/i.test(navigator.userAgent); e.classList.add('live'); e.setAttribute('aria-pressed', 'true'); if (lab) lab.textContent = 'أسمعك، اضغط للإيقاف';
      r.onresult = v => { if (!inp.isConnected) return r.abort(); inp.value = [base, ...[...v.results].map(x => x[0].transcript.trim())].filter(Boolean).join(sep); inp.dispatchEvent(new Event('input', { bubbles: true })); inp.scrollTop = inp.scrollHeight; };
      r.onerror = v => { if (v.error !== 'aborted') toast(v.error === 'not-allowed' ? (window.POS_HOSTED ? 'المايك غير متاح هنا. افتح الرابط في متصفح الجوال واسمح به، أو استخدم مايك لوحة المفاتيح.' : 'اسمح للمتصفح باستخدام الميكروفون.') : v.error === 'network' ? 'الكتابة بالصوت تحتاج إنترنت.' : 'لم أسمع شيئاً. حاول ثانية أو اكتبها.'); };
      r.onend = () => { U.rec = null; e.classList.remove('live'); e.setAttribute('aria-pressed', 'false'); if (lab) lab.textContent = 'تكلّم وأنا أكتب'; }; r.start();
    }
  };
  const SUB = {
    tell: f => { const v = f.elements.t.value; f.reset(); tell(v); }, ask: f => { const v = f.elements.t.value; f.reset(); ask(v); }, item: submitItem, qNext: () => doors.next(),
    habit: f => { const t = f.elements.t.value; f.reset(); run([{ op: 'add_habit', title: t, cat: Parse.guessCat(t) }], 'أُضيفت العادة'); }, todo: f => { const t = f.elements.t.value; f.reset(); run([{ op: 'add_todo', title: t, cat: Parse.guessCat(t) }], 'أُضيفت المهمة'); },
    goal: f => { const t = f.elements.t.value; f.reset(); run([{ op: 'add_goal', title: t, cat: Parse.guessCat(t) }], 'أُضيف الهدف'); }, step: f => { const t = f.elements.t.value.trim(); f.reset(); if (t) edit(s => { s.goals.find(g => g.id === f.dataset.id).steps.push({ id: St.uid(), title: t, done: false }); }); },
    idea: f => { const t = f.elements.t.value.trim(), id = St.uid(); if (!t) return; close(); St.change(s => { s.map.nodes.push({ id, parent: null, title: t }); }); MP.openIdea(id); render(); },
    nodeAdd: f => { const p = U.modal.p, L = f.elements.t.value.split('\n').map(x => x.trim().slice(0, 50)).filter(Boolean).slice(0, 20); if (!L.length) return; close(); MP.shut.delete(p); edit(s => { for (const title of L) s.map.nodes.push({ id: St.uid(), parent: p, title }); }, `أُضيف ${count(L.length, 'فرع واحد', 'فرعان', 'فروع', 'فرعاً')}`); },
    nodeSave: f => { const t = f.elements.title.value.trim(), id = U.modal.n; close(); if (t) edit(s => { const n = s.map.nodes.find(x => x.id === id); if (n) n.title = t; else s.map.title = t; }); },
    sleepAt: f => { const a = St.toMin(f.elements.a.value), b = St.toMin(f.elements.b.value), m = (b - a + 1440) % 1440; if (!m || m > 960) return toast('راجع الوقتين: النوم أكثر من 16 ساعة أو صفر.'); close(); lg(() => ({ sleep: Math.round(m / 15) / 4 })); toast('نمت ' + hours(Math.round(m / 15) / 4)); },
    quit: f => { const t = f.elements.t.value.trim(); f.reset(); if (t) edit(s => { s.quits.push({ id: St.uid(), title: t, start: St.today(), best: 0 }); }, 'بدأ العدّ من اليوم'); },
    editHabit: f => { const d = new FormData(f), id = U.modal.h.id; close(); edit(s => { Object.assign(s.habits.find(h => h.id === id), { title: d.get('title').trim() || 'عادة', cat: d.get('cat') }); }, 'حُفظ التعديل'); }
  };
  const show = (k, on) => { const e = $(`#layer [data-show="${k}"]`); if (e) e.hidden = !on; };
  // أثناء الكتابة أو السحب: نحفظ بلا إعادة رسم
  const LIVE = {
    top: e => St.change(() => { const d = curDate(), t = topOf(St.logOf(d)), n = +e.dataset.id; t[n].t = e.value; if (!e.value.trim()) t[n].done = false; St.setLog(d, { top: t }); }, false), word: e => St.change(s => { s.years[e.dataset.id] = { ...yearOf(e.dataset.id), word: e.value }; }, false), month: e => St.change(s => { const y = yearOf(e.dataset.id), m = Array.from({ length: 12 }, (_, i) => y.months[i] || ''); m[+e.dataset.n] = e.value; s.years[e.dataset.id] = { ...y, months: m }; }, false),
    line: e => St.change(() => St.setLog(curDate(), { line: e.value }), false), noteTitle: e => St.change(s => { s.notes.find(n => n.id === e.dataset.id).title = e.value; }, false), noteBody: e => St.change(s => { s.notes.find(n => n.id === e.dataset.id).body = e.value; }, false),
    wheel: e => setWheel(e.dataset.id, +e.value), reading: e => St.change(s => { s.reading = e.value; }, false), ad: e => { show('time', !e.checked); show('dur', !e.checked); }, look: e => { St.change(s => { s.look[e.dataset.id] = +e.value; }, false); e.nextElementSibling.textContent = e.value + (e.dataset.id === 'blur' ? 'px' : '%'); applyLook(); },
    slide: e => e.style.setProperty('--p', e.value + '%'), rep: e => { const r = e.value === '1', a = $('#layer [name=ad]'); show('days', r); show('date', !r); show('ad', !r); show('time', r || !(a && a.checked)); show('dur', r || !(a && a.checked)); }, scope: e => show('days', e.value === 'all'), q: e => doors.live(e)
  };
  const CHG = {
    top: () => render(), gSend: e => { GCal.G[e.dataset.id] = e.checked; GCal.save(); },
    ics: async e => { try { const r = GCal.importIcs(await Promise.all([...e.files].map(f => f.text()))); close(); render(); toast(!r.saved ? 'المواعيد أكثر من مساحة المتصفح، ولن تبقى بعد إغلاقه.' : `دخل ${r.n} موعد من Google${r.skipped ? `، و${r.skipped} بتكرار معقد ظهر أول مرة فقط` : ''}`); } catch (x) { toast('هذا ليس ملف تقويم ics. فك الضغط أولاً ثم اختر ملفاً ينتهي بـ .ics'); } },
    slide: e => { if (+e.value >= 88) { St.applyOps([{ op: 'done_item', id: e.dataset.id, date: curDate() }]); render(); toast('أحسنت، تمت الحركة', true); } else { e.value = 0; e.style.setProperty('--p', '0%'); } },
    noteTitle: () => render(), wheel: () => render(), catColor: e => edit(s => { s.cats.find(c => c.id === e.dataset.id).color = e.value; }), catName: e => edit(s => { s.cats.find(c => c.id === e.dataset.id).name = e.value.trim() || 'جانب'; }),
    set: e => { const k = e.dataset.id, v = e.value.trim(); if (k !== 'name' && (!St.isTime(v) || v === St.S[k === 'wake' ? 'sleep' : 'wake'])) { toast('اختر وقتاً صحيحاً، ومختلفاً عن الوقت الآخر.'); return render(); } edit(s => { s[k] = v; }, 'حُفظ'); },
    target: e => edit(s => { s.targets[e.dataset.id] = Math.min(+e.max, Math.max(+e.min, Math.round(+e.value) || +e.min)); }, 'حُفظ'), remind: e => { St.change(s => { s.remind = e.checked; }, false); if (e.checked && 'Notification' in window && Notification.permission === 'default') Notification.requestPermission(); },
    d3: e => { St.change(s => { s.look.d3 = e.checked; }, false); applyLook(); render(); }, qKeep: e => doors.keep(e), qPdf: e => doors.pdf(e),
    import: async e => { try { const d = JSON.parse(await e.files[0].text()); if (!d || d.v !== 1 || !Array.isArray(d.routine)) throw 0; St.replace(d); GCal.forget(); applyLook(); render(); toast('استرجعت النسخة', true); } catch (x) { toast('هذا الملف ليس نسخة من PERSONAL OS. اختر ملفاً نزّلته من هنا.'); } e.value = ''; },
    photo: e => { const f = e.files[0]; if (!f) return; const u = URL.createObjectURL(f), im = new Image(); im.onload = () => { const k = Math.min(1, 1600 / Math.max(im.width, im.height)), c = document.createElement('canvas'); c.width = im.width * k; c.height = im.height * k; c.getContext('2d').drawImage(im, 0, 0, c.width, c.height); URL.revokeObjectURL(u); try { localStorage.setItem(St.PHOTO_KEY, c.toDataURL('image/jpeg', .8)); } catch (x) { return toast('الصورة أكبر من مساحة المتصفح. جرّب أصغر.'); } St.change(s => { s.look.bg = 'photo'; s.look.dim = Math.max(35, s.look.dim); }, false); applyLook(); render(); }; im.onerror = () => toast('تعذّر فتح الصورة. جرّب JPG أو PNG.'); im.src = u; }
  };

  document.addEventListener('click', ev => { const e = ev.target.closest('[data-act]'); if (e && !e.disabled && A[e.dataset.act]) A[e.dataset.act](e, ev); });
  document.addEventListener('submit', ev => { ev.preventDefault(); const f = ev.target; if (SUB[f.dataset.sub]) SUB[f.dataset.sub](f); });
  /* حقل النص القصير: يلتف ويكبر مع الكلام، وEnter يحفظ ولا ينزل سطراً */
  document.addEventListener('beforeinput', ev => { const t = ev.target; if (!t.matches || !t.matches('textarea.g') || !/^insert(LineBreak|Paragraph)$/.test(ev.inputType)) return; ev.preventDefault(); if (t.form) t.form.requestSubmit(); else t.blur(); });
  if (!CSS.supports('field-sizing', 'content')) {
    const fit = t => { if (!t.offsetParent) return; t.style.height = 'auto'; t.style.height = t.scrollHeight + t.offsetHeight - t.clientHeight + 'px'; }, all = () => document.querySelectorAll('textarea.g').forEach(fit);
    new MutationObserver(all).observe(document.body, { childList: true, subtree: true }); addEventListener('resize', all); if (document.fonts) document.fonts.ready.then(all);
    document.addEventListener('input', ev => { if (ev.target.matches('textarea.g')) fit(ev.target); });
  }
  document.addEventListener('input', ev => { const t = ev.target; if (t.matches('textarea.g') && /[\r\n]/.test(t.value)) t.value = t.value.replace(/\s*[\r\n]+\s*/g, ' '); const f = LIVE[ev.target.dataset.in]; if (f) f(ev.target); });
  document.addEventListener('change', ev => { const f = CHG[ev.target.dataset.in]; if (f) f(ev.target); });
  document.addEventListener('keydown', ev => {
    if (ev.key === 'Escape' && $('#layer').innerHTML && St.S.onboarded) return close();
    if (ev.key === 'Enter' && !ev.shiftKey && ev.target.matches('.tell textarea') && matchMedia('(hover:hover)').matches && ev.ctrlKey) { ev.preventDefault(); ev.target.form.requestSubmit(); }
    if (ev.key === 'Tab' && $('#layer').innerHTML) { const f = [...$('#layer').querySelectorAll('button,input,select,textarea,a[href]')].filter(x => x.offsetParent && !x.disabled); if (!f.length) return; const a = f[0], z = f[f.length - 1]; if (ev.shiftKey && (document.activeElement === a || document.activeElement === $('#layer .sheet'))) { ev.preventDefault(); z.focus(); } else if (!ev.shiftKey && document.activeElement === z) { ev.preventDefault(); a.focus(); } }
  });
  // تدوير المجسّم بالفأرة أو الإصبع
  document.addEventListener('pointerdown', ev => {
    if (!ev.target.closest('#city') || ev.button) return;
    const x0 = ev.clientX, y0 = U.yaw ?? -.42; let on = false;
    const mv = e => { if (!on && Math.abs(e.clientX - x0) < 6) return; on = true; U.yaw = Math.max(-.62, Math.min(.62, y0 - (e.clientX - x0) / 320)); const c = $('#city'); if (c) c.innerHTML = citySvg(); };
    const up = () => { removeEventListener('pointermove', mv); removeEventListener('pointerup', up); removeEventListener('pointercancel', up); };
    addEventListener('pointermove', mv); addEventListener('pointerup', up); addEventListener('pointercancel', up);
  });
  // ترتيب الرئيسية
  Arrange.drag(now => { St.change(s => Arrange.save(s, now), false); render(); }); Arrange.onSize(() => { if (U.view === 'home' && !document.body.classList.contains('lifting')) render(); });
  // سحب نقاط عجلة الحياة
  document.addEventListener('touchstart', ev => { if (ev.target.closest('.radar .hit')) ev.preventDefault(); }, { passive: false });
  document.addEventListener('pointerdown', ev => {
    const h = ev.target.closest('.radar .hit'); if (!h || ev.button) return; const svg = h.ownerSVGElement; svg.setPointerCapture(ev.pointerId); ev.preventDefault();
    const at = e => { const p = new DOMPoint(e.clientX, e.clientY).matrixTransform(svg.getScreenCTM().inverse()); return [p.x - 130, p.y - 120]; }, [x, y] = at(ev), i = U.spoke = (Math.round((Math.atan2(y, x) + Math.PI / 2) / (Math.PI / 4)) + 8) % 8, t = i * Math.PI / 4 - Math.PI / 2;
    const mv = e => { const [a, b] = at(e); setWheel(St.WHEEL[i][0], Math.max(1, Math.min(10, Math.round((a * Math.cos(t) + b * Math.sin(t)) / 7.5)))); }, up = () => { U.spoke = null; svg.removeEventListener('pointermove', mv); svg.removeEventListener('pointerup', up); svg.removeEventListener('pointercancel', up); render(); };
    svg.addEventListener('pointermove', mv); svg.addEventListener('pointerup', up); svg.addEventListener('pointercancel', up); mv(ev);
  });
  // السحب في الأسبوع: الفأرة مباشرة، والإصبع بعد ضغطة مطوّلة. الطرف السفلي يغيّر المدة.
  document.addEventListener('pointerdown', ev => {
    const el = ev.target.closest('.ev'); if (!el || ev.button) return;
    const i = findItem(el.dataset.id, el.dataset.day); if (!i || i.kind === 'google') return;
    const touch = ev.pointerType !== 'mouse', size = ev.target.classList.contains('grip'), y0 = ev.clientY, x0 = ev.clientX, home = el.dataset.day; let on = false, ready = !touch, day = home, t = i.start, dur = i.dur, hold;
    if (touch) hold = setTimeout(() => { ready = true; el.classList.add('drag'); if (navigator.vibrate && navigator.userActivation?.hasBeenActive) navigator.vibrate(15); }, 350);
    const lock = e => { if (ready) e.preventDefault(); };
    const mv = e => {
      const far = Math.hypot(e.clientX - x0, e.clientY - y0); if (!ready) { if (far > 9) up(); return; }
      if (!on && far < 5) return; if (!on && !size) { const g = el.cloneNode(true); g.className = 'ev ghost'; g.removeAttribute('data-act'); el.parentNode.append(g); } on = true; el.classList.add('drag'); const lab = el.querySelector('small');
      if (size) { dur = Math.max(10, Math.min(720, U.wk.z - i.start, Math.round((i.dur + (e.clientY - y0) / PX) / 5) * 5)); el.style.height = Math.max(20, dur * PX - 2) + 'px'; lab.textContent = fmtDur(dur); return; }
      t = Math.max(U.wk.a, Math.min(U.wk.z - i.dur, Math.round((i.start + (e.clientY - y0) / PX) / 15) * 15)); el.style.top = (t - U.wk.a) * PX + 'px'; lab.textContent = fmt(St.toTime(t));
      el.style.pointerEvents = 'none'; const c = document.elementFromPoint(e.clientX, e.clientY); el.style.pointerEvents = ''; const col = c && c.closest('.col'); if (col && col.dataset.day !== day) { day = col.dataset.day; col.appendChild(el); }
      document.querySelectorAll('.wkhead button').forEach(b => b.classList.toggle('over', b.dataset.id === day));
    };
    const up = e => {
      clearTimeout(hold); removeEventListener('pointermove', mv); removeEventListener('pointerup', up); removeEventListener('pointercancel', up); document.removeEventListener('touchmove', lock); el.classList.remove('drag'); if (!on) return;
      const swallow = x => { x.stopPropagation(); x.preventDefault(); }; addEventListener('click', swallow, { capture: true, once: true }); setTimeout(() => removeEventListener('click', swallow, true), 50);
      if (e && e.type === 'pointercancel') return render();
      if (size) return dur === i.dur ? render() : edit(s => { if (i.kind === 'event') { const x = s.events.find(q => q.id === i.id); x.dur = dur; if (x.sub) x.lock = true; } else (s.over[home] = s.over[home] || {})[i.id] = { time: i.time, dur }; }, `صارت المدة ${fmtDur(dur)}`);
      if (day === home && t === i.start) return render();
      run([{ op: 'move_item', id: i.id, from: home, date: day, time: St.toTime(t) }], `نُقل إلى ${Ad.dateName(day)} ${fmt(St.toTime(t))}`);
    };
    document.addEventListener('touchmove', lock, { passive: false }); addEventListener('pointermove', mv); addEventListener('pointerup', up); addEventListener('pointercancel', up);
  });
  addEventListener('hashchange', () => { const v = location.hash.slice(1); if (v !== U.view) go(v); });
  addEventListener('storage', e => { if (e.key === St.KEY || e.key === 'pos.google') { GCal.load(); St.load(); applyLook(); if (!U.modal) render(); } });

  /* ---------- نبض كل 20 ثانية: الساعة والتنبيه ---------- */
  let lastMin = St.nowMin(), lastDay;
  setInterval(() => {
    const n = St.nowMin(), T = St.today(); if (n === lastMin && T === lastDay) return;
    if (St.S.remind && T === lastDay) for (const i of St.itemsFor(T)) if (!i.done && i.start > lastMin && i.start <= n) { toast(`حان وقت «${i.title}»`); chime(); try { if ('Notification' in window && Notification.permission === 'granted') new Notification('PERSONAL OS', { body: `حان وقت «${i.title}»`, dir: 'rtl', lang: 'ar' }); } catch (e) { /* التنبيه داخل الصفحة يكفي */ } }
    lastMin = n; lastDay = T;
    const a = document.activeElement; if (['home', 'today', 'week'].includes(U.view) && !U.arr && !$('#layer').innerHTML && !(a && a.matches('input,textarea,select'))) render();
    else if (U.view === 'today' && $('.hero')) $('.hero').outerHTML = hero(curDate());
  }, 20000);

  // تثبيت على الجوال وعمل بلا إنترنت، يعمل حين يكون الموقع على رابط لا ملفاً
  if (!window.POS_HOSTED && /^https?:$/.test(location.protocol)) { const l = document.createElement('link'); l.rel = 'manifest'; l.href = 'manifest.webmanifest'; document.head.append(l); }

  // خطة وصلت من جهاز ثانٍ: لا نقاطع من يكتب
  window.POS = { toast, redraw: () => { if (!$('#layer').innerHTML && !U.arr) render(); }, adopted: () => { applyLook(); const typing = /INPUT|TEXTAREA/.test((document.activeElement || {}).tagName); if (!St.S.onboarded) return doors.start(); if ($('.doors,.ask,.qbody')) { close(); go('home'); } else if (!$('#layer').innerHTML && !typing && !document.body.classList.contains('lifting')) render(); } };
  St.load(); GCal.load(); lastDay = St.today(); applyLook(); go(location.hash.slice(1) || 'home'); if (!St.S.onboarded) doors.start();
})();
