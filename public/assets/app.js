/* NerdByte Z-score course finder. No libraries. The logic at the top has no page code, so tests/logic.test.mjs can run it. */
(function (root) {
  'use strict';
  var BITS = {B: 1, M: 2, C: 4, A: 8, E: 16, T: 32};
  var HOME = {B: 1, M: 2, C: 4, A: 8, E: 48, T: 48};   // a course is the stream's own when no other stream may apply (the two Technology streams count as one)
  var Z_MIN = -4, Z_MAX = 4, MAX_DISTRICT_RANK = 60000, MAX_ISLAND_RANK = 200000;
  /* District seats of Medicine and Engineering in the last full count, A/L 2023 (UGC Statistics 2024, table 02-04): [merit, quota] in the order of DISTRICTS. */
  var DISTRICTS = ['colombo', 'gampaha', 'kalutara', 'matale', 'kandy', 'nuwara-eliya', 'galle', 'matara', 'hambantota', 'jaffna', 'kilinochchi', 'mannar', 'mullaitivu', 'vavuniya', 'trincomalee', 'batticaloa', 'ampara', 'puttalam', 'kurunegala', 'anuradhapura', 'polonnaruwa', 'badulla', 'monaragala', 'kegalle', 'ratnapura'];
  var SEATS = {
    B: {merit: [199, 56, 41, 9, 69, 10, 77, 39, 17, 67, 5, 2, 2, 5, 11, 23, 23, 18, 52, 17, 4, 11, 4, 32, 30], quota: [126, 124, 66, 27, 76, 49, 59, 45, 43, 39, 9, 7, 6, 12, 29, 36, 47, 53, 89, 59, 28, 56, 32, 46, 74]},
    M: {merit: [271, 71, 45, 6, 52, 9, 97, 75, 26, 65, 5, 1, 1, 5, 5, 18, 10, 14, 66, 10, 10, 24, 16, 20, 27], quota: [146, 143, 75, 31, 88, 56, 68, 52, 50, 46, 11, 10, 9, 15, 32, 42, 54, 61, 102, 69, 32, 65, 36, 53, 85]}
  };

  /* ---------- checks on what the student types: {ok, value} or {ok: false, error, hint} ---------- */
  function digits(s) { // Sinhala, Tamil and full-width digits typed on a phone keyboard become 0-9
    return s.replace(/[\u0BE6-\u0BEF\u0DE6-\u0DEF\uFF10-\uFF19]/g, function (c) { var n = c.charCodeAt(0); return String(n >= 0xFF10 ? n - 0xFF10 : n >= 0x0DE6 ? n - 0x0DE6 : n - 0x0BE6); });
  }
  function checkZ(raw) {
    var s = digits(String(raw == null ? '' : raw)).replace(/[\s\u00A0]/g, '').replace(/[\u2212\u2013\u2014]/g, '-').replace(/^\+/, '');
    if (!s) return {ok: false, error: 'e_z'};
    if (/^-?\d+,\d+$/.test(s)) s = s.replace(',', '.');
    if (/^-?\.\d+$/.test(s)) s = s.replace('.', '0.');
    if (!/^-?\d+(\.\d*)?$/.test(s)) return {ok: false, error: 'e_znum'};
    if (/^-?[0-3]\d{3,4}$/.test(s)) return {ok: false, error: 'e_zdot', hint: s.replace(/^(-?\d)/, '$1.')};
    var v = Number(s);
    if (!isFinite(v) || v < Z_MIN || v > Z_MAX) return {ok: false, error: 'e_zrange'};
    if (/\.\d{5,}$/.test(s)) return {ok: false, error: 'e_zdec'};
    return {ok: true, value: v === 0 ? 0 : v};
  }
  function checkRank(raw, max, tooBig) {
    var s = digits(String(raw == null ? '' : raw)).replace(/[\s\u00A0]/g, '');
    if (!s) return {ok: true, value: null};
    if (/^\d{1,3}(,\d{3})+$/.test(s)) s = s.replace(/,/g, '');
    if (!/^\d+$/.test(s) || Number(s) < 1) return {ok: false, error: 'e_rank'};
    if (Number(s) > max) return {ok: false, error: tooBig};
    return {ok: true, value: Number(s)};
  }
  /* ---------- A/L subjects, grades and O/L grades ---------- */
  var ALL = 'BIO CHE PHY CM HM MAT AGR ICT ACC BS ECO STA ET BST SFT GEO HIS POL LOG MED HEC BUD HIN CHR ISL BUC HIC CHC ISC GRC ART DAN MUS DRA SIN TAM ENG ARA PAL SAN CHI FRE GER HND JAP MAL RUS KOR CIV EEI AGT MEC FOT BRT'.split(' ');
  var COMMON = {B: 'BIO CHE PHY AGR MAT', M: 'CM PHY CHE ICT HM', C: 'ACC BS ECO STA ICT', A: 'SIN TAM ENG GEO HIS POL LOG ECO MED ICT HEC BUC HIC CHC ISC ART DAN MUS DRA', E: 'ET SFT ICT MAT ENG ECO GEO BS ACC MED HEC ART AGR', T: 'BST SFT AGR ICT ENG ECO GEO BS ACC MED HEC ART MAT'};
  var START = {B: ['BIO', 'CHE'], M: ['CM', 'PHY'], C: [], A: [], E: ['ET', 'SFT'], T: ['BST', 'SFT']};   // filled in for the student; only the third subject is left
  /* the Arts baskets, UGC handbook 2025/2026 section 2.2.1.1 */
  var TECH = 'CIV EEI AGT MEC FOT BRT'.split(' '), SOCIAL = 'ECO GEO HIS HEC AGR MAT CM MED ICT ACC STA POL LOG'.split(' ').concat(TECH), FAITH = 'BUD HIN CHR ISL BUC HIC CHC ISC GRC'.split(' '), ARTS = ['ART', 'DAN', 'MUS', 'DRA'], NATIONAL = ['SIN', 'TAM', 'ENG'], CLASSIC = ['ARA', 'PAL', 'SAN'], FOREIGN = 'CHI FRE GER HND JAP MAL RUS KOR'.split(' '), LANG = NATIONAL.concat(CLASSIC, FOREIGN), BASKETS = SOCIAL.concat(FAITH, ARTS, LANG);
  var SAME = [['BUD', 'BUC'], ['HIN', 'HIC'], ['CHR', 'CHC'], ['ISL', 'ISC']], RANK = {A: 5, B: 4, C: 3, S: 2, F: 1, W: 1};
  function of(a, list) { return a.filter(function (x) { return list.indexOf(x) >= 0; }); }
  /* do these three subjects belong to the stream at all? Kept loose on purpose: only a clear mistake stops the student */
  function fits(a, s) {
    var n = function (t) { return of(a, t.split(' ')).length; };
    return s === 'B' ? n('BIO AGR') > 0 && n('BIO AGR CHE PHY MAT CM HM') > 1 : s === 'M' ? n('CM HM MAT') > 0 && n('CM HM MAT PHY CHE ICT') > 1 : s === 'C' ? n('BS ECO ACC') > 0 && n('BS ECO ACC STA') > 1 : s === 'E' ? n('ET SFT') === 2 : s === 'T' ? n('BST SFT') === 2 : of(a, BASKETS).length > 1;
  }
  function checkSubjects(a, g, s) {
    a = a.map(function (x) { return ALL.indexOf(x) >= 0 ? x : ''; }); g = (g || []).map(function (x) { return 'ABCSF'.indexOf(x) >= 0 ? x : ''; });
    if (a.length !== 3 || a.indexOf('') >= 0) return {error: 'e_sub', at: Math.max(0, a.indexOf(''))};
    for (var k = 1; k < 3; k++) if (a.indexOf(a[k]) < k) return {error: 'e_dup', at: k};
    for (k = 0; k < SAME.length; k++) if (of(a, SAME[k]).length === 2) return {error: 'e_pair', subs: SAME[k], at: a.indexOf(SAME[k][1])};
    if (!fits(a, s)) return {error: 'e_fit', stream: s, at: 2};
    var n = g.filter(Boolean).length; if (n && n < 3) return {error: 'e_gr', at: g.indexOf(''), grade: true};
    if (g.indexOf('F') >= 0) return {error: 'e_f', at: g.indexOf('F'), grade: true};
    return null;
  }
  function artsRule(a) { // 0 allowed, 1 not allowed, 2 the handbook is not clear: ask the student to check, 3 no subject from basket 1
    if (of(a, BASKETS).length < 3 || of(a, TECH).length > 1 || of(a, FAITH).length > 2 || of(a, ARTS).length > 2) return 1;
    var nat = of(a, NATIONAL).length, cla = of(a, CLASSIC).length, lang = of(a, LANG).length;
    if (lang === 3) return nat === 3 || (nat === 1 && cla === 2) ? 0 : nat === 2 && cla === 1 ? 2 : 1;
    if (!of(a, SOCIAL).length) return lang === 2 ? 0 : 3;   // two languages with a religion, civilization or aesthetic subject
    return of(a, ['AGR', 'MAT', 'CM']).length > 1 || of(a, ['ACC', 'STA']).length > 1 ? 2 : 0;   // written as one choice in the handbook
  }
  function palee(a) { return of(a, BASKETS).length === 3 && of(a, LANG).length < 3 && of(a, FAITH).length < 2 && of(a, TECH).length < 2 && of(a, ['ACC', 'STA', 'ECO']).length < 2; }
  /* one course against one student. no = why the course is closed, ask = what the student still has to check, cost = how far away it is */
  function open(rules, v) {
    var no = [], ask = [], cost = 0;
    (rules || []).forEach(function (r) {
      var have, k = r[0];
      if (k === 'a') {
        var list = r[3].split(' '); have = of(v.a, list);
        if (have.length < r[1]) { no.push({k: 'sub', n: r[1] - have.length, list: list.filter(function (x) { return have.indexOf(x) < 0; })}); cost += r[1] - have.length; }
        else if (r[2] !== 'S') {
          var why = {k: 'gr', n: r[1], g: r[2], list: have}; if (!v.g) ask.push(why);
          else if (have.filter(function (x) { return RANK[v.g[v.a.indexOf(x)]] >= RANK[r[2]]; }).length < r[1]) { no.push(why); cost++; }
        }
      } else if (k === 'l') { have = v.a.filter(function (x) { return r[1].split(' ').indexOf(x) < 0; }); if (have.length) { no.push({k: 'with', list: have}); cost += have.length; } }
      else if (k === 'o') { var w = {k: 'ol', s: r[1], g: r[2]}, got = v.o && v.o[r[1]]; if (!got) ask.push(w); else if (RANK[got] < RANK[r[2]]) { no.push(w); cost++; } }
      else if (k === 't') { if (r[1].indexOf(v.s) < 0) { no.push({k: 'rule'}); cost += 9; } }
      else if (k === 'r') { var t = artsRule(v.a); if (t === 1 || t === 3) { no.push({k: t === 1 ? 'arts' : 'basket'}); cost++; } else if (t) ask.push({k: 'rule'}); }
      else if (k === 'p') { if (!palee(v.a)) { no.push({k: 'arts'}); cost++; } }
      else if (k === 'x') { // one of several sets is enough: take the open one with the least left to check, else the nearest one
        var best = r[1].map(function (q) { return open(q, v); }).sort(function (p, q) { return (p.no.length > 0) - (q.no.length > 0) || (p.no.length ? p.cost - q.cost : p.ask.length - q.ask.length); })[0];
        no = no.concat(best.no); ask = ask.concat(best.ask); cost += best.cost;
      }
    });
    return {no: no, ask: ask, cost: cost};
  }
  function checkAll(f) {
    var e = {}, z = checkZ(f.z), d = checkRank(f.dr, MAX_DISTRICT_RANK, 'e_dmax'), i = checkRank(f.ir, MAX_ISLAND_RANK, 'e_imax');
    if (!z.ok) e.z = z;
    if (DISTRICTS.indexOf(f.d) < 0) e.d = {error: 'e_d'};
    if (!Object.prototype.hasOwnProperty.call(BITS, f.s)) e.s = {error: 'e_s'};
    if (!d.ok) e.dr = d;
    if (!i.ok) e.ir = i;
    if (d.ok && i.ok && d.value && i.value && d.value > i.value) e.dr = {error: 'e_order'};
    var a = null, g = null, o = {};
    if (f.a && !e.s) { var c = checkSubjects(f.a, f.g, f.s); if (c) e.a = c; else { a = f.a.slice(); g = f.g && f.g[0] ? f.g.slice() : null; } }
    ['E', 'M', 'S', 'L'].forEach(function (k) { var x = f.o && f.o[k]; if (x && 'ABCSW'.indexOf(x) >= 0) o[k] = x; });
    return {ok: !Object.keys(e).length, errors: e, value: {z: z.value, d: f.d, s: f.s, a: a, g: g, o: o, dr: d.value, ir: i.value}};
  }

  /* ---------- the three groups. row = [ten years, [middle, low, high] or 0]; numbers are Z-scores times 10,000 ---------- */
  function judge(row, z) {
    var y = row[0], line = row[1], q = Math.round(z * 10000), had = 0, listed = 0, enough = 0, last = null, k;
    for (k = 0; k < y.length; k++) { if (y[k] !== 0) listed++; if (y[k] !== null && y[k] !== 0) { had++; if (q >= y[k]) enough++; last = k; } }   // listed counts NQC years too: the course ran, nobody from the district was selected
    var r = {had: had, listed: listed, enough: enough, last: last, nqcNow: y[y.length - 1] === null, line: line || null};
    if (!line) r.group = 3;
    else if (q >= line[2]) r.group = r.nqcNow ? 1 : 0;   // nobody selected last year: never more than "possible"
    else if (q >= line[1]) r.group = 1;
    else r.group = 2;
    /* order inside a group: the line you pass now (0), passed but nobody selected last year (1), just above you (2) */
    r.step = !line || q < line[0] ? 2 : r.nqcNow ? 1 : 0;
    return r;
  }
  /* ---------- island merit: 40% of the seats (Arts: all) go to the best Z-scores of the island, whatever the district ----------
     c[6] = [seats, merit seats, {stream: [inside, usual end, outside]}], island ranks of A/L 2026, made by src/merit.py */
  function rankAt(curve, z) { // the usual island rank of a Z-score in this stream; null outside the known range
    for (var k = 1; k < curve.length; k++) { var a = curve[k - 1], b = curve[k], q = z * 100; if (k === 1 && q >= a[0]) return 1; if (q >= b[0]) return Math.round(Math.exp(Math.log(b[1]) + (Math.log(a[1]) - Math.log(b[1])) * (q - b[0]) / (a[0] - b[0]))); }
    return null;
  }
  function odd(curve, v) { // rank and Z-score that cannot belong to the same student: the usual rank, else 0. Wide on purpose, only a clear slip counts
    if (!v.ir || !curve) return 0; var n = rankAt(curve, v.z); return n && (v.ir > n * 1.8 + 60 || v.ir < n / 1.8 - 60) ? n : 0;
  }
  function mainEnd(all, s) { // where the merit seats of the stream's main course usually end, at its easiest university
    var e = 0; all.forEach(function (a) { a.forEach(function (j) { if (j.name === MAIN[s][0] && j.merit) e = Math.max(e, j.merit.end); }); }); return e;
  }
  function near(n) { var s = n < 100 ? 10 : n < 1000 ? 50 : n < 10000 ? 100 : 500; return Math.max(10, Math.round(n / s) * s); }
  function merit(c, v) { // 0 very likely, 1 possible, 2 behind the merit seats, null not known
    var r = c[6] && c[6][2][v.s]; return r ? {seats: c[6][0], m: c[6][1], end: r[1], k: v.ir ? v.ir <= r[0] ? 0 : v.ir <= r[2] ? 1 : 2 : null} : null;
  }
  function find(courses, rows, v) {
    var g = [[], [], [], [], []];   // very likely, possible, unlikely, no recent cut-off, not open with these subjects or grades
    courses.forEach(function (c, i) {
      if (!(c[2] & BITS[v.s])) return;
      var j = judge(rows[i], v.z); j.i = i; j.own = !(c[2] & ~HOME[v.s]); j.name = c[0]; j.uni = c[1]; j.flags = c[3]; j.lang = c[5]; j.years = rows[i][0];
      j.merit = merit(c, v); if (j.merit && (v.odd || j.merit.k === null)) j.merit.k = null; else if (j.merit && j.merit.k === 1 && j.group === 2) j.merit.k = 2;   // the merit line is never below the district line, so "possible" would contradict "unlikely"
      else if (j.merit && j.merit.k === 0 && j.group === 2) { j.merit.k = 1; j.group = 1; }   // it can be in test courses (the district line counts only those who passed the test): the two lines disagree, so meet at "possible"
      if (j.merit && j.merit.k === 0) j.group = 0; else if (j.merit && j.merit.k === 1 && j.group === 3) j.group = 1;   // a merit seat does not depend on the district line
      var t = v.a ? open(c[4], v) : {no: [], ask: []}; j.no = t.no; j.ask = t.ask; g[t.no.length ? 4 : j.group].push(j);
    });
    var key = function (j) { return j.line ? j.line[0] : -1e9; };
    /* the stream's own courses, then those shared with other streams; highest line first; in "possible" the ones you pass come first, then the ones just above you, nearest first */
    g.forEach(function (a, k) { a.sort(function (p, q) { return (q.own - p.own) || (k === 1 && p.step - q.step) || (k === 1 && p.step === 2 ? key(p) - key(q) : key(q) - key(p)) || (p.name + p.uni < q.name + q.uni ? -1 : 1); }); });
    return g;
  }
  /* the course each stream asks about first (owner Dec 24 2026): shown on top when it is within reach, then the rest */
  var MAIN = {B: ['Medicine'], M: ['Engineering', 'Engineering (Earth Resources)', 'Engineering (Textile and Apparel)'], C: ['Management'], A: ['Law'], E: ['Engineering Technology (ET)'], T: ['Biosystems Technology (BST)']};
  function split(g, s) {
    var is = function (j) { return MAIN[s].indexOf(j.name) >= 0; }, not = function (j) { return !is(j); };
    var near = g[0].filter(is).concat(g[1].filter(is)), shut = (g[4] || []).filter(is).filter(function (j) { return j.group < 2; })[0] || null;   // the Z-score is enough, but a subject or grade is missing
    if (!near.length) return {near: [], far: [], rest: g, shut: shut};
    return {near: near, far: g[2].filter(is).concat(g[3].filter(is)), rest: g.map(function (a) { return a.filter(not); })};
  }
  function range(n) { // what we save instead of the exact rank
    if (!n) return '';
    var e = [10, 50, 100, 200, 300, 500, 750, 1000, 2000, 3000, 5000, 10000, 20000, 50000, 100000, 200000], a = 1;
    for (var k = 0; k < e.length; k++) { if (n <= e[k]) return a + ' to ' + e[k]; a = e[k] + 1; }
    return '';
  }
  function rankCheck(v) { // the district seats of the main course
    var s = SEATS[v.s]; if (!s || !v.dr) return [];
    var k = DISTRICTS.indexOf(v.d), m = s.merit[k], q = s.quota[k];
    return [{key: v.dr <= q ? 'rk_q' : v.dr <= m + q ? 'rk_m' : 'rk_o', r: v.dr, m: m, q: q, t: m + q}];
  }
  function tests(g) { return g[0].concat(g[1]).filter(function (j) { return j.flags & 1; }); }   // aptitude or practical test courses within reach
  /* the video for a stream: its own one if it is public already, else the general one */
  function videoFor(list, s, now) {
    var up = list.filter(function (v) { return !v.start || now >= Date.parse(v.start); }), own = up.filter(function (v) { return v.stream === s; })[0];
    return {own: !!own, video: own || up.filter(function (v) { return v.first; })[0] || null, also: up.filter(function (v) { return v.also && v.also.indexOf(s) >= 0; })[0] || null};
  }
  var api = {videoFor: videoFor, ALL: ALL, COMMON: COMMON, START: START, checkSubjects: checkSubjects, artsRule: artsRule, open: open, tests: tests, checkZ: checkZ, checkRank: checkRank, checkAll: checkAll, judge: judge, find: find, split: split, MAIN: MAIN, range: range, rankCheck: rankCheck, merit: merit, rankAt: rankAt, odd: odd, near: near, mainEnd: mainEnd, DISTRICTS: DISTRICTS, SEATS: SEATS, BITS: BITS, MAX_DISTRICT_RANK: MAX_DISTRICT_RANK, MAX_ISLAND_RANK: MAX_ISLAND_RANK};
  if (typeof document === 'undefined') { root.ZF = api; return; }

  /* ---------- page ---------- */
  var $ = function (id) { return document.getElementById(id); }, W = JSON.parse($('words').textContent), form = $('form');
  var fill = function (t, o) { return t.replace(/\{(\w)\}/g, function (m, k) { return o[k] == null ? m : o[k]; }); };
  var num = function (n) { return String(n).replace(/\B(?=(\d{3})+(?!\d))/g, ','); };
  var dz = function (d) { var a = Math.abs(d); return a < 0.005 ? a.toFixed(4) : a.toFixed(2); };   // a distance in Z-score, short when it is not tiny
  function el(tag, cls, text) { var n = document.createElement(tag); if (cls) n.className = cls; if (text != null) n.textContent = text; return n; }

  /* subjects: the usual ones of the stream first, then all others */
  var SEL = ['a1', 'a2', 'a3', 'gr1', 'gr2', 'gr3'].map($);
  function names(list, sep) { return list.map(function (c) { return W.sub[c]; }).join(sep || ', '); }
  function subjects(s) {
    var near = COMMON[s].split(' '), groups = [[W.common, near], [W.others, ALL.filter(function (c) { return near.indexOf(c) < 0; })]];
    [0, 1, 2].forEach(function (k) {
      var b = SEL[k]; while (b.options.length > 1) b.remove(1); b.querySelectorAll('optgroup').forEach(function (x) { x.remove(); });
      groups.forEach(function (g) { var o = el('optgroup'); o.label = g[0]; g[1].forEach(function (c) { var p = el('option', '', W.sub[c]); p.value = c; o.appendChild(p); }); b.appendChild(o); });
      b.value = START[s][k] || ''; SEL[k + 3].value = '';
    });
    $('a').hidden = false; show('a', null);
  }

  /* errors */
  var FIELDS = ['z', 'd', 's', 'a', 'dr', 'ir'], subjectAt = $('a1');
  function control(f) { return f === 's' ? form.querySelector('input[name=stream]') : f === 'a' ? subjectAt : $(f); }
  function show(f, err) {
    var p = $(f + '-e'), box = $(f), msg = err ? fill(W[err.error], {v: err.subs ? names(err.subs) : err.stream ? W.streams['BMCAET'.indexOf(err.stream)] : err.hint || ''}) : '';
    p.textContent = msg; p.hidden = !err; box.classList.toggle('bad', !!err);
    if (f === 's') form.querySelectorAll('input[name=stream]').forEach(function (r) { if (err) r.setAttribute('aria-invalid', 'true'); else r.removeAttribute('aria-invalid'); });
    else if (f === 'a') { SEL.forEach(function (x) { x.removeAttribute('aria-invalid'); x.classList.remove('bad'); }); if (err) { subjectAt = $((err.grade ? 'gr' : 'a') + (err.at + 1)); subjectAt.setAttribute('aria-invalid', 'true'); subjectAt.classList.add('bad'); } }
    else if (err) box.setAttribute('aria-invalid', 'true'); else box.removeAttribute('aria-invalid');
    return msg;
  }
  function read() { var s = form.querySelector('input[name=stream]:checked'); return {z: $('z').value, d: $('d').value, s: s ? s.value : '', a: [$('a1').value, $('a2').value, $('a3').value], g: [$('gr1').value, $('gr2').value, $('gr3').value], o: {E: $('oE').value, M: $('oM').value, S: $('oS').value, L: $('oL').value}, dr: $('dr').value, ir: $('ir').value}; }
  function report(errors) {
    var box = $('errors'), list = el('ul'); box.textContent = '';
    if (errors.dr || errors.ir) $('more').open = true;   // the ranks live in the folded optional part
    FIELDS.forEach(function (f) { var m = show(f, errors[f]); if (m) { var li = el('li'), a = el('a', '', m); a.href = '#' + (f === 's' ? 's' : f); a.addEventListener('click', function (e) { e.preventDefault(); control(f).focus(); }); li.appendChild(a); list.appendChild(li); } });
    box.hidden = !list.children.length;
    if (list.children.length) { box.appendChild(el('strong', '', W.e_sum)); box.appendChild(list); }
  }
  var tried = false;
  form.addEventListener('focusout', function (e) { // check one field when the student leaves it, but never complain about an empty field before the button is pressed
    var f = e.target.id; if (f === 'a' || FIELDS.indexOf(f) < 0 || (!tried && !e.target.value.trim())) return;
    var c = checkAll(read()); show(f, c.errors[f]); if (f === 'ir' && $('dr').value) show('dr', c.errors.dr);
  });
  form.addEventListener('change', function (e) { if (e.target.name === 'stream') { show('s', null); subjects(e.target.value); } if (SEL.indexOf(e.target) >= 0) { var c = checkAll(read()).errors.a, wait = c && (c.error === 'e_sub' || c.error === 'e_gr'); show('a', wait && !tried ? null : c); } if (e.target.id === 'd' && e.target.value) show('d', null); });

  /* the last details, kept on this phone only, so a student who comes back does not type everything again */
  function restore() {
    var s; try { s = JSON.parse(localStorage.getItem('zf') || 'null'); } catch (e) { return; }
    if (!s || !s.z || $('z').value) return;
    $('z').value = s.z; $('d').value = s.d || ''; var r = s.s && form.querySelector('input[name=stream][value="' + s.s + '"]');
    if (r) { r.checked = true; subjects(s.s); [0, 1, 2].forEach(function (k) { if (s.a && s.a[k]) SEL[k].value = s.a[k]; if (s.g && s.g[k]) SEL[k + 3].value = s.g[k]; }); }
    'EMSL'.split('').forEach(function (c) { if (s.o && s.o[c]) $('o' + c).value = s.o[c]; }); $('dr').value = s.dr || ''; $('ir').value = s.ir || '';
    if (s.dr || s.ir || (s.o && (s.o.E || s.o.M || s.o.S || s.o.L))) $('more').open = true;
    $('back').hidden = false;
  }
  $('back-x').addEventListener('click', function () { try { localStorage.removeItem('zf'); } catch (e) { /* private mode */ } form.reset(); $('a').hidden = true; $('more').open = false; $('back').hidden = true; tried = false; report({}); $('z').focus(); });

  /* data, with a time limit and one more try */
  var cache = {};
  function get(u) {
    if (cache[u]) return cache[u];
    var go = function () {
      var c = new AbortController(), t = setTimeout(function () { c.abort(); }, 15000);
      return fetch(u, {signal: c.signal}).then(function (r) { if (!r.ok) throw new Error(r.status); return r.json(); }).finally(function () { clearTimeout(t); });
    };
    cache[u] = go().catch(go).catch(function (e) { delete cache[u]; throw e; }); return cache[u];
  }
  function sound(c, r) { return c && Array.isArray(c.courses) && Array.isArray(r) && r.length === c.courses.length && c.years.length === 10 && !!c.curve && r.every(function (x) { return Array.isArray(x[0]) && x[0].length === 10; }); }

  /* the video of the student's stream, on top of the results. Biology and Maths get the BSc video under it, as a smaller card */
  function card(v, cls) {
    var d = el('div', cls), a = el('a', 'v'), i = el('img');
    a.href = 'https://youtu.be/' + v.id; a.dataset.v = v.id; a.target = '_blank'; a.rel = 'noopener'; i.src = '/img/v/' + v.id + '.webp?v=' + v.pic; i.width = 720; i.height = 405; i.alt = '';
    a.appendChild(i); a.appendChild(el('b', '', cls === 'vid' ? v.t : v.short || v.t)); a.appendChild(el('span', 'pl', W.vid_btn)); d.appendChild(a); return d;
  }
  function topVideo(s) {
    var p = videoFor(W.vids, s, Date.now()), box = $('vtop'), m = el('a', 'link', W.vid_more); stop(); box.textContent = ''; box.hidden = !p.video; if (!p.video) return;
    m.href = '#video'; box.parentNode.classList.toggle('both', !!p.also);
    box.appendChild(el('h3', '', W.vid_top)); if (!p.own) box.appendChild(el('p', '', W.vid_soon)); box.appendChild(card(p.video, 'vid'));
    if (p.also) { box.appendChild(el('h4', '', W.vid_also)); box.appendChild(card(p.also, 'vid also')); }
    box.appendChild(m);
  }

  /* one course */
  var YEARS = [], LOCAL = {c: {}, u: {}};   // official Sinhala or Tamil names, with the English name kept under them
  function nameOf(j) { return LOCAL.c[j.name] || j.name; }
  function uniOf(j) { return LOCAL.u[j.uni] || j.uni; }
  /* ten years as ten dots, oldest on the left: filled = your Z-score beat that year's cut-off, hollow = it did not, dash = no cut-off. Counting beats reading distances */
  function dots(j, z) {
    var q0 = Math.round(z * 10000), s = el('span', 'dots');
    j.years.forEach(function (q) { s.appendChild(el('i', q ? (q0 >= q ? 'y' : 'n') : 'x')); });
    s.setAttribute('role', 'img'); s.setAttribute('aria-label', fill(W.enough, {a: j.enough, b: j.had}) + ' (' + YEARS[0] + ' - ' + YEARS[9] + ')'); return s;
  }
  function history(j, z) {
    var t = el('table', 'yrs'), hd = el('tr'), th = el('thead'), tb = el('tbody'), q0 = Math.round(z * 10000);
    [W.year, W.cut, W.vs].forEach(function (x) { hd.appendChild(el('th', '', x)); }); th.appendChild(hd); t.appendChild(th);
    for (var k = 9; k >= 0; k--) {
      var q = j.years[k], tr = el('tr', q ? (q0 >= q ? 'yes' : 'no') : 'nil'); tr.appendChild(el('td', '', YEARS[k]));
      if (q) { var d = z - q / 10000; tr.appendChild(el('td', '', (q / 10000).toFixed(4))); tr.appendChild(el('td', '', (d >= 0 ? '+' : '−') + dz(d))); }
      else { var td = el('td', '', q === null ? W.nqc : W.notoff); td.colSpan = 2; tr.appendChild(td); }
      tb.appendChild(tr);
    }
    t.appendChild(tb); return t;
  }
  function says(r) { // one rule in words
    if (r.k === 'ol') return fill(W.needs, {x: fill(W.olg, {x: W.ol['EMSL'.indexOf(r.s)], g: r.g})});
    if (r.k === 'with') return fill(W.notwith, {x: names(r.list)});
    if (r.k === 'arts') return W.arts_no; if (r.k === 'basket') return W.arts_b1;
    if (r.k === 'gr') return fill(W.needs, {x: r.n >= r.list.length ? fill(W.c_in, {g: r.g, x: names(r.list)}) : r.n > 1 ? fill(W.c_n, {g: r.g, n: r.n}) : fill(W.c_in, {g: r.g, x: names(r.list, ' / ')})});
    if (r.k === 'sub') { var x = r.n >= r.list.length ? names(r.list) : names(r.list.slice(0, 5), ' / ') + (r.list.length > 5 ? ' / ...' : ''); return fill(W.needs, {x: r.n > 1 && r.n < r.list.length ? fill(W.of_n, {n: r.n, x: x}) : x}); }
    return W.t_rule;
  }
  function course(j, z, badge) {
    var li = el('li', 'row g' + j.group), a = el('div', 'who'), tags = el('p', 'tags'), f = el('button', 'facts'), info = [];
    li.dataset.i = j.i; li.dataset.en = j.name; li.dataset.find = (j.name + ' ' + j.uni + ' ' + nameOf(j) + ' ' + uniOf(j)).toLowerCase();
    a.appendChild(el('h4', '', nameOf(j))); if (nameOf(j) !== j.name) { var en = el('p', 'en', j.name); en.lang = 'en'; a.appendChild(en); } a.appendChild(el('p', 'uni', uniOf(j)));
    /* why a course is closed, or what to check, always shows; the other tags show two, then "+n" */
    if (j.no.length) j.no.forEach(function (r) { tags.appendChild(el('span', 'shut_', says(r))); }); else j.ask.forEach(function (r) { tags.appendChild(el('span', 'need', says(r))); });
    if (badge) info.push(el('span', 'badge g' + j.group, W.g[j.group]));
    if (j.merit && j.merit.k !== null && j.merit.k < 2 && !j.no.length) { info.push(el('span', 'mer m' + j.merit.k, W.mer_k[j.merit.k])); li.dataset.m = '1'; }
    if (j.flags & 1) info.push(el('span', 'test', j.flags & 4 ? W.t_prac : W.t_apt)); if (j.lang) info.push(el('span', '', j.lang === 's' ? W.med_s : W.med_t)); if (j.flags & 2) info.push(el('span', '', W.t_isl));
    if (j.had && j.listed < 4) info.push(el('span', '', W.t_new)); if (j.nqcNow && j.line) info.push(el('span', '', W.t_nqc));
    info.forEach(function (t, k) { t.hidden = info.length > 3 && k >= 2; tags.appendChild(t); });
    if (info.length > 3) { var plus = el('button', 'plus', '+' + (info.length - 2)); plus.type = 'button'; plus.addEventListener('click', function () { info.forEach(function (t) { t.hidden = false; }); plus.remove(); }); tags.appendChild(plus); }
    if (tags.children.length) a.appendChild(tags);
    if (j.last !== null) {
      var c = j.years[j.last], d = z - c / 10000, v = el('p', 'verdict'), hrow = el('p', 'hist');
      v.appendChild(el('span', '', W.last + ' (' + YEARS[j.last] + ')')); v.appendChild(el('b', '', (c / 10000).toFixed(4))); v.appendChild(el('mark', d >= 0 ? 'up' : 'dn', fill(d >= 0 ? W.v_up : W.v_dn, {d: dz(d)})));
      hrow.appendChild(dots(j, z)); hrow.appendChild(el('span', 'often', fill(W.enough, {a: j.enough, b: j.had}))); f.appendChild(v); f.appendChild(hrow);
    }
    var b = f; f.type = 'button'; f.setAttribute('aria-expanded', 'false'); (f.querySelector('.hist') || f).appendChild(el('span', 'link more', W.years));
    b.addEventListener('click', function () {
      var box = li.querySelector('.detail');
      if (!box) {
        box = el('div', 'detail'); box.hidden = true;
        if (j.line) box.appendChild(el('p', 'exp', fill(W.exp, {a: (j.line[1] / 10000).toFixed(2), b: (j.line[2] / 10000).toFixed(2)})));
        box.appendChild(history(j, z));
        if (j.merit) box.appendChild(el('p', 'end', fill(j.merit.m === j.merit.seats ? W.mer_all_ : W.mer_end, {m: num(j.merit.m), n: num(j.merit.seats), r: num(near(j.merit.end))})));
        li.appendChild(box);
      }
      box.hidden = !box.hidden; b.setAttribute('aria-expanded', String(!box.hidden));
    });
    li.appendChild(a); li.appendChild(f); return li;
  }

  /* all results */
  var FIRST = window.matchMedia && matchMedia('(max-width: 599px)').matches ? 6 : 10;   // rows shown per group before "Show more": fewer on a phone
  /* adds rows, with one small heading where the courses shared with other streams begin */
  function put(ul, list, z, badge, plain) {
    list.forEach(function (j) { if (!badge && !plain && !j.own && ul.querySelector('.own') && !ul.querySelector('.shared')) ul.appendChild(el('li', 'shared', W.shared)); var r = course(j, z, badge); if (j.own) r.classList.add('own'); ul.appendChild(r); });
  }
  /* a button that adds more rows to a list: used for long groups and for the harder universities of the main course */
  function moreRows(s, ul, list, z, text, badge) {
    var b = el('button', 'btn fold', text); b.type = 'button';
    s.rest_ = function () { if (!b.parentNode) return; put(ul, list, z, badge); b.remove(); };
    b.addEventListener('click', function () { var n = ul.children.length; s.rest_(); filter(); var x = ul.children[n]; if (x) { x.tabIndex = -1; x.focus({preventScroll: true}); } }); s.appendChild(b);
  }
  /* the stream's main course (Medicine, Engineering...) is always answered on top, also when the answer is no */
  function mainCourse(p, v, all) {
    var box = $('first'); box.textContent = ''; $('rest').hidden = !p.near.length; var name = W.main['BMCAET'.indexOf(v.s)];
    if (p.shut) { var m = el('div', 'mainno'), t = el('p', 'tags'); m.appendChild(el('h3', '', fill(W.main_no, {c: name}))); p.shut.no.forEach(function (r) { t.appendChild(el('span', 'shut_', says(r))); }); m.appendChild(t); box.appendChild(m); }
    if (!p.near.length) {
      var q = Math.round(v.z * 10000), best = null, mains = all[2].concat(all[3]).filter(function (j) { return MAIN[v.s].indexOf(j.name) >= 0; });
      if (p.shut || !mains.length) return;
      mains.forEach(function (j) { if (j.last === null) return; var gap = j.years[j.last] - q; if (!best || gap < best.gap) best = {j: j, gap: gap}; });
      var c = el('div', 'mainfar'), see = el('button', 'link', fill(W.main_see, {c: name}));
      c.appendChild(el('h3', '', fill(W.main_far, {c: name})));
      if (best && best.gap > 0) c.appendChild(el('p', '', fill(W.main_close, {u: uniOf(best.j), x: (best.j.years[best.j.last] / 10000).toFixed(4), d: dz(best.gap / 10000)})));
      c.appendChild(el('p', '', W.main_dream)); see.type = 'button';
      see.addEventListener('click', function () { $('q').value = nameOf(mains[0]); all_(); filter(); var g = $('g2') || $('g3'); if (g) g.scrollIntoView({behavior: calm() ? 'auto' : 'smooth'}); });
      c.appendChild(see); box.appendChild(c); return;
    }
    var s = el('section', 'group main'), h = el('div', 'ghead'), ul = el('ul', 'rows'), a = p.near.filter(function (j) { return j.group === 0; }).length, b = p.near.length - a;
    h.appendChild(el('h3', '', fill(W.main_h, {c: name}))); h.appendChild(el('p', '', [a ? W.g[0] + ': ' + a : '', b ? W.g[1] + ': ' + b : ''].filter(Boolean).join(', ')));
    if (p.end && !v.odd) { var e = el('p', 'end', fill(W.mer_c, {c: name, n: num(near(p.end))}) + ' '); if (v.ir) e.appendChild(el('b', '', fill(W.mer_you, {r: num(v.ir)}))); else { var x = el('button', 'link', W.mer_add); x.type = 'button'; x.addEventListener('click', toRank); e.appendChild(x); } h.appendChild(e); }
    s.appendChild(h); p.near.forEach(function (j) { ul.appendChild(course(j, v.z, true)); }); s.appendChild(ul);
    if (p.far.length) moreRows(s, ul, p.far, v.z, fill(W.main_more, {n: p.far.length}), true); box.appendChild(s);
  }
  function group(k, list, z) {
    var s = el('section', 'group g' + k), h = el('div', 'ghead'), ul = el('ul', 'rows'), folded = k >= 2 && list.length > 0; s.id = 'g' + k;
    var t = el('h3', '', W.g[k]); t.tabIndex = -1; t.insertBefore(el('i', 'ic', ''), t.firstChild); t.appendChild(el('span', 'n', list.length)); h.appendChild(t); h.appendChild(el('p', '', k === 4 ? W.closed_p : list.length ? W.gd[k] : W.empty[k])); s.appendChild(h);
    if (list.length) {
      var add = function () { put(ul, list, z, false, k === 4); };
      if (folded) {
        ul.hidden = true; var b = el('button', 'btn fold', fill(W.show, {n: list.length})); b.type = 'button'; b.setAttribute('aria-expanded', 'false');
        s.open_ = function (on) { if (on && !ul.children.length) add(); ul.hidden = !on; b.setAttribute('aria-expanded', String(on)); b.textContent = on ? W.hide : fill(W.show, {n: list.length}); };
        b.addEventListener('click', function () { s.open_(ul.hidden); filter(); }); s.appendChild(b);
      } else { var long = list.length > FIRST + 2; put(ul, long ? list.slice(0, FIRST) : list, z); }
      s.appendChild(ul);
      if (!folded && list.length > FIRST + 2) moreRows(s, ul, list.slice(FIRST), z, fill(W.more, {n: list.length - FIRST}));
    }
    return s;
  }
  function goTo(s) { all_(); if (s.open_) s.open_(true); filter(); s.scrollIntoView({behavior: calm() ? 'auto' : 'smooth'}); s.querySelector('h3').focus({preventScroll: true}); }
  /* the courses with an aptitude or practical test that are within reach: folded, because each row also carries the tag */
  function aptitude(list) {
    var box = $('apt'); box.textContent = ''; box.hidden = !list.length; box.open = false; if (!list.length) return;
    box.appendChild(el('summary', '', fill(W.apt, {n: list.length}))); box.appendChild(el('p', '', W.apt_p)); var ul = el('ul');
    list.forEach(function (j) {
      var li = el('li'), b = el('button'), t = el('span', 'nm'); b.type = 'button'; b.dataset.en = j.name; t.appendChild(el('b', '', nameOf(j))); t.appendChild(el('span', '', uniOf(j))); b.appendChild(t); b.appendChild(el('span', 'badge g' + j.group, W.g[j.group]));
      b.addEventListener('click', function () { $('q').value = ''; all_(); document.querySelectorAll('#first .group, #lists .group').forEach(function (s) { if (s.rest_ && !document.querySelector('[data-i="' + j.i + '"]')) s.rest_(); }); filter(); var r = document.querySelector('.row[data-i="' + j.i + '"]'); if (r) { r.scrollIntoView({behavior: 'instant', block: 'center'}); r.tabIndex = -1; r.focus({preventScroll: true}); } });
      li.appendChild(b); ul.appendChild(li);
    }); box.appendChild(ul); var gd = el('a', 'btn gd', W.guide); gd.href = W.guide_u; gd.target = '_blank'; gd.rel = 'noopener'; box.appendChild(gd);
  }
  /* island merit and district rank: one short answer, the explanation folded */
  var only = false;
  function toRank() { $('more').open = true; $('ir').scrollIntoView({behavior: calm() ? 'auto' : 'smooth', block: 'center'}); $('ir').focus({preventScroll: true}); }
  function all_() { // leave the "merit courses only" view and fold the long groups again
    if (!only) return; only = false; $('mer').textContent = $('mer').dataset.t; ['g2', 'g3'].forEach(function (id) { var s = $(id); if (s && s.open_) s.open_(false); });
  }
  function ranks(all, v, p) {
    var r = $('rank'), rc = rankCheck(v), name = W.main['BMCAET'.indexOf(v.s)], why = el('details', 'why'), inner = el('div');
    var say = function (k, o, c, into) { (into || r).appendChild(el('p', c || '', fill(W[k], o))); }, btn = function (text, fn) { var b = el('button', 'btn', text); b.type = 'button'; b.addEventListener('click', function () { fn(b); }); r.appendChild(b); return b; };
    if (v.odd) $('first').before(r); else if (v.ir) $('rest').before(r); else $('lists').after(r); r.textContent = ''; r.hidden = false; only = false; r.classList.toggle('ask', !v.ir); r.appendChild(el('h3', '', W.rk));
    why.appendChild(el('summary', '', W.why)); why.appendChild(inner);
    if (!v.ir) { say('mer_ask', {}); btn(W.mer_add, toRank); say(v.s === 'A' ? 'mer_pa' : 'mer_p', {}, '', inner); }
    else if (v.odd) { say('mer_odd', {z: v.z.toFixed(4), r: num(v.ir), n: num(near(v.odd))}, 'out_'); btn(W.mer_fix, toRank); }
    else {
      var on = all[0].concat(all[1], all[2], all[3]).filter(function (j) { return j.merit && j.merit.k < 2; }), a = on.filter(function (j) { return j.merit.k === 0; }).length;
      say(on.length ? 'mer_sum' : 'mer_0', {r: num(v.ir), a: a, b: on.length - a}, on.length ? 'in_' : 'out_');
      if (on.length) { var b = btn(fill(W.mer_show, {n: on.length}), function () { $('q').value = ''; if (only) all_(); else { only = true; b.textContent = W.mer_back; } filter(); }); b.id = 'mer'; b.dataset.t = b.textContent; }
      if (!p.near.length && p.end) say('mer_c', {c: name, n: num(near(p.end))}, '', inner);
      say(v.s === 'A' ? 'mer_pa' : 'mer_p', {}, '', inner);
    }
    rc.forEach(function (o) { say(o.key, {r: num(o.r), m: o.m, q: o.q, t: o.t, d: W.dist[v.d], c: v.s === 'B' ? W.med : W.eng}, o.key === 'rk_o' ? 'out_' : 'in_'); });
    if (v.ir && !v.odd) say('mer_src', {}, 'small', inner); if (rc.length) say('rk_src', {}, 'small', inner);
    if (inner.children.length) r.appendChild(why);
  }
  function draw(all, v) {
    topVideo(v.s);
    var p = split(all, v.s), g = p.rest; p.end = mainEnd(all, v.s); mainCourse(p, v, all);
    var tiles = $('tiles'), lists = $('lists'), sum = $('out-s'); tiles.textContent = ''; lists.textContent = ''; $('q').value = '';
    $('out-l').textContent = fill(W.res_line, {z: String(+v.z.toFixed(4)), d: W.dist[v.d], s: W.streams['BMCAET'.indexOf(v.s)]});
    sum.hidden = all[0].length > 0; sum.textContent = all[0].length ? '' : all[1].length ? fill(W.sum_0, {b: all[1].length}) : W.sum_none;
    [0, 1, 2].forEach(function (k) {
      var b = el('button', 'tile g' + k); b.type = 'button'; b.appendChild(el('i', 'ic', '')); b.appendChild(el('b', '', g[k].length)); b.appendChild(el('span', '', W.g[k]));
      b.addEventListener('click', function () { goTo($('g' + k)); }); tiles.appendChild(b);
    });
    aptitude(tests(all));
    var c = $('shut'), cn = g[4].length; c.textContent = ''; c.hidden = !cn; if (cn) { var cb = el('button', 'link', fill(W.closed, {n: cn})); cb.type = 'button'; cb.addEventListener('click', function () { goTo($('g4')); }); c.appendChild(cb); }
    [0, 1, 2, 3, 4].forEach(function (k) { if (k < 3 || g[k].length) lists.appendChild(group(k, g[k], v.z)); });
    ranks(all, v, p);
    var none = el('p', 'none'); none.id = 'none'; none.hidden = true; lists.appendChild(none);
    $('live').textContent = [0, 1, 2].map(function (k) { return W.g[k] + ': ' + all[k].length; }).join(', ');
  }
  function filter() {
    var q = $('q').value.trim().toLowerCase().slice(0, 60), hit = 0;
    document.querySelectorAll('#first .group, #lists .group').forEach(function (s) {
      var cut = q || only; if (cut && s.open_ && (q || s.id !== 'g4') && s.querySelector('.rows').hidden) s.open_(true); if (cut && s.rest_) s.rest_();
      var n = 0; s.querySelectorAll('.row').forEach(function (r) { var ok = (!q || r.dataset.find.indexOf(q) >= 0) && (!only || r.dataset.m === '1'); r.hidden = !ok; if (ok) n++; }); hit += n; s.hidden = !!cut && !n; s.querySelectorAll('.shared').forEach(function (x) { x.hidden = !!cut; });
    });
    var none = $('none'); if (!none) return; none.textContent = ''; none.hidden = !q || hit > 0;
    if (q && !hit) { none.appendChild(el('span', '', fill(W.nofind, {q: q}) + ' ')); var b = el('button', 'link', W.clear); b.type = 'button'; b.addEventListener('click', function () { $('q').value = ''; filter(); $('q').focus(); }); none.appendChild(b); }
  }
  $('q').addEventListener('input', function () { all_(); filter(); });
  function calm() { return window.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches; }

  /* save the search in the owner's Google Sheet (build/sheet.gs). Off while W.sheet is empty. It must never disturb the student: errors are ignored, the same search is sent once, at most 30 per visit. */
  var sent = {}, count = 0;
  function save(v, g) {
    if (!W.sheet) return;
    var o = {language: W.lang, stream: {B: 'Biology', M: 'Maths', C: 'Commerce', A: 'Arts', E: 'Engineering Technology', T: 'Biosystems Technology'}[v.s], district: v.d, subjects: v.a ? v.a.slice().sort().join(' ') : '', zscore: v.z.toFixed(2), district_rank_range: range(v.dr), island_rank_range: range(v.ir), very_likely: g[0].length, possible: g[1].length, unlikely: g[2].length, not_open: g[4].length};
    var body = new URLSearchParams(o).toString(); if (sent[body] || count >= 30) return; sent[body] = 1; count++;
    try { fetch(W.sheet, {method: 'POST', mode: 'no-cors', headers: {'Content-Type': 'application/x-www-form-urlencoded'}, body: body, keepalive: true}).catch(function () {}); } catch (e) { /* offline */ }   // no-cors: Google answers with a redirect we never need to read
  }

  var turn = 0;
  form.addEventListener('submit', function (e) {
    e.preventDefault(); tried = true; var f = read(), c = checkAll(f), b = form.querySelector('.go'); report(c.errors);
    if (!c.ok) { $('errors').focus(); return; }
    var v = c.value, me = ++turn; b.disabled = true; b.textContent = W.busy;
    Promise.all([get('/data/courses.json?v=' + W.data), get('/data/' + v.d + '.json?v=' + W.data), W.lang === 'en' ? LOCAL : get('/data/names-' + W.lang + '.json?v=' + W.data).catch(function () { return LOCAL; })]).then(function (r) {
      if (me !== turn) return; if (!sound(r[0], r[1])) throw new Error('data');
      LOCAL = r[2] && r[2].c && r[2].u ? r[2] : LOCAL; YEARS = r[0].years; v.odd = odd(r[0].curve[v.s], v); var g = find(r[0].courses, r[1], v); draw(g, v); $('out').hidden = false; document.body.classList.add('done');
      $('out').scrollIntoView({behavior: calm() ? 'auto' : 'smooth'}); $('out-h').focus({preventScroll: true}); save(v, g);
      try { localStorage.setItem('zf', JSON.stringify(f)); } catch (x) { /* private mode */ }
    }).catch(function () {
      var box = $('errors'); box.textContent = ''; box.appendChild(el('strong', '', W.e_load)); var a = el('button', 'link', W.retry); a.type = 'button'; a.addEventListener('click', function () { box.hidden = true; form.requestSubmit(); }); box.appendChild(a); box.hidden = false; box.focus();
    }).then(function () { b.disabled = false; b.textContent = W.go; });
  });
  $('edit').addEventListener('click', function () { form.scrollIntoView({behavior: calm() ? 'auto' : 'smooth'}); $('z').focus({preventScroll: true}); $('z').select(); });
  window.addEventListener('beforeprint', function () { document.querySelectorAll('#lists .group').forEach(function (s) { if (s.rest_) s.rest_(); }); });
  $('print').addEventListener('click', function () { window.print(); }); // very likely and possible; unlikely only if the student opened it
  $('wa').href = 'https://wa.me/?text=' + encodeURIComponent(W.share_text + ' ' + location.origin + (W.lang === 'en' ? '/' : '/' + W.lang + '/'));
  /* our videos: a tap plays the video on the page, one at a time. Without JavaScript the link opens YouTube */
  function stop() { document.querySelectorAll('.vid.on').forEach(function (x) { x.classList.remove('on'); x.querySelector('iframe').remove(); }); }
  document.addEventListener('click', function (e) {
    var a = e.target.closest && e.target.closest('a.v'); if (!a || e.ctrlKey || e.metaKey || e.shiftKey) return; e.preventDefault(); stop();
    var f = el('iframe'); f.src = 'https://www.youtube-nocookie.com/embed/' + a.dataset.v + '?autoplay=1&rel=0&hl=' + W.lang; f.title = a.querySelector('b').textContent; f.allow = 'autoplay; encrypted-media; picture-in-picture'; f.allowFullscreen = true;
    a.parentNode.insertBefore(f, a); a.parentNode.classList.add('on'); f.focus();
  });
  document.querySelectorAll('.vid[data-start]').forEach(function (x) { x.hidden = Date.now() < Date.parse(x.dataset.start); });
  restore();
})(typeof globalThis !== 'undefined' ? globalThis : this);
