// مصدر المجسمات. البناء إلى js/scene3d.js مذكور في «README.md».
// رسّام واحد لكل المجسمات، ينسخ كل لقطة إلى لوحتها، حتى لا نفتح أكثر من سياق WebGL.
import { WebGLRenderer, Scene, PerspectiveCamera, Color, Vector3, Group, Mesh, Points, BufferGeometry, BufferAttribute, PlaneGeometry, SphereGeometry, CylinderGeometry, LatheGeometry, TubeGeometry, CatmullRomCurve3, Vector2, MeshStandardMaterial, MeshPhysicalMaterial, MeshBasicMaterial, PointsMaterial, DirectionalLight, HemisphereLight, PointLight, AdditiveBlending, DoubleSide, CanvasTexture, SRGBColorSpace, ACESFilmicToneMapping, PMREMGenerator, Fog } from 'three';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';

const still = matchMedia('(prefers-reduced-motion: reduce)');
const weak = (navigator.hardwareConcurrency || 4) <= 4 || (navigator.deviceMemory || 8) <= 4;
const phone = matchMedia('(max-width:900px)');
let R = null, env = null, dead = false, on = true, raf = 0, last = 0, items = [], built = {}, val = {}, seen = null, px = 0, py = 0;
const css = n => new Color(getComputedStyle(document.documentElement).getPropertyValue(n).trim() || '#ff7a3c');
const hash = (x, y) => { const s = Math.sin(x * 127.1 + y * 311.7) * 43758.5453; return s - Math.floor(s); };
const noise = (x, y) => { const i = Math.floor(x), j = Math.floor(y), f = x - i, g = y - j, u = f * f * (3 - 2 * f), v = g * g * (3 - 2 * g); return (hash(i, j) * (1 - u) + hash(i + 1, j) * u) * (1 - v) + (hash(i, j + 1) * (1 - u) + hash(i + 1, j + 1) * u) * v; };
const fbm = (x, y) => noise(x, y) * .55 + noise(x * 2.1, y * 2.1) * .28 + noise(x * 4.3, y * 4.3) * .17;

function glowTexture() {
  const c = document.createElement('canvas'); c.width = c.height = 128; const g = c.getContext('2d'), k = g.createRadialGradient(64, 64, 0, 64, 64, 64);
  k.addColorStop(0, 'rgba(255,255,255,1)'); k.addColorStop(.25, 'rgba(255,255,255,.45)'); k.addColorStop(1, 'rgba(255,255,255,0)'); g.fillStyle = k; g.fillRect(0, 0, 128, 128); return new CanvasTexture(c);
}
function init() {
  try {
    R = new WebGLRenderer({ antialias: !weak, alpha: true, powerPreference: 'low-power', preserveDrawingBuffer: true });
  } catch (e) { dead = true; return false; }
  R.outputColorSpace = SRGBColorSpace; R.toneMapping = ACESFilmicToneMapping; R.setPixelRatio(1);
  R.domElement.addEventListener('webglcontextlost', e => { e.preventDefault(); dead = true; stop(); document.documentElement.classList.remove('d3'); });
  const p = new PMREMGenerator(R); env = p.fromScene(new RoomEnvironment(), .04).texture; p.dispose();
  return true;
}
const cam = (fov, x, y, z, ty = 0) => { const c = new PerspectiveCamera(fov, 1, .1, 200); c.position.set(x, y, z); c.lookAt(0, ty, 0); return c; };
const glow = (color, size, op = 1) => { const m = new Points(new BufferGeometry().setAttribute('position', new BufferAttribute(new Float32Array(3), 3)), new PointsMaterial({ color, size, map: built.tex || (built.tex = glowTexture()), transparent: true, opacity: op, blending: AdditiveBlending, depthWrite: false, fog: false })); return m; };

