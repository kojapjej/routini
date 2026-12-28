// شغّله بـ: node tests/logic.test.js
const fs = require('fs'), path = require('path'), vm = require('vm'), assert = require('assert');
globalThis.localStorage = { d: {}, getItem(k) { return this.d[k] ?? null; }, setItem(k, v) { this.d[k] = v; } };
for (const f of ['store', 'parse', 'plan', 'advisor']) vm.runInThisContext(fs.readFileSync(path.join(__dirname, '../js', f + '.js'), 'utf8'), { filename: f });
let ok = 0, bad = 0;
const t = (name, fn) => { try { Store.reset(); fn(); ok++; } catch (e) { bad++; console.log('✗ ' + name + '\n   ' + e.message.split('\n').slice(0, 12).join('\n   ')); } };
const now = new Date(2026, 11, 28, 10, 0); // الاثنين
const p = (s, exp) => t(s, () => { const r = Parse.parse(s, now); for (const k in exp) assert.deepStrictEqual(r[k], exp[k], `${k}: ${JSON.stringify(r)}`); });

p('أسنان الثلاثاء ٤ العصر', { title: 'أسنان', date: '2026-12-29', time: '16:00', cat: 'home' });
p('مشي كل يوم 6 المغرب لمدة نص ساعة', { title: 'مشي', days: [0, 1, 2, 3, 4, 5, 6], time: '18:00', dur: 30, cat: 'body' });
p('نادي كل أحد وثلاثاء وخميس 7 الصبح لمدة ساعة', { title: 'نادي', days: [0, 2, 4], time: '07:00', dur: 60 });
p('اجتماع بكرة الساعة 3 ونص', { title: 'اجتماع', date: '2026-12-29', time: '15:30', cat: 'work' });
p('اتصل على أمي السبت 10 الصبح', { title: 'اتصل على أمي', date: '2027-01-02', time: '10:00', cat: 'people' });
p('أشتري ورد', { title: 'أشتري ورد', date: null, time: null, days: null, timed: false });
p('قهوة مع الشباب بعد المغرب', { title: 'قهوة مع الشباب', date: '2026-12-28', time: '18:30' });
p('سهرة الليلة 9:30', { title: 'سهرة', date: '2026-12-28', time: '21:30' });
p('محاضرة 08:00', { title: 'محاضرة', time: '08:00', date: '2026-12-29' });
p('ذكرني بالدواء كل يوم 9 م', { title: 'الدواء', time: '21:00', days: [0, 1, 2, 3, 4, 5, 6] });
p('سفر 15 يناير', { title: 'سفر', date: '2027-01-15' });
p('موعد 5/1 الساعة 11', { title: 'موعد', date: '2027-01-05', time: '11:00' });
p('قراءة 20 دقيقة', { title: 'قراءة', dur: 20, time: null, date: null });
p('اجتماع الاثنين 9 الصبح', { date: '2027-01-04' });
p('عشاء الجمعة الساعة ثمان الا ربع المساء', { title: 'عشاء', time: '19:45', date: '2027-01-01', cat: 'food' });
p('نوم 12 بالليل', { time: '00:00' });
p('غداء 1 الظهر', { time: '13:00' });

