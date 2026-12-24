// A league season: fixtures, the ball log, results, the table and the files that leave the app. No page code.
import { par, target, clear, chance } from './core.js';

export const RULE = { min: 5, sure: .8, spare: 'reserve' };
export const uid = () => Math.random().toString(36).slice(2, 9);
export const newSeason = (name, teams, o = {}) => ({ v: 1, name, teams, who: 'women', rule: { ...RULE }, ruleSet: false, fixtures: [], ...o });
export const newFixture = o => ({ id: uid(), date: '', time: '', place: '', a: '', b: '', stage: '', status: 'todo', bat: null, inn: [{ base: [0, 0, 0], log: [] }, { base: [0, 0, 0], log: [] }], turn: 0, overs: 20, result: null, call: null, ...o });

// ---- scoring ----
// Balls are short strings. '4' = four runs, 'x1' = wide plus one more, 'n4' = no ball hit for four, 'w0' = wicket and no run.
export const BALL = /^[xnw]?[0-6]$/;
export function tally({ base, log }) {
  let [r, w, n] = base;
  for (const b of log) { const t = b[0], v = +b.at(-1); r += v; if (t === 'x' || t === 'n') r++; else n++; if (t === 'w') w++; }
  return { r, w, n };
}
export const overs = n => n % 6 ? `${Math.floor(n / 6)}.${n % 6}` : `${n / 6}`;
export const ballsFrom = s => { const m = String(s).trim().match(/^(\d{1,2})(?:\.([0-5]))?$/); return m ? +m[1] * 6 + +(m[2] || 0) : NaN; };
export const ballName = b => ({ x: 'wide', n: 'no ball', w: 'wicket' }[b[0]] || '') + (b.length > 1 ? (+b[1] ? ` and ${b[1]}` : '') : b);

/** Balls of the over in progress (or the one just finished). */
export function thisOver({ base, log }) {
  let n = base[2], cur = [];
  for (const b of log) { if (n % 6 === 0 && cur.some(x => !/^[xn]/.test(x))) cur = []; cur.push(b); if (!/^[xn]/.test(b)) n++; }
  return cur;
}
export const batting = f => f.bat ? [f[f.bat], f[f.bat === 'a' ? 'b' : 'a']] : [f.a, f.b];
/** Where a match stands. */
export function state(f) {
  const one = tally(f.inn[0]), two = tally(f.inn[1]), T = target(one.r, f.overs), end = f.overs * 6;
  const over1 = one.w >= 10 || one.n >= 120, done2 = f.turn === 1 && (two.r >= T || two.w >= 10 || two.n >= end);
  return { one, two, target: T, over1, done2, end };
}
export function finish(f) {
  const s = state(f), side = f.bat, other = side === 'a' ? 'b' : 'a';
  if (s.two.r >= s.target) return { winner: other, how: `by ${10 - s.two.w} wicket${s.two.w === 9 ? '' : 's'}` };
  const by = s.target - 1 - s.two.r; return by ? { winner: side, how: `by ${by} run${by === 1 ? '' : 's'}` } : { winner: 'tie', how: '' };
}

// ---- the rain call ----
/** What the league's rule says if the chase ends here. side: 'chase', 'bat' or null. */
export function decide({ first, overs: ov = 20, n, r, w, who = 'women', official = null }, rule = RULE) {
  const T = target(first, ov), P = official ?? par(first, n, w, ov), lead = r - P, ahead = lead > 0 ? 'chase' : lead < 0 ? 'bat' : null;
  const eq = 120 - (ov * 6 - n), [c, d] = clear(eq, rule.sure || .8, who), need = lead >= 0 ? c : d, p = chance(lead, eq, who);
  const out = { target: T, par: P, lead, need, ahead, chance: lead >= 0 ? p : 1 - p, side: null };
  if (r >= T) return { ...out, kind: 'won', side: 'chase' };
  if (n < rule.min * 6) return { ...out, kind: 'early' };
  if (ov < 20) return { ...out, kind: 'short', side: ahead };
  if (!rule.sure) return { ...out, kind: ahead ? 'ahead' : 'level', side: ahead };
  return Math.abs(lead) >= need ? { ...out, kind: 'clear', side: ahead } : { ...out, kind: 'close' };
}
/** Chances over the rest of the chase: what the next few overs must bring for a clear lead, if no more wickets fall. */
export function ahead({ first, n, r, w, who = 'women' }, rule = RULE, count = 3) {
  const T = target(first), out = [];
  for (let k = Math.floor(n / 6) + 1; k < 20 && out.length < count; k++) { if (k < rule.min) continue; const p = par(first, k * 6, w), z = p + (rule.sure ? clear(k * 6, rule.sure, who)[0] : 1); out.push({ k, par: p, clear: z >= T ? null : z, runs: Math.max(0, Math.min(z, T) - r) }); }
  return out;
}

