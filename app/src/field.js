// The outfield. Twenty mown stripes are the twenty overs of the chase, the centre line is the rain rule's par,
// and the covers hide everything after the moment rain stops play.
import { clear } from './core.js';
const calm = matchMedia('(prefers-reduced-motion: reduce)');
let grain;
function noise() { if (grain) return grain; grain = new Int8Array(1 << 16); let s = 7; for (let i = 0; i < grain.length; i++) { s = (s * 1103515245 + 12345) & 0x7fffffff; grain[i] = ((s >> 12) % 19) - 9; } return grain; }

export class Field {
  /** opts: mid (0-1 height of the par line), span (runs from centre to edge), pad [left,right], onStop(k) */
  constructor(cv, opts = {}) {
    this.cv = cv; this.o = { mid: .6, span: 38, pad: [0, 0], min: 1, max: 20, ...opts }; this.s = { worms: [], stop: 20, sure: .8, who: 'women', band: true }; this.shown = 20; this.rain = 0;
    this.ro = new ResizeObserver(() => this.size()); this.ro.observe(cv);
    if (opts.onStop) this.drag();
  }
  destroy() { this.ro.disconnect(); cancelAnimationFrame(this.raf); this.dead = true; }
  size() { const r = this.cv.getBoundingClientRect(); if (!r.width || !r.height) return; const d = Math.min(devicePixelRatio || 1, 2); this.w = r.width; this.h = r.height; this.d = d; this.cv.width = Math.round(r.width * d); this.cv.height = Math.round(r.height * d); this.bg = null; this.layer = null; this.draw(); this.o.onSize?.(); }
  x(k) { const [a, b] = this.o.pad; return a + (this.w - a - b) * k / 20; }
  over(x) { const [a, b] = this.o.pad; return (x - a) / (this.w - a - b) * 20; }
  y(l, free) { const m = this.h * this.o.mid, up = m - 24, dn = this.h - m - 24, r = this.o.unit || Math.min(up, dn); if (free) return m - l / this.o.span * r; return m - Math.max(-dn, Math.min(up, l / this.o.span * r)); }
  set(s, jump) {
    const from = this.shown; Object.assign(this.s, s); if ('worms' in s) this.layer = null; const to = this.s.stop;
    cancelAnimationFrame(this.raf); if (jump || calm.matches || Math.abs(from - to) < .01) { this.shown = to; return this.draw(); }
    const t0 = performance.now(), T = Math.min(620, 160 + 60 * Math.abs(from - to)); const f = t => { if (this.dead) return; const q = Math.min(1, (t - t0) / T); this.shown = from + (to - from) * (1 - (1 - q) ** 4); this.draw(); if (q < 1) this.raf = requestAnimationFrame(f); }; this.raf = requestAnimationFrame(f);
  }
  drag() {
    const go = e => { const k = Math.max(this.o.min, Math.min(this.o.max, Math.round(this.over(e.clientX - this.cv.getBoundingClientRect().left)))); if (k !== this.s.stop) this.o.onStop(k); };
    this.cv.style.touchAction = 'pan-y'; this.cv.style.cursor = 'ew-resize';
    this.cv.addEventListener('pointerdown', e => { this.held = true; try { this.cv.setPointerCapture(e.pointerId); } catch { /* pointer already gone */ } go(e); }); this.cv.addEventListener('pointermove', e => this.held && go(e));
    for (const n of ['pointerup', 'pointercancel']) this.cv.addEventListener(n, () => { this.held = false; });
  }
  grass() {
    const c = document.createElement('canvas'), W = c.width = Math.ceil(this.w), H = c.height = Math.ceil(this.h), g = c.getContext('2d'), im = g.createImageData(W, H), p = im.data, N = noise();
    for (let x = 0; x < W; x++) { const st = Math.floor(this.over(x)), odd = ((st % 2) + 2) % 2, b = odd ? [42, 121, 66] : [30, 103, 54], u = (x * 7919) & 0xffff; for (let y = 0; y < H; y++) { const n = N[(u + (y >> 2) * 131 + ((x >> 1) & 1) * 977) & 0xffff] * .75 + N[(x * 31 + y * 57) & 0xffff] * .35, i = (y * W + x) * 4; p[i] = b[0] + n; p[i + 1] = b[1] + n * 1.25; p[i + 2] = b[2] + n * .8; p[i + 3] = 255; } }
    g.putImageData(im, 0, 0); return c;
  }
  line(g, pts, upto, free) { let started = false; const Y = v => this.y(v, free); for (let k = 0; k < pts.length; k++) { if (pts[k] == null) continue; if (k > upto) { const j = k - 1; if (pts[j] != null && j < upto) { const f = upto - j; g.lineTo(this.x(upto), Y(pts[j] + (pts[k] - pts[j]) * f)); } break; } started ? g.lineTo(this.x(k), Y(pts[k])) : g.moveTo(this.x(k), Y(pts[k])); started = true; } }
  draw() {
    if (!this.w) return; const g = this.cv.getContext('2d'), { s, w, h, d } = this, k = this.shown; this.bg ??= this.grass(); g.setTransform(d, 0, 0, d, 0, 0); g.drawImage(this.bg, 0, 0, w, h);
    const m = this.y(0), many = s.worms.length > 6;
    if (s.band) { // the zone that is too close to call
      const e = [[], []]; for (let b = 30; b <= 119; b += 2) { const [c, q] = clear(b, s.sure, s.who); e[0].push([this.x(b / 6), this.y(c)]); e[1].push([this.x(b / 6), this.y(-q)]); }
      const sm = a => a.map((q, i) => { const z = a.slice(Math.max(0, i - 4), i + 5); return [q[0], z.reduce((t, r) => t + r[1], 0) / z.length]; }); const U = sm(e[0]), L = sm(e[1]);
      g.beginPath(); U.forEach((q, i) => i ? g.lineTo(...q) : g.moveTo(...q)); [...L].reverse().forEach(q => g.lineTo(...q)); g.closePath(); g.fillStyle = 'rgba(4,34,16,.34)'; g.fill();
      g.strokeStyle = 'rgba(255,255,255,.85)'; g.lineWidth = 1.5; g.setLineDash([7, 6]); for (const a of [U, L]) { g.beginPath(); a.forEach((q, i) => i ? g.lineTo(...q) : g.moveTo(...q)); g.stroke(); } g.setLineDash([]);
    }
    g.strokeStyle = 'rgba(255,255,255,.6)'; g.lineWidth = 1; g.beginPath(); g.moveTo(this.x(0), m); g.lineTo(this.x(20), m); g.stroke();
    g.lineJoin = g.lineCap = 'round';
    for (const q of s.worms) { g.beginPath(); this.line(g, q.pts, many ? s.stop : k, many); g.strokeStyle = q.color || '#fff'; g.globalAlpha = q.alpha ?? 1; g.lineWidth = q.width || 5; g.stroke(); } g.globalAlpha = 1;
    if (!many) for (const q of s.worms) { let i = Math.min(Math.floor(k + 1e-6), q.pts.length - 1); if (q.pts[i] != null) { const x = this.x(Math.min(k, q.pts.length - 1)), y = this.y(q.pts[i]); this.ball(g, x - (k < 20 ? 15 : 8), y, 11, q.mark || '#fff'); } }
    for (const q of s.dots || []) this.ball(g, this.x(q.k), this.y(q.l), q.r || 9, q.fill || '#fff', q.ring, q.hollow);
    if (k < 19.98) this.covers(g, this.x(k), w, h);
    if (s.sides && this.x(k) > 200) { g.font = "500 16px 'Host Grotesk Variable',system-ui,sans-serif"; g.fillStyle = '#fff'; g.save(); g.beginPath(); g.rect(0, 0, this.x(k), h); g.clip(); const L = this.o.label ?? 18; g.lineWidth = 6; g.strokeStyle = '#1f6a38'; const far = this.o.corners; for (const [t, y] of [['↑ ' + s.sides[0], far ? 30 : m - 44], ['↓ ' + s.sides[1], far ? h - 16 : m + 56]]) { g.strokeText(t, L, y); g.fillText(t, L, y); } g.restore(); }
    this.onEdge?.(k < 19.98 ? this.x(k) : w);
  }
  ball(g, x, y, r, fill, ring, hollow) { g.beginPath(); g.arc(x, y + 2, r + 1, 0, 7); g.fillStyle = 'rgba(0,20,8,.35)'; g.fill(); g.beginPath(); g.arc(x, y, r, 0, 7); g.fillStyle = hollow ? '#1d6636' : fill; g.fill(); if (hollow) { g.strokeStyle = fill; g.lineWidth = 3; g.stroke(); } else { g.save(); g.clip(); g.strokeStyle = 'rgba(20,60,35,.55)'; g.lineWidth = 1.2; g.beginPath(); g.arc(x - r * 1.25, y, r * 1.2, -1, 1); g.moveTo(x + r * .1, y); g.arc(x + r * 1.25, y, r * 1.2, 2.1, 4.2); g.stroke(); g.restore(); } if (ring) { g.beginPath(); g.arc(x, y, r + 5, 0, 7); g.strokeStyle = '#fff'; g.lineWidth = 2.5; g.stroke(); } }
  covers(g, x, w, h) {
    const sh = g.createLinearGradient(x - 26, 0, x, 0); sh.addColorStop(0, 'rgba(0,25,10,0)'); sh.addColorStop(1, 'rgba(0,25,10,.5)'); g.fillStyle = sh; g.fillRect(x - 26, 0, 26, h);
    g.fillStyle = '#e4ebf1'; g.fillRect(x, 0, w - x, h);
    for (let i = 0, fx = x; fx < w; i++, fx += 118 + (i * 37) % 53) { const c = g.createLinearGradient(fx, 0, fx + 60, 0); c.addColorStop(0, 'rgba(70,95,115,.20)'); c.addColorStop(.12, 'rgba(255,255,255,.75)'); c.addColorStop(1, 'rgba(255,255,255,0)'); g.fillStyle = c; g.fillRect(fx, 0, 60, h); }
    const N = noise(); g.strokeStyle = 'rgba(60,90,115,.30)'; g.lineWidth = 1.2; g.beginPath(); for (let i = 0; i < w * h / 5200; i++) { const rx = ((i * 197.31) % w), ry = ((i * 89.17 + N[i & 0xffff] * 23) % h + h) % h; if (rx > x + 14) { g.moveTo(rx, ry); g.lineTo(rx - 3, ry + 11); } } g.stroke();
    g.fillStyle = '#b9c8d4'; g.fillRect(x, 0, 7, h); g.fillStyle = '#0f2a1a'; for (let y = 34; y < h; y += 92) { g.beginPath(); g.arc(x + 3.5, y, 2.4, 0, 7); g.fill(); }
  }
}
/** Text that turns from white to dark where the covers slide under it. The copy is hidden from screen readers. */
export function inked(F, box, els) {
  const pairs = els.map(el => { const c = el.cloneNode(true); c.classList.add('inkcopy'); c.setAttribute('aria-hidden', 'true'); c.inert = true; c.removeAttribute('aria-live'); c.querySelectorAll('[id]').forEach(n => n.removeAttribute('id')); el.after(c); return [el, c]; });
  F.onEdge = x => { F.edge = x; const o = box.getBoundingClientRect().left; for (const [el, c] of pairs) { const r = c.offsetParent ? c.getBoundingClientRect() : null; if (r) c.style.clipPath = `inset(-20px -400px -20px ${x + o - r.left}px)`; } };
  return { sync() { for (const [el, c] of pairs) if (c.innerHTML !== el.innerHTML) c.innerHTML = el.innerHTML; F.onEdge(F.edge ?? F.w); }, remove() { F.onEdge = null; pairs.forEach(q => q[1].remove()); } };
}
export const leads = (m, par) => m.overs.map((o, k) => o ? o[0] - par(m.first, k * 6, Math.min(o[1], 10)) : null);
