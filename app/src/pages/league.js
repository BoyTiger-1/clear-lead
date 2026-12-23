import { unpack, moments, tryRule, parseSeason, fromCricsheet, ruleText } from '../core.js';
import { $, html, esc, matches, results, hundred, copy, save, pct } from '../ui.js';
export default async function (main, { q }) {
  html(main, '<p class="plain">Loading matches…</p>'); const [D, R] = await Promise.all([matches(), results()]), held = moments(D.rows.filter(r => r[1] >= '2025').map(r => unpack(r, D)));
  let S = held, src = '1,073 women’s T20s from 2025 and 2026, none of them used to set the leads'; const st = { min: Math.min(15, Math.max(5, +q.get('min') || 5)), on: q.get('lead') !== '0', sure: Math.min(95, Math.max(60, +q.get('sure') || 80)), spare: ['reserve', 'share', 'super'].includes(q.get('spare')) ? q.get('spare') : 'reserve', n: Math.min(500, Math.max(1, +q.get('n') || 10)) };
  html(main, `<div class="split lg"><form class="side tarp"><h1>Write your rain rule</h1>
<label for="min">Overs the chase must reach: <output id="omin"></output></label><input type="range" id="min" min="5" max="15" value="${st.min}">
<label class="ck"><input type="checkbox" id="on" ${st.on ? 'checked' : ''}>Also ask for a clear lead</label>
<div id="sbox"><label for="sure">How sure: <output id="osure"></output></label><input type="range" id="sure" min="60" max="95" step="5" value="${st.sure}"></div>
<label for="spare">If there is no result</label><select id="spare"><option value="reserve">Finish on a reserve day</option><option value="share">Share the points</option><option value="super">Play a Super Over</option></select>
<label for="n" style="margin-top:18px">Matches a season that rain stops mid-chase</label><input type="number" id="n" min="1" max="500" value="${st.n}">
<h3>Your own season</h3><p>Test the rule on your matches. Use our sheet, or Cricsheet JSON files.</p><div class="row"><button type="button" id="pick">Choose files</button><button type="button" class="quiet" id="tpl">Get the sheet</button><button type="button" class="quiet" id="back" hidden>Back to the 1,073</button></div><input type="file" id="file" multiple accept=".csv,.json,text/csv,application/json" hidden><p class="err" role="alert"></p></form>
<section class="lab"><p class="src"></p><div class="two"><div><h2 id="yh"></h2><div id="you"></div></div><div class="tradeoff"><h3>Every rule, side by side</h3><div id="plot"></div></div></div><p class="season" aria-live="polite"></p></section></div>
<section class="sheet tarp" id="rule"></section>`); $('#spare').value = st.spare;
  function draw() {
    st.min = +$('#min').value; st.on = $('#on').checked; st.sure = +$('#sure').value; st.spare = $('#spare').value; st.n = Math.min(500, Math.max(1, Math.round(+$('#n').value || 1)));
    $('#omin').textContent = st.min; $('#osure').textContent = `${st.sure}%`; $('#sbox').hidden = !st.on; const rule = { min: st.min, sure: st.on ? st.sure / 100 : 0 }, t = tryRule(S, rule), now = tryRule(S), h = hundred(t.called, t.wrong);
    $('.src').textContent = `Tested on ${src}. Rain is equally likely after any over from 5 to 19.`; $('#yh').innerHTML = `${pct(t.wrong)} wrong, ${pct(1 - t.called)} left open`; $('#you').innerHTML = h.svg;
    const f = x => x < 9.95 ? x.toFixed(1) : Math.round(x), open = st.n * (1 - t.called);
    $('.season').innerHTML = `With ${st.n} matches stopped a season, expect about <b>${f(st.n * t.wrong)}</b> to go to the wrong team instead of ${f(st.n * now.wrong)}, and <b>${f(open)}</b> to need ${{ reserve: 'a reserve day', share: 'their points shared', super: 'a Super Over' }[st.spare]}.`;
    plot(rule, t); wording(); history.replaceState(null, '', `#/league?min=${st.min}&lead=${st.on ? 1 : 0}&sure=${st.sure}&spare=${st.spare}&n=${st.n}`);
  }
  function plot(rule, t) {
    const W = 520, H = 400, l = 52, b = 48, all = []; for (let m = 5; m <= 15; m++) all.push({ ...tryRule(S, { min: m }), n: `${m} overs`, a: m }); const le = []; for (let c = 55; c <= 95; c += 5) le.push({ ...tryRule(S, { sure: c / 100 }), n: `clear lead, ${c}%`, c }); const top = Math.max(.02, ...all.map(q => q.wrong), t.wrong) * 1.12;
    const x = v => l + (W - l - 16) * v, y = v => H - b - (H - b - 16) * v / top, ticks = [0, .25, .5, .75, 1], yt = top > .1 ? [0, .05, .1, .15, .2, .25].filter(v => v < top) : [0, .02, .04, .06, .08].filter(v => v < top);
    const dot = (q, c) => `<circle class="${c}" cx="${x(1 - q.called)}" cy="${y(q.wrong)}" r="6" tabindex="0" role="img" aria-label="${q.n}: ${pct(q.wrong, 1)} wrong, ${pct(1 - q.called)} open"><title>${q.n}: ${pct(q.wrong, 1)} wrong, ${pct(1 - q.called)} open</title></circle>`;
    $('#plot').innerHTML = `<svg viewBox="0 0 ${W} ${H}" class="chart">${yt.map(v => `<path class="gr" d="M${l} ${y(v)}H${W - 16}"/><text x="${l - 10}" y="${y(v) + 5}" text-anchor="end">${pct(v)}</text>`).join('')}${ticks.map(v => `<text x="${x(v)}" y="${H - b + 24}" text-anchor="middle">${pct(v)}</text>`).join('')}<text x="${l}" y="${H - 4}">left open →</text><text x="${l + 6}" y="26">wrong team ↑</text>
<path class="lo" d="M${all.map(q => `${x(1 - q.called)} ${y(q.wrong)}`).join('L')}"/><path class="lc" d="M${le.map(q => `${x(1 - q.called)} ${y(q.wrong)}`).join('L')}"/>${all.map(q => dot(q, 'do')).join('')}${le.map(q => dot(q, 'dc')).join('')}
<text x="${x(1 - all[5].called) + 13}" y="${y(all[5].wrong) - 6}">more overs</text><text x="${x(1 - le[4].called) - 12}" y="${y(le[4].wrong) + 20}" text-anchor="end">clear lead</text><circle class="me" cx="${x(1 - t.called)}" cy="${y(t.wrong)}" r="12"/></svg><p class="small">Closer to the bottom left is better. The ring is your rule.</p>`;
  }
  function wording() {
    const w = ruleText({ min: st.min, sure: st.on ? st.sure / 100 : 0, spare: st.spare }), text = [w.head, w.body, ...(w.table.length ? ['', 'After over: chasing side ahead by / side that batted first ahead by', ...w.table.map(r => `${r[0]}: ${r[1]} / ${r[2]}`)] : [])].join('\n');
    $('#rule').innerHTML = `<div class="rgrid"><div><h2>Your rule, ready to paste</h2><p class="legal">${esc(w.head)}</p><p class="legal">${esc(w.body)}</p><div class="row noprint"><button id="cp">Copy the wording</button><button class="quiet" id="dl">Download</button><button class="quiet" id="pr">Print</button><button class="quiet" id="ln">Copy link</button></div><p class="fine">Tested on full 20-over chases only. It does not cover a first innings cut short or a chase that started with fewer overs; keep the usual rule for those.</p></div>${w.table.length ? `<div class="scroll"><table><thead><tr><th>After over</th><th>Chasing side ahead by</th><th>Side that batted first ahead by</th></tr></thead><tbody>${w.table.map(r => `<tr>${r.map((v, i) => i ? `<td>${v}</td>` : `<th scope="row">${v}</th>`).join('')}</tr>`).join('')}</tbody></table></div>` : ''}</div>`;
    $('#cp').onclick = e => copy(e.target, text); $('#dl').onclick = () => save('rain-rule.txt', text); $('#pr').onclick = () => print(); $('#ln').onclick = e => copy(e.target, location.href);
  }
  $('form').oninput = e => { if (e.target.id !== 'file') draw(); }; $('form').onsubmit = e => e.preventDefault(); $('#pick').onclick = () => $('#file').click();
  $('#tpl').onclick = () => save('season.csv', 'match,first,over,runs,wickets,won\nRound 1 Hawks v Owls,128,1,6,0,chase\nRound 1 Hawks v Owls,128,2,11,1,chase\nRound 2 Owls v Kites,97,1,4,0,defend\n', 'text/csv');
  $('#file').onchange = async e => {
    const F = [...e.target.files], err = $('.err'); err.textContent = ''; e.target.value = ''; if (!F.length) return;
    try { let M = [], skip = 0; for (const f of F) { const t = await f.text(); if (/\.json$/i.test(f.name)) { let j; try { j = JSON.parse(t); } catch { throw new Error(`${f.name} is not a readable JSON file.`); } const m = fromCricsheet(j); m ? M.push(m) : skip++; } else M = M.concat(parseSeason(t)); }
      const X = moments(M); if (!X.length) throw new Error(skip ? 'None of those files is a finished 20-over match without a rain rule.' : 'No match in that file has an over from 5 to 19 while the chase was still on.');
      S = X; src = `${M.length} of your matches${skip ? ` (${skip} skipped: not finished, not 20 overs, or already decided by a rain rule)` : ''}`; $('#back').hidden = false; draw(); if (M.length < 60) err.textContent = `${M.length} match${M.length === 1 ? ' is' : 'es are'} too few to trust the percentages. Treat them as a story, not a test.`; } catch (x) { err.textContent = x.message; }
  };
  $('#back').onclick = e => { S = held; src = '1,073 women’s T20s from 2025 and 2026, none of them used to set the leads'; e.target.hidden = true; $('.err').textContent = ''; draw(); }; draw();
}