// ---- season ----
export function roundRobin(teams, start, every = 7, time = '10:00') {
  const t = [...teams]; if (t.length % 2) t.push(null); const n = t.length, out = [], d = new Date(start + 'T12:00:00Z');
  for (let r = 0; r < n - 1; r++) { for (let i = 0; i < n / 2; i++) { const a = t[i], b = t[n - 1 - i]; if (a && b) out.push(newFixture({ date: d.toISOString().slice(0, 10), time, a: r % 2 ? b : a, b: r % 2 ? a : b })); } t.splice(1, 0, t.pop()); d.setUTCDate(d.getUTCDate() + every); }
  return out;
}
/** Runs and balls for net run rate, by ICC rule 16.10.7 (Women's T20 World Cup 2026 playing conditions). null if the match does not count. */
export function rateFigures(f) {
  if (f.status !== 'done' || !f.result || f.result.winner === 'nr' || !f.bat) return null;
  const one = tally(f.inn[0]), two = tally(f.inn[1]), first = f.bat, second = first === 'a' ? 'b' : 'a', quota = f.overs * 6;
  if (!one.n || !two.n) return null;
  const T = target(one.r, f.overs), c = f.result.rain && f.call, rained = !!c && c.kind !== 'won' && two.r < T;
  // A chase that ended short of the target without rain was bowled out (or ran out of fit batters): it counts the full quota.
  let t1 = { r: one.r, b: 120 }; const t2 = { r: two.r, b: two.w >= 10 || (!rained && two.r < T) ? quota : two.n };
  if (rained) t1 = { r: c.par, b: two.n }; // stopped by rain: par off the same balls
  else if (f.overs < 20) t1 = { r: T - 1, b: quota }; // a shortened chase: target less one off the chase's overs
  return { [first]: { rf: t1.r, bf: t1.b, ra: t2.r, ba: t2.b }, [second]: { rf: t2.r, bf: t2.b, ra: t1.r, ba: t1.b }, rained };
}
export const rate = x => x.bf && x.ba ? x.rf / (x.bf / 6) - x.ra / (x.ba / 6) : null;
export const rateText = v => v == null ? '–' : (v > 0 ? '+' : v < 0 ? '−' : '') + Math.abs(v).toFixed(3);
export function table(s) {
  const T = new Map(s.teams.map(n => [n, { team: n, p: 0, w: 0, l: 0, t: 0, nr: 0, pts: 0, rf: 0, bf: 0, ra: 0, ba: 0, nrr: null }]));
  for (const f of s.fixtures) { if (f.status !== 'done' || !f.result || f.stage) continue; const A = T.get(f.a), B = T.get(f.b); if (!A || !B) continue; A.p++; B.p++; const x = f.result.winner; if (x === 'a' || x === 'b') { const [W, L] = x === 'a' ? [A, B] : [B, A]; W.w++; W.pts += 2; L.l++; } else { const k = x === 'tie' ? 't' : 'nr'; A[k]++; B[k]++; A.pts++; B.pts++; }
    const g = rateFigures(f); if (g) for (const [k, X] of [['a', A], ['b', B]]) for (const q of ['rf', 'bf', 'ra', 'ba']) X[q] += g[k][q]; }
  for (const x of T.values()) x.nrr = rate(x);
  const n = v => v ?? -Infinity;
  return [...T.values()].sort((a, b) => b.pts - a.pts || b.w - a.w || (n(b.nrr) - n(a.nrr) || 0) || a.team.localeCompare(b.team));
}
/** League matches with a result but no score, so left out of net run rate. */
export const unscored = s => s.fixtures.filter(f => f.status === 'done' && f.result && !f.stage && f.result.winner !== 'nr' && !rateFigures(f)).length;
export const sorted = s => [...s.fixtures].sort((a, b) => (a.date + a.time).localeCompare(b.date + b.time));
/** The one thing to do next. */
export function next(s, today) {
  if (!s) return { do: 'start' };
  const L = sorted(s), live = L.find(f => f.status === 'live' && !f.held), held = L.find(f => f.held);
  if (live) return { do: 'live', f: live }; if (held) return { do: 'held', f: held };
  if (!s.ruleSet) return { do: 'rule' };
  const now = L.find(f => f.status === 'todo' && f.date === today); if (now) return { do: 'today', f: now };
  const late = L.filter(f => f.status === 'todo' && f.date && f.date < today).at(-1), soon = L.find(f => f.status === 'todo' && (!f.date || f.date > today));
  if (late) return { do: 'late', f: late }; if (soon) return { do: 'soon', f: soon };
  return { do: L.length ? 'over' : 'empty' };
}
export const resultText = f => { const r = f.result; if (!r) return ''; return r.winner === 'nr' ? 'No result' : r.winner === 'tie' ? 'Tied' : `${f[r.winner]} won${r.how ? ' ' + r.how : ''}`; };

