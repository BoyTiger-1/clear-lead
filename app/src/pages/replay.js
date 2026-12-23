import { Field, leads, inked } from '../field.js';
import { par, read, unpack, winner, result } from '../core.js';
import { $, $$, html, esc, handle, wire, matches, day, runs, copy, pct } from '../ui.js';
export default async function (main, { args }) {
  html(main, '<p class="plain">Loading 3,282 matches…</p>'); const D = await matches(), M = D.rows.map(r => unpack(r, D)).reverse(), low = M.map(m => `${m.bat} ${m.chase} ${m.event} ${m.stage} ${m.date} ${m.date.slice(0, 4)}`.toLowerCase());
  const flip = m => { let n = 0, a = 0; for (let k = 5; k < 20; k++) { const o = m.overs[k]; if (!o || o[0] > m.first || o[1] > 9) continue; const l = o[0] - par(m.first, k * 6, o[1]); a++; if (l && (l > 0) !== m.won) n++; } return n; };
  M.forEach(m => { m.flip = flip(m); });
  let m = M.find(q => q.id === args[0]) || M.find(q => q.id === '1289274'), stop = Math.max(5, Math.min(20, parseInt(args[1]) || 12)), text = '', only = '', show = 60;
  html(main, `<div class="split rp"><aside class="side tarp"><h1>What if it had rained?</h1><label for="q">Team, event or year</label><input id="q" type="search" autocomplete="off" placeholder="India 2024">
<label for="kind" style="margin-top:14px">Show</label><select id="kind"><option value="">All finished matches</option><option value="turn">Matches where rain could have named the wrong team</option><option value="final">Finals</option><option value="intl">Internationals</option></select><p class="n" role="status"></p><ul class="list"></ul></aside>
<section class="stage"><canvas id="f" aria-hidden="true"></canvas><div class="mtitle"><p class="when"></p><h2 class="who"></h2></div>${handle('Rain stops play after over')}<div class="under" aria-hidden="true"></div><div class="verdict" aria-live="polite"></div><button class="share">Copy link</button></section></div>`);
  const F = new Field($('#f'), { mid: .5, span: 40, min: 5, label: 24, onStop: k => go(k), onSize: () => put() }), grip = $('.grip'), ink = inked(F, $('#f'), [$('header'), $('.mtitle'), $('.verdict')]);
  const under = $('.under'), put = () => { const x = F.x(stop); grip.style.transform = `translateX(${x}px)`; under.style.left = x + 56 + 'px'; under.hidden = F.w - x < 330; };
  function go(k, quiet) {
    stop = k; const W = winner(m), o = m.overs[k], done = k >= 20 || !o || o[0] > m.first || o[1] > 9; F.set({ worms: [{ pts: leads(m, par) }], stop: k, sides: [m.chase + ' ahead', m.bat + ' ahead'] }); put(); grip.setAttribute('aria-valuenow', k); grip.setAttribute('aria-valuetext', done ? 'match finished' : 'over ' + k);
    $('.when').textContent = [m.event, m.stage, day(m.date)].filter(Boolean).join(', '); $('.who').textContent = `${m.bat} ${m.first}, ${m.chase} chasing`; under.innerHTML = done ? '' : `<b>Under the covers</b>${esc(W)} won ${esc(result(m))}.`;
    if (done) $('.verdict').innerHTML = `<h2>${esc(W)} won ${esc(result(m))}.</h2><p>${m.flip ? `If rain had come, the rain rule would have named the wrong team at the end of ${m.flip} of the overs from 5 on.` : 'From over 5 on, the rain rule never had the wrong team ahead at the end of an over.'}</p>`;
    else { const q = read(m.first, k * 6, ...o), R = q.lead ? (q.lead > 0 ? m.chase : m.bat) : null, bad = R && R !== W, sure = q.lead >= 0 ? q.chance : 1 - q.chance;
      $('.verdict').innerHTML = `<h2 class="${bad ? 'bad' : ''}">Rain after ${k} overs: ${R ? esc(R) + ' win.' : 'a tie.'}</h2><p>${esc(m.chase)} are ${o[0]} for ${o[1]} and par is ${q.par}. ${q.clear ? 'That is a clear lead.' : `Not a clear lead: that takes ${runs(q.need)}, and this is ${Math.abs(q.lead)}.`} Teams in this spot go on to win about ${pct(sure)} of the time.</p><p class="endnote">In the end ${esc(W)} won ${esc(result(m))}.</p>`; }
    ink.sync(); if (!quiet) history.replaceState(null, '', `#/replay/${m.id}/${k}`);
  }
  function list() {
    const w = text.toLowerCase().split(/\s+/).filter(Boolean), hit = M.filter((q, i) => w.every(t => low[i].includes(t)) && (!only || (only === 'turn' ? q.flip > 0 : only === 'final' ? q.stage === 'Final' : q.intl)));
    $('.n').textContent = hit.length ? `${hit.length.toLocaleString('en-US')} match${hit.length === 1 ? '' : 'es'}` : 'No match found. Try a team name or a year on its own.';
    $('.list').innerHTML = hit.slice(0, show).map(q => `<li><button data-id="${q.id}" ${q === m ? 'aria-current="true"' : ''}><b>${esc(q.bat)} v ${esc(q.chase)}</b><span>${esc(q.event)}, ${day(q.date)}</span></button></li>`).join('') + (hit.length > show ? '<li><button class="more">Show more</button></li>' : '');
  }
  $('#q').oninput = e => { text = e.target.value; show = 60; list(); }; $('#kind').onchange = e => { only = e.target.value; show = 60; list(); };
  $('.list').onclick = e => { const b = e.target.closest('button'); if (!b) return; if (b.classList.contains('more')) { show += 100; list(); return; } m = M.find(q => q.id === b.dataset.id); $$('.list [aria-current]').forEach(x => x.removeAttribute('aria-current')); b.setAttribute('aria-current', 'true'); let k = 5; for (let j = 5; j < 20; j++) { const o = m.overs[j]; if (o && o[0] <= m.first && o[1] < 10) { const l = o[0] - par(m.first, j * 6, o[1]); if (l && (l > 0) !== m.won) { k = j; break; } } } go(k); if (innerWidth < 860) $('.stage').scrollIntoView(); };
  $('.share').onclick = e => copy(e.target, location.href.split('#')[0] + `#/replay/${m.id}/${stop}`); wire(grip, () => stop, go); go(stop, !args[0]); F.set({}, true); list();
  return () => { ink.remove(); F.destroy(); };
}
