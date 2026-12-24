// node --test tests/logic.test.mjs      Checks the validation and the three groups against the real data files.
import test from 'node:test'; import assert from 'node:assert/strict'; import fs from 'node:fs'; import vm from 'node:vm';
const ctx = vm.createContext({}); vm.runInContext(fs.readFileSync(new URL('../public/assets/app.js', import.meta.url), 'utf8'), ctx); const F = ctx.ZF;
const J = (p) => JSON.parse(fs.readFileSync(new URL('../public/data/' + p, import.meta.url), 'utf8')), C = J('courses.json'), D = Object.fromEntries(F.DISTRICTS.map((d) => [d, J(d + '.json')]));
const z = (s) => { const r = F.checkZ(s); return r.ok ? r.value : r.error + (r.hint ? ':' + r.hint : ''); };

test('Z-score: good input', () => { for (const [a, b] of [['1.3456', 1.3456], [' 1.3456 ', 1.3456], ['1,3456', 1.3456], ['-0.25', -0.25], ['\u22120.25', -0.25], ['+1.2', 1.2], ['.5', 0.5], ['-.5', -0.5], ['1', 1], ['1.', 1], ['0', 0], ['-0', 0], ['4', 4], ['-4', -4], ['3.3105', 3.3105], ['1. 34', 1.34], ['\u0BE7.\u0BE9', 1.3], ['\uFF11.\uFF13', 1.3]]) assert.equal(z(a), b, a); });
test('Z-score: bad input gets the right message', () => { for (const [a, b] of [['', 'e_z'], ['   ', 'e_z'], [null, 'e_z'], [undefined, 'e_z'], ['abc', 'e_znum'], ['1.2.3', 'e_znum'], ['1,234.5', 'e_znum'], ['--1', 'e_znum'], ['1e1', 'e_znum'], ['Infinity', 'e_znum'], ['NaN', 'e_znum'], ['0x10', 'e_znum'], ['<b>1</b>', 'e_znum'], ['1.3A', 'e_znum'], ['.', 'e_znum'], ['-', 'e_znum'], ['4.0001', 'e_zrange'], ['-4.1', 'e_zrange'], ['65', 'e_zrange'], ['250', 'e_zrange'], ['99999999', 'e_zrange'], ['1.34567', 'e_zdec'], ['13456', 'e_zdot:1.3456'], ['1345', 'e_zdot:1.345'], ['-0512', 'e_zdot:-0.512']]) assert.equal(z(a), b, String(a)); });
test('ranks', () => {
  const r = (s, m = 60000) => { const x = F.checkRank(s, m, 'big'); return x.ok ? x.value : x.error; };
  for (const [a, b] of [['', null], ['  ', null], ['138', 138], ['1,234', 1234], ['12 345', 12345], ['\u0DE7\u0DE8', 12], ['0', 'e_rank'], ['-5', 'e_rank'], ['1.5', 'e_rank'], ['1,23', 'e_rank'], ['abc', 'e_rank'], ['60000', 60000], ['60001', 'big'], ['999999999', 'big']]) assert.equal(r(a), b, a);
});
test('the whole form', () => {
  const ok = {z: '1.3', d: 'kandy', s: 'B', dr: '138', ir: '2900'}; assert.equal(F.checkAll(ok).ok, true);
  assert.deepEqual(Object.keys(F.checkAll({z: '', d: '', s: '', dr: '', ir: ''}).errors), ['z', 'd', 's']);
  assert.equal(F.checkAll({...ok, dr: '3000'}).errors.dr.error, 'e_order'); assert.equal(F.checkAll({...ok, dr: '2900'}).ok, true);
  for (const s of ['X', 'constructor', '__proto__', 'toString']) assert.equal(F.checkAll({...ok, s}).ok, false, s);
  for (const d of ['../secret', 'Kandy', 'london', 'constructor']) assert.equal(F.checkAll({...ok, d}).ok, false, d);
});
test('data files are complete and sane', () => {
  assert.equal(C.courses.length, 260); assert.deepEqual(C.years, [2016, 2017, 2018, 2019, 2020, 2021, 2022, 2023, 2024, 2025]); assert.equal(F.DISTRICTS.length, 25);
  for (const [n, u, b, f] of C.courses) { assert.ok(n && u && b > 0 && b < 64 && f >= 0 && f < 8, n); assert.ok(!/[\u2013\u2014]/.test(n + u)); }
  let numbers = 0;
  for (const d of F.DISTRICTS) { assert.equal(D[d].length, 260, d); for (const [y, l] of D[d]) { assert.equal(y.length, 10); for (const v of y) { assert.ok(v === null || (Number.isInteger(v) && v >= -20000 && v <= 36000)); if (v) numbers++; } if (l) assert.ok(l[1] < l[0] && l[0] < l[2] && l[2] - l[1] < 16000); else assert.ok(!y.slice(7).some((v) => v)); } }
  assert.equal(numbers, 47521); console.log('cut-offs in the data:', numbers);
});
test('numbers quoted in the video are in the data', () => {
  const v = (n, u, d, y) => D[d][C.courses.findIndex((c) => c[0] === n && c[1] === u)][0][y - 2016];
  assert.equal(v('Nursing', 'University of Colombo', 'kandy', 2023) >= 12450 && v('Nursing', 'University of Colombo', 'kandy', 2023) < 12550, true); assert.equal(Math.round(v('Nursing', 'University of Colombo', 'kandy', 2024) / 100), 143);
  assert.equal(v('Medicine', 'University of Colombo', 'colombo', 2025), 22721); assert.equal(v('Medicine', 'University of Colombo', 'colombo', 2017), 21808); assert.equal(v('Medicine', 'University of Colombo', 'mannar', 2025), null);
});
test('groups never go backwards when the Z-score goes up', () => {
  for (const d of ['colombo', 'kandy', 'mullaitivu', 'jaffna']) for (const s of 'BMCAET') { let prev = null; for (let q = -4; q <= 4.0001; q += 0.1) { const g = F.find(C.courses, D[d], {z: +q.toFixed(4), s}); const n = g.flat().length; if (prev) { assert.equal(n, prev.n); assert.ok(g[2].length <= prev.g2 && g[0].length >= prev.g0); } prev = {n, g0: g[0].length, g2: g[2].length}; } }
});
test('only courses open to the stream, and every stream has courses', () => { for (const d of F.DISTRICTS) for (const s of 'BMCAET') { const g = F.find(C.courses, D[d], {z: 1.3, s}).flat(); assert.ok(g.length >= 25, d + s + g.length); for (const j of g) assert.ok(C.courses[j.i][2] & F.BITS[s]); } const m = F.find(C.courses, D.kandy, {z: 1.3, s: 'C'}).flat().map((j) => j.name); assert.ok(!m.includes('Medicine') && !m.includes('Engineering') && m.includes('Management')); });
test('top and bottom students', () => { const hi = F.find(C.courses, D.kandy, {z: 3.2, s: 'B'}); assert.equal(hi[2].length, 0); assert.ok(hi[0].some((j) => j.name === 'Medicine')); const lo = F.find(C.courses, D.kandy, {z: -2, s: 'B'}); assert.equal(lo[0].length + lo[1].length, 0); });
test('no one selected last year is never "very likely"', () => { const r = F.judge([[0, 0, 0, 0, 0, 0, 0, 12000, 12100, null], [12000, 11000, 13000]], 3); assert.equal(r.group, 1); assert.equal(F.judge([[null, null, null, null, null, null, null, null, null, null], 0], 3).group, 3); assert.equal(F.judge([[0, 0, 0, 0, 0, 0, 0, 0, 0, 12000], [12000, 11000, 13000]], 1.3).group, 0); });
test('ranks against the UGC count: the same story as the video', () => {
  const k = (dr, ir, s = 'B', d = 'kandy') => [...F.rankCheck({dr, ir, s, d})].map((o) => o.key); assert.deepEqual(k(76, null), ['rk_q']); assert.deepEqual(k(138, null), ['rk_m']); assert.deepEqual(k(146, null), ['rk_o']); assert.deepEqual(k(null, 823), ['rk_in_i']); assert.deepEqual(k(null, 824), ['rk_out_i']); assert.deepEqual(k(10, 10, 'C'), []); assert.deepEqual(k(null, null), []);
  const sum = (a) => a.reduce((x, y) => x + y); assert.equal(sum(F.SEATS.B.merit) , 823); assert.equal(sum(F.SEATS.M.merit), 949); assert.equal(F.SEATS.B.quota[4], 76); assert.equal(F.SEATS.B.merit[4], 69);
});
test('saved rank is only a range', () => { assert.equal(F.range(138), '101 to 200'); assert.equal(F.range(1), '1 to 10'); assert.equal(F.range(200000), '100001 to 200000'); assert.equal(F.range(null), ''); });
test('the main course of the stream comes first when it is within reach (owner example: 1.8228, Matale, Biology)', () => {
  const p = F.split(F.find(C.courses, D.matale, {z: 1.8228, s: 'B'}), 'B'), uni = [...p.near].map((j) => j.uni);
  assert.ok([...p.near].every((j) => j.name === 'Medicine' && j.group < 2)); for (const u of ['Rajarata University', 'Sabaragamuwa University', 'Wayamba University', 'University of Jaffna']) assert.ok(uni.includes(u), u); assert.ok(![...p.rest].flat().some((j) => j.name === 'Medicine'));
  assert.deepEqual(uni.slice(0, 3), ['Sabaragamuwa University', 'Wayamba University', 'University of Jaffna']); assert.equal(uni.at(-1), 'Rajarata University'); // passed now first, hardest last
  const low = F.split(F.find(C.courses, D.matale, {z: 1.3, s: 'B'}), 'B'); assert.equal(low.near.length, 0); assert.ok([...low.rest[2]].some((j) => j.name === 'Medicine'));
  for (const d of F.DISTRICTS) for (const s of 'BMCAET') for (const q of [0.4, 1.1, 1.8, 2.6]) { const g = F.find(C.courses, D[d], {z: q, s}), x = F.split(g, s); assert.equal(x.near.length + x.far.length + x.rest.flat().length, g.flat().length); }
  for (const s of 'BMCAET') assert.ok(F.MAIN[s].every((n) => C.courses.some((c) => c[0] === n && c[2] & F.BITS[s])), s);
});
test('subject needs come from the handbook and own courses come first (owner question: is Physiotherapy valid for Maths?)', () => {
  const need = (n, s) => { const c = C.courses.find((x) => x[0] === n); return c[4] ? c[4][s] || '' : ''; };
  assert.equal(need('Physiotherapy', 'M'), 'Chemistry, O/L English S'); assert.equal(need('Applied Chemistry', 'M'), 'Chemistry'); assert.equal(need('Engineering', 'M'), 'Chemistry'); assert.equal(need('Physical Science', 'M'), 'Chemistry / Higher Maths'); assert.equal(need('Nursing', 'B'), 'Physics, O/L English S'); assert.equal(need('Software Engineering', 'M'), '');
  for (const c of C.courses) if (c[4]) for (const s of Object.keys(c[4])) assert.ok(c[2] & F.BITS[s], c[0] + s);
  const g = F.split(F.find(C.courses, D.matale, {z: 1.8228, s: 'M'}), 'M').rest; for (const a of g) { const o = [...a].map((j) => j.own); assert.equal(o.indexOf(false) < 0 || !o.slice(o.indexOf(false)).includes(true), true); } assert.ok(g[0][0].own && g[0][0].name !== 'Physiotherapy');
});
