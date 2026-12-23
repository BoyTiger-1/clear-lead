// Rain rule maths. No page code here, so the tests can run it in Node.

// Duckworth/Lewis Standard Edition: percent of a 50-over innings still available.
// Row = overs left (0-20), column = wickets lost (0-9).
export const DL = [
  [0, 0, 0, 0, 0, 0, 0, 0, 0, 0],
  [3.6, 3.6, 3.6, 3.6, 3.6, 3.5, 3.5, 3.4, 3.2, 2.5],
  [7.2, 7.1, 7.1, 7.0, 7.0, 6.8, 6.6, 6.2, 5.5, 3.7],
  [10.6, 10.5, 10.4, 10.3, 10.2, 9.9, 9.5, 8.7, 7.2, 4.2],
  [13.9, 13.8, 13.7, 13.5, 13.2, 12.7, 12.0, 10.7, 8.4, 4.5],
  [17.2, 17.0, 16.8, 16.5, 16.1, 15.4, 14.3, 12.5, 9.4, 4.6],
  [20.3, 20.1, 19.8, 19.4, 18.8, 17.8, 16.4, 13.9, 10.1, 4.6],
  [23.4, 23.1, 22.7, 22.2, 21.4, 20.1, 18.2, 15.2, 10.5, 4.7],
  [26.4, 26.0, 25.5, 24.8, 23.8, 22.3, 19.9, 16.2, 10.9, 4.7],
  [29.3, 28.9, 28.2, 27.4, 26.1, 24.2, 21.4, 17.1, 11.2, 4.7],
  [32.1, 31.6, 30.8, 29.8, 28.3, 26.1, 22.8, 17.9, 11.4, 4.7],
  [34.9, 34.2, 33.4, 32.1, 30.4, 27.8, 24.0, 18.5, 11.5, 4.7],
  [37.6, 36.8, 35.8, 34.3, 32.3, 29.4, 25.1, 19.0, 11.6, 4.7],
  [40.2, 39.3, 38.1, 36.5, 34.2, 30.8, 26.1, 19.5, 11.7, 4.7],
  [42.7, 41.7, 40.4, 38.5, 35.9, 32.2, 27.0, 19.9, 11.8, 4.7],
  [45.2, 44.1, 42.6, 40.5, 37.6, 33.5, 27.8, 20.2, 11.8, 4.7],
  [47.6, 46.3, 44.7, 42.3, 39.1, 34.7, 28.5, 20.5, 11.8, 4.7],
  [49.9, 48.5, 46.7, 44.1, 40.6, 35.8, 29.2, 20.7, 11.9, 4.7],
  [52.2, 50.7, 48.6, 45.9, 42.0, 36.8, 29.8, 20.9, 11.9, 4.7],
  [54.4, 52.8, 50.5, 47.5, 43.4, 37.7, 30.3, 21.1, 11.9, 4.7],
  [56.6, 54.8, 52.4, 49.1, 44.6, 38.6, 30.8, 21.2, 11.9, 4.7],
];

/** Percent of resources left with this many balls to go and wickets down. */
export function left(balls, wkts) {
  if (wkts >= 10 || balls <= 0) return 0;
  const o = Math.min(balls, 120) / 6, a = Math.floor(o), f = o - a;
  return f ? DL[a][wkts] * (1 - f) + DL[a + 1][wkts] * f : DL[a][wkts];
}

/** Score that would be level if play stopped now. `overs` is what the chasing side was given at the start. */
export function par(first, bowled, wkts, overs = 20) {
  const all = left(120, 0), had = left(overs * 6, 0);
  return Math.floor(first * (had - left(overs * 6 - bowled, wkts)) / all + 1e-9);
}

/** Runs needed to win when the chase starts with fewer overs. */
export const target = (first, overs = 20) => Math.floor(first * left(overs * 6, 0) / left(120, 0) + 1e-9) + 1;

// Chance the chasing side goes on to win, from its lead over par and the overs left.
// Fitted by analysis/evaluate.py on finished matches up to the end of 2024.
export const FIT = {
  women: [0.32288070, -0.43121692, 3.11726695, -4.31662640, 2.56101602],
  men: [0.55152753, -0.78866833, 2.72037117, -4.79805934, 3.49223032],
};

export function chance(lead, bowled, who = 'women') {
  const b = FIT[who], u = (120 - bowled) / 120, m = lead / 10;
  return 1 / (1 + Math.exp(-(b[0] + b[1] * u + (b[2] + b[3] * u + b[4] * u * u) * m)));
}

/** Smallest lead [chasing side, defending side] at which the leader wins at least `sure` of the time. */
export function clear(bowled, sure = .8, who = 'women') {
  const b = FIT[who], u = (120 - bowled) / 120, lc = Math.log(sure / (1 - sure)), a = b[0] + b[1] * u, s = (b[2] + b[3] * u + b[4] * u * u) / 10;
  return [Math.max(1, Math.ceil((lc - a) / s - 1e-9)), Math.max(1, Math.ceil((lc + a) / s - 1e-9))];
}

/** The answer for one moment in a chase. lead > 0 means the chasing side is ahead. */
export function read(first, bowled, runs, wkts, sure = .8, who = 'women') {
  const p = par(first, bowled, wkts), lead = runs - p, [c, d] = clear(bowled, sure, who);
  return { par: p, lead, need: lead >= 0 ? c : d, clear: lead >= c || -lead >= d, chance: chance(lead, bowled, who) };
}

