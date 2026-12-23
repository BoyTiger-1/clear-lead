import * as S from './season.js';
import { unpack } from './core.js';
export const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
export const html = (el, s) => { el.innerHTML = s; return el; };
export const $ = (s, r = document) => r.querySelector(s), $$ = (s, r = document) => [...r.querySelectorAll(s)];
export const pct = (x, d = 0) => (100 * x).toFixed(d) + '%';
export const day = (s, o = { day: 'numeric', month: 'long', year: 'numeric' }) => s ? new Date(s + 'T12:00:00Z').toLocaleDateString('en-GB', { ...o, timeZone: 'UTC' }) : 'Date to be set';
export const runs = n => `${n} run${n === 1 ? '' : 's'}`;
export const reduce = () => matchMedia('(prefers-reduced-motion: reduce)').matches;
export const wide = () => innerWidth >= 860;

let D, R, M; const get = async f => { const r = await fetch(`./data/${f}.json`); if (!r.ok) throw new Error(`Could not load ${f}.`); return r.json(); };
export const matches = () => D ??= get('matches').catch(e => { D = null; throw e; }); export const results = () => R ??= get('results').catch(e => { R = null; throw e; });
export const archive = async () => { const d = await matches(); return M ??= d.rows.map(r => unpack(r, d)); };

export function save(name, text, type = 'text/plain') { const a = document.createElement('a'); a.href = URL.createObjectURL(new Blob([text], { type })); a.download = name; a.click(); setTimeout(() => URL.revokeObjectURL(a.href), 2000); }
export async function copy(btn, text) { const t = btn.textContent; try { await navigator.clipboard.writeText(text); btn.textContent = 'Copied'; } catch { btn.textContent = 'Could not copy'; } setTimeout(() => { btn.textContent = t; }, 1800); }
export const store = { get(k) { try { return JSON.parse(localStorage.getItem('clearlead.' + k)); } catch { return null; } }, set(k, v) { try { v == null ? localStorage.removeItem('clearlead.' + k) : localStorage.setItem('clearlead.' + k, JSON.stringify(v)); return true; } catch { toast('This browser will not let the page save. Download a backup before you close it.'); return false; } } };

// ---- the season in this browser ----
let cur; export const season = () => { if (cur === undefined) { try { const s = store.get('season'); cur = s ? S.check(s) : null; } catch { cur = null; } } return cur; };
export function setSeason(s) { cur = s; store.set('season', s); return s; }
export const keep = () => store.set('season', cur);
export const today = () => cur?.today || new Date(Date.now() - new Date().getTimezoneOffset() * 6e4).toISOString().slice(0, 10);
export const fixture = id => season()?.fixtures.find(f => f.id === id);
export const league = () => season()?.rule || S.RULE;
export const spareWords = { reserve: 'finish it on the reserve day', share: 'share the points', super: 'play a Super Over if you can' };
addEventListener('storage', e => { if (e.key === 'clearlead.season') { cur = undefined; dispatchEvent(new Event('hashchange')); } });

let tm; export function toast(text, undo) { let t = $('#toast'); if (!t) { t = document.createElement('div'); t.id = 'toast'; t.setAttribute('role', 'status'); document.body.append(t); } t.innerHTML = `<span>${esc(text)}</span>${undo ? '<button>Undo</button>' : ''}`; t.classList.add('on'); if (undo) $('button', t).onclick = () => { undo(); t.classList.remove('on'); }; clearTimeout(tm); tm = setTimeout(() => t.classList.remove('on'), undo ? 9000 : 4200); }
/** A pink slip that opens over the page. submit(form data) may throw a readable Error. */
export function slip(title, body, { ok = 'Save', submit, extra = '' } = {}) {
  const d = document.createElement('dialog'), from = document.activeElement; d.className = 'slip paper'; d.innerHTML = `<form method="dialog" novalidate><h2>${title}</h2>${body}<p class="err" role="alert"></p><div class="row">${submit ? `<button class="go" value="ok">${ok}</button>` : ''}<button type="button" class="plainb" data-close>${submit ? 'Cancel' : 'Close'}</button>${extra}</div></form>`; document.body.append(d);
  const close = () => d.close(); d.onclose = () => { d.remove(); from?.isConnected && from.focus({ preventScroll: true }); }; $('[data-close]', d).onclick = close; d.onclick = e => { if (e.target === d) close(); };
  $('form', d).onsubmit = e => { e.preventDefault(); try { if (submit) submit(Object.fromEntries(new FormData(e.target)), d); close(); } catch (x) { $('.err', d).textContent = x.message; } }; d.showModal(); return d;
}
export const teamOptions = (t, on) => t.map(x => `<option ${x === on ? 'selected' : ''}>${esc(x)}</option>`).join('');

/** One hundred cricket balls: right winner, wrong winner, or left open. */
export function hundred(called, wrong) { const w = Math.round(wrong * 100), c = Math.round(called * 100), r = c - w; let s = ''; for (let i = 0; i < 100; i++) { const x = 8 + (i % 10) * 16, y = 8 + Math.floor(i / 10) * 16, t = i < r ? 'ok' : i < c ? 'no' : 'open'; s += `<g class="b ${t}"><circle cx="${x}" cy="${y}" r="6.6"/>${t === 'open' ? '' : `<path d="M${x - 2.2} ${y - 5}q3 5 0 10M${x + 2.2} ${y - 5}q-3 5 0 10"/>`}</g>`; } return { svg: `<svg class="hund" viewBox="0 0 160 160" role="img" aria-label="Of 100 stopped matches: ${r} named the right winner, ${w} the wrong one, ${100 - c} left open">${s}</svg>`, r, w, open: 100 - c }; }
