export const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
export const html = (el, s) => { el.innerHTML = s; return el; };
export const $ = (s, r = document) => r.querySelector(s), $$ = (s, r = document) => [...r.querySelectorAll(s)];
export const pct = (x, d = 0) => (100 * x).toFixed(d) + '%';
export const day = s => new Date(s + 'T12:00:00Z').toLocaleDateString('en-US', { day: 'numeric', month: 'long', year: 'numeric', timeZone: 'UTC' });
export const runs = n => `${n} run${n === 1 ? '' : 's'}`;
let D, R; const get = async f => { const r = await fetch(`./data/${f}.json`); if (!r.ok) throw new Error(`Could not load ${f}.`); return r.json(); };
export const matches = () => D ??= get('matches').catch(e => { D = null; throw e; }); export const results = () => R ??= get('results').catch(e => { R = null; throw e; });
export function save(name, text, type = 'text/plain') { const a = document.createElement('a'); a.href = URL.createObjectURL(new Blob([text], { type })); a.download = name; a.click(); setTimeout(() => URL.revokeObjectURL(a.href), 2000); }
export async function copy(btn, text) { const t = btn.textContent; try { await navigator.clipboard.writeText(text); btn.textContent = 'Copied'; } catch { btn.textContent = 'Could not copy'; } setTimeout(() => { btn.textContent = t; }, 1800); }
/** A slider that sits on the edge of the covers. */
export const handle = (label, min = 5, max = 20) => `<div class="grip" role="slider" tabindex="0" aria-label="${label}" aria-valuemin="${min}" aria-valuemax="${max}"><span aria-hidden="true">‹ ›</span></div>`;
export function wire(grip, get, set, min = 5, max = 20) { grip.addEventListener('keydown', e => { const k = get(), n = { ArrowLeft: k - 1, ArrowDown: k - 1, ArrowRight: k + 1, ArrowUp: k + 1, Home: min, End: max, PageDown: k - 3, PageUp: k + 3 }[e.key]; if (n == null) return; e.preventDefault(); set(Math.max(min, Math.min(max, n))); }); }
export const store = { get(k) { try { return JSON.parse(localStorage.getItem('clearlead.' + k)) || []; } catch { return []; } }, set(k, v) { try { localStorage.setItem('clearlead.' + k, JSON.stringify(v)); return true; } catch { return false; } } };
/** One hundred cricket balls: r named the right winner, w the wrong one, the rest left open. */
export function hundred(called, wrong) { const w = Math.round(wrong * 100), c = Math.round(called * 100), r = c - w; let s = ''; for (let i = 0; i < 100; i++) { const x = 8 + (i % 10) * 16, y = 8 + Math.floor(i / 10) * 16, t = i < r ? 'ok' : i < c ? 'no' : 'open'; s += `<g class="b ${t}"><circle cx="${x}" cy="${y}" r="6.4"/>${t === 'open' ? '' : `<path d="M${x - 2.4} ${y - 5}q3 5 0 10M${x + 2.4} ${y - 5}q-3 5 0 10"/>`}</g>`; } return { svg: `<svg class="hund" viewBox="0 0 160 160" role="img" aria-label="Of 100 stopped matches: ${r} named the right winner, ${w} the wrong one, ${100 - c} left open">${s}</svg>`, r, w, open: 100 - c }; }
