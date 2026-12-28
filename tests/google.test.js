// شغّله بـ: node tests/google.test.js  (خادم Google هنا وهمي)
process.env.TZ = 'Asia/Dubai';
const fs = require('fs'), path = require('path'), vm = require('vm'), assert = require('assert');
globalThis.localStorage = { d: {}, getItem(k) { return this.d[k] ?? null; }, setItem(k, v) { this.d[k] = v; }, removeItem(k) { delete this.d[k]; } };
for (const f of ['store', 'google']) vm.runInThisContext(fs.readFileSync(path.join(__dirname, '../js', f + '.js'), 'utf8'), { filename: f });
const St = Store, T = St.today(), D = n => St.addDays(T, n), c = k => k.replace(/-/g, '');
const cal = b => `BEGIN:VCALENDAR\r\n${b}\r\nEND:VCALENDAR`, ev = (...l) => ['BEGIN:VEVENT', ...l, 'END:VEVENT'].join('\r\n'), P = b => GCal.parseIcs(cal(b), D(-31), D(366));
let ok = 0, bad = 0;
const t = async (n, f) => { try { Store.reset(); GCal.wipe(); await f(); ok++; } catch (e) { bad++; console.log('✗', n, '\n  ', e.message.slice(0, 500)); } };
(async () => {
  await t('UTC إلى توقيت الخليج', () => { const [e] = P(ev('UID:a', `DTSTART:${c(D(1))}T100000Z`, `DTEND:${c(D(1))}T113000Z`, 'SUMMARY:أسنان\\, فحص')).events; assert.deepStrictEqual([e.title, e.date, e.time, e.dur], ['أسنان, فحص', D(1), '14:00', 90]); });
  await t('منطقة زمنية', () => { const [e] = P(ev('UID:a', `DTSTART;TZID=Asia/Riyadh:${c(D(1))}T090000`, `DTEND;TZID=Asia/Riyadh:${c(D(1))}T100000`, 'SUMMARY:س')).events; assert.strictEqual(e.time, '10:00'); });
  await t('يوم كامل', () => { const r = P(ev('UID:a', `DTSTART;VALUE=DATE:${c(D(2))}`, `DTEND;VALUE=DATE:${c(D(4))}`, 'SUMMARY:سفر')); assert.deepStrictEqual(r.allday.map(x => x.date), [D(2), D(3)]); });
  await t('أسبوعي بعدد واستثناء وتعديل', () => { const wd = ['SU', 'MO', 'TU', 'WE', 'TH', 'FR', 'SA'][St.fromKey(D(1)).getDay()], h = d => `;TZID=Asia/Dubai:${c(d)}T170000`; const r = P(ev('UID:a', 'DTSTART' + h(D(1)), 'DURATION:PT45M', `RRULE:FREQ=WEEKLY;COUNT=4;BYDAY=${wd}`, 'EXDATE' + h(D(8)), 'SUMMARY:نادي') + '\r\n' + ev('UID:a', 'RECURRENCE-ID' + h(D(15)), `DTSTART;TZID=Asia/Dubai:${c(D(15))}T190000`, 'DURATION:PT45M', 'SUMMARY:نادي')); assert.deepStrictEqual(r.events.map(e => e.date + e.time).sort(), [D(1) + '17:00', D(15) + '19:00', D(22) + '17:00']); });
  await t('كل أسبوعين', () => { const r = P(ev('UID:a', `DTSTART:${c(D(1))}T060000Z`, 'DURATION:PT1H', 'RRULE:FREQ=WEEKLY;INTERVAL=2;COUNT=3', 'SUMMARY:س')); assert.deepStrictEqual(r.events.map(e => e.date), [D(1), D(15), D(29)]); });
  await t('تكرار غير مدعوم يُذكر ولا يُخترع', () => { const r = P(ev('UID:a', `DTSTART:${c(D(1))}T060000Z`, 'RRULE:FREQ=MONTHLY;BYDAY=2MO', 'SUMMARY:س')); assert.deepStrictEqual([r.skipped, r.events.length], [1, 1]); });
  await t('التصدير يعود كما هو، حتى بعد منتصف الليل', () => {
    St.change(s => { s.wake = '09:00'; s.sleep = '02:00'; s.onboarded = true; s.routine = [{ id: 'r', title: 'هدوء, وقراءة طويلة جداً لاختبار طي السطر العربي في الملف', time: '01:00', dur: 30, cat: 'fun', days: [1, 4], from: T }]; s.events = [{ id: 'e', title: 'أسنان', time: '16:00', dur: 30, cat: 'home', date: D(3) }]; const k = [1, 2, 3, 4, 5, 6, 7].map(D).find(x => St.fromKey(x).getDay() === 4); s.over = { [k]: { r: { skip: true } } }; });
    const x = GCal.toIcs(); assert(x.split('\r\n').every(l => Buffer.byteLength(l) <= 75)); const r = GCal.parseIcs(x, T, D(21)), want = []; for (let i = 0; i <= 21; i++) for (const e of St.itemsFor(D(i))) want.push([e.title, e.date, e.time, e.dur].join());
    assert.deepStrictEqual(r.events.map(e => [e.title, e.date, e.time, e.dur].join()).sort(), want.sort()); assert.strictEqual(GCal.importIcs([x]).n, 0);
  });
  await t('الرابط السريع', () => { const u = new URL(GCal.link({ title: 'أسنان & فحص', date: D(1), time: '16:00', dur: 30 })); assert.strictEqual(u.searchParams.get('text'), 'أسنان & فحص'); assert.strictEqual(u.searchParams.get('dates'), `${c(D(1))}T160000/${c(D(1))}T163000`); });
  await t('المزامنة: إرسال وتعديل وحذف وجلب، بلا تكرار ولا لمس لغيرنا', async () => {
    const db = { x: { id: 'x', summary: 'اجتماع', start: { dateTime: D(1) + 'T08:00:00+04:00' }, end: { dateTime: D(1) + 'T09:00:00+04:00' } } }, log = []; let n = 0;
    globalThis.fetch = async (u, o) => { const id = new URL(u).pathname.split('/events/')[1], R = (s, b) => ({ status: s, ok: s < 300, json: async () => b }); if (o.method !== 'GET') log.push(o.method); if (o.method === 'POST') { const g = 'n' + ++n; db[g] = { id: g, ...JSON.parse(o.body) }; return R(200, db[g]); } if (o.method === 'PATCH') { if (!db[id]) return R(404); Object.assign(db[id], JSON.parse(o.body)); return R(200, db[id]); } if (o.method === 'DELETE') { delete db[id]; return R(204); } return R(200, { items: Object.values(db) }); };
    GCal.setToken({ v: 't', until: Date.now() + 1e6 }); St.applyOps([{ op: 'add_event', title: 'أسنان', date: D(1), time: '16:00', dur: 30 }]);
    await GCal.sync(); assert.deepStrictEqual(log, ['POST']); assert.deepStrictEqual(St.itemsFor(D(1)).map(i => i.title), ['اجتماع', 'أسنان']);
    await GCal.sync(); assert.strictEqual(log.length, 1);
    St.change(s => { s.events[0].time = '17:00'; }); await GCal.sync(); assert.strictEqual(log[1], 'PATCH'); assert.strictEqual(new Date(db.n1.start.dateTime).getHours(), 17);
    assert.strictEqual(St.applyOps([{ op: 'done_item', id: 'g:x', date: D(1) }]), 1); assert(St.itemsFor(D(1))[0].done);
    St.change(s => { s.events = []; }); await GCal.sync(); assert.deepStrictEqual(Object.keys(db), ['x']); assert.deepStrictEqual(log, ['POST', 'PATCH', 'DELETE']);
    St.applyOps([{ op: 'add_event', title: 'ب', date: D(1), time: '18:00' }]); await GCal.sync(); St.replace({ v: 1, routine: [] }); GCal.forget(); const m = log.length; await GCal.sync(); assert.strictEqual(log.length, m);
  });
  await t('يختار ما يُرسل: الروتين متكرر أسبوعياً، وإلغاؤه يحذف ما أرسلناه فقط', async () => {
    const db = { x: { id: 'x', summary: 'أصلي', start: { dateTime: D(1) + 'T08:00:00+04:00' }, end: { dateTime: D(1) + 'T09:00:00+04:00' } } }; let n = 0;
    globalThis.fetch = async (u, o) => { const id = new URL(u).pathname.split('/events/')[1], R = (s, b) => ({ status: s, ok: s < 300, json: async () => b }); if (o.method === 'POST') { const g = 'n' + ++n; db[g] = { id: g, ...JSON.parse(o.body) }; return R(200, db[g]); } if (o.method === 'DELETE') { delete db[id]; return R(204); } return R(200, { items: Object.values(db).map(e => e.recurrence ? { ...e, id: e.id + '_1', recurringEventId: e.id } : e) }); };
    GCal.setToken({ v: 't', until: Date.now() + 1e6 }); St.applyOps([{ op: 'add_routine', title: 'نادي', days: [0, 2], time: '17:00', dur: 60 }, { op: 'add_event', title: 'أسنان', date: D(1), time: '16:00' }]); St.change(s => { s.events.push({ id: 'st', title: 'مذاكرة', date: D(2), time: '18:00', dur: 50, cat: 'work', sub: 'q' }); });
    GCal.G.study = false; await GCal.sync(); assert.deepStrictEqual(Object.values(db).map(e => e.summary), ['أصلي', 'أسنان']);
    GCal.G.routine = true; await GCal.sync(); assert.deepStrictEqual(db.n2.recurrence, ['RRULE:FREQ=WEEKLY;BYDAY=SU,TU']); assert.ok(!GCal.G.events.some(e => e.title === 'نادي'));
    GCal.G.routine = false; GCal.G.push = false; await GCal.sync(); assert.deepStrictEqual(Object.keys(db), ['x']);
  });
  await t('يوم كامل: ics بتاريخ فقط، ولا يعود نسخة ثانية، ويُرسل إلى Google', async () => {
    const T = Store.today(); Store.change(s => { s.allday.push({ id: 'ad1', title: 'عيد ميلاد', cat: 'people', date: Store.addDays(T, 3) }); });
    const x = GCal.toIcs(), d = k => k.replace(/-/g, ''); assert.ok(x.includes('DTSTART;VALUE=DATE:' + d(Store.addDays(T, 3))) && x.includes('DTEND;VALUE=DATE:' + d(Store.addDays(T, 4))));
    GCal.importIcs([x]); assert.equal(GCal.G.allday.length, 0);
    const sent = []; globalThis.fetch = async (u, o = {}) => { if (o.method === 'POST') sent.push(JSON.parse(o.body)); return { ok: true, status: 200, json: async () => o.method === 'POST' ? { id: 'g1' } : { items: [] } }; };
    GCal.setToken({ v: 't', until: Date.now() + 1e6 }); await GCal.sync(); await GCal.sync(); assert.equal(sent.length, 1); assert.deepStrictEqual([sent[0].start, sent[0].end], [{ date: Store.addDays(T, 3) }, { date: Store.addDays(T, 4) }]);
  });
  await t('رفض Google برسالة واضحة', async () => { globalThis.fetch = async () => ({ status: 403, ok: false }); GCal.setToken({ v: 't', until: Date.now() + 1e6 }); await assert.rejects(GCal.sync(), /مفعّل/); assert(GCal.live()); });
  console.log(`${ok} passed, ${bad} failed`); process.exit(bad ? 1 : 0);
})();
