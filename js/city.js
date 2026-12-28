/* أسبوعك مجسّماً: كل يوم صف، وكل لون عمود، والارتفاع ساعات. رسم SVG بإسقاط بسيط، بلا مكتبات. */
(() => {
  const W = 1000, H = 555, KX = 98, KY = 46, KH = 27, HALF = .34;
  // data: مصفوفة 7 أيام، كل يوم { فئة: دقائق }
  function draw({ data, cats, names, today, yaw, picked, esc }) {
    const n = cats.length, cos = Math.cos(yaw), sin = Math.sin(yaw), max = Math.max(1, ...data.flatMap(d => Object.values(d))) / 60;
    const kh = Math.min(KH, 215 / max);
    const flat = (x, y) => [x * cos - y * sin, x * sin + y * cos];
    const pt = (x, y, h = 0) => { const [a, b] = flat(x, y); return `${(W / 2 + a * KX).toFixed(1)},${(312 + b * KY - h * kh).toFixed(1)}`; };
    const poly = (pts, cls, st = '') => `<polygon class="${cls}" points="${pts.join(' ')}"${st ? ` style="${st}"` : ''}/>`;
    const X = d => 3 - d, Y = c => (c - (n - 1) / 2) * .95, y0 = Y(0) - .55, y1 = Y(n - 1) + .55;
    let g = '';
    for (let d = 0; d < 7; d++) g += poly([pt(X(d) - .46, y0), pt(X(d) + .46, y0), pt(X(d) + .46, y1), pt(X(d) - .46, y1)], d === today ? 'lot now' : 'lot');
    const towers = [];
    data.forEach((day, d) => cats.forEach((c, k) => { const m = day[c.id]; if (m) towers.push({ d, k, c, h: Math.max(.22, m / 60), z: flat(X(d), Y(k))[1] }); }));
    towers.sort((a, b) => a.z - b.z);
    for (const t of towers) {
      const x = X(t.d), y = Y(t.k), q = HALF, C = [[x - q, y - q], [x + q, y - q], [x + q, y + q], [x - q, y + q]], id = `${t.d}:${t.c.id}`;
      let faces = '';
      C.forEach((p, i) => { const o = C[(i + 1) % 4], mx = (p[0] + o[0]) / 2 - x, my = (p[1] + o[1]) / 2 - y, [side, front] = flat(mx, my); if (front > .001) faces += poly([pt(...p), pt(...o), pt(...o, t.h), pt(...p, t.h)], side > .02 ? 'f2' : 'f1'); });
      g += `<g class="tower${picked === id ? ' on' : ''}" style="--c:${t.c.color}" data-act="tower" data-id="${esc(id)}">${faces}${poly(C.map(p => pt(...p, t.h)), 'top')}</g>`;
    }
    for (let d = 0; d < 7; d++) { const [x, y] = pt(X(d), y1 + .42).split(','); g += `<text class="${d === today ? 'now' : ''}" x="${x}" y="${+y + 12}">${names[d]}</text>`; }
    return `<svg viewBox="0 0 ${W} ${H}" role="img" aria-label="ساعات أسبوعك أعمدة ملوّنة لكل يوم. الأرقام نفسها في القائمة تحتها.">${g}</svg>`;
  }
  window.City = { draw };
})();
