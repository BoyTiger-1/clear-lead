import { Field, inked } from '../field.js';
import { par, target, clear, chance } from '../core.js';
import { $, $$, html, esc, store, copy, pct, runs, save } from '../ui.js';
const SAMPLE = { a: 'India', b: 'Ireland', first: 155, overs: 20, ov: '8.2', r: 54, w: 2, sure: 80, who: 'women' };
const balls = s => { const m = String(s).trim().match(/^(\d{1,2})(?:\.([0-5]))?$/); return m ? +m[1] * 6 + +(m[2] || 0) : NaN; };
const ov = b => b % 6 ? `${Math.floor(b / 6)}.${b % 6}` : `${b / 6}`;
export default function (main, { q }) {
  const has = q.has('first'), s = { a: '', b: '', first: '', overs: 20, ov: '', r: '', w: '', sure: 80, who: 'women' }; for (const k in s) if (q.has(k)) s[k] = q.get(k); if (!['70', '75', '80', '85', '90'].includes(String(s.sure))) s.sure = 80; if (s.who !== 'men') s.who = 'women';
  const f = (k, l, x = '') => `<div><label for="i-${k}">${l}</label><input id="i-${k}" data-k="${k}" value="${esc(s[k])}" ${x}></div>`;
  html(main, `<div class="split dk"><form class="side tarp" autocomplete="off"><h1>Rain desk</h1><p>The first side has finished batting and the chase is on. Type what the scoreboard says.</p>
<div class="grid2 fields">${f('a', 'Batted first', 'maxlength="24" placeholder="Team A"')}${f('b', 'Chasing', 'maxlength="24" placeholder="Team B"')}${f('first', 'First side’s total', 'inputmode="numeric"')}${f('overs', 'Overs given to the chase', 'inputmode="numeric"')}${f('ov', 'Overs bowled so far', 'inputmode="decimal" placeholder="8.2"')}${f('r', 'Runs scored', 'inputmode="numeric"')}${f('w', 'Wickets lost', 'inputmode="numeric"')}
<div><label for="i-who">Level</label><select id="i-who" data-k="who"><option value="women">Women’s T20</option><option value="men">Men’s T20</option></select></div></div>
<label for="i-sure" style="margin-top:18px">How sure before it counts as clear?</label><select id="i-sure" data-k="sure"><option value="70">7 times in 10</option><option value="75">3 times in 4</option><option value="80">8 times in 10 (suggested)</option><option value="85">17 times in 20</option><option value="90">9 times in 10</option></select>
<p class="err" role="alert"></p><div class="row"><button type="button" id="sample">Use a real example</button><button type="button" class="quiet" id="keep">Save</button><button type="button" class="quiet" id="link">Copy link</button></div><div class="saved"></div></form>
<section class="stage"><canvas id="f" aria-hidden="true"></canvas><div class="under"></div><div class="verdict" aria-live="polite"></div></section></div>
<section class="sheet tarp" id="sheet" hidden></section>`);
  $('#i-who').value = s.who; $('#i-sure').value = String(s.sure);
  const F = new Field($('#f'), { mid: .42, span: 36, label: 24 }), ink = inked(F, $('#f'), [$('header'), $('.verdict')]);
  const under = $('.under'), put = () => { const x = F.x(F.s.stop); under.style.left = x + 44 + 'px'; under.hidden = !under.innerHTML || F.w - x < 300; }; F.o.onSize = put;
  function read() { $$('[data-k]').forEach(e => { s[e.dataset.k] = e.value.trim(); e.removeAttribute('aria-invalid'); }); }
  function check() {
    const int = (k, lo, hi, m) => { const v = Number(s[k]); if (s[k] === '' || !Number.isInteger(v) || v < lo || v > hi) { $(`[data-k=${k}]`).setAttribute('aria-invalid', 'true'); throw new Error(m); } return v; };
    const first = int('first', 1, 400, 'The first side’s total should be a whole number from 1 to 400.'), overs = int('overs', 5, 20, 'The chase should have between 5 and 20 overs.'), n = balls(s.ov); if (!(n >= 0 && n < overs * 6)) { $('[data-k=ov]').setAttribute('aria-invalid', 'true'); throw new Error(`Overs bowled should look like 8.2 and be less than ${overs}.`); }
    return { first, overs, n, r: int('r', 0, 400, 'Runs should be a whole number.'), w: int('w', 0, 9, 'Wickets lost should be from 0 to 9.') };
  }
  function show(quiet) {
    read(); under.innerHTML = ''; put(); const err = $('.err'), out = $('.verdict'), sheet = $('#sheet'); err.textContent = ''; const need = ['first', 'ov', 'r', 'w'];
    if (need.some(k => s[k] === '')) { F.set({ worms: [], stop: 20, sides: null, who: s.who, sure: s.sure / 100, band: true }); out.innerHTML = need.every(k => s[k] === '') ? '<h2>Inside the dark zone, it is too close to call.</h2><p>Early in the chase it takes a lead of about 11 runs to be fairly sure. Near the end, five or six will do.</p>' : '<h2>Keep going.</h2><p>Fill in the total, overs, runs and wickets.</p>'; sheet.hidden = true; ink.sync(); return; }
    let v; try { v = check(); } catch (e) { err.textContent = e.message; return; }
    const { first, overs, n, r, w } = v, A = s.a || 'The first side', B = s.b || 'The chasing side', T = target(first, overs), P = par(first, n, w, overs), lead = r - P, su = s.sure / 100, full = overs === 20;
    const U = overs * 6 - n, eq = 120 - U; // the clear lead depends on overs left
    const [c, d] = clear(eq, su, s.who), nd = lead >= 0 ? c : d, isClear = Math.abs(lead) >= nd && lead !== 0, ahead = lead >= 0 ? B : A, p = chance(lead, eq, s.who), lp = lead >= 0 ? p : 1 - p;
    const k0 = eq / 6; F.set({ worms: full ? [{ pts: [], color: '#fff' }] : [], dots: r < T ? [{ k: full ? n / 6 : k0, l: lead, r: 12 }] : [], stop: full ? Math.max(n / 6 + .55, .6) : 20, sides: [B + ' ahead', A + ' ahead'], who: s.who, sure: su, band: full }, false);
    if (r >= T) out.innerHTML = `<h2>${esc(B)} have already won.</h2><p>The target was ${T}.</p>`;
    else if (n < 30) out.innerHTML = `<h2>Too early for a result.</h2><p>${esc(B)} have faced ${ov(n)} overs. Under the usual rule a match needs five. Par now is ${P}; ${esc(B)} are ${r}.</p>`;
    else if (!full) out.innerHTML = `<h2>${lead ? `${esc(ahead)} ${s[lead > 0 ? 'b' : 'a'] ? 'are' : 'is'} ${Math.abs(lead)} ahead.` : 'Level.'}</h2><p>Target ${T} from ${overs} overs. Par now is ${P}. We have not tested clear leads in shortened chases, so this page will not say whether this one is enough.</p>`;
    else out.innerHTML = `<h2>${isClear ? `Clear lead: ${esc(ahead)}.` : 'Not clear. Wait if you can.'}</h2><p>${lead ? `${esc(ahead)} ${ahead.startsWith('The ') ? 'is' : 'are'} ${runs(Math.abs(lead))} ahead of par (${P}).` : `Scores are level with par (${P}).`} A clear lead here is ${nd}. In past matches like this, the side ${lead ? 'in front' : 'chasing'} went on to win about ${pct(lp)} of the time.</p>`;
    const k1 = Math.floor(n / 6) + 1; if (full && r < T && n >= 24 && k1 < 20) { const p1 = par(first, k1 * 6, w), z = p1 + clear(k1 * 6, su, s.who)[0]; under.innerHTML = `<b>After over ${k1}, if no one is out</b>${p1} is level.<br>${z >= T ? 'Only a win' : z} is clear.`; } put();
    sheet.hidden = r >= T; if (r < T) table(v, A, B, T, su, full);
    if (!quiet) history.replaceState(null, '', '#/desk?' + new URLSearchParams(s)); ink.sync();
  }
  function table({ first, overs, n, w }, A, B, T, su, full) {
    const ks = []; for (let k = Math.max(1, Math.floor(n / 6) + 1); k < overs; k++) ks.push(k); const cols = []; for (let j = w; j <= Math.min(9, w + 4); j++) cols.push(j);
    $('#sheet').innerHTML = `<div class="shead"><div><h2>What ${esc(B)} need, over by over</h2><p>${esc(A)} made ${first}. ${overs < 20 ? `${esc(B)} have ${overs} overs, target ${T}.` : `Target ${T}.`} Big number: runs that are level with the rain rule at the end of that over.${full ? ' Small number: runs that make it a clear lead.' : ''}</p></div><div class="row noprint"><button id="print">Print this sheet</button><button class="quiet" id="csv">Download CSV</button></div></div>
<div class="scroll" tabindex="0" role="region" aria-label="Par sheet"><table class="par"><thead><tr><th>After over</th>${cols.map(j => `<th>${j} down</th>`).join('')}</tr></thead><tbody>${ks.map(k => { const c = clear(k * 6, su, s.who)[0]; return `<tr${k < 5 ? ' class="early"' : ''}><th scope="row">${k}</th>${cols.map(j => { const p = par(first, k * 6, j, overs), z = p + c; return `<td><b>${p}</b>${full && k >= 5 ? `<span>${z >= T ? 'win' : z}</span>` : ''}</td>`; }).join('')}</tr>`; }).join('')}</tbody></table></div>
<p class="fine">Par comes from the published Duckworth/Lewis Standard Edition table, which was within one run of the official figure in 19 of 22 real stoppages we checked and four runs out at worst. Where the match has the official DLS software, use its par and only the lead from here. This sheet is advice, not a ruling.</p>`;
    $('#print').onclick = () => print(); $('#csv').onclick = () => save('par-sheet.csv', ['over,' + cols.flatMap(j => [`par_${j}_down`, ...(full ? [`clear_${j}_down`] : [])]).join(','), ...ks.map(k => [k, ...cols.flatMap(j => { const p = par(first, k * 6, j, overs); return full ? [p, k >= 5 ? Math.min(T, p + clear(k * 6, su, s.who)[0]) : ''] : [p]; })].join(','))].join('\n'), 'text/csv');
  }
  function saved() { const L = store.get('desk'); $('.saved').innerHTML = L.length ? `<h3>Saved</h3><ul>${L.map((x, i) => `<li><a href="#/desk?${esc(new URLSearchParams(x))}">${esc(x.b || 'Chase')} ${esc(x.r)} for ${esc(x.w)} after ${esc(x.ov)}</a><button type="button" class="quiet" data-x="${i}" aria-label="Delete saved chase ${i + 1}">Delete</button></li>`).join('')}</ul>` : ''; }
  $('form').oninput = () => show(); $('form').onsubmit = e => { e.preventDefault(); show(); };
  $('#sample').onclick = () => { for (const k in SAMPLE) $(`[data-k=${k}]`).value = SAMPLE[k]; show(); };
  $('#keep').onclick = e => { read(); try { check(); } catch (x) { $('.err').textContent = x.message; return; } const ok = store.set('desk', [{ ...s }, ...store.get('desk')].slice(0, 12)); e.target.textContent = ok ? 'Saved' : 'This browser blocks saving'; setTimeout(() => { e.target.textContent = 'Save'; }, 1800); saved(); };
  $('#link').onclick = e => copy(e.target, location.href); $('.saved').onclick = e => { const i = e.target.dataset?.x; if (i == null) return; const L = store.get('desk'); L.splice(+i, 1); store.set('desk', L); saved(); };
  saved(); show(!has); F.set({}, true); return () => { ink.remove(); F.destroy(); };
}