// ---- files and links ----
const ics = s => String(s).replace(/[\\;,]/g, c => '\\' + c).replace(/\n/g, '\\n');
const fold = l => { const out = []; let cur = '', size = 0; for (const c of l) { const b = new TextEncoder().encode(c).length; if (size + b > 73) { out.push(cur); cur = ' '; size = 1; } cur += c; size += b; } return [...out, cur].join('\r\n'); };
export function calendar(s, stamp = new Date()) {
  const at = stamp.toISOString().replace(/[-:]|\.\d+/g, ''), L = ['BEGIN:VCALENDAR', 'VERSION:2.0', 'PRODID:-//Clear Lead//Season//EN', 'CALSCALE:GREGORIAN'];
  for (const f of sorted(s)) { if (!f.date || f.status === 'done') continue; const d = f.date.replace(/-/g, '');
    L.push('BEGIN:VEVENT', `UID:${f.id}@clear-lead`, `DTSTAMP:${at}`); if (f.time) L.push(`DTSTART:${d}T${f.time.replace(':', '')}00`, 'DURATION:PT3H30M'); else L.push(`DTSTART;VALUE=DATE:${d}`);
    L.push(`SUMMARY:${ics(`${f.a} v ${f.b}`)}`, ...(f.place ? [`LOCATION:${ics(f.place)}`] : []), `DESCRIPTION:${ics(`${s.name}. Show both captains the rain rule before the toss and print the par sheet at the break.`)}`, 'BEGIN:VALARM', 'ACTION:DISPLAY', 'TRIGGER:-P1D', `DESCRIPTION:${ics(`Tomorrow: ${f.a} v ${f.b}. Charge the tablet and check the forecast.`)}`, 'END:VALARM', 'END:VEVENT'); }
  return [...L, 'END:VCALENDAR'].map(fold).join('\r\n') + '\r\n';
}
const b64 = s => btoa(String.fromCharCode(...new TextEncoder().encode(s))).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
const unb64 = s => new TextDecoder().decode(Uint8Array.from(atob(s.replace(/-/g, '+').replace(/_/g, '/')), c => c.charCodeAt(0)));
/** A short copy of the season for a link: teams, rule, fixtures and results, without the ball log. */
export function pack(s) {
  const i = n => s.teams.indexOf(n);
  return b64(JSON.stringify([1, s.name, s.teams, [s.rule.min, s.rule.sure, s.rule.spare], s.who, s.fixtures.map(f => [i(f.a), i(f.b), f.date, f.time, f.place, f.stage, f.status === 'done' ? [f.result.winner, f.result.how, f.result.rain ? 1 : 0] : 0])]));
}
export function open(code) {
  let j; try { j = JSON.parse(unb64(code)); } catch { throw new Error('That link is damaged. Ask for it again.'); }
  const s = newSeason(String(j[1]), (j[2] || []).map(String), { rule: { min: j[3]?.[0], sure: j[3]?.[1], spare: j[3]?.[2] }, who: j[4], ruleSet: true });
  s.fixtures = (j[5] || []).map(q => newFixture({ a: s.teams[q[0]], b: s.teams[q[1]], date: q[2], time: q[3], place: q[4], stage: q[5], ...(q[6] ? { status: 'done', result: { winner: q[6][0], how: q[6][1], rain: !!q[6][2] } } : {}) }));
  return check(s);
}
/** Check a season that came from a file or a link. Throws a readable Error. */
export function check(s) {
  const bad = m => { throw new Error(`That is not a Clear Lead season: ${m}.`); }, str = x => typeof x === 'string';
  if (!s || typeof s !== 'object' || !str(s.name)) bad('it has no name'); if (!Array.isArray(s.teams) || s.teams.length < 2 || !s.teams.every(str)) bad('it needs two or more teams'); if (!Array.isArray(s.fixtures)) bad('it has no fixtures');
  const R = s.rule || {}, rule = { min: Number.isInteger(R.min) && R.min >= 5 && R.min <= 15 ? R.min : 5, sure: R.sure === 0 || (R.sure >= .6 && R.sure <= .95) ? R.sure : .8, spare: ['reserve', 'share', 'super'].includes(R.spare) ? R.spare : 'reserve' };
  const inn = x => ({ base: Array.isArray(x?.base) && x.base.length === 3 && x.base.every(v => Number.isInteger(v) && v >= 0) ? x.base : [0, 0, 0], log: Array.isArray(x?.log) ? x.log.filter(b => str(b) && BALL.test(b)) : [] });
  const fixtures = s.fixtures.map((f, i) => { if (!s.teams.includes(f.a) || !s.teams.includes(f.b)) bad(`match ${i + 1} has a team that is not in the league`); const res = f.result && ['a', 'b', 'tie', 'nr'].includes(f.result.winner) ? { ...f.result, how: String(f.result.how || '') } : null;
    return newFixture({ ...f, id: str(f.id) && /^[\w-]{1,20}$/.test(f.id) ? f.id : uid(), date: /^\d{4}-\d\d-\d\d$/.test(f.date) ? f.date : '', time: /^\d\d:\d\d$/.test(f.time) ? f.time : '', place: String(f.place || ''), stage: String(f.stage || ''), status: res ? 'done' : f.status === 'live' ? 'live' : 'todo', result: res, bat: ['a', 'b'].includes(f.bat) ? f.bat : null, turn: f.turn === 1 ? 1 : 0, overs: Number.isInteger(f.overs) && f.overs >= 5 && f.overs <= 20 ? f.overs : 20, inn: [inn(f.inn?.[0]), inn(f.inn?.[1])] }); });
  return { v: 1, name: s.name, teams: s.teams, who: s.who === 'men' ? 'men' : 'women', rule, ruleSet: s.ruleSet !== false, sample: !!s.sample, today: /^\d{4}-\d\d-\d\d$/.test(s.today) ? s.today : undefined, fixtures };
}
/** A side's score as the scorebook writes it, e.g. 131/6 (20). */
export function scoreOf(f, side) {
  if (!f.bat || f.status === 'todo') return ''; const i = f.inn[f.bat === side ? 0 : 1], t = tally(i); if (!t.n && !t.r && !t.w) return '';
  return `${t.r}/${t.w} (${overs(t.n)})`;
}
export const csv = s => ['date,time,place,team A,team B,stage,team A score,team B score,result,decided by rain', ...sorted(s).map(f => [f.date, f.time, f.place, f.a, f.b, f.stage, scoreOf(f, 'a'), scoreOf(f, 'b'), resultText(f), f.result?.rain ? 'yes' : ''].map(v => { v = String(v ?? ''); if (/^[=+\-@\t]/.test(v)) v = "'" + v; return /[",\n]/.test(v) ? `"${v.replace(/"/g, '""')}"` : v; }).join(','))].join('\n');

/** The example: a real season from the match archive, stopped on the day of its final. */
export function example(rows) {
  const L = rows.filter(m => m.event === "Women's Premier League" && m.date.startsWith('2023')), teams = [...new Set(L.flatMap(m => [m.bat, m.chase]))].sort();
  const s = newSeason("Women's Premier League 2023", teams, { sample: true, ruleSet: true, today: '2023-03-26' });
  s.fixtures = L.map(m => { const fin = m.stage === 'Final', won = m.won ? 'b' : 'a', w = 10 - m.wkts, by = m.first - m.runs; return newFixture({ id: m.id, date: m.date, a: m.bat, b: m.chase, stage: m.stage, ...(fin ? {} : { status: 'done', bat: 'a', turn: 1, inn: [{ base: [m.first, m.firstWkts, 120], log: [] }, { base: [m.runs, m.wkts, m.balls], log: [] }], result: { winner: won, how: m.won ? `by ${w} wicket${w === 1 ? '' : 's'}` : `by ${by} run${by === 1 ? '' : 's'}` } }) }); });
  return s;
}

// ---- umpire practice ----
export function random(seed) { let a = seed >>> 0; return () => { a = a + 0x6D2B79F5 | 0; let t = Math.imul(a ^ a >>> 15, 1 | a); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; }; }
/** Ten real matches, each stopped somewhere between over 5 and over 18. The same seed gives the same ten. */
export function round(ms, seed, count = 10) {
  const R = random(seed), out = [], used = new Set(); let guard = 0;
  while (out.length < count && guard++ < 5000) { const i = Math.floor(R() * ms.length), k = 5 + Math.floor(R() * 14), m = ms[i], o = m?.overs[k]; if (!o || used.has(i) || o[0] > m.first || o[1] >= 10 || m.first >= 255) continue; const p = par(m.first, k * 6, o[1]); if (p === o[0]) continue; used.add(i); out.push({ m, k, r: o[0], w: o[1], par: p }); }
  return out;
}
/** Mark one practice call. pick is 'chase', 'bat' or 'wait'. */
export const mark = (q, pick) => pick === 'wait' ? 'open' : (pick === 'chase') === q.m.won ? 'right' : 'wrong';
