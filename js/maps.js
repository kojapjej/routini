/* خريطة التركيز: مركز حوله أفكار، وكل فكرة تفتح تفرعاتها. */
(function (root) {
  'use strict';
  const SUG = ['الرياضة', 'الدراسة', 'العمل', 'السفر', 'العائلة', 'القراءة', 'العبادة', 'مشروع خاص'];
  root.Maps = function ({ St, U, esc, ic, count, cv }) {
    const M = () => St.S.map, kids = p => M().nodes.filter(n => (n.parent || null) === p), roots = () => kids(null);
    const find = id => M().nodes.find(n => n.id === id), under = id => kids(id).reduce((a, n) => a + 1 + under(n.id), 0);
    const br = n => count(n, 'فرع واحد', 'فرعان', 'فروع', 'فرعاً'), color = id => St.S.cats[Math.max(0, roots().findIndex(n => n.id === id)) % St.S.cats.length].color;
    const shut = U.shut = new Set();
    function ring() {
      const R = roots(), n = Math.max(5, R.length < 8 && R.length >= 5 ? R.length + 1 : R.length), sz = Math.min(26, 150 / n), P = i => { const t = i / n * 2 * Math.PI - Math.PI / 2; return [50 + 36 * Math.cos(t), 50 + 36 * Math.sin(t), t]; };
      let lines = '', dots = '', b = '';
      for (let i = 0; i < n; i++) {
        const [x, y, t] = P(i), r = R[i], k = r ? under(r.id) : 0; lines += `<path class="${r ? '' : 'off'}" d="M50 50L${x.toFixed(2)} ${y.toFixed(2)}"/>`;
        for (let j = 0, m = Math.min(9, k); j < m; j++) { const a = t + (j - (m - 1) / 2) * .3; dots += `<circle cx="${(x + (sz / 2 + 1.7) * Math.cos(a)).toFixed(2)}" cy="${(y + (sz / 2 + 1.7) * Math.sin(a)).toFixed(2)}" r=".75" style="fill:${color(r.id)}"/>`; }
        b += r ? `<button class="idea" style="--c:${color(r.id)};left:${x}%;top:${y}%;width:${sz}%" data-act="idea" data-id="${r.id}"><u>${i + 1}</u><b>${esc(r.title)}</b><small>${k ? br(k) : 'افتحها وابدأ'}</small></button>` : `<button class="idea none" style="left:${x}%;top:${y}%;width:${sz}%" data-act="ideaNew">${ic('plus')}<small>فكرة ${i + 1}</small></button>`;
      }
      return `<header class="top"><div><p>مركز واحد حوله أفكارك. افتح فكرة لتبني تفرعاتها.</p><h1>خريطة تركيزي</h1></div></header>
      <section class="card mapcard ringcard"><div class="ringmap ${U.grow ? 'grow' : ''}"><svg viewBox="0 0 100 100" aria-hidden="true">${lines}${dots}</svg><button class="core" data-act="nodeEdit" data-id=""><b>${esc(M().title)}</b><small>${count(R.length, 'فكرة واحدة', 'فكرتان', 'أفكار', 'فكرة')}</small></button>${b}</div></section>`;
    }
    function tree(r) {
      const wide = innerWidth >= 1000, W = wide ? 136 : 116, COL = W + (wide ? 82 : 62), GAP = 60, C = wide ? 76 : 58, col = color(r.id);
      const open = id => shut.has(id) ? [] : kids(id), size = n => open(n.id).reduce((s, x) => s + size(x), 0) || 1, pos = [], line = [];
      const put = (n, d, dir, top, px, py) => {
        const s = size(n), y = top + s * GAP / 2, x = dir * (C + 34 + (d - 1) * COL), mx = (px + x) / 2; pos.push({ n, x, y, dir, d }); line.push(`<path style="animation-delay:${d * 90}ms" d="M${px} ${py}C${mx} ${py} ${mx} ${y} ${x} ${y}"/>`);
        let t = top; for (const k of open(n.id)) { put(k, d + 1, dir, t, x + dir * W, y); t += size(k) * GAP; }
      };
      const K = kids(r.id), side = wide ? [K.filter((_, i) => i % 2 === 0), K.filter((_, i) => i % 2)] : [[], K]; let h = 0;
      side.forEach((L, i) => { const H = L.reduce((s, n) => s + size(n) * GAP, 0); h = Math.max(h, H); let t = -H / 2; for (const n of L) { put(n, 1, i ? -1 : 1, t, 0, 0); t += size(n) * GAP; } });
      const far = dir => Math.max(C + 8, ...pos.filter(p => p.dir === dir).map(p => Math.abs(p.x) + W + 50)), lt = far(-1), rt = wide ? Math.max(far(1), lt) : C + 8, l2 = wide ? rt : lt, ht = Math.max(wide ? 210 : 190, h / 2 + 24);
      return `<header class="top"><div><p>اضغط ${'+'} لتضيف تحت أي فرع، واضغط الفرع نفسه لتعدّله أو تضعه في يومك.</p><h1>${esc(r.title)}</h1></div></header>
      <div class="chips ideas"><button data-act="idea" data-id="">${ic('prev')}كل الأفكار</button>${roots().map((x, i) => `<button data-act="idea" data-id="${x.id}" style="--c:${color(x.id)}" aria-pressed="${x.id === r.id}"><i></i>${i + 1}. ${esc(x.title)}</button>`).join('')}</div>
      <section class="card mapcard" style="--c:${col}"><div class="mapwrap"><div class="mapbox ${U.grow ? 'grow' : ''}" style="width:${l2 + rt}px;height:${ht * 2}px"><svg viewBox="${-l2} ${-ht} ${l2 + rt} ${ht * 2}" aria-hidden="true">${line.join('')}</svg>
      <button class="core" style="left:${l2}px;top:${ht}px;width:${C * 2}px" data-act="nodeEdit" data-id="${r.id}"><b>${esc(r.title)}</b></button><button class="add big" style="left:${l2}px;top:${ht + C}px" data-act="nodeAdd" data-id="${r.id}" aria-label="أضف فرعاً رئيسياً">${ic('plus')}</button>
      ${pos.map(({ n, x, y, dir, d }) => { const c = kids(n.id).length, o = shut.has(n.id) && c; return `<button class="node d${Math.min(d, 2)} ${n.done ? 'cut' : ''}" style="left:${l2 + (dir > 0 ? x : x - W)}px;top:${ht + y}px;width:${W}px;animation-delay:${d * 90}ms" data-act="nodeEdit" data-id="${n.id}" title="${esc(n.title)}">${esc(n.title)}</button><button class="add" style="left:${l2 + x + dir * (W + 18)}px;top:${ht + y}px;animation-delay:${d * 90 + 60}ms" data-act="${o ? 'nodeFold' : 'nodeAdd'}" data-id="${n.id}" aria-label="${o ? `افتح ${br(c)} تحت` : 'أضف تحت'} ${esc(n.title)}">${o ? c : ic('plus')}</button>`; }).join('')}</div></div>
      <div class="row maptools"><span>${K.length ? br(under(r.id)) : 'لا فروع بعد. ابدأ بأول فرع.'}</span><button class="btn sm main" data-act="nodeAdd" data-id="${r.id}">${ic('plus')}فرع رئيسي</button><button class="btn sm" data-act="nodeGoal" data-id="${r.id}">حوّلها إلى هدف</button><button class="btn sm" data-act="nodeEdit" data-id="${r.id}">عدّل الفكرة</button></div></section>`;
    }
    const view = () => { const r = find(U.idea); if (!r || r.parent) U.idea = null; const h = U.idea ? tree(r) : ring(); U.grow = false; return h; };
    const openIdea = id => { U.idea = id || null; U.grow = true; };
    // من هدف إلى خريطته: نفتح الموجودة بالاسم نفسه، أو ننشئها من خطواته
    function fromGoal(g) { const r = roots().find(n => n.title.trim() === g.title.trim()); if (r) return r.id; const id = St.uid(); St.change(s => { s.map.nodes.push({ id, parent: null, title: g.title }, ...g.steps.map(x => ({ id: St.uid(), parent: id, title: x.title, done: x.done }))); }); return id; }
    const homeCard = () => { const R = roots(); return `<section class="card focusmap"><header>${ic('map')}<h2>${esc(M().title)}</h2><button class="btn sm" data-act="idea" data-id="">الخريطة</button></header>${R.length ? `<div class="chips">${R.map(r => `<button data-act="idea" data-id="${r.id}" style="--c:${color(r.id)}"><i></i>${esc(r.title)}<small>${under(r.id) || '+'}</small></button>`).join('')}</div>` : '<p>اختر أفكار سنتك، وافتح كل فكرة لتفرّعها.</p>'}</section>`; };
    return { view, openIdea, fromGoal, homeCard, find, kids, under, shut, SUG };
  };
})(typeof window !== 'undefined' ? window : globalThis);