/* جبل يصعد إليه درب يضيء بقدر ما أنجزت */
function mountain(seg, H = 5, rad = 5.2, round = 0) {
  const h = (x, z) => { const d = Math.hypot(x, z) / rad; if (d >= 1.6) return -.2; const ridge = 1 - Math.abs(fbm(x * .55 + 7, z * .55 + 3) * 2 - 1); return Math.max(0, Math.pow(Math.max(0, 1 - d), 1.35)) * H * (.72 + ridge * .4) + fbm(x * 1.3, z * 1.3) * .5 * Math.min(1, d * 2) * (d < 1.2 ? 1 : .4); };
  const g = new PlaneGeometry(rad * 3, rad * 3, seg, seg).rotateX(-Math.PI / 2), p = g.attributes.position;
  for (let i = 0; i < p.count; i++) p.setY(i, h(p.getX(i), p.getZ(i)));
  if (round) { const ix = [], q = g.index; for (let i = 0; i < q.count; i += 3) { const v = [0, 1, 2].map(k => q.getX(i + k)); if (v.every(k => Math.hypot(p.getX(k), p.getZ(k)) < rad * round)) ix.push(...v); } g.setIndex(ix); }
  const flat = g.toNonIndexed(); flat.computeVertexNormals(); g.dispose();
  const pts = []; for (let i = 0; i <= 60; i++) { const t = i / 60, a = 1.25 + Math.sin(t * Math.PI * 3.2) * .55 * (1 - t), r = rad * .92 * (1 - t); const x = Math.cos(a) * r, z = Math.sin(a) * r; pts.push(new Vector3(x, h(x, z) + .1, z)); }
  return { geo: flat, curve: new CatmullRomCurve3(pts), top: pts[60] };
}
function trail(M, accent) {
  const g = new Group(), n = phone.matches ? 90 : 160, dim = new Mesh(new TubeGeometry(M.curve, n, .035, 5), new MeshBasicMaterial({ color: 0xffffff, transparent: true, opacity: .4 })), lit = new Mesh(new TubeGeometry(M.curve, n, .06, 6), new MeshBasicMaterial({ color: accent, toneMapped: false })), dot = glow(accent, 2.2), total = lit.geometry.index.count, step = 36;
  g.add(dim, lit, dot);
  return { g, set(v) { lit.geometry.setDrawRange(0, Math.floor(total / step * v) * step); lit.visible = v > .005; dot.position.copy(M.curve.getPoint(Math.min(1, Math.max(.001, v)))); } };
}
const MAKE = {
  hero() {
    const s = new Scene(), a = css('--accent'), bg = css('--bg'), c = cam(34, 0, 3.2, 15.5, 2.1), seg = phone.matches || weak ? 56 : 104, M = mountain(seg, 5.6, 5.6);
    s.fog = new Fog(bg, 13, 34);
    const rock = new MeshStandardMaterial({ color: new Color(0x2c2624), roughness: .92, metalness: .05, flatShading: true });
    const m = new Mesh(M.geo, rock); s.add(m);
    for (const [z, y, k, w] of [[-9, -.3, 3.1, 60], [-17, .2, 5.2, 84]]) { const g = new PlaneGeometry(w, 10, 90, 1), p = g.attributes.position; for (let i = 0; i < p.count; i++) if (p.getY(i) > 0) p.setY(i, y + fbm(p.getX(i) * .16 + z, z) * k); else p.setY(i, -4); g.computeVertexNormals(); const r = new Mesh(g, new MeshBasicMaterial({ color: bg.clone().lerp(a, z < -12 ? .16 : .08) })); r.position.z = z; s.add(r); }
    const sun = new Mesh(new SphereGeometry(1.5, 32, 24), new MeshBasicMaterial({ color: a.clone().lerp(new Color(0xffffff), .35), fog: false, toneMapped: false })), halo = glow(a, 17, .75); s.add(sun, halo);
    const n = phone.matches ? 160 : 340, sp = new Float32Array(n * 3); for (let i = 0; i < n; i++) { sp[i * 3] = (hash(i, 1) - .5) * 70; sp[i * 3 + 1] = hash(i, 2) * 20 + 1; sp[i * 3 + 2] = -22 - hash(i, 3) * 8; }
    const stars = new Points(new BufferGeometry().setAttribute('position', new BufferAttribute(sp, 3)), new PointsMaterial({ size: .16, color: 0xffffff, transparent: true, opacity: .8, fog: false })); s.add(stars);
    const key = new DirectionalLight(a.clone().lerp(new Color(0xffffff), .3), 4.2); s.add(key, new HemisphereLight(0xb9c6e6, a, 1.5));
    const rim = new DirectionalLight(0xffd9c4, 2.6); rim.position.set(6, 5, 6); s.add(rim);
    const T = trail(M, a); s.add(T.g);
    return { s, c, tick(t, v, v2) { T.set(v); const k = v2 * Math.PI, x = Math.cos(k) * 9.5, y = Math.sin(k) * 5.4 + .4; sun.position.set(x, y, -12); halo.position.copy(sun.position); key.position.set(x, y + 2.2, -4 + Math.sin(k) * 9); stars.material.opacity = .25 + .6 * (1 - Math.sin(k)); c.position.x = Math.sin(t * .12) * .9 + px * 1.4; c.position.y = 3.2 - py * .6; c.lookAt(0, 2.1, 0); } };
  },
  peak() {
    const s = new Scene(), a = css('--accent'), c = cam(32, 0, 5.6, 15.5, 2.5), M = mountain(phone.matches ? 50 : 72, 5.2, 4.4, 1.12), g = new Group();
    const m = new Mesh(M.geo, new MeshStandardMaterial({ color: 0x4a403c, roughness: .9, flatShading: true })); g.add(m);
    const T = trail(M, a); g.add(T.g);
    const pole = new Mesh(new CylinderGeometry(.03, .03, 1, 6), new MeshStandardMaterial({ color: 0xdddddd })), flag = new Mesh(new PlaneGeometry(.75, .42, 8, 1), new MeshBasicMaterial({ color: a, side: DoubleSide, toneMapped: false })); pole.position.copy(M.top).add(new Vector3(0, .5, 0)); flag.position.copy(M.top).add(new Vector3(.39, .8, 0)); g.add(pole, flag);
    s.add(g); const k = new DirectionalLight(a.clone().lerp(new Color(0xffffff), .45), 3.4); k.position.set(-6, 6, 4); s.add(k, new HemisphereLight(0xa9b8dd, 0x120a06, 1));
    const fp = flag.geometry.attributes.position, fx = Float32Array.from(fp.array);
    return { s, c, tick(t, v) { T.set(v); g.rotation.y = Math.sin(t * .2) * .22 + px * .25; for (let i = 0; i < fp.count; i++) fp.setZ(i, Math.sin(t * 4 + fx[i * 3] * 6) * .08 * (fx[i * 3] + .4)); fp.needsUpdate = true; } };
  },
  glass() {
    const s = new Scene(), c = cam(27, 0, 2.1, 8.1, 0), col = new Color(0x3aa8ff); s.environment = env; s.environmentIntensity = .9;
    const rad = y => .82 + (y + 1.35) * .115, P = [[0, -1.5], [.74, -1.5], [.82, -1.42], [rad(1.55) + .04, 1.55], [rad(1.55) - .02, 1.57], [rad(1.5) - .05, 1.5], [.75, -1.3], [0, -1.3]].map(p => new Vector2(...p));
    const glass = new Mesh(new LatheGeometry(P, 56), new MeshPhysicalMaterial({ color: 0xffffff, transparent: true, opacity: .09, roughness: .03, metalness: 0, clearcoat: 1, side: DoubleSide, depthWrite: false, envMapIntensity: 1.3 })); glass.renderOrder = 3;
    const body = new Mesh(new CylinderGeometry(1, 1, 1, 48, 1, true), new MeshPhysicalMaterial({ color: col, transparent: true, opacity: .74, roughness: .06, clearcoat: 1, side: DoubleSide, emissive: col, emissiveIntensity: .16 })), top = new Mesh(new SphereGeometry(1, 48, 10, 0, Math.PI * 2, 0, .001), body.material.clone()); body.renderOrder = 1;
    const rings = 7, segs = 40, vp = [0, 0, 0], ix = []; for (let r = 1; r <= rings; r++) for (let q = 0; q < segs; q++) vp.push(Math.cos(q / segs * 6.2832) * r / rings, 0, Math.sin(q / segs * 6.2832) * r / rings);
    for (let q = 0; q < segs; q++) ix.push(0, 1 + (q + 1) % segs, 1 + q); for (let r = 0; r < rings - 1; r++) for (let q = 0; q < segs; q++) { const A = 1 + r * segs + q, B = 1 + r * segs + (q + 1) % segs; ix.push(A, B, A + segs, B, B + segs, A + segs); }
    top.geometry.dispose(); top.geometry = new BufferGeometry().setAttribute('position', new BufferAttribute(new Float32Array(vp), 3)); top.geometry.setIndex(ix); top.material.opacity = .9; top.material.color = col.clone().lerp(new Color(0xffffff), .25); top.renderOrder = 2;
    const bub = new Points(new BufferGeometry().setAttribute('position', new BufferAttribute(new Float32Array(14 * 3), 3)), new PointsMaterial({ color: 0xffffff, size: .075, transparent: true, opacity: .75, depthWrite: false, map: built.tex || (built.tex = glowTexture()) })); bub.renderOrder = 2;
    const g = new Group(); g.add(body, top, bub, glass); s.add(g); const l = new DirectionalLight(0xffffff, 2.4); l.position.set(-3, 5, 4); s.add(l); const w = new PointLight(css('--accent'), 14); w.position.set(3, 1.5, -2); s.add(w);
    let prev = 0, slosh = 0; const y0 = -1.29;
    return { s, c, tick(t, v) {
      slosh = Math.min(.16, slosh * .96 + Math.abs(v - prev) * 2.2); prev = v; const H = Math.max(.001, v * 2.6), y1 = y0 + H, rb = .745, rt = rad(y1) - .075, show = v > .004; body.visible = top.visible = bub.visible = show;
      const p = body.geometry.attributes.position; for (let i = 0; i < p.count; i++) { const up = i <= 48, q = i % 49 / 48 * Math.PI * 2, r = up ? rt : rb; p.setXYZ(i, Math.sin(q) * r, up ? y1 : y0, Math.cos(q) * r); } p.needsUpdate = true; body.geometry.computeVertexNormals();
      const q = top.geometry.attributes.position; for (let i = 0; i < q.count; i++) { const x = vp[i * 3], z = vp[i * 3 + 2], e = 1 - Math.hypot(x, z) ** 6; q.setXYZ(i, x * rt, y1 + (Math.sin(t * 2.1 + x * 3) + Math.cos(t * 1.7 + z * 4)) * (.012 + slosh * .5) * e, z * rt); } q.needsUpdate = true; top.geometry.computeVertexNormals();
      const b = bub.geometry.attributes.position; for (let i = 0; i < 14; i++) { const k = (t * (.1 + hash(i, 4) * .12) + hash(i, 5)) % 1, r = hash(i, 6) * rb * .8, an = hash(i, 7) * 6.28; b.setXYZ(i, Math.cos(an) * r + Math.sin(t + i) * .02, y0 + k * H, Math.sin(an) * r); } b.needsUpdate = true;
      g.rotation.y = px * .5; g.rotation.z = Math.sin(t * .7) * .02 + slosh * Math.sin(t * 7) * .12; } };
  },
  moon() {
    const s = new Scene(), c = cam(28, 0, 0, 6.4), n = 512, cv = document.createElement('canvas'); cv.width = n; cv.height = n / 2; const g = cv.getContext('2d'), im = g.createImageData(n, n / 2), cr = Array.from({ length: 34 }, (_, i) => { const u = hash(i, 11) * 6.2832, w = Math.acos(2 * hash(i, 12) - 1); return [Math.sin(w) * Math.cos(u), Math.cos(w), Math.sin(w) * Math.sin(u), .06 + hash(i, 13) ** 3 * .34]; });
    for (let y = 0; y < n / 2; y++) for (let x = 0; x < n; x++) { const u = x / n * 6.2832, w = y / (n / 2) * Math.PI, X = Math.sin(w) * Math.cos(u), Y = Math.cos(w), Z = Math.sin(w) * Math.sin(u); let v = .62 + (fbm(X * 2.4 + 9 + Z, Y * 2.4 + 9 - Z) - .5) * .55; for (const k of cr) { const d = Math.acos(Math.min(1, X * k[0] + Y * k[1] + Z * k[2])) / k[3]; if (d < 1.15) v += d < .82 ? -.13 * (1 - d * .5) : .11 * (1 - Math.abs(d - .95) / .2); } const i = (y * n + x) * 4, q = Math.max(0, Math.min(1, v)) * 255; im.data[i] = q; im.data[i + 1] = q * .975; im.data[i + 2] = q * .93; im.data[i + 3] = 255; }
    g.putImageData(im, 0, 0); const tx = new CanvasTexture(cv); tx.colorSpace = SRGBColorSpace; const bump = new CanvasTexture(cv);
    const m = new Mesh(new SphereGeometry(1.15, 64, 48), new MeshStandardMaterial({ map: tx, bumpMap: bump, bumpScale: 2.2, roughness: 1 })), l = new DirectionalLight(0xfff3df, 4.4), h = glow(css('--moon'), 5.4, .5); h.position.z = -1.6; s.add(h, m, l, new HemisphereLight(0x8f86ff, 0x110c22, .9));
    return { s, c, tick(t, v) { const a = Math.PI * (1 - Math.min(1, v)); l.position.set(Math.sin(a) * 5, .5, Math.cos(a) * 5); h.material.opacity = .12 + .5 * v; m.rotation.y = t * .05 + px * .4; } };
  }
};
function draw(o, t) {
  const v = o.el, r = v.getBoundingClientRect(); if (!r.width) return; const dpr = Math.min(devicePixelRatio || 1, phone.matches || weak ? 1.25 : 1.75), w = Math.round(r.width * dpr), h = Math.round(r.height * dpr);
  if (v.width !== w || v.height !== h) { v.width = w; v.height = h; }
  const S = built[o.k] || (built[o.k] = MAKE[o.k]()), q = val[o.key]; S.c.aspect = w / h; S.c.updateProjectionMatrix(); S.tick(t, q[0], q[1]);
  if (R.domElement.width < w || R.domElement.height < h) R.setSize(Math.max(w, R.domElement.width), Math.max(h, R.domElement.height), false);
  R.setViewport(0, 0, w, h); R.setScissor(0, 0, w, h); R.setScissorTest(true); R.setClearColor(0, 0); R.clear(); R.render(S.s, S.c);
  const g = v.getContext('2d'); g.clearRect(0, 0, w, h); g.drawImage(R.domElement, 0, R.domElement.height - h, w, h, 0, 0, w, h);
}
function loop(ms) {
  raf = 0; if (dead || !on || document.hidden) return;
  if (ms - last >= (weak || phone.matches ? 40 : 30)) { const d = Math.min(.1, (ms - last) / 1000); last = ms; for (const o of items) if (o.vis) { const q = val[o.key]; for (const i of [0, 1]) q[i] += (o.to[i] - q[i]) * Math.min(1, d * 3.2); draw(o, ms / 1000); } }
  if (items.some(o => o.vis)) raf = requestAnimationFrame(loop);
}
const kick = () => { if (!raf && !still.matches) raf = requestAnimationFrame(loop); };
function stop() { cancelAnimationFrame(raf); raf = 0; if (seen) seen.disconnect(); items = []; }
function mount(root) {
  stop(); const els = [...root.querySelectorAll('canvas[data-d3]')]; if (!on || dead || !els.length || (!R && !init())) { document.documentElement.classList.toggle('d3', false); return false; }
  document.documentElement.classList.add('d3');
  items = els.map(el => { const o = { el, k: el.dataset.d3, key: el.dataset.key || el.dataset.d3, to: [+el.dataset.v || 0, +el.dataset.v2 || 0], vis: false }; if (!val[o.key]) val[o.key] = still.matches ? [...o.to] : [0, o.to[1]]; if (still.matches) val[o.key] = [...o.to]; return o; });
  try { for (const o of items) draw(o, still.matches ? 0 : performance.now() / 1000); } catch (e) { console.warn('3D', e); dead = true; stop(); document.documentElement.classList.remove('d3'); return false; }
  seen = new IntersectionObserver(es => { for (const e of es) { const o = items.find(x => x.el === e.target); if (o) o.vis = e.isIntersecting; } kick(); }, { rootMargin: '80px' }); items.forEach(o => seen.observe(o.el)); return true;
}
document.addEventListener('visibilitychange', () => { if (!document.hidden) kick(); });
if (matchMedia('(hover:hover)').matches) addEventListener('pointermove', e => { px += ((e.clientX / innerWidth - .5) - px) * .08; py += ((e.clientY / innerHeight - .5) - py) * .08; }, { passive: true });
window.Scene3D = { mount, set(v) { on = v; if (!v) stop(); }, repaint() { for (const k of Object.keys(built)) if (k !== 'tex') delete built[k]; }, get ok() { return !dead; } };
