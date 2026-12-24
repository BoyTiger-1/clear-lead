// The big board: tin number plates on hooks, a rope for the lead and twenty tins for the overs.
import { esc } from './ui.js';
export const plates = (v, len = 0, cls = '') => { const s = String(v ?? '').padStart(len, ' '); return `<span class="plates ${cls}" data-v="${esc(s)}"><span class="sr">${esc(v ?? 'blank')}</span>${[...s].map(ch => `<i aria-hidden="true">${ch === ' ' ? '' : esc(ch)}</i>`).join('')}</span>`; };
/** Change the plates in place; only the ones that differ turn over. */
export function turn(el, v, len = 0) {
  if (!el) return; const s = String(v ?? '').padStart(len, ' '), old = el.dataset.v; if (s === old) return; const tmp = document.createElement('div'); tmp.innerHTML = plates(v, len, el.className.replace('plates', '').trim()); const n = tmp.firstChild, a = [...n.querySelectorAll('i')], o = old.padStart(s.length, ' ');
  a.forEach((x, i) => { if (o.at(i - a.length) !== s.at(i - a.length)) x.classList.add('flip'); }); el.dataset.v = s; el.replaceChildren(...n.childNodes);
}
export const cap = (t, small) => `<div class="cap"><svg viewBox="0 0 600 92" preserveAspectRatio="none" aria-hidden="true"><path class="c1" d="M0 92V60Q40 60 62 44Q150 6 300 6T538 44Q560 60 600 60V92Z"/><path class="c2" d="M12 88V69Q48 68 70 52Q156 16 300 16T530 52Q552 68 588 69V88Z"/></svg><p class="capt ${small ? 'sm' : ''}" style="--len:${String(t).replace(/&[^;]+;/g, "'").length}">${t}</p></div>`;
/** The rope: a ball between two sides. Hatched ground in the middle is too close to call. */
export function rope({ lead, c, d, A, B, span = 36, off }) {
  const at = v => 50 + 50 * Math.max(-1, Math.min(1, v / span));
  return `<div class="rope ${off ? 'off' : ''}" role="img" aria-label="${off ? 'The lead shows here once the chase starts.' : lead ? `${esc(lead > 0 ? B : A)} ${Math.abs(lead)} ahead of par. Clear from ${lead > 0 ? c : d}.` : 'Level with par.'}"><div class="ends"><span>◂ ${esc(A)} ahead</span><span>${esc(B)} ahead ▸</span></div><div class="line">${off ? '' : `<b class="zone" style="left:${at(-d)}%;right:${100 - at(c)}%"></b><u style="left:${at(-d)}%">${d}</u><u style="left:${at(c)}%">${c}</u><em class="${lead >= c || -lead >= d ? 'is' : ''}" style="left:${at(lead)}%"><s>${Math.abs(lead)}</s></em>`}<q></q></div></div>`;
}
/** Twenty tins. marks[k] is 'ok', 'no' or ''. As a slider it can be dragged or moved with the keys. */
export const tins = (label, min = 5) => `<div class="tins" role="slider" tabindex="0" aria-label="${label}" aria-valuemin="${min}" aria-valuemax="20" aria-valuenow="${min}">${Array.from({ length: 20 }, (_, i) => `<i data-k="${i + 1}">${i + 1}</i>`).join('')}</div>`;
export function wireTins(el, get, set, min = 5) {
  const go = k => set(Math.max(min, Math.min(20, k))); el.onkeydown = e => { const k = get(), n = { ArrowLeft: k - 1, ArrowDown: k - 1, ArrowRight: k + 1, ArrowUp: k + 1, Home: min, End: 20, PageDown: k - 3, PageUp: k + 3 }[e.key]; if (n == null) return; e.preventDefault(); go(n); };
  const hit = e => { const r = el.getBoundingClientRect(); return Math.ceil((e.clientX - r.left) / r.width * 20); }; let on = false; el.onpointerdown = e => { on = true; el.setPointerCapture(e.pointerId); go(hit(e)); }; el.onpointermove = e => on && go(hit(e)); el.onpointerup = el.onpointercancel = () => { on = false; };
}
export function paintTins(el, k, marks = {}, text) { el.setAttribute('aria-valuenow', k); el.setAttribute('aria-valuetext', text || `after over ${k}`); el.querySelectorAll('i').forEach((t, i) => { t.className = `${i + 1 <= k ? 'past' : ''} ${i + 1 === k ? 'now' : ''} ${marks[i + 1] || ''}`; }); }
/** Paint a team name at a size that fits its row. */
export const name = (el, t) => { el.textContent = t; el.style.setProperty('--n', t.length); };
