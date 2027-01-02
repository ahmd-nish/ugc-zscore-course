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
  const k = (dr, ir, s = 'B', d = 'kandy') => [...F.rankCheck({dr, ir, s, d})].map((o) => o.key); assert.deepEqual(k(76, null), ['rk_q']); assert.deepEqual(k(138, null), ['rk_m']); assert.deepEqual(k(146, null), ['rk_o']); assert.deepEqual(k(null, 823), []); assert.deepEqual(k(10, 10, 'C'), []); assert.deepEqual(k(null, null), []);
  const sum = (a) => a.reduce((x, y) => x + y); assert.equal(sum(F.SEATS.B.merit) , 823); assert.equal(sum(F.SEATS.M.merit), 949); assert.equal(F.SEATS.B.quota[4], 76); assert.equal(F.SEATS.B.island, undefined); assert.equal(F.SEATS.B.merit[4], 69);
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
/* rules: UGC handbook 2025/2026. ok(course, stream, 'subjects', 'A/L grades', {O/L grades}) */
const R = (n) => { const c = C.courses.find((x) => x[0] === n); assert.ok(c, n); return c[4]; }, T = (n, s, a, g, o) => F.open(R(n), {s, a: a.split(' '), g: g ? g.split('') : null, o: o || {}});
const ok = (n, s, a, g, o) => { const t = T(n, s, a, g, o); assert.deepEqual([t.no.length, t.ask.length], [0, 0], `${n} ${a} ${g} should be open: ${JSON.stringify(t)}`); };
const no = (n, s, a, g, o) => { const t = T(n, s, a, g, o); assert.ok(t.no.length, `${n} ${a} ${g} should be closed`); return t.no; };
const ask = (n, s, a, g, o) => { const t = T(n, s, a, g, o); assert.ok(!t.no.length && t.ask.length, `${n} ${a} ${g} should ask: ${JSON.stringify(t)}`); return t.ask; };
test('Biology rules', () => {
  ok('Medicine', 'B', 'BIO CHE PHY', 'CCS'); no('Medicine', 'B', 'BIO CHE PHY', 'CSS'); no('Medicine', 'B', 'BIO CHE AGR', 'AAA'); ask('Medicine', 'B', 'BIO CHE PHY'); ok('Dental Surgery', 'B', 'BIO CHE PHY', 'SSS');
  ok('Agriculture', 'B', 'BIO CHE AGR', 'SSS'); ok('Agriculture', 'B', 'CHE PHY AGR', 'SSS'); ok('Agriculture', 'B', 'CHE MAT AGR', 'SSS'); ok('Agriculture', 'B', 'BIO CHE MAT', 'SSS'); no('Agriculture', 'B', 'BIO PHY AGR', 'AAA');
  ok('Biological Science', 'B', 'BIO CHE AGR', 'SSS'); no('Biological Science', 'B', 'BIO CHE ICT', 'AAA'); no('Biological Science', 'B', 'BIO PHY AGR', 'AAA'); ok('Environmental Conservation and Management', 'B', 'BIO CHE MAT', 'SSS'); no('Environmental Conservation and Management', 'B', 'BIO CHE HM', 'SSS');
  ok('Pharmacy', 'B', 'BIO CHE PHY', 'SCS', {E: 'S'}); no('Pharmacy', 'B', 'BIO CHE PHY', 'ASA', {E: 'A'}); no('Nursing', 'B', 'BIO CHE PHY', 'AAA', {E: 'W'}); assert.equal(ask('Nursing', 'B', 'BIO CHE PHY', 'AAA')[0].k, 'ol'); no('Nursing', 'B', 'BIO CHE AGR', 'AAA', {E: 'A'});
  ok('Green Technology', 'B', 'BIO CHE AGR', 'SSS', {E: 'C'}); no('Green Technology', 'B', 'BIO CHE AGR', 'SSS', {E: 'S'}); ok('Animal Science and Fisheries', 'B', 'BIO CHE AGR', 'SSS'); no('Animal Science and Fisheries', 'B', 'BIO CHE MAT', 'SSS');
});
test('Maths rules, and the owner question: is Physiotherapy valid?', () => {
  ok('Physiotherapy', 'M', 'CM PHY CHE', 'SSS', {E: 'S'}); const n = no('Physiotherapy', 'M', 'CM PHY ICT', 'AAA', {E: 'A'}); assert.deepEqual(JSON.parse(JSON.stringify(n)), [{k: 'sub', n: 1, list: ['CHE']}]); ok('Physiotherapy', 'B', 'BIO PHY CHE', 'SSS', {E: 'S'});
  ok('Engineering', 'M', 'CM PHY CHE', 'SSS'); no('Engineering', 'M', 'CM PHY ICT', 'AAA'); no('Engineering', 'M', 'HM PHY CHE', 'AAA'); ok('Physical Science', 'M', 'CM PHY CHE', 'SSS'); ok('Physical Science', 'M', 'CM HM PHY', 'SSS'); no('Physical Science', 'M', 'CM PHY ICT', 'AAA'); ok('Applied Sciences (Physical Science)', 'M', 'CM PHY ICT', 'SSS');
  ok('Computer Science', 'M', 'CM PHY ICT', 'CSS'); ok('Computer Science', 'M', 'CM PHY ICT', 'SCS'); no('Computer Science', 'M', 'CM PHY ICT', 'SSA'); ok('Data Science', 'M', 'CM PHY ICT', 'CSS', {E: 'C'}); no('Data Science', 'M', 'CM PHY ICT', 'AAA', {E: 'S'});
  ok('Software Engineering', 'M', 'CM PHY ICT', 'SSS'); ok('Physical Science with ICT', 'M', 'CM PHY ICT', 'SSS'); no('Physical Science with ICT', 'M', 'CM PHY CHE', 'AAA'); ok('Industrial Statistics and Mathematical Finance', 'M', 'CM HM ICT', 'SSS'); ok('Surveying Science', 'M', 'CM PHY ICT', 'SSS');
  ok('Quantity Surveying', 'M', 'CM PHY CHE', 'SSS', {E: 'C', M: 'C', S: 'S'}); no('Quantity Surveying', 'M', 'CM PHY CHE', 'AAA', {E: 'C', M: 'S', S: 'S'}); no('Quantity Surveying', 'M', 'CM PHY CHE', 'AAA', {E: 'C', M: 'C', S: 'W'});
  ok('Urban Informatics and Planning', 'M', 'CM PHY ICT', 'SSS', {E: 'B', M: 'C'}); no('Urban Informatics and Planning', 'M', 'CM PHY ICT', 'AAA', {E: 'C', M: 'A'}); ok('Management and Information Technology (MIT)', 'M', 'CM PHY ICT', 'SCS', {E: 'C', M: 'B'}); no('Management and Information Technology (MIT)', 'M', 'CM PHY ICT', 'AAA', {E: 'C', M: 'C'});
});
test('Commerce and mixed rules', () => {
  ok('Management', 'C', 'ACC BS ECO', 'SSS'); ok('Management', 'C', 'ACC BS ICT', 'SSS'); no('Management', 'C', 'ACC STA ICT', 'AAA'); no('Management', 'C', 'ACC BS SIN', 'AAA'); ok('Business Information Systems (BIS)', 'C', 'ACC BS ICT', 'SSS'); no('Business Information Systems (BIS)', 'C', 'ACC BS GEO', 'AAA');
  ok('Accounting Information Systems', 'C', 'ACC BS ICT', 'SSS'); no('Accounting Information Systems', 'C', 'ACC BS ECO', 'AAA'); ok('Banking and Insurance', 'C', 'ACC ECO BS', 'SSS'); no('Banking and Insurance', 'C', 'ACC BS ICT', 'AAA'); ok('Financial Economics', 'C', 'ACC ECO BS', 'SBS'); no('Financial Economics', 'C', 'ACC ECO BS', 'ACA');
  const O = {E: 'C', M: 'C', S: 'C'}; ok('Facilities Management', 'C', 'ACC BS ICT', 'SSS', O); no('Facilities Management', 'C', 'BS ECO ICT', 'AAA', O); ok('Facilities Management', 'M', 'CM PHY CHE', 'SSS', O); no('Facilities Management', 'M', 'CM PHY ICT', 'AAA', O); ok('Financial Engineering', 'C', 'ACC ECO ICT', 'SSS', O); no('Financial Engineering', 'C', 'ACC BS ICT', 'AAA', O);
  ok('Information Technology and Management', 'C', 'ACC STA ECO', 'CCS', O); no('Information Technology and Management', 'C', 'ACC BS ECO', 'AAA', O); ok('Project Management', 'C', 'ACC BS SIN', 'CCS'); no('Project Management', 'C', 'ACC BS ECO', 'ASS'); ok('Business Science', 'C', 'ACC BS ECO', 'SSS', {M: 'C'}); no('Business Science', 'C', 'ACC BS ECO', 'AAA', {M: 'S'});
  ok('Food Business Management, Commerce stream', 'C', 'ACC BS ECO', 'SSS', O); no('Food Business Management, Commerce stream', 'C', 'ACC BS ICT', 'AAA', O); ok('Tourism and Hospitality Management', 'C', 'ACC BS ECO', 'SSS'); ok('Tourism and Hospitality Management', 'A', 'SIN GEO HIS', 'SSS'); no('Tourism and Hospitality Management', 'A', 'SIN HIS POL', 'AAA');
});
test('Law, Arts and the Moratuwa design courses', () => {
  const O = {E: 'C', L: 'C'}; ok('Law', 'A', 'SIN HIS POL', 'CCS', O); no('Law', 'A', 'SIN HIS POL', 'ASS', O); no('Law', 'A', 'SIN HIS POL', 'AAA', {E: 'S', L: 'A'}); no('Law', 'A', 'SIN BUC PAL', 'AAA', O); no('Law', 'A', 'HIS POL MUS', 'AAA', O); ok('Law', 'B', 'BIO CHE PHY', 'CCS', O); assert.equal(ask('Law', 'A', 'SIN HIS POL').length, 3);
  ok('Architecture', 'M', 'CM PHY CHE', 'SSS', {E: 'S'}); ok('Architecture', 'A', 'ART SIN HIS', 'SSS', {E: 'S', M: 'C'}); no('Architecture', 'A', 'ART SIN HIS', 'AAA', {E: 'S', M: 'S'}); no('Architecture', 'A', 'SIN HIS POL', 'AAA', {E: 'S', M: 'C'}); no('Architecture', 'M', 'CM PHY CHE', 'AAA', {E: 'W'});
  ok('Design', 'C', 'ACC BS ECO', 'SSS', {E: 'S', M: 'C', S: 'C'}); no('Design', 'C', 'ACC BS ECO', 'AAA', {E: 'S', M: 'C', S: 'S'}); ok('Fashion Design and Product Development', 'A', 'SIN ART HIS', 'SSS', {E: 'C', M: 'C', S: 'C'});
  ok('Music', 'A', 'SIN MUS BUC', 'SCS'); no('Music', 'A', 'SIN MUS BUC', 'ASA'); no('Music', 'A', 'SIN HIS POL', 'AAA'); ok('Dance', 'A', 'SIN DAN BUC', 'SCS'); ok('Visual Arts', 'A', 'SIN ART BUC', 'SCS');
  ok('Translation Studies', 'A', 'SIN HIS ENG', 'CSS'); ok('Translation Studies', 'A', 'TAM HIS GEO', 'CSS', {E: 'B', L: 'B'}); no('Translation Studies', 'A', 'TAM HIS GEO', 'CSS', {E: 'C', L: 'A'}); no('Translation Studies', 'A', 'ENG HIS GEO', 'AAA', {E: 'A', L: 'A'}); ok('Islamic Studies', 'A', 'TAM ISC GEO', 'SSS'); no('Arabic Language', 'A', 'TAM ISC GEO', 'AAA');
  ok('Communication Studies', 'A', 'TAM HIS GEO', 'CSS', {E: 'C'}); no('Communication Studies', 'A', 'TAM HIS GEO', 'SAA', {E: 'C'}); ok('Primary Education', 'A', 'SIN HIS GEO', 'SSS', {E: 'S', M: 'C', S: 'C', L: 'C'}); ok('Teaching English as a Second Language (TESL)', 'A', 'ENG HIS GEO', 'SSS'); no('Teaching English as a Second Language (TESL)', 'A', 'SIN HIS GEO', 'AAA');
  ok('Arts: Mass Media (Sri Palee)', 'A', 'SIN MED BUC', 'SSS', {E: 'S'}); no('Arts: Mass Media (Sri Palee)', 'A', 'SIN BUC HIC', 'AAA', {E: 'S'}); no('Arts: Mass Media (Sri Palee)', 'A', 'SIN ECO ACC', 'AAA', {E: 'S'});
});
test('Technology rules', () => {
  ok('Engineering Technology (ET)', 'E', 'ET SFT ICT', 'SSS'); no('Engineering Technology (ET)', 'E', 'ET SFT HIS', 'AAA'); ok('Biosystems Technology (BST)', 'T', 'BST SFT AGR', 'SSS'); ok('Information Communication Technology (BICT)', 'E', 'ET SFT ICT', 'SSS'); no('Information Communication Technology (BICT)', 'E', 'ET SFT MAT', 'AAA'); ok('Information Communication Technology (BICT)', 'T', 'BST SFT ICT', 'SSS');
});
test('the Arts baskets of the handbook', () => {
  for (const [a, w] of [['SIN HIS GEO', 0], ['SIN TAM ENG', 0], ['SIN PAL SAN', 0], ['ARA PAL SAN', 1], ['CHI FRE GER', 1], ['CHI FRE HIS', 0], ['SIN ENG BUC', 0], ['SIN ENG MUS', 0], ['SIN MUS BUC', 3], ['BUC HIC GEO', 0], ['BUC HIC ISC', 1], ['ART MUS BUC', 3], ['ART MUS GEO', 0], ['ART MUS DAN', 1], ['CIV AGT GEO', 1], ['SIN CHI JAP', 1], ['BIO SIN GEO', 1], ['HIS GEO POL', 0], ['ACC STA GEO', 2], ['SIN TAM PAL', 2]]) assert.equal(F.artsRule(a.split(' ')), w, a);
});
test('subjects and grades typed by the student', () => {
  const e = (a, g, s) => { const x = F.checkSubjects(a.split(' ').map((y) => y === '-' ? '' : y), g === undefined ? ['', '', ''] : g.split('').map((y) => y === '-' ? '' : y), s); return x ? x.error + x.at : ''; };
  assert.equal(e('BIO CHE -', '---', 'B'), 'e_sub2'); assert.equal(e('- - -', '---', 'A'), 'e_sub0'); assert.equal(e('BIO CHE CHE', '---', 'B'), 'e_dup2'); assert.equal(e('BUD SIN BUC', '---', 'A'), 'e_pair2'); assert.equal(e('BIO CHE PHY', '---', 'M'), 'e_fit2'); assert.equal(e('ACC BS ECO', '---', 'B'), 'e_fit2'); assert.equal(e('ET ICT AGR', '---', 'E'), 'e_fit2'); assert.equal(e('BIO CHE PHY', 'A--', 'B'), 'e_gr1'); assert.equal(e('BIO CHE PHY', 'AFB', 'B'), 'e_f1'); assert.equal(e('BIO CHE PHY', 'ABC', 'B'), ''); assert.equal(e('BIO CHE PHY', '---', 'B'), ''); assert.equal(e('BIO CHE <b>', '---', 'B'), 'e_sub2'); assert.equal(e('BIO CHE PHY', 'AZB', 'B'), 'e_gr1');
  for (const [a, s] of [['CHE PHY AGR', 'B'], ['BIO CHE MAT', 'B'], ['CM PHY ICT', 'M'], ['CM HM ICT', 'M'], ['ACC BS ICT', 'C'], ['ACC STA ICT', 'C'], ['SIN BUC MUS', 'A'], ['CM GEO ECO', 'A'], ['ET SFT ICT', 'E'], ['BST SFT AGR', 'T']]) assert.equal(e(a, '---', s), '', a + s);
  const f = {z: '1.3', d: 'kandy', s: 'B', dr: '', ir: '', a: ['BIO', 'CHE', 'PHY'], g: ['A', 'B', 'C'], o: {E: 'C', M: 'x', S: '', L: '__proto__'}}, r = F.checkAll(f); assert.ok(r.ok); assert.deepEqual({...r.value.o}, {E: 'C'}); assert.equal(F.checkAll({...f, a: ['BIO', '', 'PHY']}).errors.a.error, 'e_sub'); assert.deepEqual(Object.keys(F.checkAll({...f, s: '', a: ['', '', '']}).errors), ['s']);
});
test('closed courses move to their own group, never disappear, and better grades never close a course', () => {
  const S = {B: 'BIO CHE PHY', M: 'CM PHY ICT', C: 'ACC BS ECO', A: 'SIN HIS GEO', E: 'ET SFT ICT', T: 'BST SFT AGR'}; for (const s of 'BMCAET') { for (const x of F.START[s]) assert.ok(F.COMMON[s].split(' ').includes(x));
    const all = F.find(C.courses, D.kandy, {z: 1.6, s}).flat().length; let prev = Infinity; for (const [g, o] of [['SSS', 'W'], ['SSS', 'S'], ['CSS', 'C'], ['CCS', 'C'], ['CCC', 'B'], ['AAA', 'A']]) { const r = F.find(C.courses, D.kandy, {z: 1.6, s, a: S[s].split(' '), g: g.split(''), o: {E: o, M: o, S: o, L: o}}); assert.equal(r.flat().length, all); assert.ok(r[4].length <= prev, s + g + o); assert.ok(r[4].every((j) => j.no.length)); assert.ok(r.slice(0, 4).flat().every((j) => !j.no.length)); prev = r[4].length; } }
  const p = F.split(F.find(C.courses, D.matale, {z: 1.8228, s: 'M', a: ['CM', 'PHY', 'ICT'], o: {}}), 'M'); assert.equal(p.near.length, 0); assert.ok(p.shut && p.shut.name.startsWith('Engineering')); assert.ok(p.rest[4].some((j) => j.name === 'Physiotherapy'));
  const q = F.split(F.find(C.courses, D.matale, {z: 1.8228, s: 'M', a: ['CM', 'PHY', 'CHE'], o: {}}), 'M'); assert.ok(!q.shut && q.near.length === 6); assert.ok(q.rest[0].some((j) => j.name === 'Physiotherapy' && !j.own));
  for (const a of q.rest) { const o = a.map((j) => j.own); assert.ok(o.indexOf(false) < 0 || !o.slice(o.indexOf(false)).includes(true)); }
});
test('aptitude and practical test courses are the 24 of the handbook, page 151', () => {
  const l = C.courses.filter((c) => c[3] & 1); assert.equal(l.length, 24); assert.deepEqual([...new Set(l.filter((c) => c[3] & 4).map((c) => c[0]))].sort(), ['Physical Education', 'Sports Science', 'Sports Science and Management']); assert.ok(C.courses.every((c) => !(c[3] & 4) || c[3] & 1));
  const g = F.find(C.courses, D.kandy, {z: 1.8, s: 'M', a: ['CM', 'PHY', 'CHE'], o: {}}); assert.ok(F.tests(g).length > 3 && F.tests(g).every((j) => j.group < 2 && !j.no.length)); assert.ok(F.tests(g).some((j) => j.name === 'Architecture'));
});
test('every rule uses known subjects and known grades', () => { const seen = (r) => r.forEach((q) => { if (q[0] === 'a') { assert.ok('BCS'.includes(q[2]) && q[1] > 0); q[3].split(' ').forEach((x) => assert.ok(F.ALL.includes(x), x)); } else if (q[0] === 'l') q[1].split(' ').forEach((x) => assert.ok(F.ALL.includes(x), x)); else if (q[0] === 'o') assert.ok('EMSL'.includes(q[1]) && 'BCS'.includes(q[2])); else if (q[0] === 'x') q[1].forEach(seen); else assert.ok('trp'.includes(q[0])); }); C.courses.forEach((c) => c[4] && seen(c[4])); assert.equal(F.ALL.length, 54); });
/* island merit */
const I = (n, u) => C.courses.findIndex((c) => c[0] === n && (!u || c[1].includes(u))), who = (o) => { const v = {d: 'kandy', s: 'B', z: 1.3, dr: null, ir: null, ...o}; v.odd = F.odd(C.curve[v.s], v); return v; };
const get = (g, i) => { for (const [k, a] of [...g].entries()) for (const j of a) if (j.i === i) return {k, m: j.merit}; };
test('merit seats: 40% of the places of the handbook, 100% in the island merit courses, and the ranks are in order', () => {
  let places = 0; for (const c of C.courses) { const [n, m, r] = c[6]; places += n; assert.equal(m, c[3] & 2 ? n : Math.round(n * 0.4), c[0] + c[1]); const s = [...'BMCAET'].filter((x) => c[2] & F.BITS[x]); assert.deepEqual(Object.keys(r).sort(), s.sort(), c[0]); for (const x of s) assert.ok(r[x][0] >= 1 && r[x][0] <= r[x][1] && r[x][1] <= r[x][2], c[0] + x + r[x]); }
  assert.ok(Math.abs(places - (42937 - 900)) <= 2, String(places)); assert.equal(C.courses.filter((c) => c[0] === 'Medicine').reduce((a, c) => a + c[6][0], 0), 2095); assert.equal(C.courses[I('Engineering', 'Moratuwa')][6][0], 743);
});
test('the rank curve gives the published totals back: students of the Western Province in the island top 1,000, A/L 2026', () => {
  const wp = {B: [24, 76, 181, 329, 272], M: [35, 91, 201, 358, 344], C: [92, 158, 341, 485, 480], A: [16, 33, 81, 237, 238]};   // province students in the bands 2.5+, 2.25, 2.0, 1.75 and inside the island top 1,000
  for (const s in wp) { let z = 2.7; while (F.rankAt(C.curve[s], z) < 1000) z -= 0.001; const n = [2.5, 2.25, 2, 1.75]; let c = 0; n.forEach((e, k) => { c += z <= e ? wp[s][k] : z < e + 0.25 ? wp[s][k] * (e + 0.25 - z) / 0.25 : 0; }); assert.ok(Math.abs(c / wp[s][4] - 1) < (s === 'A' ? 0.17 : 0.06), /* this check spreads a band evenly; in Arts the numbers fall steeply inside it */ `${s} z ${z.toFixed(3)} gives ${c.toFixed(0)}, published ${wp[s][4]}`); }
  for (const s of 'BMCAET') { let p = 0; for (let z = 3.6; z > -0.5; z -= 0.01) { const n = F.rankAt(C.curve[s], z); assert.ok(n >= p, s + z); p = n; } assert.equal(F.rankAt(C.curve[s], 3.9), 1); assert.equal(F.rankAt(C.curve[s], -3), null); }
});
test('a rank inside the merit seats of Medicine is always very likely there, in every district', () => {
  for (const d of F.DISTRICTS) for (const ir of [1, 400, 838]) { const v = who({d, z: ir < 100 ? 2.9 : ir < 500 ? 2.22 : 2.05, ir}); assert.equal(v.odd, 0); const x = get(F.find(C.courses, D[d], v), I('Medicine', 'Rajarata')); assert.equal(x.k, 0, d + ir); assert.equal(x.m.k, 0); }
  const v = who({z: 1.8228, d: 'matale', ir: 1850}), x = get(F.find(C.courses, D.matale, v), I('Medicine', 'Wayamba')); assert.equal(x.m.k, 2); assert.equal(x.k, 1); assert.equal(F.near(F.mainEnd(F.find(C.courses, D.matale, v), 'B')), 900);
});
test('merit helps where the district has no recent cut-off, and never lowers or contradicts a result', () => {
  let up = 0; for (const d of F.DISTRICTS) for (const s of 'BMCAET') for (const z of [0.7, 1.1, 1.5, 1.9, 2.3]) { const ir = F.rankAt(C.curve[s], z), a = F.find(C.courses, D[d], who({d, s, z, ir})), b = F.find(C.courses, D[d], who({d, s, z})), old = {}; b.forEach((l, k) => l.forEach((j) => { old[j.i] = k; assert.equal(j.merit.k, null); }));
    a.forEach((l, k) => l.forEach((j) => { if (old[j.i] === 3) { if (k < 3) up++; } else assert.ok(k <= old[j.i], j.name); if (k === 2) assert.equal(j.merit.k, 2); if (j.merit.k === 0) assert.equal(k, 0); if (j.merit.k === 1) assert.ok(k < 2); })); }
  assert.ok(up > 1000, String(up)); const p = {z: 1.9, d: 'mullaitivu', a: ['BIO', 'CHE', 'AGR'], ir: 1500}; assert.equal(get(F.find(C.courses, D.mullaitivu, who(p)), I('Medicine', 'Jaffna')).k, 4);   // a closed course stays closed
});
test('a rank that cannot belong to the Z-score is noticed, a normal one is not', () => {
  for (const s of 'BMCAET') for (const z of [0, 0.8, 1.4, 2, 2.6]) { const n = F.rankAt(C.curve[s], z); for (const w of [0.7, 1, 1.4]) assert.equal(who({s, z, ir: Math.max(1, Math.round(n * w))}).odd, 0, s + z + w); assert.ok(who({s, z, ir: n * 3 + 200}).odd, s + z); }
  assert.ok(who({z: 1.3, ir: 120}).odd); const v = who({z: 1.3, ir: 120}); assert.ok([...F.find(C.courses, D.kandy, v)].flat().every((j) => j.merit.k === null)); assert.equal(who({z: -2, ir: 50000}).odd, 0);
  for (const [a, b] of [[7, 10], [62, 60], [246, 250], [894, 900], [2821, 2800], [12304, 12500]]) assert.equal(F.near(a), b);
});
test('"New: little history" only for courses that ran in few years, not for old courses where the district was mostly NQC', () => {
  const y = (i, d) => D[d][i], j = (i, d) => F.judge(y(i, d), 1.5);
  const a = j(I('Biological Science', 'South Eastern'), 'colombo'); assert.ok(a.had < 4 && a.listed >= 6);   // ran for years, few selected: not new
  for (const d of F.DISTRICTS) D[d].forEach((r, i) => { const x = F.judge(r, 1.5); assert.ok(x.listed >= x.had); assert.equal(x.listed, r[0].filter((q) => q !== 0).length); });
});
test('a merit seat never turns "unlikely" straight into "very likely" (owner check Dec 24 2026: Sports Science, Mullaitivu)', () => {
  for (const s of 'BMC') for (const d of F.DISTRICTS) for (let z = 1.2; z <= 2.6; z += 0.05) { const ir = F.rankAt(C.curve[s], z); if (!ir) continue;
    const a = F.find(C.courses, D[d], who({d, s, z, ir})), b = F.find(C.courses, D[d], who({d, s, z})), old = {}; b.forEach((l, k) => l.forEach((j) => { old[j.i] = k; }));
    a[0].forEach((j) => assert.notEqual(old[j.i], 2, `${s} ${d} ${z.toFixed(2)} ${j.name}, ${j.uni}`)); }
  const v = who({s: 'B', d: 'mullaitivu', z: 1.2, ir: F.rankAt(C.curve.B, 1.2)}), x = get(F.find(C.courses, D.mullaitivu, v), I('Sports Science and Management', 'Jayewardenepura')); assert.equal(x.k, 1); assert.equal(x.m.k, 1);
});
test('our videos: each stream gets its own video once it is public', () => {
  const words = (l) => JSON.parse(fs.readFileSync(new URL('../public/' + l + 'index.html', import.meta.url), 'utf8').match(/id="words">(.*?)<\/script>/s)[1]).vids;
  for (const l of ['', 'si/', 'ta/']) {
    const v = words(l), before = Date.parse('2027-01-01T04:00:00Z'), after = Date.parse('2027-01-01T05:00:00Z'), id = (s, t) => { const p = F.videoFor(v, s, t); return p.own + ' ' + p.video.id; };
    assert.equal(id('B', before), 'true as5-Bdov1ws'); assert.equal(id('M', before), 'true -gDy8gCMgKU'); assert.equal(id('C', before), 'true aRcGhXn01cs');
    assert.equal(id('A', before), 'false lufoaflI4V4'); assert.equal(id('A', after), 'true -JkLM4ziHBo');
    for (const s of 'BMCAET') assert.ok(F.videoFor(v, s, after).video, s);
    const two = (s, t) => (F.videoFor(v, s, Date.parse(t)).also || {}).id || '', out = '2027-01-02T05:00:00Z';   // the BSc video under the main one, for Biology and Maths only
    for (const s of 'BMCAET') { assert.equal(two(s, out), 'BM'.includes(s) ? 'QX3Obx7BFXw' : '', s); assert.equal(two(s, '2027-01-02T04:00:00Z'), ''); }
    for (const x of v) { assert.ok(x.t.length > 8 && !/[\u2013\u2014]/.test(x.t)); assert.ok(fs.statSync(new URL('../public/img/v/' + x.id + '.webp', import.meta.url)).size > 5000, x.id); }
    assert.equal(new Set(v.map((x) => x.id)).size, v.length);
  }
});
