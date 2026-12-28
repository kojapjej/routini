// شغّله بـ: node tests/plan.test.js
const fs = require('fs'), path = require('path'), vm = require('vm'), assert = require('assert');
globalThis.localStorage = { d: {}, getItem(k) { return this.d[k] ?? null; }, setItem(k, v) { this.d[k] = v; } };
for (const f of ['store', 'parse', 'book', 'plan']) vm.runInThisContext(fs.readFileSync(path.join(__dirname, '../js', f + '.js'), 'utf8'), { filename: f });
let ok = 0, bad = 0;
const t = (name, fn) => { try { Store.reset(); fn(); ok++; } catch (e) { bad++; console.log('✗ ' + name + '\n   ' + e.message.split('\n').slice(0, 14).join('\n   ')); } };
const D = n => Store.addDays(Store.today(), n), ALL = [0, 1, 2, 3, 4, 5, 6], min = Store.toMin;
const base = o => Object.assign(Plan.blankAns(), { aim: ['study'], wake: '06:00', sleep: '23:00', keepOld: false, smode: 'soon', sdays: ALL, sfrom: '16:00', sto: '21:00', smax: 3, slen: 50, sbrk: 10 }, o);
const env = o => ({ busy: () => [], w: 360, s: 1380, n: min, done: () => 0, today: Store.today(), ...o });
const cfg = o => ({ mode: 'soon', days: ALL, from: '17:00', to: '20:00', max: 6, len: 90, brk: 0, subjects: [], ...o });
const now = new Date(2026, 11, 28, 10, 0), P = s => Parse.parse(s, now);

for (const [s, title, time, dur] of [['المدرسة من 7 الصبح إلى 1 الظهر', 'المدرسة', '07:00', 360], ['نادي كل أحد من 4 إلى 6 العصر', 'نادي', '16:00', 120], ['دوام من 8 الى 3', 'دوام', '08:00', 420], ['مذاكرة من 9:30 إلى 11 الليل', 'مذاكرة', '21:30', 90], ['سهرة من 11 الليل الى 2 الفجر', 'سهرة', '23:00', 180]])
  t(s, () => { const p = P(s); assert.deepStrictEqual([p.title, p.time, p.dur], [title, time, dur]); });

