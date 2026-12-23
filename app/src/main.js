import '@fontsource-variable/host-grotesk/index.css';
import './style.css';
import { $, $$, esc } from './ui.js';
const pages = { '': () => import('./pages/home.js'), replay: () => import('./pages/replay.js'), desk: () => import('./pages/desk.js'), league: () => import('./pages/league.js'), real: () => import('./pages/real.js'), proof: () => import('./pages/proof.js'), learn: () => import('./pages/learn.js') };
const titles = { '': 'Clear Lead', replay: 'Replay a match', desk: 'Rain desk', league: 'Write the rule', real: 'Real calls', proof: 'Proof', learn: 'New to cricket?' };
let clean, turn = 0, current;
async function route(first) {
  const [path, q] = location.hash.replace(/^#\/?/, '').split('?'), [name, ...args] = path.split('/'), id = ++turn, main = $('#main'), opts = { args: args.map(a => { try { return decodeURIComponent(a); } catch { return ''; } }), q: new URLSearchParams(q || '') };
  if (name === 'main') return;
  $$('nav a').forEach(a => a.getAttribute('href') === '#/' + name ? a.setAttribute('aria-current', 'page') : a.removeAttribute('aria-current')); document.title = titles[name] && name ? `${titles[name]} · Clear Lead` : 'Clear Lead';
  let r; delete main.dataset.ready;
  try {
    if (!pages[name]) { clean?.(); clean = null; main.className = 'plain'; main.innerHTML = `<h1>There is no page here.</h1><p><a href="#/">Go to the start</a></p>`; main.dataset.ready = 'missing'; return; }
    const m = await pages[name](); if (id !== turn) return; clean?.(); clean = null; main.className = 'p-' + (name || 'home'); r = await m.default(main, opts); if (id !== turn) { r?.(); return; } clean = r;
  } catch (e) { console.warn(e); main.className = 'plain'; main.innerHTML = `<h1>This page did not load.</h1><p>${esc(e.message)}</p><p><button id="again">Try again</button></p>`; $('#again').onclick = () => route(); return; }
  main.dataset.ready = name || 'home'; if (!first && current !== name) { scrollTo(0, 0); main.focus({ preventScroll: true }); } current = name;
}
addEventListener('hashchange', () => route()); route(true);
