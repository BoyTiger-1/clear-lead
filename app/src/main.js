import '@fontsource/bevan/latin-400.css';
import '@fontsource/league-gothic/latin-400.css';
import '@fontsource-variable/cabin/wght.css';
import './style.css';
import { $, $$, esc } from './ui.js';
import * as world from './world.js';
const P = { '': () => import('./pages/ground.js'), score: () => import('./pages/score.js'), call: () => import('./pages/call.js'), season: () => import('./pages/season.js'), practice: () => import('./pages/practice.js'), programme: () => import('./pages/programme.js'), report: () => import('./pages/report.js') };
const titles = { '': '', score: 'Score', call: 'Rain call', season: 'Season', practice: 'Practice', programme: 'Programme', report: 'Match report' };
// Addresses from the first version still work.
const old = { desk: 'call', replay: 'practice/match', league: 'programme/rule', proof: 'programme/proof', real: 'programme/calls', learn: 'programme/learn' };
let clean, id = 0, current;
async function route(first) {
  const [path, q] = location.hash.replace(/^#\/?/, '').split('?'), bits = path.split('/'); if (bits[0] === 'main') return;
  if (old[bits[0]]) { history.replaceState(null, '', '#/' + [old[bits[0]], ...bits.slice(1)].join('/') + (q ? '?' + q : '')); return route(first); }
  const [name, ...raw] = bits, me = ++id, main = $('#main'), args = raw.map(a => { try { return decodeURIComponent(a); } catch { return ''; } }), ctx = { args, q: new URLSearchParams(q || ''), world, live: () => me === id };
  $$('nav a').forEach(a => { const on = a.getAttribute('href') === '#/' + (name === 'report' ? 'season' : name); on ? a.setAttribute('aria-current', 'page') : a.removeAttribute('aria-current'); }); document.title = titles[name] ? `${titles[name]} · Clear Lead` : 'Clear Lead'; delete main.dataset.ready;
  const sorry = (h, p) => { world.show({ kind: 'ground', weather: 'rain', covers: true }); main.className = 'sorry'; main.innerHTML = `<div class="paper"><h1>${h}</h1>${p}</div>`; };
  try {
    if (!P[name]) { clean?.(); clean = null; sorry('There is no page here.', '<p>The covers are on. Try the ground instead.</p><p><a class="go" href="#/">Back to the ground</a></p>'); main.dataset.ready = 'missing'; return; }
    const m = await P[name](); if (me !== id) return; clean?.(); clean = null; main.className = 'p-' + (name || 'ground'); const done = await m.default(main, ctx); if (me !== id) { done?.(); return; } clean = done;
  } catch (e) { if (me !== id) return; console.warn(e); sorry('This page did not load.', `<p>${esc(e.message)}</p><p><button class="go" id="again">Try again</button></p>`); $('#again').onclick = () => route(); return; }
  main.dataset.ready = name || 'ground'; const key = name + (name === 'programme' ? args[0] : ''); if (!first && current !== key) { scrollTo(0, 0); main.focus({ preventScroll: true }); } current = key;
}
addEventListener('hashchange', () => route()); route(true);
