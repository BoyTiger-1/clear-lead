import { $, html } from '../ui.js';
const T = { rule: ['Our rule', () => import('./rule.js')], proof: ['The proof', () => import('./proof.js')], calls: ['Real calls', () => import('./calls.js')], learn: ['New to cricket?', () => import('./learn.js')] };
export default async function (main, ctx) {
  const on = T[ctx.args[0]] ? ctx.args[0] : 'rule'; ctx.world.show({ kind: 'bench', weather: 'dusk' });
  html(main, `<div class="book"><p class="tabs">${Object.entries(T).map(([k, v]) => `<a href="#/programme/${k}" ${k === on ? 'aria-current="page"' : ''}>${v[0]}</a>`).join('')}</p><article class="paper pg pg-${on}"><header class="mast"><span>Clear Lead</span><b aria-hidden="true">Match Day Programme</b><span>${T[on][0]}</span></header><div class="pgc"><p>Turning the page…</p></div></article></div>`);
  const m = await T[on][1](); if (!ctx.live()) return; return m.default($('.pgc'), ctx);
}