t('الروتين لا يحوي إلا ما كتبه الشخص', () => {
  const r = Plan.build(base({ aim: ['day'], fixed: [{ t: 'المدرسة', days: [0, 1, 2, 3, 4], from: '07:00', to: '13:00' }], now: 'غداء 1:30 الظهر\nقراءة 20 دقيقة', habits: [{ t: 'تمدد', dur: 15, part: 'morning' }], change: ['late', 'self', 'full'], waste: ['phone', 'delay'] }));
  assert.deepStrictEqual(r.items.map(i => i.title).sort(), ['المدرسة', 'غداء', 'قراءة', 'تمدد'].sort());
  assert.ok(r.sug.length >= 4 && r.sug.every(x => x.why)); assert.equal(r.clash.length, 0);
});
t('لا إجابات يعني لا بنود', () => { const r = Plan.build(base({ aim: ['day'] })); assert.equal(r.items.length, 0); assert.equal(r.sug.length, 0); });
t('الاقتراح يدخل فقط إذا اختاره', () => { const a = base({ aim: ['day'], change: ['late'] }); assert.equal(Plan.build(a).items.length, 0); a.picks = ['calmnight']; const r = Plan.build(a); assert.equal(r.items.length, 1); assert.equal(r.items[0].time, '22:30'); });
t('الجلسات خارج الأوقات المشغولة وقبل الاختبار وضمن الحد', () => {
  const a = base({ fixed: [{ t: 'نادي', days: ALL, from: '17:00', to: '18:00' }], subjects: [{ name: 'رياضيات', diff: 3, date: D(6) }, { name: 'عربي', diff: 1, date: D(3) }] }), r = Plan.build(a), day = {};
  assert.ok(r.study.add.length);
  for (const e of r.study.add) { const s = min(e.time), z = s + e.dur; assert.ok(s >= 960 && z <= 1260, e.time); assert.ok(z <= 1020 || s >= 1080, 'فوق النادي ' + e.time); assert.ok(e.date < (/رياض/.test(e.title) ? D(6) : D(3))); day[e.date] = (day[e.date] || 0) + e.dur; }
  assert.ok(Object.values(day).every(m => m <= 180)); assert.equal(r.study.planned + r.study.short.reduce((x, y) => x + y.min, 0), r.study.asked);
});
t('S1: نافذتان مع فاصل محمي، 150 دقيقة', () => { const r = Plan.schedule(cfg({ to: '20:00', subjects: [{ id: 'a', name: 'أ', diff: 2, date: D(1), need: 150 }] }), env({ busy: () => [[1110, 1140]] })); assert.deepStrictEqual(r.add.map(e => [e.time, e.dur]), [['17:00', 90], ['19:00', 60]]); assert.equal(r.short.length, 0); });
t('S3: الوقت لا يكفي فنقول الناقص', () => { const r = Plan.schedule(cfg({ to: '18:30', subjects: [{ id: 'a', name: 'أ', diff: 2, date: D(1), need: 120 }] }), env()); assert.equal(r.planned, 90); assert.deepStrictEqual(r.short.map(x => x.min), [30]); });
t('S7: جلسة تعبر منتصف الليل', () => { const n = x => { const m = min(x); return m < 120 ? m + 1440 : m; }; const r = Plan.schedule(cfg({ from: '23:30', to: '01:00', subjects: [{ id: 'a', name: 'أ', diff: 2, date: D(1), need: 90 }] }), env({ w: 540, s: 1560, n })); assert.deepStrictEqual(r.add.map(e => [e.time, e.dur]), [['23:30', 90]]); });
t('الأقرب يُنقذ أولاً عند الضيق', () => { const r = Plan.schedule(cfg({ to: '18:30', subjects: [{ id: 'a', name: 'بعيد', diff: 3, date: D(4), need: 180 }, { id: 'b', name: 'قريب', diff: 1, date: D(1), need: 90 }] }), env()); assert.equal(r.add[0].sub, 'b'); assert.equal(r.short.length, 0); });
t('الأصعب يأخذ وقتاً أكثر عند تساوي الموعد', () => { const a = base({ subjects: [{ name: 'صعبة', diff: 3, date: D(20) }, { name: 'سهلة', diff: 1, date: D(20) }] }), s = Plan.build(a).study.add, f = q => s.filter(e => e.title.includes(q)).reduce((x, e) => x + e.dur, 0); assert.ok(f('صعبة') > f('سهلة') * 2); });
t('رفع المعدل بلا اختبارات: حصة أسبوعية', () => { const r = Plan.build(base({ smode: 'gpa', subjects: [{ name: 'كيمياء', diff: 3 }] })).study; assert.ok(r.add.length); assert.ok(r.add.every(e => e.date < D(14))); });
t('اعتماد، فائت، إعادة توزيع، والمنجز والمنقول باقيان', () => {
  const a = base({ subjects: [{ name: 'فيزياء', diff: 2, date: D(8), hours: 5 }] }); Plan.commit(a);
  const S = () => Store.S, plan = () => S().events.filter(e => e.sub).reduce((x, e) => x + e.dur, 0);
  assert.equal(S().onboarded, true); assert.equal(plan(), 300);
  const [x, y, z] = S().events.filter(e => e.sub); Store.change(s => { x.date = D(-1); y.date = D(-1); s.events.find(e => e.id === x.id).date = D(-1); s.events.find(e => e.id === y.id).date = D(-1); s.done[D(-1)] = { [x.id]: true }; });
  assert.equal(Store.applyOps([{ op: 'move_item', id: z.id, from: z.date, date: D(5), time: '15:00' }]), 1);
  assert.equal(Plan.missed().length, 1); assert.equal(Store.applyOps([{ op: 'study_plan' }]), 1);
  assert.equal(Plan.missed().length, 0); assert.ok(S().events.some(e => e.id === x.id)); assert.ok(S().events.some(e => e.id === z.id && e.time === '15:00'));
  const good = S().events.filter(e => e.sub && !e.missed).reduce((q, e) => q + e.dur, 0); assert.equal(good, 300);
});
t('إعادة الأسئلة تبقي الروتين القديم', () => { Store.applyOps([{ op: 'add_routine', title: 'سباحة', time: '18:00', dur: 45, cat: 'body' }]); const id = Store.S.routine[0].id; Plan.commit(base({ aim: ['day'], keepOld: true, now: 'مشي 8 المساء' })); assert.deepStrictEqual(Store.S.routine.map(r => r.title), ['سباحة', 'مشي']); assert.equal(Store.S.routine[0].id, id); });
t('إضافة اختبار من المساعد', () => { Plan.commit(base({ smode: 'gpa', subjects: [{ name: 'أحياء', diff: 2 }] })); assert.equal(Store.applyOps([{ op: 'set_exam', title: 'أحياء', date: D(4) }]), 1); assert.ok(Store.S.events.filter(e => e.sub).every(e => e.date < D(4))); });
t('يوم بلا خطة ليس صفراً', () => { assert.equal(Store.rings(Store.today()).score, null); });
t('معرّفات خبيثة لا تدخل', () => { const s = Store.sanitize({ v: 1, events: [{ id: '"><img>', title: 'x', date: D(0), time: '10:00', dur: 30 }], study: { subjects: [{ id: 'a"b', name: 'x', need: 5 }], days: [1] } }); assert.equal(s.events.length, 0); assert.equal(s.study.subjects.length, 0); });
t('ساعات اليوم تحسب الأسبوع والمجموع', () => {
  assert.equal(Plan.need(base({ smode: 'gpa', sdays: [0, 1, 2, 3, 4] }), { name: 'أ', diff: '2', hpd: '2' }).min, 600);
  assert.equal(Plan.need(base({ sdays: ALL, sto: '23:00' }), { name: 'أ', diff: '2', hpd: '1', date: D(10) }, Store.today(), 600).min, 600);
  assert.equal(Plan.need(base({}), { name: 'أ', diff: '3', date: D(10) }).min, 600);
});
t('ما عندي شيء ثابت: يتجاهل الثابت المكتوب', () => { const f = [{ t: 'المدرسة', days: ALL, from: '07:00', to: '13:00' }]; assert.equal(Plan.build(base({ aim: ['day'], fixed: f })).items.length, 1); assert.equal(Plan.build(base({ aim: ['day'], fixed: f, free: 'free' })).items.length, 0); });
t('قراءة الفصول المكتوبة', () => {
  const r = Book.parse('الفصل ١: الدوال ٥\nالمشتقات من ص 38 إلى 70\nالوحدة 3 71-104\nمقدمة بلا رقم', 200);
  assert.deepStrictEqual(r.parts, [{ t: 'الفصل 1: الدوال', a: 5, b: 37 }, { t: 'المشتقات', a: 38, b: 70 }, { t: 'الوحدة 3', a: 71, b: 104 }]); assert.equal(r.pages, 100); assert.equal(r.skipped.length, 1);
  assert.equal(Book.parse('', 120).pages, 120); assert.equal(Book.parse('الأول 5', '').open, true);
});
t("حروف منفصلة وأرقام منفصلة", () => { const c = (s, x) => ({ str: s, width: 5, transform: [10, 0, 0, 10, x, 0] }); assert.equal(Book.line([c("ا", 100), c("ل", 95), c("أ", 90), c("ب", 80), c("1", 20), c("2", 25)]), "الأ ب 12"); });
t('الفهرس من نص الصفحات', () => { assert.deepStrictEqual(Book.toc([['كتاب الرياضيات', '2027'], ['المحتويات', 'الفصل الأول الدوال ..... 5', 'الدرس 1 المجال ..... 6', 'الفصل الثاني المشتقات ..... 38', '71 الفصل الثالث التكامل']]).map(x => x.a), [5, 38, 71]); assert.equal(Book.toc([['نص عادي', 'سنة 1990', 'فقرة']]).length, 0); });
const bk = { text: 'الدوال 1\nالمشتقات 41\nالتكامل 81', last: 120, days: '' }, segs = L => L.flatMap(e => Book.pages((e.seg || []).map(([a, b]) => ({ a, b }))));
t('الكتاب ينقسم كاملاً بالترتيب، وآخره مراجعة', () => {
  const r = Plan.build(base({ subjects: [{ name: 'رياضيات', diff: '3', date: D(15), hpd: '2', book: bk }] })).study;
  assert.deepStrictEqual(segs(r.add), Array.from({ length: 120 }, (_, i) => i + 1)); const n = r.add.filter(e => e.rev).length; assert.ok(n >= 1 && r.add.slice(-n).every(e => e.rev)); assert.ok(r.add.every(e => e.date < D(15))); assert.ok(/ص 1 إلى/.test(r.add[0].title)); assert.equal(r.add[0].pt, 'الدوال');
});
t('كتاب بلا اختبار ينتهي خلال الأيام المطلوبة', () => { const r = Plan.build(base({ smode: 'gpa', subjects: [{ name: 'تاريخ', diff: '1', book: { ...bk, days: 30 } }] })).study; assert.equal(segs(r.add).length, 120); assert.ok(r.add.every(e => e.date < D(30))); assert.equal(r.short.length, 0); });
t('إعادة التوزيع: المقروء لا يتكرر والفائت يرجع', () => {
  Plan.commit(base({ subjects: [{ name: 'رياضيات', diff: '2', date: D(12), hpd: '1', book: bk }] })); const [x, y] = Store.S.events.filter(e => e.sub);
  Store.change(s => { for (const q of [x, y]) s.events.find(e => e.id === q.id).date = D(-1); s.done[D(-1)] = { [x.id]: true }; }); Store.applyOps([{ op: 'study_plan' }]);
  const next = segs(Store.S.events.filter(e => e.sub && e.date >= Store.today())), all = new Set([...segs([x]), ...next]); assert.equal(all.size, 120); assert.ok(!segs([x]).some(p => next.includes(p))); assert.ok(segs([y]).every(p => next.includes(p))); assert.equal(Plan.readPages(Store.S.study.subjects[0]), segs([x]).length);
  const back = Store.sanitize(JSON.parse(JSON.stringify(Store.S))); assert.equal(back.study.subjects[0].book.parts.length, 3); assert.ok(back.events.some(e => e.seg));
});
t('ساعات اليوم لكل مادة لا تُتجاوز إلا للتعويض', () => {
  const sub = [{ id: 'a', name: 'أ', diff: 3, date: D(5), need: 600, hpd: 2 }, { id: 'b', name: 'ب', diff: 1, date: D(5), need: 300, hpd: 1 }], C = cfg({ from: '14:00', to: '21:00', max: 6, len: 50, brk: 10, subjects: sub }), per = r => r.add.reduce((o, e) => (o[e.date + e.sub] = (o[e.date + e.sub] || 0) + e.dur, o), {});
  const r = Plan.schedule(C, env()), p = per(r); assert.equal(r.short.length, 0); for (let i = 0; i < 5; i++) assert.deepStrictEqual([p[D(i) + 'a'], p[D(i) + 'b']], [120, 60]);
  C.subjects[0] = { ...sub[0], need: 690 }; const q = Plan.schedule(C, env()); assert.equal(q.short.length, 0); assert.equal(q.planned, 990);
});
console.log(`${ok} passed, ${bad} failed`); process.exit(bad ? 1 : 0);