/** Unpack one row of matches.json. overs[k] = [runs, wickets] after over k; overs[0] = [0, 0]. */
export function unpack(r, D) {
  const o = [[0, 0]]; for (let i = 0; i < r[12].length; i += 2) o.push([r[12][i], r[12][i + 1]]);
  return { id: r[0], date: r[1], event: D.events[r[2]], stage: r[3], bat: D.teams[r[4]], chase: D.teams[r[5]], first: r[6], firstWkts: r[7], runs: r[8], wkts: r[9], balls: r[10], won: !!r[11], overs: o, intl: !!r[13] };
}
export const winner = m => m.won ? m.chase : m.bat;
export function result(m) {
  if (!m.won) { const n = m.first - m.runs; return `by ${n} run${n === 1 ? '' : 's'}`; }
  const w = 10 - m.wkts, b = 120 - m.balls; return `by ${w} wicket${w === 1 ? '' : 's'}` + (b > 0 ? `, with ${b} ball${b === 1 ? '' : 's'} left` : '');
}

/** Every moment a match could have been called: overs 5 to 19 while the chase is alive. */
export function moments(ms) {
  const s = [];
  ms.forEach((m, i) => { for (let k = 5; k < 20; k++) { const o = m.overs[k]; if (!o || o[0] > m.first || o[1] >= 10 || m.first >= 255) continue; s.push({ i, k, lead: o[0] - par(m.first, k * 6, o[1]), won: m.won }); } });
  return s;
}
const bad = s => s.lead === 0 ? .5 : (s.lead > 0) !== s.won ? 1 : 0;

/** Try a rule: no result before `min` overs, and (if `sure` is set) none without a clear lead. */
export function tryRule(S, { min = 5, sure = 0, who = 'women' } = {}) {
  const need = {}; let called = 0, wrong = 0;
  for (const s of S) {
    if (s.k < min) continue;
    if (sure) { const [c, d] = need[s.k] ??= clear(s.k * 6, sure, who); if (!(s.lead >= c || -s.lead >= d)) continue; }
    called++; wrong += bad(s);
  }
  return { n: S.length, called: S.length ? called / S.length : 0, wrong: S.length ? wrong / S.length : 0 };
}

/** Parse a season sheet: match,first,over,runs,wickets,won  (won = chase or defend). Throws a readable Error. */
export function parseSeason(text) {
  const L = text.replace(/^\uFEFF/, '').split(/\r?\n/).map(l => l.trim()).filter(Boolean); if (L.length < 2) throw new Error('The file is empty.');
  const h = L[0].toLowerCase().split(',').map(s => s.trim()), at = n => h.indexOf(n), miss = ['match', 'first', 'over', 'runs', 'wickets', 'won'].filter(n => at(n) < 0);
  if (miss.length) throw new Error(`The first line needs a column called ${miss.join(', ')}.`);
  const M = new Map();
  L.slice(1).forEach((l, i) => {
    const c = l.split(',').map(s => s.trim()), n = k => { const v = Number(c[at(k)]); if (c[at(k)] === '' || c[at(k)] === undefined || !Number.isInteger(v) || v < 0) throw new Error(`Line ${i + 2}: ${k} should be a whole number, but it is "${c[at(k)] ?? ''}".`); return v; };
    const id = c[at('match')], won = (c[at('won')] || '').toLowerCase(); if (!/^(chase|defend)$/.test(won)) throw new Error(`Line ${i + 2}: won should be "chase" or "defend".`);
    const first = n('first'), over = n('over'), runs = n('runs'), w = n('wickets');
    if (over < 1 || over > 20) throw new Error(`Line ${i + 2}: over should be between 1 and 20.`); if (w > 10) throw new Error(`Line ${i + 2}: wickets cannot be more than 10.`);
    const m = M.get(id) || { id, first, won: won === 'chase', overs: [[0, 0]] }; if (m.first !== first || m.won !== (won === 'chase')) throw new Error(`Line ${i + 2}: match ${id} has two different first scores or results.`);
    m.overs[over] = [runs, w]; M.set(id, m);
  });
  return [...M.values()];
}

/** Read one Cricsheet JSON match, or return null if it is not a finished 20-over match. */
export function fromCricsheet(d) {
  const i = d.info, o = i?.outcome, inn = (d.innings || []).filter(x => !x.super_over); if (!i || i.overs !== 20 || inn.length !== 2 || !o?.winner || !o.by || o.method) return null;
  const play = x => { let r = 0, w = 0, n = 0; const ends = [[0, 0]]; for (const ov of x.overs || []) for (const b of ov.deliveries) { const e = b.extras || {}, legal = !('wides' in e || 'noballs' in e); r += b.runs.total; w += (b.wickets || []).filter(k => !/^retired (hurt|not out)$/.test(k.kind)).length; if (legal && ++n % 6 === 0) ends[n / 6] = [r, w]; } return { r, w, n, ends }; };
  const a = play(inn[0]), b = play(inn[1]); if (a.w < 10 && a.n < 119) return null;
  return { id: `${i.dates[0]} ${inn[0].team} v ${inn[1].team}`, first: a.r, won: o.winner === inn[1].team, overs: b.ends };
}

export const ruleText = ({ min, sure, who = 'women', spare }) => {
  const t = []; for (let k = min; k < 20; k++) { const [c, d] = clear(k * 6, sure || .8, who); t.push([k, c, d]); }
  const end = { reserve: 'the match continues on the reserve day from the point where it stopped', share: 'the match is a no result and the points are shared', super: 'the result is decided by a Super Over, if one can be played; otherwise the match is a no result' }[spare];
  return { head: `If rain ends the match during the second innings, a result stands only if the side batting second has faced at least ${min} overs${sure ? ' and one side has a clear lead' : ''}.`, body: sure ? `A side has a clear lead when it is ahead of the DLS par score by at least the number of runs shown for that over. If neither side has a clear lead, ${end}.` : `Otherwise, ${end}.`, table: sure ? t : [] };
};
