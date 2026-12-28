/* تقويم Google: رابط سريع لبند واحد، ملف ics في الاتجاهين، ومزامنة مباشرة بمعرّف صاحب الموقع. */
(function (root) {
  'use strict';
  const St = root.Store, KEY = 'pos.google', API = 'https://www.googleapis.com/calendar/v3/calendars/primary/events';
  const blank = () => ({ client: '', push: true, study: true, routine: false, events: [], allday: [], map: {}, at: 0, src: '' });
  let G = blank(), token = null, busy = false;
  const TZ = () => Intl.DateTimeFormat().resolvedOptions().timeZone;
  function load() {
    try { const x = JSON.parse(localStorage.getItem(KEY) || '{}'); G = { ...blank(), ...x }; } catch (e) { G = blank(); }
    if (!Array.isArray(G.events)) G.events = []; if (!Array.isArray(G.allday)) G.allday = []; if (!G.map || typeof G.map !== 'object') G.map = {};
    G.events = G.events.filter(e => e && e.id && St.isDate(e.date) && St.isTime(e.time) && e.dur > 0);
  }
  function save() { try { localStorage.setItem(KEY, JSON.stringify(G)); return true; } catch (e) { return false; } }

  /* ---------- الوقت: اليوم قد يمتد بعد منتصف الليل ---------- */
  const hm = d => St.pad(d.getHours()) + ':' + St.pad(d.getMinutes());
  const local = (a, b) => ({ date: St.today(a), time: hm(a), dur: Math.min(1440, Math.max(5, Math.round((b - a) / 60000))) });
  const late = t => St.toMin(St.S.sleep) < St.toMin(St.S.wake) && St.toMin(t) < St.toMin(St.S.sleep);
  const startOf = (date, time) => { const d = St.fromKey(late(time) ? St.addDays(date, 1) : date), m = St.toMin(time); d.setHours(Math.floor(m / 60), m % 60, 0, 0); return d; };
  const stamp = d => St.dkey(d).replace(/-/g, '') + 'T' + St.pad(d.getHours()) + St.pad(d.getMinutes()) + '00';
  const BY = ['SU', 'MO', 'TU', 'WE', 'TH', 'FR', 'SA'];
  const byday = (days, time) => days.map(d => BY[(d + (late(time) ? 1 : 0)) % 7]).join(',');
  const firstDay = (days, from) => { let k = from; for (let i = 0; i < 7 && !days.includes(St.fromKey(k).getDay()); i++) k = St.addDays(k, 1); return k; };

  /* ---------- رابط «أضف إلى Google» لبند واحد ---------- */
  function link(i, days) {
    const a = startOf(days ? firstDay(days, St.today()) : i.date, i.time), b = new Date(+a + i.dur * 60000), q = new URLSearchParams({ action: 'TEMPLATE', text: i.title, dates: stamp(a) + '/' + stamp(b), ctz: TZ() });
    if (days) q.set('recur', 'RRULE:FREQ=WEEKLY;BYDAY=' + byday(days, i.time));
    return 'https://calendar.google.com/calendar/render?' + q;
  }

  /* ---------- تصدير ics ---------- */
  const escIcs = s => String(s).replace(/\\/g, '\\\\').replace(/\r?\n/g, '\\n').replace(/[,;]/g, '\\$&');
  function fold(l) { let out = '', n = 0; for (const ch of l) { const w = new TextEncoder().encode(ch).length; if (n + w > 73) { out += '\r\n '; n = 1; } out += ch; n += w; } return out; }
  function toIcs() {
    const S = St.S, T = St.today(), tz = TZ(), L = ['BEGIN:VCALENDAR', 'VERSION:2.0', 'PRODID:-//PERSONAL OS//ar', 'CALSCALE:GREGORIAN', 'X-WR-CALNAME:PERSONAL OS', 'X-WR-TIMEZONE:' + tz], now = new Date().toISOString().replace(/[-:]|\.\d+/g, '');
    const ev = (id, title, date, time, dur, extra = []) => { const a = startOf(date, time); L.push('BEGIN:VEVENT', `UID:${id}@personal-os`, 'DTSTAMP:' + now, `DTSTART;TZID=${tz}:${stamp(a)}`, `DTEND;TZID=${tz}:${stamp(new Date(+a + dur * 60000))}`, 'SUMMARY:' + escIcs(title), ...extra, 'END:VEVENT'); };
    for (const r of S.routine) {
      if (!r.days.length) continue; const first = firstDay(r.days, r.from && r.from > T ? r.from : T), ex = [];
      for (const [d, o] of Object.entries(S.over)) if (o[r.id] && d >= first && r.days.includes(St.fromKey(d).getDay())) { ex.push(`EXDATE;TZID=${tz}:${stamp(startOf(d, r.time))}`); if (!o[r.id].skip) ev(`${r.id}-${d}`, r.title, d, o[r.id].time || r.time, o[r.id].dur || r.dur); }
      ev(r.id, r.title, first, r.time, r.dur, ['RRULE:FREQ=WEEKLY;BYDAY=' + byday(r.days, r.time), ...ex]);
    }
    for (const e of S.events) if (e.date >= T) ev(e.id, e.title, e.date, e.time, e.dur);
    for (const e of S.allday) if (e.date >= T) L.push('BEGIN:VEVENT', `UID:${e.id}@personal-os`, 'DTSTAMP:' + now, 'DTSTART;VALUE=DATE:' + e.date.replace(/-/g, ''), 'DTEND;VALUE=DATE:' + St.addDays(e.date, 1).replace(/-/g, ''), 'SUMMARY:' + escIcs(e.title), 'END:VEVENT');
    return L.concat('END:VCALENDAR').map(fold).join('\r\n') + '\r\n';
  }

  /* ---------- قراءة ics ---------- */
  // يحوّل ساعة حائط في منطقة زمنية إلى لحظة فعلية
  function zoned(y, mo, d, h, mi, tz) {
    const u = Date.UTC(y, mo, d, h, mi); let f;
    try { f = new Intl.DateTimeFormat('en-US', { timeZone: tz, hourCycle: 'h23', year: 'numeric', month: 'numeric', day: 'numeric', hour: 'numeric', minute: 'numeric' }); } catch (e) { return new Date(y, mo, d, h, mi); }
    const off = t => { const p = Object.fromEntries(f.formatToParts(t).map(x => [x.type, +x.value])); return Date.UTC(p.year, p.month - 1, p.day, p.hour, p.minute) - t; };
    const t = u - off(u); return new Date(u - off(t));
  }
  function when(p) { // { d: [سنة، شهر، يوم], h, m, at(d) }
    const m = /^(\d{4})(\d\d)(\d\d)(?:T(\d\d)(\d\d)(\d\d)?(Z)?)?$/.exec(p.value.trim()); if (!m) return null;
    const allday = !m[4], tz = p.params.TZID, z = !!m[7], base = [+m[1], m[2] - 1, +m[3]], h = +m[4] || 0, mi = +m[5] || 0;
    const at = (y, mo, d) => allday ? new Date(y, mo, d) : z ? new Date(Date.UTC(y, mo, d, h, mi)) : tz ? zoned(y, mo, d, h, mi, tz) : new Date(y, mo, d, h, mi);
    return { allday, base, at, date: at(...base) };
  }
  function parseIcs(text, from, to) {
    const lines = text.replace(/\r?\n[ \t]/g, '').split(/\r?\n/), evs = []; let e = null, depth = 0;
    for (const l of lines) {
      if (l === 'BEGIN:VEVENT') { e = { ex: [] }; depth = 0; continue; }
      if (!e) continue;
      if (l === 'END:VEVENT') { evs.push(e); e = null; continue; }
      if (l.startsWith('BEGIN:')) depth++; else if (l.startsWith('END:')) depth--; if (depth) continue;
      const m = /^([A-Z-]+)((?:;[^:"]*(?:"[^"]*")?[^:"]*)*):(.*)$/.exec(l); if (!m) continue;
      const p = { params: Object.fromEntries(m[2].split(';').filter(Boolean).map(x => { const i = x.indexOf('='); return [x.slice(0, i), x.slice(i + 1).replace(/"/g, '')]; })), value: m[3] };
      if (m[1] === 'EXDATE') p.value.split(',').forEach(v => { const w = when({ ...p, value: v }); if (w) e.ex.push(+w.date); }); else e[m[1]] = p;
    }
    const events = [], allday = []; let skipped = 0;
    const moved = new Set(evs.filter(x => x['RECURRENCE-ID']).map(x => { const w = when(x['RECURRENCE-ID']); return (x.UID || {}).value + '|' + (w ? +w.date : ''); }));
    for (const x of evs) {
      const s = x.DTSTART && when(x.DTSTART); if (!s || (x.STATUS || {}).value === 'CANCELLED') continue;
      const title = ((x.SUMMARY || {}).value || 'موعد').replace(/\\n/gi, ' ').replace(/\\([,;\\])/g, '$1').slice(0, 120), uid = (x.UID || {}).value || title, end = x.DTEND && when(x.DTEND);
      let len = end ? end.date - s.date : s.allday ? 864e5 : 36e5; const du = x.DURATION && /^P(?:(\d+)W)?(?:(\d+)D)?(?:T(?:(\d+)H)?(?:(\d+)M)?)?/.exec(x.DURATION.value); if (du) len = ((+du[1] || 0) * 10080 + (+du[2] || 0) * 1440 + (+du[3] || 0) * 60 + (+du[4] || 0)) * 60000;
      const put = a => { if (s.allday) { for (let d = St.dkey(a), i = 0; i < Math.max(1, Math.round(len / 864e5)) && i < 60; i++, d = St.addDays(d, 1)) if (d >= from && d <= to && !/@personal-os$/.test(uid)) allday.push({ title, date: d }); } else if (len > 0) { const v = local(a, new Date(+a + len)); if (v.date >= from && v.date <= to) events.push({ id: 'g:' + uid + ':' + +a, title, ...v }); } };
      if (!x.RRULE) { put(s.date); continue; }
      const R = Object.fromEntries(x.RRULE.value.split(';').map(y => y.split('='))), step = +R.INTERVAL || 1, until = R.UNTIL ? when({ params: {}, value: R.UNTIL }) : null, days = R.BYDAY ? R.BYDAY.split(',') : null;
      const known = ['FREQ', 'INTERVAL', 'UNTIL', 'COUNT', 'BYDAY', 'WKST', 'BYMONTH', 'BYMONTHDAY'];
      const odd = !['DAILY', 'WEEKLY', 'MONTHLY', 'YEARLY'].includes(R.FREQ) || Object.keys(R).some(k => !known.includes(k)) || (days && (days.some(d => !BY.includes(d)) || !['WEEKLY', 'DAILY'].includes(R.FREQ))) || (R.BYMONTHDAY && +R.BYMONTHDAY !== s.base[2]) || (R.BYMONTH && R.FREQ !== 'YEARLY');
      if (odd) { skipped++; put(s.date); continue; }
      const [y0, m0, d0] = s.base, wd0 = new Date(y0, m0, d0).getDay(), monday = R.WKST === 'SU' ? 0 : 1, back = (wd0 - monday + 7) % 7; let n = 0;
      for (let i = 0; i < 12000; i++) {
        const c = R.FREQ === 'MONTHLY' ? new Date(y0, m0 + i, d0) : R.FREQ === 'YEARLY' ? new Date(y0 + i, m0, d0) : new Date(y0, m0, d0 + i), a = s.at(c.getFullYear(), c.getMonth(), c.getDate());
        if (St.dkey(a) > St.addDays(to, 1) || (until && a > (until.allday ? new Date(+until.date + 864e5 - 1) : until.date)) || (R.COUNT && n >= +R.COUNT)) break;
        const wd = BY[c.getDay()];
        if (R.FREQ === 'MONTHLY' || R.FREQ === 'YEARLY') { if (i % step || c.getDate() !== d0) continue; }
        else if (R.FREQ === 'DAILY') { if (i % step || (days && !days.includes(wd))) continue; }
        else if (Math.floor((i + back) / 7) % step || !(days ? days.includes(wd) : c.getDay() === wd0)) continue;
        n++; if (x.ex.includes(+a) || moved.has(uid + '|' + +a)) continue; put(a);
      }
    }
    return { events, allday, skipped };
  }
  function importIcs(texts) {
    const T = St.today(), from = St.addDays(T, -31), to = St.addDays(T, 366); let events = [], allday = [], skipped = 0;
    for (const t of texts) { if (!/BEGIN:VCALENDAR/.test(t)) throw new Error('ليس ملف تقويم'); const r = parseIcs(t, from, to); events = events.concat(r.events); allday = allday.concat(r.allday); skipped += r.skipped; }
    // ملف صدّرناه نحن لا يعود نسخة ثانية من الخطة
    events = events.filter(e => !/@personal-os:/.test(e.id));
    G.events = events; G.allday = allday; G.at = Date.now(); G.src = 'file'; return { n: events.length + allday.length, skipped, saved: save() };
  }

  /* ---------- المزامنة المباشرة ---------- */
  const canLive = () => !root.POS_HOSTED && typeof location !== 'undefined' && (location.protocol === 'https:' || (location.protocol === 'http:' && /^(localhost|127\.0\.0\.1)$/.test(location.hostname)));
  const isClient = v => /^[\w-]+\.apps\.googleusercontent\.com$/.test(v);
  function lib() {
    if (root.google && root.google.accounts) return Promise.resolve();
    return new Promise((ok, no) => { const s = document.createElement('script'); s.src = 'https://accounts.google.com/gsi/client'; s.onload = () => ok(); s.onerror = () => { s.remove(); no(new Error('تعذّر الوصول إلى Google. تأكد من الإنترنت.')); }; document.head.append(s); });
  }
  const live = () => !!token && token.until > Date.now();
  async function connect() {
    if (live()) return; await lib();
    await new Promise((ok, no) => {
      const c = root.google.accounts.oauth2.initTokenClient({
        client_id: G.client, scope: 'https://www.googleapis.com/auth/calendar.events',
        callback: r => { if (r.error || !root.google.accounts.oauth2.hasGrantedAllScopes(r, 'https://www.googleapis.com/auth/calendar.events')) return no(new Error('لم تكتمل الموافقة على التقويم.')); token = { v: r.access_token, until: Date.now() + (r.expires_in - 60) * 1000 }; ok(); },
        error_callback: e => no(new Error(e && e.type === 'popup_failed_to_open' ? 'المتصفح منع نافذة Google. اسمح بالنوافذ المنبثقة وجرّب ثانية.' : 'أُغلقت نافذة Google قبل الموافقة.'))
      });
      c.requestAccessToken({ prompt: '' });
    });
  }
  async function call(url, method = 'GET', body) {
    const r = await fetch(url, { method, headers: { authorization: 'Bearer ' + token.v, ...(body ? { 'content-type': 'application/json' } : {}) }, body: body && JSON.stringify(body) });
    if (r.status === 401) { token = null; throw new Error('انتهت جلسة Google. اضغط زامن مرة ثانية.'); }
    if (r.status === 404 || r.status === 410) return null;
    if (!r.ok) throw new Error(r.status === 403 ? 'رفض Google الطلب. تأكد أن Google Calendar API مفعّل في مشروعك.' : `تعذّرت المزامنة (${r.status}). جرّب بعد قليل.`);
    return r.status === 204 ? {} : r.json();
  }
  const sig = e => e.ad ? ['يوم', e.title, e.date].join('|') : [e.title, e.date, e.time, e.dur, late(e.time), ...(e.days || [])].join('|');
  const bodyOf = e => { if (e.ad) return { summary: e.title, start: { date: e.date }, end: { date: St.addDays(e.date, 1) }, extendedProperties: { private: { pos: e.id } } }; const a = startOf(e.date, e.time), tz = TZ(); return { ...(e.days ? { recurrence: ['RRULE:FREQ=WEEKLY;BYDAY=' + byday(e.days, e.time)] } : {}), summary: e.title, start: { dateTime: a.toISOString(), timeZone: tz }, end: { dateTime: new Date(+a + e.dur * 60000).toISOString(), timeZone: tz }, extendedProperties: { private: { pos: e.id } } }; };
  // ما اختار الشخص إرساله. الروتين يصل حدثاً أسبوعياً متكرراً، بلا تعديلات الأيام المفردة
  const outbox = T => !G.push && !G.study && !G.routine ? [] : St.S.events.filter(e => e.date >= T && !e.missed && (e.sub ? G.study : G.push)).concat(G.push ? St.S.allday.filter(e => e.date >= T).map(e => ({ ...e, ad: true })) : [], G.routine ? St.S.routine.filter(r => r.days.length).map(r => ({ ...r, date: firstDay(r.days, r.from || T) })) : []);
  async function sync() {
    if (busy || !live()) return null; busy = true; const out = { pulled: 0, sent: 0, removed: 0 };
    try {
      const T = St.today(), from = St.addDays(T, -7);
      {
        // نلمس في Google ما أنشأه الموقع فقط، ولا نرسل ما مضى
        const list = outbox(T), want = new Set(list.map(e => e.id));
        for (const e of list) {
          const m = G.map[e.id], h = sig(e); if (m && m.h === h) continue;
          let r = m ? await call(`${API}/${encodeURIComponent(m.g)}`, 'PATCH', bodyOf(e)) : null; if (!r) r = await call(API, 'POST', bodyOf(e));
          if (r && r.id) { G.map[e.id] = { g: r.id, h, d: e.days ? '9999-12-31' : e.date }; out.sent++; save(); }
        }
        for (const [id, m] of Object.entries(G.map)) if (!want.has(id)) { if (m.d >= T) { await call(`${API}/${encodeURIComponent(m.g)}`, 'DELETE'); out.removed++; } delete G.map[id]; save(); }
      }
      const ev = [], ad = [], own = new Set(Object.values(G.map).map(m => m.g)); let page = '';
      do {
        const q = new URLSearchParams({ singleEvents: 'true', orderBy: 'startTime', maxResults: '2500', timeMin: St.fromKey(from).toISOString(), timeMax: St.fromKey(St.addDays(T, 120)).toISOString() }); if (page) q.set('pageToken', page);
        const r = await call(API + '?' + q); if (!r) throw new Error('لم أجد التقويم.');
        for (const x of r.items || []) {
          if (x.status === 'cancelled' || own.has(x.id) || own.has(x.recurringEventId) || x.eventType === 'workingLocation' || !x.start) continue;
          const title = String(x.summary || 'موعد').slice(0, 120), url = /^https:\/\/(www|calendar)\.google\.com\//.test(x.htmlLink) ? x.htmlLink : '';
          if (x.start.dateTime) { const v = local(new Date(x.start.dateTime), new Date(x.end.dateTime)); ev.push({ id: 'g:' + x.id, title, ...v, url }); }
          else for (let d = x.start.date, i = 0; d < x.end.date && i < 60; i++, d = St.addDays(d, 1)) ad.push({ title, date: d });
        }
        page = r.nextPageToken || '';
      } while (page);
      G.events = ev; G.allday = ad; G.at = Date.now(); G.src = 'live'; out.pulled = ev.length + ad.length; save(); return out;
    } finally { busy = false; }
  }
  // بعد استرجاع نسخة أو مسح: ننسى الربط بالمفقود بدل أن نحذفه من Google
  function forget() { for (const id of Object.keys(G.map)) if (!St.S.events.concat(St.S.routine, St.S.allday).some(e => e.id === id)) delete G.map[id]; save(); }
  function off() { if (token && root.google) try { root.google.accounts.oauth2.revoke(token.v); } catch (e) { /* انتهت أصلاً */ } token = null; const c = G.client; G = blank(); G.client = c; save(); }
  function wipe() { token = null; G = blank(); try { localStorage.removeItem(KEY); } catch (e) { /* لا شيء */ } }

  St.extern = date => G.events.filter(e => e.date === date).map(e => ({ ...e, cat: 'google', flex: false }));
  root.GCal = { get G() { return G; }, load, save, link, toIcs, parseIcs, importIcs, canLive, isClient, live, connect, sync, forget, off, wipe, allday: d => G.allday.filter(e => e.date === d), setToken: t => { token = t; } };
})(typeof window !== 'undefined' ? window : globalThis);