const T = () => Store.today();
t('ops, override and undo', () => {
  assert.equal(Store.applyOps([{ op: 'add_routine', title: 'تمرين', time: '18:00', dur: 45, cat: 'body' }]), 1);
  const id = Store.S.routine[0].id;
  Store.applyOps([{ op: 'move_item', id, from: T(), time: '19:00' }]);
  assert.equal(Store.itemsFor(T())[0].time, '19:00');
  assert.equal(Store.itemsFor(Store.addDays(T(), 1))[0].time, '18:00');
  Store.undo(); assert.equal(Store.itemsFor(T())[0].time, '18:00');
  Store.applyOps([{ op: 'move_item', id, from: T(), date: Store.addDays(T(), 1), time: '08:00' }]);
  assert.equal(Store.itemsFor(T()).length, 0); assert.equal(Store.itemsFor(Store.addDays(T(), 1)).length, 2);
});
t('bad ops rejected, no undo step', () => {
  assert.equal(Store.applyOps([{ op: 'add_routine', title: 'x', time: '99:00' }, { op: 'nope' }, { op: 'skip_item', id: 'zz' }, null]), 0);
  assert.equal(Store.undo(), false);
});
t('day crosses midnight', () => {
  Store.S.wake = '09:00'; Store.S.sleep = '02:00';
  assert.equal(Store.today(new Date(2026, 11, 29, 1, 0)), '2026-12-28'); assert.equal(Store.nowMin(new Date(2026, 11, 29, 1, 0)), 1500);
});
t('sanitize survives junk', () => { const s = Store.sanitize({ cats: [{ id: 'x', color: 'red;}' }], routine: [{ id: 1 }], events: 'no', map: 5 }); assert.equal(s.cats.length, 8); assert.equal(s.routine.length, 0); });
t('advisor intents', () => {
  Store.applyOps([{ op: 'add_event', title: 'تمرين الأرجل', time: '23:00', dur: 30, cat: 'body' }, { op: 'add_habit', title: 'قراءة قبل النوم' }]);
  const A = s => Advisor.local(s), one = s => A(s).ops[0] || {};
  assert.equal(one('شربت كوبين ماء').value, 2); assert.equal(one('شربت ٣ أكواب').value, 3); assert.equal(one('نمت 7 ساعات').value, 7);
  assert.equal(one('خلصت تمرين الأرجل').op, 'done_item'); assert.equal(one('خلصت القراءة').op, 'done_habit'); assert.equal(one('احذف التمرين').op, 'skip_item');
  const mv = one('أجّل التمرين إلى بكرة 5 العصر'); assert.equal(mv.op, 'move_item'); assert.equal(mv.time, '17:00');
  assert.equal(one('أجل التمرين نص ساعة').time, '23:30');
  assert.equal(one('أسنان الثلاثاء 4 العصر').op, 'add_event'); assert.match(A('وش التالي؟').text, /«|ما بقي/);
  assert.equal(one('هدف أتعلم الإنجليزية').op, 'add_goal'); assert.ok(A('بلابلا كذا').unknown);
});
t('every starter and every chip answers', () => { Store.applyOps([{ op: 'add_routine', title: 'رسم', time: '18:00', dur: 60, cat: 'fun' }, { op: 'add_routine', title: 'مشي', time: '20:00', dur: 40, cat: 'body' }]); const go = (q, k) => { const r = Advisor.local(q); assert.ok(!r.unknown, q); for (const o of r.ops) assert.ok(!/undefined|NaN|غير معروف/.test(Advisor.describe(o)), Advisor.describe(o)); if (k) for (const x of r.chips || []) if (typeof x === 'string') go(x, k - 1); }; for (const c of Advisor.TOPICS) for (const q of c.ask) go(q, 4); });
t('plan day places todos without overlap', () => {
  Store.S.wake = '00:00'; Store.S.sleep = '23:59';
  Store.applyOps(['أ', 'ب', 'ج'].map(x => ({ op: 'add_todo', title: x })));
  const ops = Advisor.planDay(), ts = ops.filter(o => o.op === 'add_event').map(o => o.time); assert.equal(new Set(ts).size, ts.length);
});
t('كره الروتين: بدائل على بنوده هو', () => {
  Store.applyOps([{ op: 'add_routine', title: 'رسم', time: '18:00', dur: 60, cat: 'fun' }]); const L = Advisor.local, id = Store.S.routine[0].id;
  assert.ok(L('روتيني ما يناسبني').chips.length >= 4); const c = L('وقت «رسم» ما يناسبني').chips; assert.ok(c.includes('قصّر «رسم»'));
  const m = L('انقل «رسم» إلى الصبح').ops[0]; assert.equal(m.op, 'swap_time'); assert.ok(Store.applyOps([m])); assert.ok(Store.S.routine[0].time < '12:00');
  assert.ok(Store.applyOps(L('قصّر «رسم»').ops)); assert.equal(Store.S.routine[0].dur, 30); assert.equal(L('احذف «رسم» من روتيني').ops[0].id, id);
});
t('اختبار قريب: يقترح ولا ينفذ وحده', () => {
  const r = Advisor.local('عندي اختبار رياضيات بكرة'); assert.equal(r.auto, false); assert.ok(r.ops.every(o => o.op !== 'add_event' || o.title === 'مذاكرة رياضيات'), JSON.stringify(r)); assert.match(Advisor.local('عندي اختبار قريب').text, /أي مادة/);
  assert.match(Advisor.local('اختبار فيزياء').text, /متى اختبار «فيزياء»/);
});
t('الضيق الشديد: لا جدول، بل شخص ومختص', () => { for (const q of ['أبي أموت', 'أفكر أأذي نفسي', 'ما أبي أعيش', 'كرهت حياتي']) { const r = Advisor.local(q); assert.ok(r.care, q); assert.equal(r.ops.length, 0); assert.match(r.text, /الطوارئ/); } assert.ok(!Advisor.local('ميت تعب اليوم').care); });
t('المزاج: كلام هادئ وخطوة صغيرة', () => { for (const q of ['متضايق', 'أنا متوتر', 'نفسيتي تعبانة', 'أنا مشتّت', 'ما أقدر أركز', 'ما لي خلق أبدأ']) { const r = Advisor.local(q); assert.ok(!r.unknown && !r.auto, q); assert.ok(r.chips, q); } });
t('يومان بلا «كل» موعد أسبوعي، ويوم واحد يبقى موعداً', () => { const p = Parse.parse('بادل الاثنين والأربعاء 6 المغرب'); assert.deepEqual(p.days, [1, 3]); assert.equal(p.title, 'بادل'); assert.equal(p.time, '18:00'); assert.equal(Parse.parse('عشاء السبت 8 المساء').days, null); });
t('البيانات الجديدة تُنظَّف: يوم كامل وإقلاع وخريطة بلا حلقات', () => {
  const s = Store.sanitize({ allday: [{ id: 'a', title: 'عيد', date: '2027-01-02' }, { id: 'b', title: 'x', date: 'no' }], quits: [{ id: 'q', title: 'سكر', start: '2026-12-01' }, { id: 'z' }], reading: 5, targets: { water: 6 }, map: { title: 'م', nodes: [{ id: 'r', parent: null, title: 'ر' }, { id: 'c', parent: 'r', title: 'ف' }, { id: 'x', parent: 'y', title: '1' }, { id: 'y', parent: 'x', title: '2' }, { id: 'o', parent: 'gone', title: '3' }] } });
  assert.equal(s.allday.length, 1); assert.equal(s.quits.length, 1); assert.equal(s.reading, ''); assert.equal(s.targets.move, 30); assert.equal(s.targets.water, 6);
  const by = Object.fromEntries(s.map.nodes.map(n => [n.id, n.parent])); assert.equal(by.c, 'r'); assert.equal(by.o, null); assert.ok(by.x === null || by.y === null);
});
console.log(`${ok} passed, ${bad} failed`); process.exit(bad ? 1 : 0);
