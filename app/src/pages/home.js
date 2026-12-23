import hero from '../hero.json';
import { Field, leads, inked } from '../field.js';
import { par, read, unpack, winner, result, moments, tryRule } from '../core.js';
import { $, $$, html, esc, handle, wire, matches, hundred, runs } from '../ui.js';
const H = hero.rows.map(r => unpack(r, hero));
const names = ['2024 World Cup final', '2022 Commonwealth final', '2023 Premier League final', '2017 Big Bash final'];
const notes = ['The real final needed ten overs to count. Most women’s T20s need five.', 'Gold medal match. India were ahead at the end of six of the last nine overs, but lost their last eight wickets for 34 runs.', 'The first Women’s Premier League final. Mumbai trailed almost all night.', 'Perth led from the start and faded.'];

const mix = (a, b) => { const o = [], r = a.length / (b.length || 1); let j = 0; a.forEach((q, n) => { o.push(q); if (n / r >= j && j < b.length) o.push(b[j++]); }); return o.concat(b.slice(j)); };
const shake = (pts, j) => pts.map((v, k) => v == null || !k ? v : v + ((j * 37 + k * 11) % 10 - 4.5) / 11);

export default async function (main) {
  let i = 0, stop = 6;
  html(main, `<section class="hero"><canvas id="f" aria-hidden="true"></canvas>
<div class="htext"><h1>Rain shouldn’t pick the winner.</h1><p class="lede">When rain ends a cricket match, a formula names the winner. Called after five overs, women’s T20 matches go to the wrong team one time in five.</p></div>
${handle('Rain stops play after over')}<div class="under" aria-hidden="true"></div>
<div class="verdict" aria-live="polite"></div>
<div class="picks" role="group" aria-label="Choose a match">${names.map((n, j) => `<button data-i="${j}" aria-pressed="${!j}">${n}</button>`).join('')}</div></section>
<section class="all"><canvas id="g" aria-hidden="true"></canvas><div class="atop"><h2 id="allh">Every chase of 2025 and 2026</h2><p>1,073 finished women’s T20s, laid over each other. Yellow: the formula would have named the team that went on to lose. Drag the covers left to stop play sooner.</p></div>${handle('Rain stops all matches after over')}<p class="count" aria-live="polite"></p></section>
<section class="fix"><h2>Waiting for a clear lead beats a better formula.</h2><p class="lede">Take 100 matches stopped by rain at any point from over 5 to over 19. What happens to them?</p><div class="rows" id="rows"></div>
<p class="key"><span class="k ok"></span>right team <span class="k no"></span>wrong team <span class="k open"></span>not decided: reserve day, or share the points</p></section>
<section class="ways"><h2>Use it</h2><a href="#/desk"><b>Rain is coming</b><span>Umpires, scorers and captains: type the score, see how far ahead is far enough, print the sheet.</span></a><a href="#/league"><b>We run a league</b><span>Test a rain rule on 1,073 real matches, or on your own season, and take away the wording.</span></a><a href="#/replay"><b>What if it had rained?</b><span>Stop any of 3,282 finished women’s T20s wherever you like.</span></a>
<p class="foot">Ball-by-ball data from <a href="https://cricsheet.org">Cricsheet</a>, Open Data Commons Attribution License. Not connected with the ICC or the makers of the DLS method. <a href="#/proof">How this was tested</a></p></section>`);
  const cv = $('#f'), grip = $('.hero .grip'), out = $('.verdict'), under = $('.under');
  const F = new Field(cv, { mid: .64, span: 34, min: 5, onStop: k => go(k), onSize: () => place() });
  let ink; const place = () => { const x = F.x(F.s.stop); grip.style.transform = `translateX(${x}px)`; under.style.left = x + 64 + 'px'; under.hidden = F.w - x < 420 || F.w < 700; };
  function go(k) {
    stop = k; const m = H[i], o = m.overs[Math.min(k, m.overs.length - 1)], W = winner(m); F.set({ worms: [{ pts: leads(m, par) }], stop: k, sides: [m.chase + ' ahead', m.bat + ' ahead'] }); place();
    const done = k >= 20 || !m.overs[k]; grip.setAttribute('aria-valuenow', k); grip.setAttribute('aria-valuetext', done ? 'no rain' : `over ${k}`);
    if (done) { out.innerHTML = `<h3>No rain: ${esc(W)} win.</h3><p>${esc(result(m)).replace(/^b/, 'B')}. Drag the covers back over the grass.</p>`; under.innerHTML = ''; ink?.sync(); return; }
    const q = read(m.first, k * 6, ...o), rule = q.lead === 0 ? null : q.lead > 0 ? m.chase : m.bat, bad = rule && rule !== W, a = Math.abs(q.lead);
    out.innerHTML = `<h3 class="${bad ? 'bad' : ''}">Rain after ${k} overs: ${rule ? esc(rule) + ' win.' : 'a tie.'}</h3><p>${rule ? `${esc(rule)} are ${runs(a)} ahead of the formula. ` : ''}${q.clear ? `That counts as a clear lead (${q.need}), so our rule would call it too${bad ? ', and be wrong' : ''}.` : `A clear lead is ${q.need}, so our rule would wait.`}</p><p class="note">${notes[i]}</p>`;
    under.innerHTML = `<b>Under the covers</b>${esc(W)} won ${esc(result(m))}.`; ink?.sync();
  }
  wire(grip, () => stop, go); $$('.picks button').forEach(b => b.onclick = () => { i = +b.dataset.i; $$('.picks button').forEach(x => x.setAttribute('aria-pressed', x === b)); go([6, 12, 10, 7][i]); }); ink = inked(F, cv, [$('header'), $('.htext'), out]); go(6); F.set({ stop: 6 }, true);
  let G, dead = false;
  matches().then(D => {
    if (dead) return; const M = D.rows.filter(r => r[1] >= '2025').map(r => unpack(r, D)), S = moments(M), L = M.map((m, j) => shake(leads(m, par), j)), by = {}; for (const s of S) (by[s.k] ??= new Map()).set(s.i, s);
    let at = 10, ink2; const g2 = $('.all .grip');
    const put = () => { g2.style.transform = `translateX(${G.x(at)}px)`; };
    const set = k => { at = k; const ok = [], no = []; L.forEach((raw, j) => { const s = by[k]?.get(j); if (!s) return; const pts = raw; s.lead && (s.lead > 0) !== s.won ? no.push({ pts, color: '#ffdc4a', alpha: .5, width: 1.2 }) : ok.push({ pts, color: '#fff', alpha: .2, width: 1.1 }); }); G.set({ worms: mix(ok, no), stop: k }, true); put(); g2.setAttribute('aria-valuenow', k); g2.setAttribute('aria-valuetext', 'over ' + k);
      const n = by[k].size, w = [...by[k].values()].reduce((t, s) => t + (s.lead ? +((s.lead > 0) !== s.won) : .5), 0); $('.count').innerHTML = `<b>${(100 * w / n).toFixed(0)}%</b> wrong after over ${k}`; ink2?.sync(); };
    G = new Field($('#g'), { mid: .56, span: 62, min: 5, max: 19, onStop: set, onSize: () => put() }); ink2 = inked(G, $('#g'), [$('.atop'), $('.count')]); set(10); wire(g2, () => at, set, 5, 19);
    const rows = [['Today: five overs is enough', { min: 5 }], ['Wait for ten overs', { min: 10 }], ['Five overs and a clear lead', { min: 5, sure: .8 }]];
    $('#rows').innerHTML = rows.map(([n, r]) => { const t = tryRule(S, r), h = hundred(t.called, t.wrong); return `<div><h3>${n}</h3>${h.svg}<p><b>${h.w}</b> wrong, <b>${h.open}</b> not decided</p></div>`; }).join('');
  }).catch(() => { $('.count').textContent = 'The match file did not load. Reload to try again.'; });
  return () => { dead = true; ink.remove(); F.destroy(); G?.destroy(); };
}
