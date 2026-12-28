/* البيانات والمنطق: كل شيء يُحفظ في هذا المتصفح فقط. */
(function (root) {
  'use strict';
  const KEY = 'pos.v1', PHOTO_KEY = 'pos.photo';

  const DEFAULT_CATS = [
    { id: 'body', name: 'حركة', color: '#ff7fb5' },
    { id: 'food', name: 'طعام وماء', color: '#58b7ff' },
    { id: 'sleep', name: 'نوم وراحة', color: '#a48bff' },
    { id: 'work', name: 'عمل ودراسة', color: '#ffc857' },
    { id: 'soul', name: 'عبادة وهدوء', color: '#54dfbd' },
    { id: 'people', name: 'أهل وأصحاب', color: '#ff8f6b' },
    { id: 'home', name: 'بيت ومشاوير', color: '#b7dd58' },
    { id: 'fun', name: 'وقتي أنا', color: '#ec7dff' }
  ];
  const WHEEL = [
    ['body', 'الصحة'], ['mind', 'النفس'], ['work', 'العمل'], ['rest', 'الراحة'],
    ['family', 'الأهل'], ['friends', 'الأصحاب'], ['fun', 'المتعة'], ['growth', 'التطوّر']
  ];

  const blank = () => ({
    v: 1, name: '', wake: '06:30', sleep: '22:30', onboarded: false, self: false, aim: [], ans: null, draft: null, study: null,
    show: ['water', 'sleep', 'habits', 'mood', 'ch', 'move', 'read', 'todos', 'notes', 'year', 'map'],
    cats: DEFAULT_CATS.map(c => ({ ...c })),
    routine: [], events: [], over: {}, done: {}, todos: [], habits: [], log: {},
    allday: [], quits: [], reading: '', dash: null, targets: { water: 8, sleep: 8, pages: 20, move: 30 }, goals: [], wheel: {}, challenges: [], years: {},
    map: { title: 'تركيزي', nodes: [] }, notes: [], chat: [], remind: true,
    look: { theme: 'ember', d3: true, bg: 'theme', blur: 0, bright: 100, dim: 0, glass: 55 }
  });

  let S = blank();
  const undoStack = [];
  let onSave = () => {}, onError = () => {}, extern = () => []; // extern: مواعيد Google المحفوظة ليوم

  /* ---------- الوقت ---------- */
  const pad = n => String(n).padStart(2, '0');
  const uid = () => Date.now().toString(36) + Math.random().toString(36).slice(2, 7);
  const toMin = t => { const [h, m] = t.split(':').map(Number); return h * 60 + m; };
  const toTime = m => { m = ((Math.round(m) % 1440) + 1440) % 1440; return pad(Math.floor(m / 60)) + ':' + pad(m % 60); };
  const dkey = d => d.getFullYear() + '-' + pad(d.getMonth() + 1) + '-' + pad(d.getDate());
  const fromKey = k => { const [y, m, d] = k.split('-').map(Number); return new Date(y, m - 1, d); };
  const addDays = (k, n) => { const d = fromKey(k); d.setDate(d.getDate() + n); return dkey(d); };
  const isTime = t => typeof t === 'string' && /^([01]\d|2[0-3]):[0-5]\d$/.test(t);
  const isDate = d => typeof d === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(d) && dkey(fromKey(d)) === d;

  // من ينام بعد منتصف الليل: يومه ينتهي عند نومه لا عند الثانية عشرة.
  const crosses = () => toMin(S.sleep) < toMin(S.wake);
  const dayMin = t => { const m = toMin(t); return crosses() && m < toMin(S.sleep) ? m + 1440 : m; };
  const today = (now = new Date()) => {
    const k = dkey(now), m = now.getHours() * 60 + now.getMinutes();
    return crosses() && m < toMin(S.sleep) ? addDays(k, -1) : k;
  };
  const nowMin = (now = new Date()) => dayMin(pad(now.getHours()) + ':' + pad(now.getMinutes()));
  const sleepMin = () => toMin(S.sleep) + (crosses() ? 1440 : 0);

  /* ---------- الحفظ ---------- */
  function sanitize(x) {
    const b = blank();
    if (!x || typeof x !== 'object') return b;
    const o = { ...b, ...x };
    for (const k of ['cats', 'routine', 'events', 'todos', 'habits', 'goals', 'challenges', 'notes', 'chat', 'allday', 'quits'])
      if (!Array.isArray(o[k])) o[k] = b[k];
    for (const k of ['over', 'done', 'log', 'targets', 'wheel', 'map', 'look', 'years'])
      if (!o[k] || typeof o[k] !== 'object' || Array.isArray(o[k])) o[k] = b[k];
    for (const k of ['aim', 'show']) o[k] = Array.isArray(o[k]) ? o[k].filter(x => typeof x === 'string' && /^\w+$/.test(x)) : b[k];
    // المعرّفات تدخل في الصفحة كما هي، فلا نقبل فيها إلا الحروف والأرقام
    const okId = x => x && typeof x.id === 'string' && /^[\w-]{1,64}$/.test(x.id);
    for (const k of ['cats', 'routine', 'events', 'todos', 'habits', 'goals', 'challenges', 'notes', 'allday', 'quits']) o[k] = o[k].filter(okId);
    o.allday = o.allday.filter(e => isDate(e.date) && typeof e.title === 'string'); o.quits = o.quits.filter(q => isDate(q.start) && typeof q.title === 'string'); if (typeof o.reading !== 'string') o.reading = '';
    { const d = {}; for (const k of ['cols', 'one']) if (o.dash && Array.isArray(o.dash[k]) && o.dash[k].length === (k === 'one' ? 1 : 3) && o.dash[k].every(Array.isArray)) d[k] = o.dash[k].map(c => c.filter(x => typeof x === 'string' && /^\w{1,20}$/.test(x))); o.dash = Object.keys(d).length ? d : null; }
    for (const g of o.goals) g.steps = (Array.isArray(g.steps) ? g.steps : []).filter(okId);
    for (const k of ['ans', 'draft']) if (o[k] && (typeof o[k] !== 'object' || Array.isArray(o[k]))) o[k] = null;
    const y = o.study;
    o.study = y && Array.isArray(y.subjects) && Array.isArray(y.days) ? { ...y, days: y.days.filter(d => d >= 0 && d <= 6), len: Math.min(180, Math.max(10, +y.len || 50)), brk: Math.min(60, Math.max(0, +y.brk || 0)), max: Math.min(14, Math.max(.5, +y.max || 3)), short: Array.isArray(y.short) ? y.short : [], subjects: y.subjects.filter(x => okId(x) && typeof x.name === 'string' && x.need > 0).map(x => { const pg = n => Number.isInteger(n) && n > 0 && n <= 3000, P = x.book && Array.isArray(x.book.parts) ? x.book.parts.filter(p => p && typeof p.t === 'string' && pg(p.a) && pg(p.b) && p.b >= p.a) : []; return { ...x, diff: [1, 2, 3].includes(x.diff) ? x.diff : 2, till: isDate(x.till) ? x.till : '', book: P.length ? { ...x.book, parts: P, text: String(x.book.text || '') } : null }; }) } : null;
    o.targets = { ...b.targets, ...o.targets };
    o.look = { ...b.look, ...o.look };
    if (!Array.isArray(o.map.nodes)) o.map = b.map; o.map.nodes = o.map.nodes.filter(n => okId(n) && typeof n.title === 'string'); { const ids = new Set(o.map.nodes.map(n => n.id)), up = new Map(o.map.nodes.map(n => [n.id, n.parent])); for (const n of o.map.nodes) { let p = n.parent, i = 0; while (p && ids.has(p) && i++ < 500) p = up.get(p); if (!n.parent || !ids.has(n.parent) || i >= 500) { n.parent = null; up.set(n.id, null); } } }
    o.cats = o.cats.filter(c => c && c.id && /^#[0-9a-f]{6}$/i.test(c.color));
    if (!o.cats.length) o.cats = b.cats;
    const okItem = i => i && i.id && typeof i.title === 'string' && isTime(i.time) && i.dur > 0;
    o.routine = o.routine.filter(i => okItem(i) && Array.isArray(i.days));
    for (const i of o.events) if (i && i.seg && !(Array.isArray(i.seg) && i.seg.every(r => Array.isArray(r) && r.length === 2 && r.every(n => Number.isInteger(n) && n > 0 && n <= 3000)))) delete i.seg;
    o.events = o.events.filter(i => okItem(i) && isDate(i.date));
    if (!isTime(o.wake)) o.wake = b.wake;
    if (!isTime(o.sleep)) o.sleep = b.sleep;
    return o;
  }
  function load() {
    try { const raw = localStorage.getItem(KEY); if (raw) S = sanitize(JSON.parse(raw)); }
    catch (e) { onError('تعذّرت قراءة البيانات المحفوظة.'); }
    return S;
  }
  function save() {
    onSave();
    try { localStorage.setItem(KEY, JSON.stringify(S)); return true; }
    catch (e) { onError('لم يُحفظ التغيير: مساحة المتصفح ممتلئة أو الحفظ ممنوع. نزّل نسخة احتياطية من صفحة «أنا».'); return false; }
  }
  // كل تعديل يمرّ من هنا، فيصبح قابلاً للتراجع.
  function change(fn, undoable = true) {
    if (undoable) { undoStack.push(JSON.stringify(S)); if (undoStack.length > 25) undoStack.shift(); }
    const r = fn(S); save(); return r;
  }
  function undo() { if (!undoStack.length) return false; S = JSON.parse(undoStack.pop()); save(); return true; }
  function replace(data) { change(() => {}); S = sanitize(data); save(); }
  // خطة وصلت من الجهاز الثاني: نعرضها ونحفظها هنا بلا إعادة إرسال
  function adopt(data) { S = sanitize(data); undoStack.length = 0; try { localStorage.setItem(KEY, JSON.stringify(S)); } catch (e) { /* محفوظة هناك */ } }
  function reset() { S = blank(); undoStack.length = 0; save(); }

  /* ---------- بنود اليوم ---------- */
  const catOf = id => S.cats.find(c => c.id === id) || S.cats[0];
  function itemsFor(date) {
    const wd = fromKey(date).getDay(), ov = S.over[date] || {}, dn = S.done[date] || {};
    const out = [];
    for (const r of S.routine) {
      if (!r.days.includes(wd) || (r.from && date < r.from)) continue;
      const o = ov[r.id] || {};
      if (o.skip) continue;
      out.push({ ...r, time: o.time || r.time, dur: o.dur || r.dur, kind: 'routine', date, done: !!dn[r.id] });
    }
    for (const e of S.events) if (e.date === date) out.push({ ...e, kind: 'event', done: !!dn[e.id] });
    for (const e of extern(date)) out.push({ ...e, kind: 'google', done: !!dn[e.id] });
    return out.map(i => ({ ...i, start: dayMin(i.time), end: dayMin(i.time) + i.dur })).sort((a, b) => a.start - b.start || a.end - b.end);
  }
  function freeSlot(date, dur, after, ignore) {
    const items = itemsFor(date).filter(i => i.id !== ignore);
    let t = Math.ceil(Math.max(after ?? toMin(S.wake), toMin(S.wake)) / 15) * 15;
    for (; t + dur <= sleepMin(); t += 15)
      if (!items.some(i => t < i.end && t + dur > i.start)) return toTime(t);
    return null;
  }
  const logOf = date => S.log[date] || {};
  function setLog(date, patch) { S.log[date] = { ...(S.log[date] || {}), ...patch }; }

  function rings(date) {
    const items = itemsFor(date), l = logOf(date), h = l.habits || {};
    const on = k => S.show.includes(k), plan = [items.filter(i => i.done).length, items.length];
    const water = on('water') ? [l.water || 0, S.targets.water] : [0, 0];
    const habits = on('habits') ? [S.habits.filter(x => h[x.id]).length, S.habits.length] : [0, 0];
    if (!plan[1] && !water[0] && !habits[0]) return { plan, water, habits, score: null }; // لا شيء نقيسه، فلا نعرض صفراً
    const parts = [plan, water, habits].filter(p => p[1] > 0);
    const score = parts.length ? Math.round(parts.reduce((s, p) => s + Math.min(1, p[0] / p[1]), 0) / parts.length * 100) : 0;
    return { plan, water, habits, score };
  }
  function streak(habitId, date) {
    let n = 0, k = date;
    if (!(logOf(k).habits || {})[habitId]) k = addDays(k, -1);
    while ((logOf(k).habits || {})[habitId]) { n++; k = addDays(k, -1); }
    return n;
  }

  /* ---------- الأوامر: يستخدمها الإدخال السريع والمستشار ---------- */
  function applyOp(s, op) {
    const T = today(), date = isDate(op.date) ? op.date : T;
    const dur = Math.min(720, Math.max(5, Math.round(+op.dur) || 30));
    const cat = s.cats.some(c => c.id === op.cat) ? op.cat : s.cats[0].id;
    const title = typeof op.title === 'string' ? op.title.trim().slice(0, 120) : '';
    const id = uid();
    switch (op.op) {
      case 'add_event': {
        if (!title) return false;
        const time = isTime(op.time) ? op.time : freeSlot(date, dur, date === T ? nowMin() : undefined);
        if (!time) return false;
        s.events.push({ id, title, date, time, dur, cat, flex: op.flex !== false }); return true;
      }
      case 'add_routine': {
        if (!title || !isTime(op.time)) return false;
        const days = Array.isArray(op.days) ? [...new Set(op.days.filter(d => d >= 0 && d <= 6))].sort() : [];
        s.routine.push({ id, title, time: op.time, dur, cat, days: days.length ? days : [0, 1, 2, 3, 4, 5, 6], flex: op.flex !== false, from: T }); return true;
      }
      case 'add_todo': if (!title) return false; s.todos.push({ id, title, cat, done: false }); return true;
      case 'add_habit': if (!title) return false; s.habits.push({ id, title, cat }); return true;
      case 'add_goal':
        if (!title) return false;
        s.goals.push({ id, title, cat, steps: (Array.isArray(op.steps) ? op.steps : []).filter(x => typeof x === 'string' && x.trim()).slice(0, 12).map(x => ({ id: uid(), title: x.trim(), done: false })) });
        return true;
      case 'add_note': if (!title) return false; s.notes.unshift({ id, title, body: typeof op.body === 'string' ? op.body : '', at: Date.now() }); return true;
      case 'move_item': {
        if (!isTime(op.time)) return false;
        const from = isDate(op.from) ? op.from : (s.events.find(e => e.id === op.id) || {}).date || T;
        const to = isDate(op.date) ? op.date : from;
        const ev = s.events.find(e => e.id === op.id);
        if (ev) {
          if (to !== ev.date && s.done[ev.date]) delete s.done[ev.date][ev.id];
          ev.time = op.time; ev.date = to; if (ev.sub) ev.lock = true; return true;
        }
        const r = s.routine.find(x => x.id === op.id); if (!r) return false;
        const o = (s.over[from] = s.over[from] || {});
        if (to === from) { o[r.id] = { ...(o[r.id] || {}), time: op.time }; return true; }
        const d = (o[r.id] || {}).dur || r.dur;
        o[r.id] = { skip: true };
        s.events.push({ id, title: r.title, date: to, time: op.time, dur: d, cat: r.cat, flex: r.flex }); return true;
      }
      case 'skip_item': {
        const i = s.events.findIndex(e => e.id === op.id);
        if (i > -1) { s.events.splice(i, 1); return true; }
        if (!s.routine.some(r => r.id === op.id)) return false;
        (s.over[date] = s.over[date] || {})[op.id] = { skip: true }; return true;
      }
      case 'done_item': {
        if (!s.events.some(e => e.id === op.id) && !s.routine.some(r => r.id === op.id) && !extern(date).some(e => e.id === op.id)) return false;
        const d = (s.done[date] = s.done[date] || {});
        if (op.value === false) delete d[op.id]; else d[op.id] = true; return true;
      }
      case 'done_habit': {
        if (!s.habits.some(h => h.id === op.id)) return false;
        const h = { ...((s.log[date] || {}).habits || {}) };
        if (op.value === false) delete h[op.id]; else h[op.id] = 1;
        s.log[date] = { ...(s.log[date] || {}), habits: h }; return true;
      }
      case 'done_todo': { const t = s.todos.find(x => x.id === op.id); if (!t) return false; t.done = op.value !== false; return true; }
      case 'delete_todo': { const n = s.todos.length; s.todos = s.todos.filter(x => x.id !== op.id); return s.todos.length < n; }
      case 'delete_routine': {
        const n = s.routine.length; s.routine = s.routine.filter(r => r.id !== op.id); return s.routine.length < n;
      }
      case 'set_water': if (!(+op.value >= 0)) return false; s.log[date] = { ...(s.log[date] || {}), water: Math.min(30, Math.round(+op.value)) }; return true;
      case 'set_sleep': if (!(+op.value >= 0 && +op.value <= 24)) return false; s.log[date] = { ...(s.log[date] || {}), sleep: Math.round(+op.value * 4) / 4 }; return true;
      case 'study_plan': return !!s.study && root.Plan.applyReplan(s);
      case 'set_exam': {
        if (!title || !s.study || !isDate(op.date) || op.date <= T) return false;
        const n = root.Parse.norm, x = s.study.subjects.find(y => n(y.name) === n(title));
        if (x) { if (x.book && !x.till && !x.date) { x.need = root.Plan.bookNeed(x.book.pages, x.diff, true); x.guess = true; } else if (!x.date && !x.till && s.study.mode !== 'now' && s.study.mode !== 'soon') { x.need = root.Plan.EST.exam[x.diff] * 60; x.guess = true; } x.date = op.date; }
        else s.study.subjects.push({ id, name: title, diff: 2, date: op.date, need: root.Plan.EST.exam[2] * 60, guess: true });
        return root.Plan.applyReplan(s);
      }
      case 'swap_time': { const r = s.routine.find(x => x.id === op.id); if (!r || !isTime(op.time)) return false; r.time = op.time; if (op.dur) r.dur = dur; return true; }
      default: return false;
    }
  }
  // تُحفظ خطوة تراجع واحدة للمجموعة كلها؛ ولا تُسجَّل إن لم يتغيّر شيء.
  function applyOps(ops) {
    let n = 0;
    change(s => { for (const op of ops) if (op && applyOp(s, op)) n++; });
    if (!n) undoStack.pop();
    return n;
  }

  root.Store = {
    KEY, PHOTO_KEY, WHEEL, DEFAULT_CATS, get S() { return S; },
    adopt, set onSave(f) { onSave = f; }, set onError(f) { onError = f; }, set extern(f) { extern = f; }, externOf: d => extern(d),
    load, save, change, undo, replace, reset, sanitize, uid, pad, toMin, toTime, dkey, fromKey, addDays, isTime, isDate,
    today, nowMin, dayMin, sleepMin, catOf, itemsFor, freeSlot, logOf, setLog, rings, streak, applyOps
  };
})(typeof window !== 'undefined' ? window : globalThis);
