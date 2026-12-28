/* المساعد: قواعد محلية مجانية بلا إنترنت. يقترح مما اختاره الشخص، ولا يغيّر شيئاً إلا بموافقته.
   لإضافة ذكاء خارجي لاحقاً: دالة تأخذ النص وترجع الشكل نفسه {text, ops, auto, chips}. */
(function (root) {
  'use strict';
  const St = root.Store, P = root.Parse;
  // أزرار البداية حسب الموضوع
  const TOPICS = [
    { id: 'routine', name: 'روتيني', cat: 'body', ask: ['روتيني ما يناسبني', 'رتّب يومي', 'أنا تعبان، خفف يومي', 'وش التالي؟'] },
    { id: 'study', name: 'دراستي', cat: 'work', ask: ['عندي اختبار قريب', 'فاتتني مذاكرة', 'وش أذاكر الآن؟'] },
    { id: 'focus', name: 'تركيزي', cat: 'fun', ask: ['أنا مشتّت', 'عندي مهمة كبيرة', 'ما لي خلق أبدأ'] },
    { id: 'mind', name: 'نفسيتي', cat: 'soul', ask: ['متوتر', 'متضايق', 'أحس بضغط'] }
  ];
  const DN = ['الأحد', 'الاثنين', 'الثلاثاء', 'الأربعاء', 'الخميس', 'الجمعة', 'السبت'];
  const fmt = t => { const m = St.toMin(t), h = Math.floor(m / 60); return `${h % 12 || 12}:${St.pad(m % 60)} ${h < 12 ? 'ص' : 'م'}`; };
  const fmtDur = d => d < 60 ? count(d, 'دقيقة', 'دقيقتين', 'دقائق', 'دقيقة') : d === 60 ? 'ساعة' : d === 120 ? 'ساعتين' : d % 60 === 0 ? hours(d / 60) : d < 120 ? `ساعة و${d - 60} دقيقة` : `${Math.floor(d / 60)}س ${d % 60}د`;
  // العدد والمعدود: 1 مفرد، 2 مثنى، 3-10 جمع، وما فوق مفرد
  const count = (n, one, two, few, many) => n === 1 ? one : n === 2 ? two : `${n} ${n % 100 >= 3 && n % 100 <= 10 ? few : many}`;
  const hours = n => Number.isInteger(n) ? count(n, 'ساعة', 'ساعتين', 'ساعات', 'ساعة') : `${n} ساعة`;
  const cups = n => count(n, 'كوب', 'كوبين', 'أكواب', 'كوباً');
  const dateName = k => { const T = St.today(); return k === T ? 'اليوم' : k === St.addDays(T, 1) ? 'بكرة' : `${DN[St.fromKey(k).getDay()]} ${+k.slice(8)}/${+k.slice(5, 7)}`; };

  function describe(op) {
    const S = St.S, find = id => S.routine.concat(S.events, S.todos, S.habits).find(x => x.id === id);
    const t = op.title || (find(op.id) || {}).title || '';
    const when = (op.date ? dateName(op.date) + ' ' : '') + (St.isTime(op.time) ? fmt(op.time) : '');
    switch (op.op) {
      case 'add_event': return `أضف «${t}» ${when}، ${fmtDur(op.dur || 30)}`;
      case 'add_routine': return `أضف للروتين «${t}» ${St.isTime(op.time) ? fmt(op.time) : ''}، ${!op.days || op.days.length === 0 || op.days.length === 7 ? 'كل يوم' : op.days.map(d => DN[d]).join(' و')}`;
      case 'add_todo': return `أضف مهمة «${t}»`;
      case 'add_habit': return `أضف عادة «${t}»`;
      case 'add_goal': return `أضف هدف «${t}»${op.steps && op.steps.length ? `، ${count(op.steps.length, 'خطوة', 'خطوتين', 'خطوات', 'خطوة')}` : ''}`;
      case 'add_note': return `أضف ملاحظة «${t}»`;
      case 'move_item': return `انقل «${t}» إلى ${when}`;
      case 'skip_item': return `أزل «${t}» من ${op.date ? dateName(op.date) : 'اليوم'}`;
      case 'delete_todo': return `أزل «${t}» من المهام`;
      case 'delete_routine': return `احذف «${t}» من الروتين نهائياً`;
      case 'done_item': case 'done_habit': case 'done_todo': return op.value === false ? `ألغِ إنجاز «${t}»` : `علّم «${t}» منجزاً`;
      case 'study_plan': return 'أعد توزيع جلسات المذاكرة القادمة على وقتك الفاضي';
      case 'set_exam': return `سجّل اختبار «${t}» ${dateName(op.date)}، ورتّب المذاكرة قبله`;
      case 'swap_time': return `غيّر وقت «${t}» في روتينك إلى ${fmt(op.time)}${op.dur ? `، ${fmtDur(op.dur)}` : ''}`;
      case 'set_water': return `سجّل الماء: ${cups(op.value)}`;
      case 'set_sleep': return `سجّل النوم: ${hours(op.value)}`;
      default: return 'تعديل غير معروف';
    }
  }

  const strip = w => w.replace(/^(?:و|ب)?(?:ال)/, '');
  function match(list, q) {
    const words = P.norm(q).split(/[^ء-يa-z0-9]+/).map(strip).filter(w => w.length > 1);
    if (!words.length) return null;
    let best = null, bs = 0;
    for (const x of list) {
      const t = P.norm(x.title).split(/\s+/).map(strip);
      const s = words.filter(w => t.some(k => k === w || (w.length > 3 && k.startsWith(w)) || (k.length > 3 && w.startsWith(k)))).length / words.length;
      if (s > bs) { bs = s; best = x; }
    }
    return bs >= 0.5 ? best : null;
  }
  const after = (n, re) => { const m = n.match(re); return m ? n.slice(m.index + m[0].length).trim() : ''; };

  function late() { // بنود فات وقتها ولم تُنجز
    const now = St.nowMin(); return St.itemsFor(St.today()).filter(i => !i.done && i.flex !== false && i.end < now && !(i.cat === 'food' && now - i.end > 120));
  }
  function planDay() {
    const T = St.today(), ops = [], taken = [];
    const slot = (dur, from) => { // يراعي ما اقترحناه للتو
      for (let t = Math.ceil(from / 15) * 15; t + dur <= St.sleepMin(); t += 15) {
        const f = St.freeSlot(T, dur, t); if (!f) return null;
        const fm = St.dayMin(f), hit = taken.find(x => fm < x[1] && fm + dur > x[0]);
        if (!hit) { taken.push([fm, fm + dur]); return f; }
        t = Math.max(t, Math.ceil(hit[1] / 15) * 15 - 15);
      }
      return null;
    };
    const from = St.nowMin() + 5;
    for (const i of late().slice(0, 3)) { const t = slot(i.dur, from); if (t) ops.push({ op: 'move_item', id: i.id, from: T, date: T, time: t }); }
    for (const d of St.S.todos.filter(x => !x.done).slice(0, 4)) {
      const t = slot(30, from); if (!t) break;
      ops.push({ op: 'add_event', title: d.title, date: T, time: t, dur: 30, cat: d.cat }, { op: 'delete_todo', id: d.id });
    }
    return ops;
  }
  // مذاكرة اختبار خلال ثلاثة أيام لا نخففها
  const nearExam = i => { const x = i.sub && St.S.study && St.S.study.subjects.find(q => q.id === i.sub); return !!(x && x.date && x.date <= St.addDays(St.today(), 3)); };
  function lighten() {
    const T = St.today(), now = St.nowMin();
    const left = St.itemsFor(T).filter(i => !i.done && i.flex !== false && i.start > now && i.cat !== 'sleep' && i.cat !== 'food' && !nearExam(i));
    return left.sort((a, b) => b.dur - a.dur).slice(0, 2).map(i => {
      if (i.kind === 'routine') return { op: 'skip_item', id: i.id, date: T };
      const to = St.addDays(T, 1); return { op: 'move_item', id: i.id, from: T, date: to, time: St.freeSlot(to, i.dur) || i.time };
    });
  }
  function summary() {
    const r = St.rings(St.today()), l = St.logOf(St.today());
    const b = [`أنجزت ${r.plan[0]} من ${r.plan[1]} في الخطة`]; if (r.water[1]) b.push(`${r.water[0]} من ${cups(r.water[1])} ماء`);
    if (r.habits[1]) b.push(`${r.habits[0]} من ${r.habits[1]} عادات`);
    if (l.sleep) b.push(`نوم ${hours(l.sleep)}`);
    return b.join('، ') + `. ${r.score === null ? 'لا خطة نقيسها بعد.' : `يومك مكتمل بنسبة ${r.score}%.`}`;
  }
  function nextItem() {
    const now = St.nowMin(), it = St.itemsFor(St.today()).filter(i => !i.done);
    return it.find(i => i.start <= now && i.end > now) || it.find(i => i.start > now) || null;
  }

  /* ---------- الروتين لا يناسبني، والاختبار، والنفسية ---------- */
  const DANGER = /(انتحر|انتحار|انهي حياتي|اقتل نفسي|اذي نفسي|اضر نفسي|اجرح نفسي|ما (?:ابي|ابغي|اريد|ودي) اعيش|(?:ابي|ابغي|اريد|ودي|اتمني) (?:اني )?اموت|كرهت حياتي|مالي داعي اعيش|ما عاد اتحمل حياتي)/;
  const PARTS = { 'الصبح': [360, 720], 'الظهر': [720, 990], 'العصر': [930, 1110], 'المغرب': [1050, 1230], 'الليل': [1200, 1560] };
  const mine = () => [...St.S.routine].sort((a, b) => b.dur * b.days.length - a.dur * a.days.length);
  const loose = () => mine().filter(r => r.flex !== false);
  // أول وقت فاضي للبند في كل أيامه
  function slotFor(r, a, z, dur = r.dur) {
    const w = St.toMin(St.S.wake), e = St.sleepMin(), others = St.S.routine.filter(x => x.id !== r.id && x.days.some(d => r.days.includes(d))).map(x => [St.dayMin(x.time), St.dayMin(x.time) + x.dur]);
    for (let t = Math.ceil(Math.max(a, w + 15) / 15) * 15; t + dur <= Math.min(z, e); t += 15) if (!others.some(o => t < o[1] && t + dur > o[0])) return St.toTime(t);
    return null;
  }
  function deep(text, n, R, chip) {
    const S = St.S, T = St.today(), named = (text.match(/«(.+?)»/) || [])[1], item = named && S.routine.find(r => r.title === named);
    let m;
    if (DANGER.test(n)) return { ...R('أنا مهتم لأمرك، واللي تحس فيه الآن أكبر من جدول وموقع. كلّم الآن شخصاً تثق فيه وخله معك، وإذا أحسست أنك في خطر اتصل برقم الطوارئ في بلدك مباشرة. ما أنت مضطر تمر بهذا وحدك.'), care: true };
    // خطوات تغيير بند بعينه
    if (item && (m = n.match(/^انقل .*الي (الصبح|الظهر|العصر|المغرب|الليل)$/))) { const t = slotFor(item, ...PARTS[m[1]]); return t ? R('هذا أول وقت فاضي له في كل أيامه:', [{ op: 'swap_time', id: item.id, time: t }]) : R(`ما لقيت وقتاً فاضياً يكفيه ${m[1]}.`, [], chip([...Object.keys(PARTS).filter(p => p !== m[1]).map(p => `انقل «${item.title}» إلى ${p}`)])); }
    if (item && /^قصر /.test(n)) { const d = Math.max(10, Math.round(item.dur / 2 / 5) * 5); return R('نصف المدة، والوقت نفسه. القليل الثابت أفضل من الكثير المتروك:', [{ op: 'swap_time', id: item.id, time: item.time, dur: d }]); }
    if (item && /^احذف .*روتيني$/.test(n)) return R('أحذفه من كل الأيام القادمة. تقدر تتراجع بعدها.', [{ op: 'delete_routine', id: item.id }]);
    if (item && /(وقت|ما احب|يتعبني)/.test(n)) return R(`وش يناسبك في «${item.title}»؟`, [], chip([...Object.entries(PARTS).filter(([, [a, z]]) => { const x = St.dayMin(item.time); return !(x >= a && x < z) && slotFor(item, a, z); }).slice(0, 3).map(([p]) => `انقل «${item.title}» إلى ${p}`), ...(item.dur > 15 ? [`قصّر «${item.title}»`] : []), `احذف «${item.title}» من روتيني`]));
    if (/(روتيني|الروتين|جدولي).{0,14}(ما|مو|مب|مش|سي|صعب|زحمه|مزحوم|يتعب|وقته)|ما (?:عجبني|احب|يناسبني) (?:ال)?(?:روتين|جدول)|وقت بند|شيء ما احبه/.test(n)) {
      if (!S.routine.length) return R('ما عندك روتين بعد. نبنيه من إجاباتك، أو تضيف بنودك بنفسك؟', [], [['اسألني وابنِ معي', 'door', 'ask'], ['أضيف بنفسي', 'go', 'week']]);
      if (/(مزحوم|زحمه)/.test(n)) { const x = loose().slice(0, 4); return x.length ? R('أطول البنود المرنة في روتينك هذه. أي واحد نخففه؟', [], chip(x.map(r => `وقت «${r.title}» ما يناسبني`))) : R('كل بنودك ثابتة مثل الدوام، فما أقدر أحركها. افتح البند وأزل علامة «وقته ثابت» إن كان يتحرك.'); }
      if (/يتعب|صعب/.test(n)) { const hard = loose().filter(r => !['sleep', 'food', 'soul'].includes(r.cat)), low = S.ans && S.ans.low, bad = low && hard.filter(r => { const p = { morning: [0, 720], noon: [720, 990], evening: [990, 1200], night: [1200, 1700] }[low], x = St.dayMin(r.time); return x >= p[0] && x < p[1]; }), x = (bad && bad.length ? bad : hard).slice(0, 4); return x.length ? R(bad && bad.length ? 'هذه البنود في الوقت اللي قلت إن طاقتك فيه قليلة. أي واحد نغيّره؟' : 'أي بند يتعبك أكثر؟', [], chip(x.map(r => `«${r.title}» يتعبني`))) : R('ما في روتينك بند مرن متعب. إذا كان التعب اليوم فقط، أخفف بقية يومك.', [], chip(['أنا تعبان، خفف يومي'])); }
      if (/(وقت بند|وقته)/.test(n)) return R('أي بند وقته غلط؟', [], chip(loose().slice(0, 6).map(r => `وقت «${r.title}» ما يناسبني`)));
      if (/شيء ما احبه/.test(n)) return R('أي واحد؟ وجود شيء ما تحبه يكسر الروتين كله.', [], chip(loose().slice(0, 6).map(r => `ما أحب «${r.title}»`)));
      return R('طيب، نعدّله. وش المشكلة بالضبط؟', [], [...chip(['روتيني مزحوم', 'روتيني يتعبني', 'وقت بند ما يناسبني', 'فيه شيء ما أحبه']), ['أجاوب الأسئلة من جديد', 'door', 'ask']]);
    }
    if (/(اختبار|امتحان|كويز|فاينل)/.test(n) && !/^(خلصت|سويت|احذف|شيل|انقل|اجل)/.test(n)) {
      const p = P.parse(text), names = S.study ? S.study.subjects : [], sub = names.find(x => n.includes(P.norm(x.name)));
      const title = sub ? sub.name : p.title.replace(/(?:^|\s)(?:ال)?(?:اختبار|إختبار|امتحان|إمتحان|كويز|فاينل|نهائي|قريب|عندي)(?=\s|$)/g, ' ').replace(/(?:^|\s)(?:مادة|في|ال)(?=\s|$)/g, ' ').replace(/\s+/g, ' ').trim();
      const date = p.date && p.date > T ? p.date : null;
      if (!date) return R(title ? `متى اختبار «${title}»؟` : 'أي مادة ومتى؟ اكتب مثلاً: «اختبار رياضيات الخميس».', [], title ? chip([1, 2, 3, 5, 7].map(k => { const d = St.addDays(T, k); return `اختبار ${title} ${+d.slice(8)}/${+d.slice(5, 7)}`; })) : chip(names.slice(0, 5).map(x => `اختبار ${x.name}`)));
      if (!title) return R(`أي مادة اختبارها ${dateName(date)}؟ اكتب مثلاً: «اختبار فيزياء ${dateName(date)}».`);
      const ease = St.itemsFor(T).filter(i => !i.done && i.kind === 'routine' && i.flex !== false && i.start > St.nowMin() && ['fun', 'people', 'home'].includes(i.cat)).slice(0, 2).map(i => ({ op: 'skip_item', id: i.id, date: T })), close = date <= St.addDays(T, 2);
      if (S.study) return R(`أسجّل اختبار «${title}» وأقدّم جلساته قبل غيره في أوقات مذاكرتك. جلساتك المنجزة تبقى كما هي.${close && ease.length ? ' والاختبار قريب، فأقترح تأجيل غير الضروري اليوم.' : ''}`, [{ op: 'set_exam', title, date }, ...(close ? ease : [])]);
      const ops = []; for (let d = T, k = 0; d < date && k < 6 && ops.length < 3; d = St.addDays(d, 1), k++) { const t = St.freeSlot(d, 50, d === T ? St.nowMin() + 10 : Math.max(St.toMin(S.wake) + 60, 960)); if (t) ops.push({ op: 'add_event', title: 'مذاكرة ' + title, date: d, time: t, dur: 50, cat: 'work' }); }
      return R(ops.length ? 'هذه جلسات في وقتك الفاضي قبل الاختبار. ولجدول كامل على كل موادك، جاوب أسئلة الدراسة.' : 'ما لقيت وقتاً فاضياً قبل الاختبار. نخفف شيئاً من يومك؟', ops, [['ابنِ جدول مذاكرتي', 'door', 'study']]);
    }
    if (/(فات(?:ت)?ني|ما ذاكرت|راحت علي|تاخرت).{0,14}(مذاكر|جلس|دراس)?/.test(n) && /(مذاكر|جلس|دراس|ذاكرت)/.test(n)) {
      if (!S.study) return R('ما عندك جدول مذاكرة هنا بعد.', [], [['ابنِ جدول مذاكرتي', 'door', 'study']]);
      const x = root.Plan.missed(); return x.length ? R(`عادي، يصير. فاتك ${count(x.length, 'جلسة واحدة', 'جلستان', 'جلسات', 'جلسة')}. أوزّع الباقي على أيامك القادمة:`, [{ op: 'study_plan' }]) : R('ما أشوف جلسة فائتة في جدولك. جلساتك القادمة في مكانها.');
    }
    if (/(وش|ايش|شو|ماذا|متي).{0,6}(اذاكر|ادرس|مذاكر)/.test(n)) {
      const x = S.study ? root.Plan.ahead()[0] : null; if (!x) return R(S.study ? 'لا جلسات قادمة في جدولك.' : 'ما عندك جدول مذاكرة بعد. نبنيه من موادك ووقتك؟', [], S.study ? [] : [['ابنِ جدول مذاكرتي', 'door', 'study']]);
      return R(`${x.title}، ${dateName(x.date)} ${fmt(x.time)}، ${fmtDur(x.dur)}.`, [], x.date === T ? [['ابدأ الآن', 'focus', x.id]] : []);
    }
    if (/(مهمه كبيره|شيء كبير|مشروع كبير)/.test(n)) return R('وش هي؟ اكتب «قسّم» ثم اسمها، مثل: «قسّم تقرير الأحياء»، وأحولها لخطوات صغيرة.');
    if (/(ما لي خلق|مالي خلق|كسلان|ما ودي ابدا|اماطل|اجل كل)/.test(n)) { const i = nextItem(); return R(`لا تنتظر الحماس. ابدأ خمس دقائق فقط${i ? ` في «${i.title}»` : ' في أصغر شيء عندك'}، وبعدها اسمح لنفسك توقف.`, [], i ? [['ابدأ 5 دقائق', 'focus5', i.id]] : []); }
    if (/(مشتت|تشتت|ما (?:اقدر |اعرف )?اركز|سرحان)/.test(n)) { const i = nextItem(), ph = S.ans && S.ans.waste.includes('phone'); return R(`${ph ? 'قلت إن الجوال أكثر شيء يشتتك، فحطه في غرفة ثانية.' : 'أبعد شيئاً واحداً يشتتك الآن.'} اكتب اللي في بالك في ورقة، ثم اشتغل على شيء واحد 25 دقيقة.`, [], [i ? [`ركّز على «${i.title}»`, 'focus', i.id] : null, ['تمرين تنفّس دقيقة', 'breathe', '']].filter(Boolean)); }
    if (/(متوتر|قلق|قلقان|خايف|خوف|متضايق|ضايق|مضايق|حزين|زعلان|مخنوق|نفسيتي|محبط|وحيد|احس بضغط|مضغوط نفسي|طفشان|مكتئب)/.test(n)) {
      const calm = /(متوتر|قلق|خايف|خوف|مخنوق|ضغط)/.test(n), i = nextItem();
      return R(calm ? 'مفهوم، وما يلزمك تحل كل شيء الآن. خذ دقيقة تنفّس، ثم خطوة وحدة صغيرة.' : 'أسمعك. الأيام الثقيلة تصير، وما تعني أنك مقصّر. خفف على نفسك اليوم، وكلّم شخصاً ترتاح له.', [], [['تمرين تنفّس دقيقة', 'breathe', ''], 'أنا تعبان، خفف يومي', i && ['خمس دقائق فقط', 'focus5', i.id]].filter(Boolean));
    }
    return null;
  }

  // يرجع {text, ops, auto, chips}؛ auto تعني أن المستخدم أمر بوضوح فننفّذ مباشرة
  function local(text) {
    const n = P.norm(text), T = St.today(), items = St.itemsFor(T), S = St.S;
    const R = (t, ops = [], auto = false) => ({ text: t, ops, auto });
    let m;
    const D = deep(text, n, (t, ops = [], chips = []) => ({ text: t, ops, auto: false, chips }), x => x); if (D) return D;

    if (/شربت/.test(n)) {
      let c = 1;
      if (/(كوبين|كاسين|كاستين)/.test(n)) c = 2;
      else if ((m = n.match(new RegExp(P.B + P.NUM + ' ?(لتر)?')))) c = P.num(m[1]) * (m[2] ? 4 : 1);
      else if (/لتر/.test(n)) c = 4;
      const v = (St.logOf(T).water || 0) + c;
      return R(`سجّلتها. صار عندك ${v} من ${cups(S.targets.water)}.`, [{ op: 'set_water', value: v }], true);
    }
    if ((m = n.match(new RegExp(P.B + 'نمت ' + P.NUM + '( ?ونص)? ?(?:ساعه|ساعات)?' + P.E))) && !/من/.test(n)) {
      const v = P.num(m[1]) + (m[2] ? .5 : 0);
      if (v <= 24) return R(v < 6 ? `سجّلت ${hours(v)}. نومك قليل، فخذ يومك بهدوء.` : `سجّلت نومك: ${hours(v)}.`, [{ op: 'set_sleep', value: v }], true);
    }
    if (/^(خلصت|سويت|انتهيت|انجزت|تم|كملت)/.test(n)) {
      const q = after(n, /^(خلصت|سويت|انتهيت|انجزت|تم|كملت)(?: من)?/);
      const it = match(items.filter(i => !i.done), q); if (it) return R(`علّمت «${it.title}» منجزاً.`, [{ op: 'done_item', id: it.id, date: T }], true);
      const h = match(S.habits, q); if (h) return R(`علّمت عادة «${h.title}».`, [{ op: 'done_habit', id: h.id, date: T }], true);
      const d = match(S.todos.filter(x => !x.done), q); if (d) return R(`علّمت «${d.title}» منجزة.`, [{ op: 'done_todo', id: d.id }], true);
      return R('ما لقيت بنداً بهذا الاسم اليوم. اكتب اسمه كما هو في خطتك.');
    }
    if ((m = n.match(/^(احذف|حذف|شيل|الغي|الغ|امسح)/))) {
      const q = after(n, /^(احذف|حذف|شيل|الغي|الغ|امسح)/).replace(/اليوم/g, '');
      const it = match(items, q); if (it) return R(`أزلت «${it.title}» من اليوم.`, [{ op: 'skip_item', id: it.id, date: T }], true);
      const d = match(S.todos, q); if (d) return R(`أزلت «${d.title}» من المهام.`, [{ op: 'delete_todo', id: d.id }], true);
      return R('ما لقيت بنداً بهذا الاسم اليوم. اكتب اسمه كما هو في خطتك.');
    }
    if (/^(اجل|انقل|حرك|اخر|قدم)/.test(n)) {
      const p = P.parse(after(n, /^(اجل|انقل|حرك|اخر|قدم)/).replace(/(^| )(الي|الى|ل) /g, ' ').replace(/(?<!نص|نصف|ربع|ثلث)(^| )ساعه( |$)(?!و)/, ' 60 دقيقه '));
      const it = match(items.filter(i => !i.done), p.title);
      if (!it) return R('أي بند تقصد؟ اكتب مثلاً: «أجّل التمرين إلى 7 المساء».');
      const to = p.date || T, time = p.time || (p.date && p.date !== T ? it.time : St.toTime(it.start + (/^قدم/.test(n) ? -1 : 1) * (p.dur || 60)));
      return R(`نقلت «${it.title}» إلى ${dateName(to)} ${fmt(time)}.`, [{ op: 'move_item', id: it.id, from: T, date: to, time }], true);
    }
    if (/(تعبان|مرهق|ارهاق|خفف|مضغوط|ضغط|زحمه|ما اقدر|يوم صعب)/.test(n)) {
      const ops = lighten();
      return ops.length ? R('خذها بهدوء. هذا اقتراح يخفف بقية يومك ويترك الأكل والراحة كما هي:', ops) : R('بقية يومك خفيفة أصلاً. اشرب ماء، وخذ ربع ساعة بلا شاشة، وابدأ بأصغر بند.');
    }
    if (/(وش|ايش|شو|ما|ماذا).{0,8}(التالي|بعد|الحين|الان|الجاي)|التالي/.test(n)) {
      const i = nextItem(), now = St.nowMin();
      return R(!i ? 'ما بقي شيء في خطة اليوم. ارتح.' : i.start <= now ? `الآن وقت «${i.title}»، وينتهي ${fmt(St.toTime(i.end))}.` : `التالي «${i.title}» ${fmt(i.time)}، بعد ${fmtDur(i.start - now)}.`);
    }
    if (/(رتب|نظم|خطط).{0,12}(يوم|مهام|قائم)/.test(n)) {
      const ops = planDay();
      return ops.length ? R('هذا ترتيب يملأ الفراغات الباقية من يومك، ولا يلمس البنود الثابتة:', ops) : R(items.length ? 'خطتك مرتبة، وما عندك مهام متأخرة أو بلا وقت. اكتب أي مهمة وأجد لها مكاناً.' : 'يومك فارغ. اكتب ما عندك، كل بند في سطر، وأنا أوزّعه.');
    }
    if (/(كيف|قيم|ملخص|لخص).{0,14}(يوم|ماشي|وضع|ادائ)/.test(n)) {
      const lt = late(); return R(summary() + (lt.length ? ` فاتك «${lt[0].title}». اكتب «رتّب يومي» لأجد له وقتاً.` : ''));
    }

    // مواضيع المستشارين
    const place = (title, dur, cat, tomorrow) => { let d = T, t = St.freeSlot(T, dur, St.nowMin() + 5); if (!t || tomorrow) { d = St.addDays(T, 1); t = St.freeSlot(d, dur, St.toMin(S.wake) + 60) || '17:00'; } return { op: 'add_event', title, date: d, time: t, dur, cat }; };
    const about = re => re.test(n), p = P.parse(text);
    const wantsPlan = /(خطه|اسبوع|برنامج)/.test(n);
    if (about(/(تمرين|تمارين|رياض|حركه)/) && !p.time && !p.days) {
      if (wantsPlan) return R('ثلاثة أيام كافية للبداية، وبينها راحة:', [{ op: 'add_routine', title: 'تمرين: أرجل وبطن', days: [0], time: '18:00', dur: 30, cat: 'body' }, { op: 'add_routine', title: 'تمرين: صدر وأكتاف', days: [2], time: '18:00', dur: 30, cat: 'body' }, { op: 'add_routine', title: 'مشي سريع', days: [4], time: '18:00', dur: 40, cat: 'body' }]);
      if (about(/خفيف/)) return R('مشي هادئ 15 دقيقة، ثم تمدّد للظهر والرقبة. يكفي ليوم خفيف.', [place('مشي هادئ وتمدّد', 20, 'body')]);
      const d = p.dur || 10; return R(`${count(d, 'دقيقة', 'دقيقتين', 'دقائق', 'دقيقة')} بلا أدوات: 40 ثانية عمل و20 راحة، كرّر الدورة حتى ينتهي الوقت:\n1. سكوات\n2. ضغط (على الركبة إن احتجت)\n3. جسر الحوض\n4. اندفاع للأمام\n5. بلانك\nتوقف إن شعرت بألم.`, [place(`تمرين ${count(d, 'دقيقة', 'دقيقتين', 'دقائق', 'دقيقة')} بلا أدوات`, d, 'body')]);
    }
    if (about(/(ماء|مويه|اشرب)/) && !p.time) return R('أسهل طريقة أن تربط الماء بأوقات ثابتة. أقترح ثلاثة:', ['بعد الصحوة بكوب', 'كوبان مع الظهر', 'كوبان قبل المغرب'].map((t, i) => ({ op: 'add_routine', title: `ماء: ${t}`, time: St.toTime(St.toMin(S.wake) + [15, 360, 630][i]), dur: 5, cat: 'food' })));
    if (about(/(وجبات|وجباتي|اكلي)/)) { const w = St.toMin(S.wake); const have = q => S.routine.some(r => P.norm(r.title).includes(q)); const ops = [['فطور', 45, 20], ['غداء', 390, 40], ['عشاء خفيف', 720, 30]].filter(x => !have(P.norm(x[0]).split(' ')[0])).map(x => ({ op: 'add_routine', title: x[0], time: St.toTime(w + x[1]), dur: x[2], cat: 'food' })); return R(ops.length ? 'مواعيد ثابتة تقلل الأكل العشوائي. هذه الوجبات الناقصة من روتينك:' : 'وجباتك الثلاث موجودة في روتينك. حافظ على مواعيدها.', ops); }
    if (about(/(نوم|نومي|انام)/) && (about(/متي/) || (!p.time && !p.days))) {
      if (about(/متي/)) return R(`لتنام ${hours(S.targets.sleep)} وتصحى ${fmt(S.wake)}، كن في السرير عند ${fmt(St.toTime(St.toMin(S.wake) - S.targets.sleep * 60 - 15))}. الربع ساعة الزائدة لتغفو.`);
      if (about(/(طقوس|قبل النوم|جهز)/)) { const s = St.sleepMin(); return R('نصف ساعة هادئة بنفس الترتيب كل ليلة:', [{ op: 'add_routine', title: 'إضاءة خافتة وإبعاد الجوال', time: St.toTime(s - 40), dur: 10, cat: 'sleep' }, { op: 'add_routine', title: 'دش دافئ وتجهيز ملابس بكرة', time: St.toTime(s - 30), dur: 15, cat: 'sleep' }, { op: 'add_routine', title: 'قراءة في السرير', time: St.toTime(s - 15), dur: 15, cat: 'sleep' }]); }
      const v = []; for (let i = 0; i < 7; i++) { const x = St.logOf(St.addDays(T, -i)).sleep; if (x) v.push(x); }
      if (!v.length) return R('ما سجّلت نومك بعد. سجّله من بطاقة النوم أو اكتب «نمت 7 ساعات».');
      const a = v.reduce((x, y) => x + y) / v.length; return R(`متوسط نومك ${a.toFixed(1)} ساعات في ${v.length} من آخر 7 أيام، وهدفك ${S.targets.sleep}. ${a < S.targets.sleep - .5 ? 'قدّم نومك 20 دقيقة هذا الأسبوع بدل قفزة كبيرة.' : 'أنت قريب من هدفك، ثبّت وقت الصحوة.'}`);
    }
    if (about(/(تركيز|اركز|مذاكره|اذاكر|ادرس|تشتت)/) && !p.time && !p.days) {
      if (wantsPlan) return R('خمس جلسات قصيرة أثبت من يوم طويل:', [{ op: 'add_routine', title: 'مذاكرة مركّزة', days: [0, 1, 2, 3, 4], time: '17:00', dur: 50, cat: 'work' }, { op: 'add_routine', title: 'مراجعة الأسبوع', days: [6], time: '11:00', dur: 40, cat: 'work' }]);
      return R('25 دقيقة على شيء واحد، الجوال في غرفة ثانية، ثم 5 راحة.', [place('جلسة تركيز', 25, 'work')]);
    }
    if (about(/(قسم|خطوات).{0,14}/) || about(/هدف/)) {
      const g = P.clean(text).replace(/^(قسّ?م|حطّ?م)\s*(لي)?\s*/, '').replace(/(هدفي|هدف)\s*(كبير)?\s*:?/, '').trim();
      return g.length > 2 ? R(`أي هدف يبدأ أسهل بخطوات صغيرة. عدّلها كما تحب من صفحة الأهداف:`, [{ op: 'add_goal', title: g, cat: P.guessCat(g), steps: ['اكتب كيف يبدو النجاح في سطر واحد', 'أول خطوة لا تأخذ أكثر من 15 دقيقة', 'حدد وقتين ثابتين له كل أسبوع', 'راجع تقدمك بعد أسبوعين'] }]) : R('اكتب الهدف بعد الكلمة، مثل: «هدف أتعلم الإنجليزية».');
    }
    if (/^(السلام|هلا|مرحبا|اهلا|صباح|مساء الخير|هاي)/.test(n) && n.length < 26) return R('أهلاً. قل لي ما عندك اليوم وأضعه في مكانه، أو اكتب «وش التالي؟».');
    if (/^(شكرا|مشكور|تسلم)/.test(n)) return R('على الرحب.');
    if (p.timed && p.title && !/[؟?]$/.test(text.trim())) { const op = P.toOp(p); return R('فهمتها هكذا:', [op]); }
    return { ...R('ما فهمت هذه تماماً. جرّب واحداً من هذه، أو اكتب موعداً مثل «أسنان الثلاثاء 4 العصر».'), unknown: true, chips: ['روتيني ما يناسبني', 'عندي اختبار قريب', 'أنا مشتّت', 'أنا تعبان، خفف يومي'] };
  }

  root.Advisor = { TOPICS, DN, fmt, fmtDur, count, hours, cups, dateName, describe, local, late, nextItem, planDay, lighten, summary };
})(typeof window !== 'undefined' ? window : globalThis);
