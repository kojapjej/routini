// التثبيت كتطبيق، والتحديث التلقائي. لا يعمل من ملف ولا داخل رابط Claude.
(function (root) {
  const KEY = 'pos.app', ua = navigator.userAgent, web = /^https?:$/.test(location.protocol) && !root.POS_HOSTED;
  const ios = /iPhone|iPad|iPod/.test(ua) || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1), android = /Android/.test(ua);
  const inApp = /\bwv\b|FBAN|FBAV|Instagram|WhatsApp|Snapchat|musical_ly|TikTok/i.test(ua), edge = /Edg\//.test(ua), mac = !ios && /Macintosh/.test(ua) && /Safari/.test(ua) && !/Chrome/.test(ua), fox = /Firefox/.test(ua) && !android;
  const get = () => { try { return localStorage.getItem(KEY); } catch (e) { return null; } }, set = v => { try { localStorage.setItem(KEY, v); } catch (e) { /* لا حفظ هنا */ } };
  const inside = () => matchMedia('(display-mode: standalone)').matches || navigator.standalone === true;
  const say = t => root.POS && root.POS.toast(t), redraw = () => root.POS && root.POS.redraw && root.POS.redraw();
  let ask = null;
  if (web) {
    addEventListener('beforeinstallprompt', e => { e.preventDefault(); ask = e; if (get() === 'in') { set(''); redraw(); } });
    addEventListener('appinstalled', () => { ask = null; set('in'); say('تثبّت التطبيق. تلقى أيقونته مع برامجك.'); redraw(); });
  }
  const steps = () => inApp ? ['أنت داخل متصفح تطبيق ثاني، والتثبيت ما يشتغل منه.', ios ? 'افتح القائمة واختر الفتح في Safari.' : 'افتح القائمة واختر الفتح في Chrome.', 'بعدها اضغط «ثبّت التطبيق» مرة ثانية.']
    : ios ? ['اضغط زر المشاركة في المتصفح: مربع منه سهم لفوق.', 'انزل واختر «إضافة إلى الشاشة الرئيسية» (Add to Home Screen).', 'اضغط «إضافة»، ثم افتحه من الأيقونة.']
    : android ? ['افتح قائمة المتصفح: النقاط الثلاث.', 'اختر «تثبيت التطبيق» أو «إضافة إلى الشاشة الرئيسية».', 'اضغط «تثبيت»، ثم افتحه من الأيقونة.']
    : mac ? ['من قائمة File اختر «Add to Dock».', 'اضغط «Add»، ثم افتحه من الأيقونة.']
    : fox ? ['Firefox قد لا يثبّت المواقع. افتح الرابط في Chrome أو Edge.', 'بعدها اضغط «ثبّت التطبيق».']
    : edge ? ['افتح قائمة Edge: النقاط الثلاث.', 'اختر «Apps»، ثم «Install this site as an app».', 'اضغط «Install».']
    : ['اضغط علامة التثبيت في طرف شريط العنوان.', 'إذا ما ظهرت: النقاط الثلاث، ثم «Cast, save, and share»، ثم «Install page as app».', 'اضغط «Install».'];
  // الآيفون يعطي التطبيق ذاكرة منفصلة عن Safari
  const list = has => `<ol class="steps">${steps().map(t => `<li>${t.replace(/[A-Za-z][A-Za-z, ]*[A-Za-z]/g, '<bdi>$&</bdi>')}</li>`).join('')}</ol>${ios && !inApp ? `<p class="mut">${has ? 'في الآيفون التطبيق يبدأ فارغاً. نزّل نسخة احتياطية من صفحة «أنا» قبل، ثم استرجعها داخل التطبيق.' : 'في الآيفون ثبّته قبل ما تبدأ خطتك، لأن التطبيق له ذاكرة منفصلة عن المتصفح.'}</p>` : ''}`;
  const Install = {
    web, built: '2026-12-28',
    can: () => web && !inside(), card: () => web && !inside() && !get(), inside, list, later: () => set('no'),
    ready: () => !!ask,
    prompt: async other => { const e = ask; try { await e.prompt(); } catch (x) { return other(); } ask = null; const r = await e.userChoice; if (r.outcome !== 'accepted') say('ما تثبّت. تقدر تثبّته أي وقت من صفحة «أنا».'); },
  };

  /* ---------- التحديث: النسخة الجديدة تنزل كاملة في الخلفية، ثم تُفتح حين لا يكون أحد يكتب ---------- */
  if (web && 'serviceWorker' in navigator) {
    const sw = navigator.serviceWorker; let had = !!sw.controller, due = false, reg = null, last = 0;
    const busy = () => { const a = document.activeElement; return !!document.querySelector('#layer > *, .dash.arr, [data-act=mic][aria-pressed=true]') || document.body.classList.contains('lifting') || !!(a && a.matches('input:not([type=checkbox]):not([type=radio]),textarea,select')) || [...document.querySelectorAll('#view form textarea, #view form input')].some(x => x.type !== 'hidden' && x.type !== 'radio' && x.type !== 'checkbox' && x.value !== x.defaultValue); };
    const swap = () => { if (due && !busy()) { due = false; try { sessionStorage.setItem('pos.new', '1'); } catch (e) { /* بلا رسالة */ } location.reload(); } };
    sw.addEventListener('controllerchange', () => { if (!had) { had = true; return; } due = true; swap(); });
    setInterval(swap, 3000);
    const check = () => { if (reg && navigator.onLine && Date.now() - last > 60000) { last = Date.now(); reg.update().catch(() => {}); } };
    sw.register('sw.js', { updateViaCache: 'none' }).then(r => { reg = r; check(); }).catch(() => {});
    document.addEventListener('visibilitychange', () => { if (!document.hidden) { check(); swap(); } });
    addEventListener('online', check); setInterval(check, 18e5);
    addEventListener('load', () => { try { if (sessionStorage.getItem('pos.new')) { sessionStorage.removeItem('pos.new'); say('وصلك آخر تحديث، وبياناتك مثل ما هي.'); } } catch (e) { /* بلا رسالة */ } });
  }
  root.Install = Install;
})(window);
