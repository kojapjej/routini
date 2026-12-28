/* ترتيب خانات الرئيسية: سحب بالفأرة أو الإصبع، أو بالأسهم. للشاشة الواسعة أعمدة، وللجوال قائمة واحدة، ولكل منهما ترتيبه. */
(function (root) {
  'use strict';
  const NAMES = { hero: 'الترحيب والساعة', plan: 'خطة اليوم', study: 'المذاكرة', map: 'تركيزي', habits: 'العادات', ch: 'التحديات', quit: 'أيام بلا', line: 'سطر عن اليوم', tell: 'قل لي يومك', water: 'الماء', done: 'يومك حتى الآن', mood: 'طقس مزاجك', year: 'سنتي', top: 'أهم 3 اليوم', sleep: 'النوم', move: 'الحركة', read: 'القراءة', todos: 'المهام', notes: 'الملاحظات' };
  const COLS = [['hero', 'plan', 'study', 'map', 'habits', 'ch', 'quit', 'line'], ['tell', 'water', 'done', 'mood', 'year'], ['top', 'sleep', 'move', 'read', 'todos', 'notes']];
  const ONE = [['hero', 'top', 'tell', 'plan', 'study', 'map', 'habits', 'ch', 'quit', 'line', 'water', 'done', 'mood', 'year', 'sleep', 'move', 'read', 'todos', 'notes']];

  // يكمّل ترتيباً محفوظاً: يشيل المكرر والمجهول، ويضع الخانة الجديدة بعد جارتها الأصلية
  function full(saved, base) {
    const seen = new Set(), out = base.map((_, i) => (Array.isArray(saved) && Array.isArray(saved[i]) ? saved[i] : []).filter(k => NAMES[k] && !seen.has(k) && seen.add(k)));
    base.forEach((col, c) => col.forEach((k, i) => {
      if (seen.has(k)) return; seen.add(k);
      const prev = col.slice(0, i).reverse().map(p => out.findIndex(o => o.includes(p)) + ':' + p).find(x => !x.startsWith('-1'));
      if (!prev) return out[c].unshift(k);
      const [o, p] = [+prev.split(':')[0], prev.split(':')[1]]; out[o].splice(out[o].indexOf(p) + 1, 0, k);
    }));
    return out;
  }
  // الظاهر رُتّب، والمخفي يبقى بعد الخانة التي كان بعدها
  function merge(old, now) {
    const vis = new Set(now.flat()), out = now.map(c => c.slice());
    old.forEach((col, c) => col.forEach((k, i) => {
      if (vis.has(k)) return; vis.add(k); const p = col[i - 1], o = p ? out.findIndex(x => x.includes(p)) : -1;
      if (o < 0) out[c].unshift(k); else out[o].splice(out[o].indexOf(p) + 1, 0, k);
    }));
    return out;
  }
  // خطوة بالأسهم: داخل العمود، ثم إلى العمود المجاور
  function step(cols, k, d) {
    const out = cols.map(c => c.slice()), c = out.findIndex(x => x.includes(k)); if (c < 0) return out; const i = out[c].indexOf(k), j = i + d;
    if (j >= 0 && j < out[c].length) { out[c].splice(i, 1); out[c].splice(j, 0, k); }
    else if (out[c + d]) { out[c].splice(i, 1); if (d > 0) out[c + d].unshift(k); else out[c + d].push(k); }
    return out;
  }
  const API = { NAMES, COLS, ONE, full, merge, step };
  if (typeof module !== 'undefined' && module.exports) { module.exports = API; return; }

  const mq = matchMedia('(max-width:640px)'), key = () => mq.matches ? 'one' : 'cols', base = () => mq.matches ? ONE : COLS;
  API.phone = () => mq.matches;
  API.onSize = f => mq.addEventListener('change', f);
  API.layout = S => full((S.dash || {})[key()], base());
  API.changed = S => !!(S.dash || {})[key()];
  API.save = (S, now) => { S.dash = { ...(S.dash || {}), [key()]: merge(API.layout(S), now) }; };
  API.reset = S => { const d = { ...(S.dash || {}) }; delete d[key()]; S.dash = Object.keys(d).length ? d : null; };
  const read = () => [...document.querySelectorAll('.dash.arr .dcol')].map(c => [...c.querySelectorAll('.tile')].map(t => t.dataset.id));

  // done(now) يُستدعى بعد الإفلات بالترتيب الجديد
  API.drag = done => document.addEventListener('pointerdown', ev => {
    const el = ev.target.closest && ev.target.closest('.dash.arr .tile'); if (!el || ev.button || ev.target.closest('.tile button')) return;
    if (ev.pointerType !== 'mouse' && !ev.target.closest('.hold')) return; // بالإصبع من العلامة، وباقي الخانة للتمرير
    ev.preventDefault(); const r0 = el.getBoundingClientRect(), gx = ev.clientX - r0.left, gy = ev.clientY - r0.top, was = JSON.stringify(read()); let x = ev.clientX, y = ev.clientY, raf = 0;
    el.classList.add('lift'); document.body.classList.add('lifting');
    const place = () => {
      el.style.transform = ''; const under = document.elementFromPoint(x, y), col = under && under.closest('.dash.arr .dcol') || nearest(); let t = under && under.closest('.tile');
      if (t && t !== el) { const r = t.getBoundingClientRect(), after = y > r.top + r.height / 2, ref = after ? t.nextElementSibling : t; if (ref !== el && !(after && t.nextElementSibling === el) && !(!after && t.previousElementSibling === el)) t.parentNode.insertBefore(el, ref); }
      else if (!t && col) { const next = [...col.querySelectorAll('.tile')].find(q => q !== el && y < q.getBoundingClientRect().top + q.offsetHeight / 2) || null; if (el.parentNode !== col || el.nextElementSibling !== next) col.insertBefore(el, next); }
      const r = el.getBoundingClientRect(); el.style.transform = `translate(${x - r.left - Math.min(gx, r.width - 20)}px,${y - r.top - gy}px) scale(1.03)`;
    };
    const nearest = () => [...document.querySelectorAll('.dash.arr .dcol')].map(c => { const r = c.getBoundingClientRect(); return [Math.max(r.left - x, x - r.right, 0) + Math.max(r.top - y, y - r.bottom, 0), c]; }).sort((a, b) => a[0] - b[0])[0]?.[1];
    // عند طرف الشاشة تتحرك الصفحة وحدها
    const roll = () => { const low = innerHeight - (mq.matches ? 150 : 60), v = y < 70 ? -9 : y > low ? 9 : 0; if (v) { scrollBy(0, v); place(); } raf = requestAnimationFrame(roll); };
    const mv = e => { if (e.pointerId !== ev.pointerId) return; x = e.clientX; y = e.clientY; place(); };
    const up = e => {
      if (e.pointerId !== ev.pointerId) return; cancelAnimationFrame(raf); removeEventListener('pointermove', mv); removeEventListener('pointerup', up); removeEventListener('pointercancel', up);
      el.classList.remove('lift'); el.style.transform = ''; document.body.classList.remove('lifting'); const now = read(); if (JSON.stringify(now) !== was) done(now);
    };
    addEventListener('pointermove', mv); addEventListener('pointerup', up); addEventListener('pointercancel', up); raf = requestAnimationFrame(roll);
  });
  root.Arrange = API;
})(typeof window !== 'undefined' ? window : globalThis);
