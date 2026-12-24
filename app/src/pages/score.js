import { par, clear } from '../core.js';
import * as S from '../season.js';
import { $, $$, html, esc, season, setSeason, keep, fixture, league, today, day, runs, slip, toast, store, wide, teamOptions } from '../ui.js';
import { plates, turn, cap, rope } from '../board.js';
const KEYS = ['0', '1', '2', '3', '4', '5', '6'];
export function oneOff() {
  slip('One match', '<p>For a single match, with no season to set up.</p><div class="g2"><div><label for="qa">Team</label><input id="qa" name="a" maxlength="28" required></div><div><label for="qb">Against</label><input id="qb" name="b" maxlength="28" required></div></div>', { ok: 'Go to the board', submit: v => {
    const a = v.a.trim(), b = v.b.trim(); if (!a || !b || a === b) throw new Error('Type two different team names.'); const s = season() || setSeason(S.newSeason('My matches', [], { ruleSet: true })); for (const t of [a, b]) if (!s.teams.includes(t)) s.teams.push(t); const f = S.newFixture({ a, b, date: today() }); s.fixtures.push(f); keep(); location.hash = '#/score/' + f.id; } });
}
export default function (main, { args, world, q }) {
  const look = (weather = 'fair') => world.show({ kind: 'ground', weather, hz: wide() ? .42 : .4, pavX: .8, pavS: .26, bankX: .3, bankEnd: .78, vx: .72 });
  const f = args[0] ? fixture(args[0]) : null;
  if (!f) {
    look(); const s = season(), L = s ? S.sorted(s).filter(x => x.status !== 'done') : [], slipOf = x => `<li><a href="#/score/${x.id}"><b>${esc(x.a)} v ${esc(x.b)}</b><span>${x.held ? 'Held for the reserve day' : x.status === 'live' ? 'On now' : [x.stage, day(x.date, { weekday: 'short', day: 'numeric', month: 'short' }), x.time].filter(Boolean).join(', ')}</span></a></li>`;
    html(main, `<section class="paper pickm"><h1>${L.length ? 'Which match?' : 'Nothing to score yet'}</h1>${args[0] ? '<p class="err">That match is not in this browser.</p>' : ''}${L.length ? `<ul class="slips">${L.sort((a, b) => (b.status === 'live') - (a.status === 'live')).slice(0, 8).map(slipOf).join('')}</ul>` : '<p>Set up a season and its matches appear here, or score a single match now.</p>'}<div class="row"><button class="${L.length ? 'btn' : 'go'}" id="one">Score one match</button>${s ? '<a class="btn" href="#/season">See the season</a>' : '<a class="btn" href="#/season/new">Set up a season</a>'}</div></section>`); $('#one').onclick = oneOff; if (q.has('new')) oneOff(); return;
  }
  look(); const s = season(), rule = s.rule; let arm = '';
  const change = fn => { const was = JSON.stringify(f); fn(); keep(); draw(); return () => { Object.assign(f, JSON.parse(was)); keep(); draw(true); }; };
  function setup() {
    f.checks ||= {}; const C = [['rule', `Both captains have seen the rain rule: ${rule.min} overs${rule.sure ? ' and a clear lead' : ''}. <a href="#/programme/rule">Read it</a>`], ['cutoff', 'Everyone knows the latest finishing time'], ['reserve', { reserve: 'The reserve day has a date', share: 'Both sides know points are shared if there is no result', super: 'Both sides know a Super Over settles it if there is no result' }[rule.spare]], ['charge', 'This device is charged']];
    html(main, `<section class="paper setup"><small>${esc([f.stage, day(f.date), f.place].filter(Boolean).join(', '))}</small><h1>${esc(f.a)}<i>v</i>${esc(f.b)}</h1><div class="chk"><h2>Before the toss</h2>${C.map(([k, t]) => `<label class="ck"><input type="checkbox" data-c="${k}" ${f.checks[k] ? 'checked' : ''}><span>${t}</span></label>`).join('')}</div><h2>Who bats first?</h2><div class="two"><button class="go" data-bat="a">${esc(f.a)}</button><button class="go" data-bat="b">${esc(f.b)}</button></div></section>`);
    $$('[data-c]').forEach(b => b.onchange = () => { f.checks[b.dataset.c] = b.checked; keep(); }); $$('[data-bat]').forEach(b => b.onclick = () => { f.bat = b.dataset.bat; f.status = 'live'; keep(); shell(); });
  }
  function shell() {
    const [A, B] = S.batting(f);
    html(main, `<div class="yard sc"><section class="board livb" aria-label="Scoreboard">${cap(esc(s.name), 1)}<div class="face"><div class="line1"><p class="tm"><small>Batting first</small><b style="--n:${A.length}">${esc(A)}</b></p>${plates('', 3, 'n1')}</div><div class="line1"><p class="tm"><small class="chasing"></small><b style="--n:${B.length}">${esc(B)}</b></p>${plates('', 3, 'n2')}</div>
<div class="mid"><dl><div><dt>Total</dt><dd>${plates('', 3, 'xl tot')}</dd></div><div><dt>Wickets</dt><dd>${plates('', 2, 'xl wk')}</dd></div><div><dt>Overs</dt><dd>${plates('', 4, 'xl ovs')}</dd></div><div><dt>Rain par</dt><dd>${plates('', 3, 'xl pr')}</dd></div></dl></div>
<div class="ropebox"></div><div class="this"><span>This over</span><ol></ol></div></div><div class="legs"><i></i><i></i><i></i></div></section>
<section class="rack" aria-label="Score a ball"><div class="keys"></div></section><section class="say" aria-live="polite"></section></div>`); draw();
  }
  function ball(v) {
    const i = f.inn[f.turn], b = arm + v; arm = ''; const undo = change(() => { i.log.push(b); const st = S.state(f); if (f.turn === 0 && st.over1) f.break = true; if (st.done2 && !f.result) { f.status = 'done'; f.held = false; f.result = S.finish(f); } }); if (f.status === 'done') toast(`${S.resultText(f)}. Saved in the season.`, undo);
  }
  function back() { const i = f.inn[f.turn]; if (i.log.length) change(() => { i.log.pop(); f.break = false; }); else if (f.turn === 1 && !i.base[2] && !i.base[0]) change(() => { f.turn = 0; }); else toast('Nothing to undo. Use “Fix the score” to change it.'); }
  function fix() {
    const i = f.inn[f.turn], t = S.tally(i); slip('Fix the score', `<p>Type what the scorebook says.</p><div class="g3"><div><label for="fr">Runs</label><input id="fr" name="r" inputmode="numeric" value="${t.r}"></div><div><label for="fw">Wickets</label><input id="fw" name="w" inputmode="numeric" value="${t.w}"></div><div><label for="fo">Overs</label><input id="fo" name="o" inputmode="decimal" value="${S.overs(t.n)}"></div></div>`, { submit: v => {
      const r = +v.r, w = +v.w, n = S.ballsFrom(v.o); if (!Number.isInteger(r) || r < 0 || r > 400 || v.r === '') throw new Error('Runs should be a whole number up to 400.'); if (!Number.isInteger(w) || w < 0 || w > 10 || v.w === '') throw new Error('Wickets should be from 0 to 10.'); if (!(n >= 0 && n <= 120)) throw new Error('Overs should look like 8.2 and be 20 or less.');
      const undo = change(() => { f.inn[f.turn] = { base: [r, w, n], log: [] }; const st = S.state(f); f.break = f.turn === 0 && st.over1; if (st.done2) { f.status = 'done'; f.result = S.finish(f); } }); toast('Score changed.', undo); } });
  }
  function draw(re) {
    if (f.status === 'todo') { setup(); return; } if (re && !$('.livb')) { shell(); return; }
    const [A, B] = S.batting(f), st = S.state(f), c2 = f.turn === 1, t = c2 ? st.two : st.one, done = f.status === 'done', brk = !c2 && (f.break || st.over1);
    turn($('.n1'), st.one.r || c2 ? st.one.r : '', 3); turn($('.n2'), c2 ? st.two.r : '', 3); turn($('.tot'), t.r, 3); turn($('.wk'), t.w, 2); turn($('.ovs'), S.overs(t.n), 4); $('.chasing').textContent = c2 ? `Chasing ${st.target}` : 'To bat';
    const live2 = c2 && st.two.w < 10 && st.two.n < st.end, D = live2 ? S.decide({ first: st.one.r, overs: f.overs, n: t.n, r: t.r, w: t.w, who: s.who }, rule) : null; turn($('.pr'), D ? D.par : '', 3);
    const [c, d] = D ? clear(120 - (f.overs * 6 - t.n), rule.sure || .8, s.who) : [0, 0]; html($('.ropebox'), rope(D ? { lead: D.lead, c, d, A, B } : { off: true, A, B }));
    html($('.this ol'), S.thisOver(f.inn[f.turn]).map(b => `<li class="${b[0] === 'w' ? 'w' : b === '4' || b === '6' ? 'b' : ''}" title="${S.ballName(b)}"><span class="sr">${S.ballName(b)}</span><span aria-hidden="true">${b.length > 1 ? { x: 'wd', n: 'nb', w: 'W' }[b[0]] + (+b[1] ? b[1] : '') : b === '0' ? '•' : b}</span></li>`).join('') || '<li class="none">Tap the runs after each ball</li>');
    const K = $('.keys'); if (done || brk) K.innerHTML = `<p class="rest">${done ? 'Stumps.' : 'The covers can stay off. Tea.'}</p><button class="key wide" data-do="undo">Undo the last ball</button><button class="key wide" data-do="fix">Fix the score</button>`;
    else K.innerHTML = `<p class="hint">${{ '': 'Runs off this ball', w: 'Wicket. Now tap the runs', x: 'Wide. Tap any extra runs', n: 'No ball. Tap the runs hit' }[arm]}</p>${KEYS.map(k => `<button class="key num" data-b="${k}" aria-label="${k} run${k === '1' ? '' : 's'}">${k}</button>`).join('')}<button class="key num undo" data-do="undo" aria-label="Undo the last ball">Undo</button>${[['w', 'Wicket'], ['x', 'Wide'], ['n', 'No ball']].map(([k, n]) => `<button class="key arm" data-arm="${k}" aria-pressed="${arm === k}">${n}</button>`).join('')}<button class="key wide" data-do="fix">Fix the score</button>`;
    const say = $('.say'); let h;
    if (done) h = `<h1>${esc(S.resultText(f))}.</h1><div class="row"><a class="go" href="#/report/${f.id}">Match report</a><a class="btn" href="#/season">Season table</a></div>`;
    else if (brk || !c2) h = `<h1>${brk ? `${esc(B)} need ${st.target}.` : `${esc(A)} are batting.`}</h1><p>${brk ? 'Print the par sheet now, while it is dry.' : 'The rain rule only matters in the second innings.'}</p><div class="row"><button class="${brk ? 'go' : 'btn'}" id="turn">${brk ? 'Start the chase' : 'End this innings'}</button>${brk ? `<a class="btn" href="#/call/${f.id}">Par sheet</a>` : ''}</div>`;
    else { const N = S.ahead({ first: st.one.r, n: t.n, r: t.r, w: t.w, who: s.who }, rule, 1)[0], need = st.target - t.r, left = st.end - t.n, side = D.side === 'chase' ? B : A; h = `<h1>${{ early: `Too early. ${rule.min} overs needed.`, clear: `Clear lead: ${esc(side)}.`, close: 'Too close to call.', ahead: `${esc(side)} are ahead.`, level: 'Level with par.', short: `${esc(D.ahead === 'chase' ? B : A)} are ahead.` }[D.kind] || ''}</h1><p>${esc(B)} need ${need} from ${left} ball${left === 1 ? '' : 's'}. ${N && f.overs === 20 ? (N.clear ? `At the end of over ${N.k}, ${N.clear} would be a clear lead.` : `At the end of over ${N.k}, only a win is clear.`) : ''}</p><div class="row"><a class="go rainb" href="#/call/${f.id}">It’s raining</a>${f.held ? '<span class="heldn">Reserve day: carry on from here.</span>' : ''}</div>`; }
    if (say.innerHTML !== h) html(say, h);
    $('#turn')?.addEventListener('click', () => { const u = change(() => { f.turn = 1; f.break = false; }); toast(`${B} need ${S.state(f).target} to win.`, u); });
    look(done ? 'dusk' : c2 && D && t.n > 24 ? 'storm' : 'fair');
  }
  main.onclick = e => { const b = e.target.closest('[data-b],[data-arm],[data-do]'); if (!b) return; const d = b.dataset; if (d.b != null) { ball(d.b); $(`[data-b="${d.b}"]`)?.focus({ preventScroll: true }); } else if (d.arm) { arm = arm === d.arm ? '' : d.arm; draw(); $(`[data-arm="${d.arm}"]`)?.focus({ preventScroll: true }); } else if (d.do === 'undo') { if (f.status === 'done') { change(() => { f.status = 'live'; f.result = null; const i = f.inn[f.turn]; i.log.pop(); }); } else back(); $('[data-do=undo]')?.focus({ preventScroll: true }); } else fix(); };
  const keys = e => { if (e.target.closest?.('input,textarea,select,dialog') || e.metaKey || e.ctrlKey || e.altKey || !$('.key.num')) return; if (/^[0-6]$/.test(e.key)) { ball(e.key); } else if ({ w: 1, x: 1, n: 1 }[e.key]) { arm = arm === e.key ? '' : e.key; draw(); } else if (e.key === 'Backspace') { e.preventDefault(); back(); } }; addEventListener('keydown', keys);
  f.status === 'todo' ? setup() : shell(); return () => { removeEventListener('keydown', keys); main.onclick = null; };
}
