/* الكتاب: فهرس مكتوب أو مقروء من PDF على الجهاز نفسه. لا يُرفع الملف ولا يُحفظ، نحفظ الفصول وأرقام صفحاتها فقط. */
(function (root) {
  'use strict';
  const digits = s => s.normalize('NFKC').replace(/[٠-٩]/g, d => '٠١٢٣٤٥٦٧٨٩'.indexOf(d)).replace(/[۰-۹]/g, d => '۰۱۲۳۴۵۶۷۸۹'.indexOf(d)).replace(/[\u200e\u200f\u061c\u202a-\u202e\u2066-\u2069]/g, '');
  const LINE = /^(.*?)[\s:،,.\-–—_…·]*(?:(?:من\s*)?ص(?:فحة)?\.?\s*)?(\d{1,4})(?:\s*(?:-|–|—|إلى|الى|حتى)\s*(?:ص(?:فحة)?\.?\s*)?(\d{1,4}))?\s*$/;
  // «اسم الفصل 5» أو «اسم الفصل 5-30». نهاية الفصل بلا رقم هي ما قبل الفصل التالي.
  function parse(text, last) {
    const L = +last > 0 ? Math.min(3000, Math.round(+last)) : 0, parts = [], skipped = [];
    for (const raw of digits(String(text || '')).split(/\n+/)) {
      const l = raw.trim(); if (!l) continue; const m = LINE.exec(l), a = m && +m[2], b = m && m[3] ? +m[3] : 0;
      if (!m || !a || a > 3000 || b > 3000 || (b && b < a)) { skipped.push(l); continue; }
      parts.push({ t: (m[1].trim() || `الجزء ${parts.length + 1}`).slice(0, 80), a, b });
    }
    parts.sort((x, y) => x.a - y.a); let open = false;
    parts.forEach((p, i) => { if (p.b) return; const n = parts[i + 1]; if (n) p.b = Math.max(p.a, n.a - 1); else if (L >= p.a) p.b = L; else { p.b = p.a; open = true; } });
    if (!parts.length && L) parts.push({ t: 'الكتاب', a: 1, b: L });
    return { parts, pages: pages(parts).length, skipped, open };
  }
  const pages = parts => { const s = new Set(); for (const p of parts) for (let i = p.a; i <= p.b && s.size < 3000; i++) s.add(i); return [...s].sort((a, b) => a - b); };
  const ranges = list => { const r = []; for (const p of list) { const z = r[r.length - 1]; if (z && z[1] === p - 1) z[1] = p; else r.push([p, p]); } return r; };
  const label = seg => 'ص ' + seg.map(([a, b]) => a === b ? a : `${a} إلى ${b}`).join('، و');
  const names = (parts, seg) => parts.filter(p => seg.some(([a, b]) => a <= p.b && b >= p.a)).map(p => p.t);

  /* ---------- قراءة الفهرس من PDF ---------- */
  const UNIT = /^(?:ال)?(?:وحد[ةه]|فصل|باب|درس|chapter|unit|lesson)/i;
  function toc(sheets) {
    const got = []; let started = false;
    for (const lines of sheets) {
      const c = [];
      for (const raw of lines) {
        const l = digits(raw).replace(/\s+/g, ' ').trim(); let m = /^(.*?[^\d\s.…·_\-].*?)[\s.…·_\-]+(\d{1,4})$/.exec(l), t, n;
        if (m) { t = m[1]; n = +m[2]; } else if ((m = /^(\d{1,4})[\s.…·_\-]+(.*\D.*)$/.exec(l))) { t = m[2]; n = +m[1]; } else continue;
        t = t.replace(/[\s.…·_\-]+$/, '').replace(/^[\s.…·_\-]+/, ''); if ((t.match(/\p{L}/gu) || []).length < 3 || !n) continue; c.push({ t, a: n });
      }
      const up = c.filter((x, i) => !i || x.a >= c[i - 1].a).length;
      if (c.length >= 4 && up >= c.length * .8 && (!got.length || c[0].a >= got[got.length - 1].a)) { got.push(...c); started = true; } else if (started) break;
    }
    const big = got.filter(x => /^(?:ال)?(?:وحد[ةه]|فصل|باب|chapter|unit)/i.test(x.t)), u = big.length >= 3 ? big : got.filter(x => UNIT.test(x.t)).length >= 3 ? got.filter(x => UNIT.test(x.t)) : got;
    return u.filter((x, i) => !i || x.a >= u[i - 1].a).slice(0, 80);
  }
  // بعض الملفات تخزّن كل حرف وحده، فالمسافة بين الحروف هي التي تفصل الكلمات
  function line(items) {
    const rtl = items.some(x => /[\u0600-\u06ff\ufb50-\ufefc]/.test(x.str)), L = items.map(x => ({ s: x.str, x: x.transform[4], w: x.width || 0, h: Math.hypot(x.transform[0], x.transform[1]) || 10 })).sort((a, b) => (a.x - b.x) * (rtl ? -1 : 1));
    if (rtl) for (let i = 0; i < L.length; i++) { let j = i; while (j + 1 < L.length && /^\d+$/.test(L[j].s) && /^\d+$/.test(L[j + 1].s) && L[j].x - (L[j + 1].x + L[j + 1].w) < L[j].h * .15) j++; if (j > i) { const d = L.slice(i, j + 1).reverse(); L.splice(i, d.length, { s: d.map(q => q.s).join(''), x: d[0].x, w: L[i].x + L[i].w - d[0].x, h: L[i].h }); } }
    return L.reduce((o, q, i) => { const p = L[i - 1], gap = p ? rtl ? p.x - (q.x + q.w) : q.x - (p.x + p.w) : 0; return o + (p && gap > q.h * .15 ? ' ' : '') + q.s; }, '').replace(/\s+/g, ' ');
  }
  let lib;
  const load = () => lib || (lib = new Promise((ok, no) => { const s = document.createElement('script'); s.src = root.PDF_SRC || 'js/pdf.js'; s.onload = () => ok(root.PdfLib); s.onerror = () => { lib = null; no(new Error('lib')); }; document.head.append(s); }));
  async function fromPdf(file) {
    const pdf = await load(), task = pdf.getDocument({ data: new Uint8Array(await file.arrayBuffer()), disableFontFace: true, useWasm: false, verbosity: 0 });
    try {
      const doc = await task.promise, last = doc.numPages, page = async o => { try { const d = typeof o.dest === 'string' ? await doc.getDestination(o.dest) : o.dest; if (!d) return 0; return typeof d[0] === 'number' ? d[0] + 1 : await doc.getPageIndex(d[0]) + 1; } catch { return 0; } };
      const flat = async list => { const r = []; for (const o of (list || []).slice(0, 120)) { const a = await page(o), t = (o.title || '').replace(/\s+/g, ' ').trim(); if (a && t) r.push({ t, a }); } return r; };
      const top = await doc.getOutline() || []; let list = await flat(top);
      if (list.length < 3) { const sub = await flat(top.flatMap(o => o.items || [])); if (sub.length > list.length) list = sub; }
      let how = 'outline', words = 0;
      if (list.length < 3) {
        const sheets = [];
        for (let i = 1; i <= Math.min(25, last); i++) {
          const p = await doc.getPage(i), items = (await p.getTextContent()).items.filter(x => x.str), rows = []; words += items.filter(x => x.str.trim()).length;
          for (const x of items) { const y = x.transform[5], r = rows.find(q => Math.abs(q.y - y) < 4); if (r) r.i.push(x); else rows.push({ y, i: [x] }); }
          sheets.push(rows.sort((a, b) => b.y - a.y).map(r => line(r.i))); p.cleanup();
        }
        list = toc(sheets); how = list.length ? 'toc' : words ? 'none' : 'scan';
      }
      return { how, last, text: list.map(x => `${x.t} ${x.a}`).join('\n') };
    } finally { task.destroy(); }
  }
  root.Book = { parse, pages, ranges, label, names, toc, line, fromPdf };
})(typeof window !== 'undefined' ? window : globalThis);
