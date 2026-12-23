import hero from '../hero.json';
import { par, clear, read, unpack, winner, result } from '../core.js';
import * as S from '../season.js';
import { $, html, esc, season, today, day, reduce, archive, setSeason, wide, league } from '../ui.js';
import { plates, turn, cap, rope, tins, wireTins, paintTins } from '../board.js';
export const loadExample = async () => { setSeason(S.example(await archive())); };
export default function (main, { world, live }) {
  const HM = hero.rows.map(r => unpack(r, hero)), m = HM[0], over = m.overs.length - 1; let stop = 6, playing = 0, seen = false, touched = false;
  const kits = [[['#1f7a4d', '#ffd23f'], '#1f2a44'], [['#20264a', '#e8eef7'], '#fff']].map(x => x[0]);
  const look = w => world.show({ kind: 'ground', weather: w, covers: w === 'rain', ...(wide() ? { hz: .372, pavX: .685, pavS: .3, bankX: -.02, vx: .5 } : { hz: .5 }), kits });
  html(main, `<div class="yard"><section class="board hero" aria-label="Scoreboard, 2024 World Cup final">${cap('Clear Lead')}
<div class="face"><div class="line1"><p class="tm"><small>Batted first</small><b>${m.bat}</b></p>${plates(m.first, 3)}</div><div class="line1 big"><p class="tm"><small>Chasing 159</small><b>${m.chase}</b></p>${plates(47, 3, 'xl r')}</div>
<dl class="side"><div><dt>Wickets</dt><dd>${plates(0, 2, 'w')}</dd></div><div><dt>Overs</dt><dd>${plates(6, 2, 'o')}</dd></div><div><dt>Rain par</dt><dd>${plates(38, 3, 'p')}</dd></div></dl>
<div class="ropebox"></div>${tins('Rain stops the match after over')}</div><div class="legs"><i></i><i></i><i></i></div></section>
<section class="say" aria-live="polite"></section>
<aside class="cover paper" aria-label="Programme"></aside></div>`);
  const T = $('.tins'), say = $('.say'); const marks = {}; for (let k = 5; k < 20; k++) { const q = read(m.first, k * 6, ...m.overs[k]); marks[k] = q.lead && (q.lead > 0) !== m.won ? 'no' : 'ok'; }
  function draw() {
    const o = m.overs[Math.min(stop, over)], done = stop >= 20, q = read(m.first, Math.min(stop, 19) * 6, ...o), [c, d] = clear(Math.min(stop, 19) * 6), W = q.lead > 0 ? m.chase : m.bat, bad = !done && W !== winner(m);
    turn($('.r'), done ? m.runs : o[0], 3); turn($('.w'), done ? m.wkts : o[1], 2); turn($('.o'), stop, 2); turn($('.p'), done ? m.first : q.par, 3);
    html($('.ropebox'), rope({ lead: done ? m.runs - m.first : q.lead, c, d, A: m.bat, B: m.chase })); paintTins(T, stop, seen ? marks : {}, done ? 'the match finished' : `rain after over ${stop}`);
    if (playing) return;
    say.innerHTML = done ? `<h1>${winner(m)} won ${result(m)}.</h1><p>Rain after six overs would have given it to South Africa. Stop a women’s T20 after five and the rain rule names the losing side <b>one time in five</b>.</p><div class="row"><button class="go" id="again">Make it rain again</button><a class="btn" href="#/practice">Try ten calls yourself</a></div>`
      : `<h1>Rain after ${stop} overs. ${W} win${touched && bad ? ', wrongly' : ''}.</h1><p>${q.lead > 0 ? `They are ${q.lead} ahead of par, the rain formula’s score.` : `${m.chase} are ${-q.lead} behind par, the rain formula’s score.`} ${q.clear ? 'That is a clear lead.' : `A clear lead is ${q.need}, so we would wait.`} ${touched ? '' : 'What if it had stayed dry?'}</p><div class="row"><button class="go" id="play">Play on and see</button><button class="btn" id="cards">Another final</button></div>`;
    $('#play')?.addEventListener('click', play); $('#again')?.addEventListener('click', () => { stop = 6; touched = false; look('rain'); draw(); $('#play').focus(); }); $('#cards')?.addEventListener('click', () => { location.hash = '#/practice/match'; });
  }
  function play() { look('storm'); say.innerHTML = '<h1>Play on.</h1><p>The covers come off.</p>'; seen = true; if (reduce()) { stop = 20; draw(); $('#again')?.focus({ preventScroll: true }); return; } const step = () => { stop++; draw(); if (stop < 20) playing = setTimeout(step, stop > 16 ? 520 : 330); else { playing = 0; look('dusk'); draw(); $('#again').focus({ preventScroll: true }); } }; playing = setTimeout(step, 700); }
  wireTins(T, () => stop, k => { clearTimeout(playing); playing = 0; touched = true; if (k === stop) { draw(); return; } stop = k; look(k >= 20 ? 'dusk' : 'rain'); if (k >= 20) seen = true; draw(); });
  function programme() {
    const s = season(), n = S.next(s, today()), f = n.f, vs = f && `<b class="vs">${esc(f.a)}<i>v</i>${esc(f.b)}</b>`, C = $('.cover'), when = f && [f.stage, day(f.date, { weekday: 'long', day: 'numeric', month: 'long' }), f.time].filter(Boolean).join(', ');
    const V = { start: ['For whoever keeps the score', '<p class="lead">Score the match, call the rain, keep the season.</p>', '<a class="go" href="#/season/new">Start my season</a><button class="btn" id="ex">Look at an example</button>'],
      rule: ['Next', '<p class="lead">Choose your league’s rain rule before the first match.</p>', '<a class="go" href="#/programme/rule">Choose the rule</a>'], live: ['On now', vs, `<a class="go" href="#/score/${f?.id}">Carry on scoring</a>`], held: ['Held over', vs + '<p>Waiting for the reserve day.</p>', `<a class="go" href="#/score/${f?.id}">Finish it</a>`],
      today: ['Today', vs + `<p>${when}</p>`, `<a class="go" href="#/score/${f?.id}">Get ready</a>`], late: ['No result yet', vs + `<p>${when}</p>`, `<a class="go" href="#/score/${f?.id}">Score it now</a><a class="btn" href="#/season">Enter the result</a>`], soon: ['Next match', vs + `<p>${when}</p>`, `<a class="go" href="#/score/${f?.id}">Get ready</a>`],
      empty: ['Next', '<p class="lead">Your season has no matches yet.</p>', '<a class="go" href="#/season">Add a match</a>'], over: ['All played', `<p class="lead">${esc(s ? S.table(s)[0].team : '')} finish top.</p>`, '<a class="go" href="#/season">See the table</a>'] }[n.do];
    const L = league(), done = s?.fixtures.filter(x => x.status === 'done').length;
    html(C, `<header><small>${s ? esc(s.name) : 'Official score card'}</small><h2>Match Day</h2></header><svg class="halft" viewBox="0 0 300 150" preserveAspectRatio="xMidYMid slice" aria-hidden="true"><rect width="300" height="150" fill="#e2705f"/><g fill="#f9cfc4" opacity=".55">${Array.from({ length: 13 }, (_, i) => `<path d="M150 150L${-60 + i * 35} -20L${-44 + i * 35} -20Z"/>`).join('')}</g><path d="M52 104a98 98 0 0 1 196 0q-14-15-33 0-16-15-32 0-16-15-33 0-16-15-33 0-16-15-32 0-18-15-33 0z" fill="#1f2a44"/><path d="M118 104q-2-62 32-96 34 34 32 96-16-15-32 0-16-15-32 0z" fill="#ffd23f"/><path d="M150 6v-6M150 100v50" stroke="#1f2a44" stroke-width="5"/><circle cx="216" cy="132" r="15" fill="#8f1d2c"/><path d="M210 119q9 13 0 26M222 119q-9 13 0 26" stroke="#f9cfc4" stroke-width="2" fill="none"/></svg><div class="cin"><small>${V[0]}</small>${V[1]}<div class="row">${V[2]}</div></div><footer>${s ? `<a href="#/season">${done} of ${s.fixtures.length} played</a><a href="#/programme/rule">${L.min} overs${L.sure ? ' + clear lead' : ''}</a>` : '<a href="#/programme/learn">New to cricket? Start here</a>'}</footer>`);
    const ex = $('#ex'); if (ex) ex.onclick = async () => { ex.disabled = true; ex.textContent = 'Opening…'; try { await loadExample(); if (live()) programme(); } catch (e) { ex.disabled = false; ex.textContent = 'Try again'; } };
  }
  look('rain'); draw(); programme(); setTimeout(() => { if (live()) archive().catch(() => {}); }, 1500);
  return () => clearTimeout(playing);
}
