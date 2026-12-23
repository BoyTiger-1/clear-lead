import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { DL, left, par, target, clear, chance, read, unpack, moments, tryRule, parseSeason, fromCricsheet, ruleText, result, winner } from '../src/core.js';
const load = f => JSON.parse(readFileSync(new URL('../public/data/' + f, import.meta.url)));
const D = load('matches.json'), R = load('results.json'), M = D.rows.map(r => unpack(r, D)), held = M.filter(m => m.date >= '2025'), S = moments(held);
const near = (a, b, t = 1e-9) => assert.ok(Math.abs(a - b) <= t, `${a} is not ${b}`);

test('resource table falls with overs and wickets', () => { for (let o = 1; o <= 20; o++) for (let w = 0; w < 10; w++) { assert.ok(DL[o][w] >= DL[o - 1][w]); if (w) assert.ok(DL[o][w] <= DL[o][w - 1]); } });
test('no resources left when all out or out of balls', () => { assert.equal(left(60, 10), 0); assert.equal(left(0, 3), 0); });
test('par reaches the first score at the end', () => { assert.equal(par(150, 120, 4), 150); assert.equal(par(150, 40, 10), 150); });
test('par rises with every ball and every wicket', () => { for (let b = 1; b <= 120; b++) for (let w = 0; w < 10; w++) { assert.ok(par(160, b, w) >= par(160, b - 1, w)); if (w) assert.ok(par(160, b, w) >= par(160, b, w - 1)); } });
test('par matches the official figure within a run in 19 of 22 real stoppages', () => {
  const near1 = R.par_check.rows.filter(q => Math.abs(par(q.first, q.balls, q.wkts) - q.official) <= 1).length; assert.equal(R.par_check.rows.length, 22); assert.equal(near1, 19); assert.equal(near1, R.par_check.within1);
});
test('a shorter chase gives a smaller target', () => { assert.equal(target(140), 141); for (let o = 6; o <= 20; o++) assert.ok(target(140, o) > target(140, o - 1)); });
test('clear leads equal the table from the Python analysis', () => { for (const [s, t] of Object.entries(R.lead_tables)) for (const [k, v] of Object.entries(t)) assert.deepEqual(clear(k * 6, s / 100), v, `${s} over ${k}`); for (const [k, v] of Object.entries(R.men.lead80)) assert.deepEqual(clear(k * 6, .8, 'men'), v); });
test('clear lead is the first lead that reaches the asked chance', () => { for (let b = 30; b < 120; b++) { const [c, d] = clear(b); assert.ok(chance(c, b) >= .8 && 1 - chance(-d, b) >= .8); if (c > 1) assert.ok(chance(c - 1, b) < .8); if (d > 1) assert.ok(1 - chance(1 - d, b) < .8); } });
test('the site reproduces the held-out results', () => {
  assert.equal(held.length, R.counts.test); assert.equal(S.length, R.test.states); const P = R.policies.even;
  for (const [rule, key] of [[{ min: 5 }, 'min5'], [{ min: 10 }, 'min10'], [{ sure: .8 }, 'lead80'], [{ sure: .9 }, 'lead90']]) { const r = tryRule(S, rule); near(r.called, P[key].called[0]); near(r.wrong, P[key].wrong_all[0]); }
});
test('wrong calls by over match the analysis', () => { for (let k = 5; k < 20; k++) { const a = S.filter(s => s.k === k), w = a.reduce((t, s) => t + (s.lead ? +((s.lead > 0) !== s.won) : .5), 0) / a.length; near(w, R.wrong_by_over[k].dl[0]); } });
test('the 2024 final: ahead after six overs, not clear, and lost', () => { const m = M.find(m => m.date === '2024-10-20' && m.stage === 'Final'), q = read(m.first, 36, ...m.overs[6]); assert.equal(m.chase, 'South Africa'); assert.equal(q.lead, 9); assert.equal(q.need, 11); assert.equal(q.clear, false); assert.equal(winner(m), 'New Zealand'); assert.equal(result(m), 'by 32 runs'); });
test('no rule means everything from over 5 is called', () => { assert.equal(tryRule(S).called, 1); assert.equal(tryRule([]).called, 0); });
test('asking for more certainty never adds calls or errors', () => { let p = tryRule(S, { sure: .6 }); for (const c of [.7, .8, .9, .95]) { const q = tryRule(S, { sure: c }); assert.ok(q.called <= p.called && q.wrong <= p.wrong); p = q; } });
test('season sheet: reads a good file', () => { const m = parseSeason('match,first,over,runs,wickets,won\nA,120,5,40,1,chase\nA,120,6,45,1,chase\nB,99,5,12,3,defend\n'); assert.equal(m.length, 2); assert.deepEqual(m[0].overs[6], [45, 1]); assert.equal(m[1].won, false); assert.equal(moments(m).length, 3); });
test('season sheet: explains what is wrong', () => { const h = 'match,first,over,runs,wickets,won\n'; for (const [t, r] of [['', /empty/], ['a,b\n1,2', /needs a column called match/], [h + 'A,120,5,x,1,chase', /Line 2: runs/], [h + 'A,120,25,30,1,chase', /between 1 and 20/], [h + 'A,120,5,30,1,yes', /"chase" or "defend"/], [h + 'A,120,5,30,1,chase\nA,121,6,30,1,chase', /two different/]]) assert.throws(() => parseSeason(t), r); });
test('reads a Cricsheet file and skips rain matches', () => {
  const ov = (n, r) => Array.from({ length: n }, (_, over) => ({ over, deliveries: [{ runs: { total: 1 }, extras: { wides: 1 } }, ...Array.from({ length: 6 }, () => ({ runs: { total: r } }))] }));
  const d = { info: { overs: 20, dates: ['2026-01-01'], outcome: { winner: 'B', by: { wickets: 10 } } }, innings: [{ team: 'A', overs: ov(20, 1) }, { team: 'B', overs: ov(11, 2) }] }, m = fromCricsheet(d); assert.equal(m.first, 140); assert.deepEqual(m.overs[2], [26, 0]); assert.equal(m.won, true); d.info.outcome.method = 'D/L'; assert.equal(fromCricsheet(d), null); assert.equal(fromCricsheet({}), null);
});
test('the written rule carries the table', () => { const t = ruleText({ min: 5, sure: .8, spare: 'reserve' }); assert.match(t.head, /at least 5 overs and one side has a clear lead/); assert.match(t.body, /reserve day/); assert.deepEqual(t.table[0], [5, 11, 11]); assert.equal(ruleText({ min: 10, sure: 0, spare: 'share' }).table.length, 0); });
