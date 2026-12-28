/* يفهم الجملة العربية: «أسنان الثلاثاء ٤ العصر»، «مشي كل يوم ٦ المغرب لمدة نص ساعة». */
(function (root) {
  'use strict';
  const St = root.Store;
  const L = 'ء-يa-zA-Z0-9';
  const B = `(?<![${L}])`, E = `(?![${L}])`;

  // كل الاستبدالات حرف بحرف، حتى تبقى المواضع مطابقة للنص الأصلي.
  const clean = s => s.replace(/[\u064B-\u0652\u0640]/g, '')
    .replace(/[٠-٩]/g, d => '٠١٢٣٤٥٦٧٨٩'.indexOf(d)).replace(/\s+/g, ' ').trim();
  const norm = s => clean(s).replace(/[أإآ]/g, 'ا').replace(/ة/g, 'ه').replace(/ى/g, 'ي').toLowerCase();

  const WORDS = { 'واحده': 1, 'وحده': 1, 'اثنين': 2, 'ثنتين': 2, 'ثلاث': 3, 'ثلاثه': 3, 'اربع': 4, 'اربعه': 4, 'خمس': 5, 'خمسه': 5, 'ست': 6, 'سته': 6, 'سبع': 7, 'سبعه': 7, 'ثمان': 8, 'ثمانيه': 8, 'ثماني': 8, 'تسع': 9, 'تسعه': 9, 'عشر': 10, 'عشره': 10, 'احدعش': 11, 'اثنعش': 12 };
  const NUM = '(\\d{1,3}|' + Object.keys(WORDS).sort((a, b) => b.length - a.length).join('|') + ')';
  const num = x => /^\d/.test(x) ? +x : WORDS[x];
  const DAYS = [['احد'], ['اثنين', 'اتنين'], ['ثلاثاء', 'ثلاثا', 'ثلوث'], ['اربعاء', 'اربعا', 'ربوع'], ['خميس'], ['جمعه'], ['سبت']];
  const DAY_ALT = DAYS.flat().sort((a, b) => b.length - a.length).join('|');
  const dayIdx = w => DAYS.findIndex(a => a.includes(w));
  const MONTHS = ['يناير', 'فبراير', 'مارس', 'ابريل', 'مايو', 'يونيو', 'يوليو', 'اغسطس', 'سبتمبر', 'اكتوبر', 'نوفمبر', 'ديسمبر'];
  const PER = 'صباحا|الصبح|صباح|الصباح|الفجر|فجرا|الضحي|ضحي|ص|الظهر|ظهرا|العصر|عصرا|عصر|المغرب|مغرب|المساء|مساء|المسا|الليل|بالليل|ليلا|م|am|pm';
  const isAm = p => /^(صباح|الصب|الصباح|الفجر|فجر|الضحي|ضحي|ص$|am)/.test(p);
  const isNoon = p => /ظهر/.test(p), isNight = p => /ليل/.test(p);

  const CAT_WORDS = {
    sleep: 'نوم|انام|قيلوله|راحه|استرخاء', soul: 'صلاه|قران|اذكار|دعاء|تامل|تنفس|مسجد|استغفار',
    body: 'نادي|جيم|تمرين|تمارين|رياضه|مشي|جري|ركض|سباحه|تمدد|حديد|كوره|كره|يوغا|خطوه|خطوات|حركه',
    food: 'فطور|غداء|غدا|عشاء|عشا|اكل|طبخ|ماء|مويه|وجبه|قهوه|سناك',
    work: 'دوام|عمل|شغل|اجتماع|مشروع|مذاكره|دراسه|اختبار|واجب|محاضره|جامعه|مدرسه|تقرير|عميل|ايميل|كورس|بحث',
    people: 'اهل|امي|ابوي|ابي|اخوي|اختي|عائله|عيال|اولاد|صديق|اصحاب|زياره|عزيمه|اتصل|مكالمه|زوجتي|زوجي|ربع',
    home: 'بيت|تنظيف|غسيل|ترتيب|بقاله|سوق|مشوار|بنك|سياره|موعد|اسنان|طبيب|دكتور|مستشفي|فاتوره|شراء|اشتري|صيانه',
    fun: 'قراءه|كتاب|فيلم|لعب|العاب|هوايه|رسم|تصوير|سفر|بودكاست|مسلسل'
  };
  function guessCat(text) {
    const n = norm(text);
    for (const [id, w] of Object.entries(CAT_WORDS))
      if (new RegExp(`${B}(?:و|ب|ل)?(?:ال)?(?:${w})${E}`).test(n) && St.S.cats.some(c => c.id === id)) return id;
    return St.S.cats.some(c => c.id === 'fun') ? 'fun' : St.S.cats[0].id;
  }
  function clock(h, m, per) {
    if (h > 23 || m > 59) return null;
    if (h > 12 || h === 0) return St.toTime(h * 60 + m);
    if (!per) h = h < 7 ? h + 12 : h;
    else if (isAm(per)) h = h % 12;
    else if (isNoon(per)) h = h < 10 ? h + 12 : h;
    else if (isNight(per)) h = h === 12 ? 0 : h < 5 ? h : h + 12;
    else h = h % 12 + 12;
    return St.toTime(h * 60 + m);
  }

  function parse(input, now = new Date()) {
    let raw = clean(input), n = norm(input);
    const T = St.today(now), out = { title: '', date: null, time: null, dur: null, days: null, timed: false };
    const take = re => { // يقتطع المطابقة من النصّين معاً
      const m = n.match(new RegExp(B + '(?:' + re + ')' + E)); if (!m) return null;
      raw = raw.slice(0, m.index) + ' '.repeat(m[0].length) + raw.slice(m.index + m[0].length);
      n = n.slice(0, m.index) + ' '.repeat(m[0].length) + n.slice(m.index + m[0].length); return m;
    };
    let m, per = null;

    // «من 7 الصبح إلى 1 الظهر»: بداية ومدة معاً
    const one = `(?:الساعه )?${NUM}(?::(\\d{2}))?(?: ?(${PER}))?`;
    if ((m = take(`من ${one} (?:الي|لين|حتي|ل) ?${one}`))) {
      const p2 = m[6], p1 = m[3] || (p2 && !isNoon(p2) && num(m[1]) < num(m[4]) ? p2 : null), a = clock(num(m[1]), +m[2] || 0, p1), b = clock(num(m[4]), +m[5] || 0, p2);
      if (a && b) { let d = St.toMin(b) - St.toMin(a); if (!p2) while (d > 720) d -= 720; if (d <= 0) d += p2 ? 1440 : 720; if (d <= 0) d += 720; out.time = a; out.dur = d; out.fixedTime = true; }
    }

    // المدة قبل الوقت كي لا تختلط الأرقام
    if (out.dur) { /* عرفناها من «من ... إلى ...» */ }
    else if ((m = take(`(?:لمده |مده )?(نص|نصف|ربع|ثلث) ساعه`))) out.dur = { 'نص': 30, 'نصف': 30, 'ربع': 15, 'ثلث': 20 }[m[1]];
    else if ((m = take(`(?:لمده |مده )?ساعه و(نص|نصف|ربع|ثلث)`))) out.dur = 60 + { 'نص': 30, 'نصف': 30, 'ربع': 15, 'ثلث': 20 }[m[1]];
    else if ((m = take(`(?:لمده |مده )?ساعتين(?: و(نص|نصف))?`))) out.dur = m[1] ? 150 : 120;
    else if ((m = take(`(?:لمده |مده )?${NUM} ?(?:دقيقه|دقايق|دقائق|دقيقة|د)`))) out.dur = num(m[1]);
    else if ((m = take(`(?:لمده |مده )?${NUM} ساعات`))) out.dur = num(m[1]) * 60;
    else if (take(`(?:لمده|مده) ساعه`)) out.dur = 60;

    // التكرار
    if (take('(?:كل يوم(?! (?:ال)?(?:' + DAY_ALT + '))|يوميا)')) out.days = [0, 1, 2, 3, 4, 5, 6];
    else if ((m = take('كل (صباح|مساء|ليله|فجر)'))) { out.days = [0, 1, 2, 3, 4, 5, 6]; per = { 'صباح': 'الصبح', 'مساء': 'المساء', 'ليله': 'الليل', 'فجر': 'الفجر' }[m[1]]; }
    else if (take('(?:كل )?(?:ايام الدوام|ايام الاسبوع|وسط الاسبوع)')) out.days = [0, 1, 2, 3, 4];
    else if (take('كل (?:نهايه اسبوع|نهايه الاسبوع|ويكند)')) out.days = [5, 6];
    else if ((m = take(`كل (?:يوم )?(?:ال)?(?:${DAY_ALT})(?: ?(?:و|،|,)? ?(?:ال)?(?:${DAY_ALT}))*`)))
      out.days = [...new Set((m[0].match(new RegExp(DAY_ALT, 'g')) || []).map(dayIdx))].sort();
    // يومان أو أكثر بلا «كل»: موعد أسبوعي
    else if ((m = take(`(?:يوم |ايام )?ال(?:${DAY_ALT})(?: ?(?:و|،|,) ?ال(?:${DAY_ALT}))+`)))
      out.days = [...new Set((m[0].match(new RegExp(DAY_ALT, 'g')) || []).map(dayIdx))].sort();

    // التاريخ
    if (!out.days) {
      if (take('بعد (?:بكره|بكرا|غدا|غد|باكر)')) out.date = St.addDays(T, 2);
      else if (take('(?:بكره|بكرا|غدا|باكر)')) out.date = St.addDays(T, 1);
      else if (take('اليوم')) out.date = T;
      else if (take('الليله')) { out.date = T; per = 'الليل'; }
      else if ((m = take(`(?:يوم )?(?:ال)(${DAY_ALT})(?: (?:الجاي|القادم))?`)) || (m = take(`يوم (${DAY_ALT})`))) {
        const diff = (dayIdx(m[1]) - St.fromKey(T).getDay() + 7) % 7;
        out.date = St.addDays(T, diff); out.sameDay = diff === 0;
      } else if ((m = take(`(\\d{1,2}) ?(?:/ ?(\\d{1,2})|(${MONTHS.join('|')}))`))) {
        const mo = m[2] ? +m[2] : MONTHS.indexOf(m[3]) + 1, y = +T.slice(0, 4);
        let k = `${y}-${St.pad(mo)}-${St.pad(+m[1])}`;
        if (St.isDate(k) && k < T) k = `${y + 1}-${St.pad(mo)}-${St.pad(+m[1])}`;
        if (St.isDate(k)) out.date = k;
      }
    }

    // الوقت
    const frac = `(?::(\\d{2})|(?: و ?| )(نص|نصف|ربع|ثلث)|( الا ربع))?`;
    const F = { 'نص': 30, 'نصف': 30, 'ربع': 15, 'ثلث': 20 };
    const read = (h, mm, fr, less, p) => { let t = clock(num(h), mm ? +mm : fr ? F[fr] : 0, p || per); if (t && less) t = St.toTime(St.toMin(t) - 15); return t; };
    let explicit = null;
    if (out.fixedTime) explicit = 'x';
    else if ((m = take(`(?:ع |علي )?الساعه ${NUM}${frac}(?: ?(${PER}))?`))) { out.time = read(m[1], m[2], m[3], m[4], m[5]); explicit = m[5] || per; }
    else if ((m = take(`(\\d{1,2}):(\\d{2})(?: ?(${PER}))?`))) { out.time = clock(+m[1], +m[2], m[3] || per || (m[1].length === 2 && +m[1] < 10 ? 'ص' : null)); explicit = m[3] || per || (m[1].length === 2 ? 'x' : null); }
    else if ((m = take(`${NUM}${frac} ?(${PER})`))) { out.time = read(m[1], m[2], m[3], m[4], m[5]); explicit = m[5]; }
    else if ((m = take('(?:بعد )?(?:صلاه )?(الفجر|الصبح|الظهر|العصر|المغرب|المساء|الليل|بالليل)')))
      { out.time = { 'الفجر': '05:30', 'الصبح': '08:00', 'الظهر': '13:00', 'العصر': '16:30', 'المغرب': '18:30', 'المساء': '19:00', 'الليل': '21:00', 'بالليل': '21:00' }[m[1]]; explicit = m[1]; }
    else if (per) { out.time = { 'الصبح': '08:00', 'المساء': '19:00', 'الليل': '21:00', 'الفجر': '05:30' }[per]; explicit = per; }

    // «٨» اليوم بعد فوات الثامنة صباحاً تعني الثامنة مساءً
    const cur = now.getHours() * 60 + now.getMinutes();
    if (out.time && !explicit && !out.days && (!out.date || out.date === T)) {
      const t = St.toMin(out.time); if (t < 720 && t < cur && t + 720 > cur) out.time = St.toTime(t + 720);
    }
    out.dated = !!out.date; delete out.fixedTime;
    if (out.time && !out.date && !out.days) out.date = St.toMin(out.time) < cur ? St.addDays(T, 1) : T;
    if (out.sameDay && out.time && St.toMin(out.time) < cur) out.date = St.addDays(out.date, 7);
    delete out.sameDay;

    out.timed = !!(out.time || out.date || out.days);
    let t = raw.replace(/\s+/g, ' ').trim();
    const lead = /^(?:ذك[ّ]?رني (?:ب|ان |أن )?|أ?ضيف(?: لي)? |[أا]ضف(?: لي)? |سجل(?: لي)? |[أا]بغى |[أا]بي |[أا]ريد |عندي |لازم |و |في |يوم )/;
    for (let i = 0; i < 4 && lead.test(t); i++) t = t.replace(lead, '').trim();
    t = t.replace(/[،,.؛:\-]+$/, '').replace(/(?:^|\s)(?:في|من|على|عند|يوم|الساعة|لمدة|و|كل)$/, '').replace(/\s+/g, ' ').trim();
    out.title = t; out.cat = guessCat(t || input);
    return out;
  }
  // نتيجة التحليل إلى أمر جاهز للتنفيذ
  function toOp(p) {
    if (!p.title) return null;
    const dur = p.dur || 30;
    if (p.days) return { op: 'add_routine', title: p.title, days: p.days, time: p.time || St.freeSlot(St.today(), dur) || '09:00', dur, cat: p.cat };
    if (p.date) return { op: 'add_event', title: p.title, date: p.date, time: p.time, dur, cat: p.cat, flex: !p.time };
    return { op: 'add_todo', title: p.title, cat: p.cat };
  }
  root.Parse = { parse, toOp, norm, clean, guessCat, NUM, num, B, E };
})(typeof window !== 'undefined' ? window : globalThis);
