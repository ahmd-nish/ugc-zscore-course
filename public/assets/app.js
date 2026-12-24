/* NerdByte Z-score course finder. No libraries. The logic at the top has no page code, so tests/logic.test.mjs can run it. */
(function (root) {
  'use strict';
  var BITS = {B: 1, M: 2, C: 4, A: 8, E: 16, T: 32};
  var HOME = {B: 1, M: 2, C: 4, A: 8, E: 48, T: 48};   // a course is the stream's own when no other stream may apply (the two Technology streams count as one)
  var Z_MIN = -4, Z_MAX = 4, MAX_DISTRICT_RANK = 60000, MAX_ISLAND_RANK = 200000;
  /* Seats by district in the last full count, A/L 2023 (UGC Statistics 2024, table 02-04): [merit, quota] in the order of DISTRICTS. */
  var DISTRICTS = ['colombo', 'gampaha', 'kalutara', 'matale', 'kandy', 'nuwara-eliya', 'galle', 'matara', 'hambantota', 'jaffna', 'kilinochchi', 'mannar', 'mullaitivu', 'vavuniya', 'trincomalee', 'batticaloa', 'ampara', 'puttalam', 'kurunegala', 'anuradhapura', 'polonnaruwa', 'badulla', 'monaragala', 'kegalle', 'ratnapura'];
  var SEATS = {
    B: {merit: [199, 56, 41, 9, 69, 10, 77, 39, 17, 67, 5, 2, 2, 5, 11, 23, 23, 18, 52, 17, 4, 11, 4, 32, 30], quota: [126, 124, 66, 27, 76, 49, 59, 45, 43, 39, 9, 7, 6, 12, 29, 36, 47, 53, 89, 59, 28, 56, 32, 46, 74], island: 823},
    M: {merit: [271, 71, 45, 6, 52, 9, 97, 75, 26, 65, 5, 1, 1, 5, 5, 18, 10, 14, 66, 10, 10, 24, 16, 20, 27], quota: [146, 143, 75, 31, 88, 56, 68, 52, 50, 46, 11, 10, 9, 15, 32, 42, 54, 61, 102, 69, 32, 65, 36, 53, 85], island: 949}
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
  function checkAll(f) {
    var e = {}, z = checkZ(f.z), d = checkRank(f.dr, MAX_DISTRICT_RANK, 'e_dmax'), i = checkRank(f.ir, MAX_ISLAND_RANK, 'e_imax');
    if (!z.ok) e.z = z;
    if (DISTRICTS.indexOf(f.d) < 0) e.d = {error: 'e_d'};
    if (!Object.prototype.hasOwnProperty.call(BITS, f.s)) e.s = {error: 'e_s'};
    if (!d.ok) e.dr = d;
    if (!i.ok) e.ir = i;
    if (d.ok && i.ok && d.value && i.value && d.value > i.value) e.dr = {error: 'e_order'};
    return {ok: !Object.keys(e).length, errors: e, value: {z: z.value, d: f.d, s: f.s, dr: d.value, ir: i.value}};
  }

  /* ---------- the three groups. row = [ten years, [middle, low, high] or 0]; numbers are Z-scores times 10,000 ---------- */
  function judge(row, z) {
    var y = row[0], line = row[1], q = Math.round(z * 10000), had = 0, enough = 0, last = null, k;
    for (k = 0; k < y.length; k++) if (y[k] !== null && y[k] !== 0) { had++; if (q >= y[k]) enough++; last = k; }
    var r = {had: had, enough: enough, last: last, nqcNow: y[y.length - 1] === null, line: line || null};
    if (!line) r.group = 3;
    else if (q >= line[2]) r.group = r.nqcNow ? 1 : 0;   // nobody selected last year: never more than "possible"
    else if (q >= line[1]) r.group = 1;
    else r.group = 2;
    /* order inside a group: the line you pass now (0), passed but nobody selected last year (1), just above you (2) */
    r.step = !line || q < line[0] ? 2 : r.nqcNow ? 1 : 0;
    return r;
  }
  function find(courses, rows, v) {
    var g = [[], [], [], []];
    courses.forEach(function (c, i) {
      if (!(c[2] & BITS[v.s])) return;
      var j = judge(rows[i], v.z); j.i = i; j.own = !(c[2] & ~HOME[v.s]); j.need = (c[4] && c[4][v.s]) || ''; j.name = c[0]; j.uni = c[1]; j.flags = c[3]; j.years = rows[i][0]; g[j.group].push(j);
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
    var near = g[0].filter(is).concat(g[1].filter(is)); if (!near.length) return {near: [], far: [], rest: g};
    return {near: near, far: g[2].filter(is).concat(g[3].filter(is)), rest: g.map(function (a) { return a.filter(not); })};
  }
  function range(n) { // what we save instead of the exact rank
    if (!n) return '';
    var e = [10, 50, 100, 200, 300, 500, 750, 1000, 2000, 3000, 5000, 10000, 20000, 50000, 100000, 200000], a = 1;
    for (var k = 0; k < e.length; k++) { if (n <= e[k]) return a + ' to ' + e[k]; a = e[k] + 1; }
    return '';
  }
  function rankCheck(v) {
    var s = SEATS[v.s]; if (!s || (!v.dr && !v.ir)) return [];
    var k = DISTRICTS.indexOf(v.d), m = s.merit[k], q = s.quota[k], o = [];
    if (v.ir) o.push({key: v.ir <= s.island ? 'rk_in_i' : 'rk_out_i', r: v.ir, n: s.island});
    if (v.dr) o.push({key: v.dr <= q ? 'rk_q' : v.dr <= m + q ? 'rk_m' : 'rk_o', r: v.dr, m: m, q: q, t: m + q});
    return o;
  }
  var api = {checkZ: checkZ, checkRank: checkRank, checkAll: checkAll, judge: judge, find: find, split: split, MAIN: MAIN, range: range, rankCheck: rankCheck, DISTRICTS: DISTRICTS, SEATS: SEATS, BITS: BITS, MAX_DISTRICT_RANK: MAX_DISTRICT_RANK, MAX_ISLAND_RANK: MAX_ISLAND_RANK};
  if (typeof document === 'undefined') { root.ZF = api; return; }

  /* ---------- page ---------- */
  var $ = function (id) { return document.getElementById(id); }, W = JSON.parse($('words').textContent), form = $('form'), SVG = 'http://www.w3.org/2000/svg';
  var fill = function (t, o) { return t.replace(/\{(\w)\}/g, function (m, k) { return o[k] == null ? m : o[k]; }); };
  var num = function (n) { return String(n).replace(/\B(?=(\d{3})+(?!\d))/g, ','); };
  function el(tag, cls, text) { var n = document.createElement(tag); if (cls) n.className = cls; if (text != null) n.textContent = text; return n; }

  /* the curve on top: your flag moves while you type */
  var X = function (z) { return 10 + (z + 2.6) / 5.8 * 620; }, Yy = function (z) { return 256 - 206 * Math.exp(-z * z / 2); };
  function path(a, b, close) { var p = [], k; for (k = 0; k <= 70; k++) { var z = a + (b - a) * k / 70; p.push(X(z).toFixed(1) + ' ' + Yy(z).toFixed(1)); } return 'M' + p.join('L') + (close ? 'L' + X(b).toFixed(1) + ' 256L' + X(a).toFixed(1) + ' 256Z' : ''); }
  function flag(z) {
    var c = Math.max(-2.5, Math.min(3.1, z)), x = X(c), g = $('c-you'), tx = Math.max(66, Math.min(574, x));
    $('c-tail').setAttribute('d', path(c, 3.2, true));
    g.querySelector('line').setAttribute('x1', x); g.querySelector('line').setAttribute('x2', x);
    g.querySelector('circle').setAttribute('cx', x); g.querySelector('circle').setAttribute('cy', Yy(c));
    g.querySelector('rect').setAttribute('x', tx - 56); g.querySelector('text').setAttribute('x', tx); g.querySelector('text').textContent = z.toFixed(2);
  }
  $('c-all').setAttribute('d', path(-2.6, 3.2, true)); $('c-line').setAttribute('d', path(-2.6, 3.2)); $('c-mid').setAttribute('x1', X(0)); $('c-mid').setAttribute('x2', X(0)); $('c-mid').setAttribute('y1', 256); $('c-mid').setAttribute('y2', Yy(0)); $('c-avg').setAttribute('x', X(0)); flag(1.3);

  /* errors */
  var FIELDS = ['z', 'd', 's', 'dr', 'ir'];
  function control(f) { return f === 's' ? form.querySelector('input[name=stream]') : $(f); }
  function show(f, err) {
    var p = $(f + '-e'), box = f === 's' ? $('s') : $(f), msg = err ? fill(W[err.error], {v: err.hint || ''}) : '';
    p.textContent = msg; p.hidden = !err; box.classList.toggle('bad', !!err);
    if (f === 's') form.querySelectorAll('input[name=stream]').forEach(function (r) { if (err) r.setAttribute('aria-invalid', 'true'); else r.removeAttribute('aria-invalid'); });
    else if (err) box.setAttribute('aria-invalid', 'true'); else box.removeAttribute('aria-invalid');
    return msg;
  }
  function read() { var s = form.querySelector('input[name=stream]:checked'); return {z: $('z').value, d: $('d').value, s: s ? s.value : '', dr: $('dr').value, ir: $('ir').value}; }
  function report(errors) {
    var box = $('errors'), list = el('ul'); box.textContent = '';
    FIELDS.forEach(function (f) { var m = show(f, errors[f]); if (m) { var li = el('li'), a = el('a', '', m); a.href = '#' + (f === 's' ? 's' : f); a.addEventListener('click', function (e) { e.preventDefault(); control(f).focus(); }); li.appendChild(a); list.appendChild(li); } });
    box.hidden = !list.children.length;
    if (list.children.length) { box.appendChild(el('strong', '', W.e_sum)); box.appendChild(list); }
  }
  var tried = false;
  $('z').addEventListener('input', function () { var c = checkZ(this.value); if (c.ok) flag(c.value); });
  form.addEventListener('focusout', function (e) { // check one field when the student leaves it, but never complain about an empty field before the button is pressed
    var f = e.target.id; if (FIELDS.indexOf(f) < 0 || (!tried && !e.target.value.trim())) return;
    var c = checkAll(read()); show(f, c.errors[f]); if (f === 'ir' && $('dr').value) show('dr', c.errors.dr);
  });
  form.addEventListener('change', function (e) { if (e.target.name === 'stream') show('s', null); if (e.target.id === 'd' && e.target.value) show('d', null); });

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
  function sound(c, r) { return c && Array.isArray(c.courses) && Array.isArray(r) && r.length === c.courses.length && c.years.length === 10 && r.every(function (x) { return Array.isArray(x[0]) && x[0].length === 10; }); }

  /* one course */
  var YEARS = [];
  function place(q, z) { return Math.max(1.5, Math.min(98.5, 50 + (q / 10000 - z) / 0.8 * 50)); }
  function strip(j, z) {
    var s = el('div', 'strip'), n = 0; s.setAttribute('aria-hidden', 'true');
    if (j.line) { var b = el('i', 'band'), a = place(j.line[1], z), c = place(j.line[2], z); b.style.left = a + '%'; b.style.width = Math.max(1, c - a) + '%'; s.appendChild(b); }
    j.years.forEach(function (q, k) { if (q === null || q === 0) return; var d = el('i', k < 7 ? 'dot o' : 'dot'); d.style.left = place(q, z) + '%'; d.style.top = [34, 66, 50][n++ % 3] + '%'; s.appendChild(d); });
    s.appendChild(el('i', 'you')); return s;
  }
  function history(j, z) {
    var u = el('ul', 'yrs'), q0 = Math.round(z * 10000);
    for (var k = 9; k >= 0; k--) { var q = j.years[k], li = el('li', q ? (q0 >= q ? 'yes' : 'no') : 'nil'); li.appendChild(el('span', '', YEARS[k])); li.appendChild(el('b', '', q ? (q / 10000).toFixed(4) : q === null ? 'NQC' : '\u2212')); li.appendChild(el('small', '', q ? (q0 >= q ? W.easier : W.harder) : q === null ? W.nqc.replace(/ ?\(NQC\)/, '') : W.notoff)); u.appendChild(li); }
    return u;
  }
  function course(j, z, badge) {
    var li = el('li', 'row g' + j.group), a = el('div', 'who'), tags = el('p', 'tags'), f = el('div', 'facts');
    if (badge) tags.appendChild(el('span', 'badge g' + j.group, W.g[j.group]));
    li.dataset.find = (j.name + ' ' + j.uni).toLowerCase();
    a.appendChild(el('h4', '', j.name)); a.appendChild(el('p', 'uni', j.uni));
    if (j.flags & 1) tags.appendChild(el('span', 'warn', W.t_apt)); if (j.need) tags.appendChild(el('span', 'need', fill(W.needs, {x: j.need}))); else if (j.flags & 4) tags.appendChild(el('span', '', W.t_rule)); if (j.flags & 2) tags.appendChild(el('span', '', W.t_isl));
    if (j.had && j.had < 4) tags.appendChild(el('span', '', W.t_new)); if (j.nqcNow && j.line) tags.appendChild(el('span', 'warn', W.t_nqc));
    if (tags.children.length) a.appendChild(tags);
    if (j.last !== null) { var p = el('p', 'cut'); p.appendChild(el('span', '', W.last + ' (' + YEARS[j.last] + ')')); p.appendChild(el('b', '', (j.years[j.last] / 10000).toFixed(4))); f.appendChild(p); f.appendChild(el('p', 'often', fill(W.enough, {a: j.enough, b: j.had}))); }
    var d = el('button', 'link more', W.years); d.type = 'button'; d.setAttribute('aria-expanded', 'false'); d.setAttribute('aria-label', W.years + ': ' + j.name + ', ' + j.uni);
    d.addEventListener('click', function () { var u = li.querySelector('.yrs'); if (!u) { u = history(j, z); li.appendChild(u); u.hidden = true; } u.hidden = !u.hidden; d.setAttribute('aria-expanded', String(!u.hidden)); }); f.appendChild(d);
    li.appendChild(a); li.appendChild(strip(j, z)); li.appendChild(f); return li;
  }

  /* all results */
  var shown = null, FIRST = 12;
  function axis(z) { var ax = el('div', 'axis'), ai = el('div'); ax.setAttribute('aria-hidden', 'true'); ai.appendChild(el('span', '', W.easier)); ai.appendChild(el('b', '', W.you + ' ' + z.toFixed(4))); ai.appendChild(el('span', '', W.harder)); ax.appendChild(ai); return ax; }
  /* adds rows, with one small heading where the courses shared with other streams begin */
  function put(ul, list, z, badge) {
    list.forEach(function (j) { if (!badge && !j.own && ul.querySelector('.own') && !ul.querySelector('.shared')) ul.appendChild(el('li', 'shared', W.shared)); var r = course(j, z, badge); if (j.own) r.classList.add('own'); ul.appendChild(r); });
  }
  /* a button that adds more rows to a list: used for long groups and for the harder universities of the main course */
  function moreRows(s, ul, list, z, text, badge) {
    var b = el('button', 'btn fold', text); b.type = 'button';
    s.rest_ = function () { if (!b.parentNode) return; put(ul, list, z, badge); b.remove(); };
    b.addEventListener('click', function () { var n = ul.children.length; s.rest_(); filter(); var x = ul.children[n]; if (x) { x.tabIndex = -1; x.focus({preventScroll: true}); } }); s.appendChild(b);
  }
  function mainCourse(p, v) {
    var box = $('first'); box.textContent = ''; $('rest').hidden = !p.near.length; if (!p.near.length) return;
    var name = W.main['BMCAET'.indexOf(v.s)], s = el('section', 'group main'), h = el('div', 'ghead'), ul = el('ul', 'rows'), a = p.near.filter(function (j) { return j.group === 0; }).length, b = p.near.length - a;
    h.appendChild(el('h3', '', fill(W.main_h, {c: name}))); h.appendChild(el('p', '', [a ? a + ' ' + W.g[0].toLowerCase() : '', b ? b + ' ' + W.g[1].toLowerCase() : ''].filter(Boolean).join(', ')));
    s.appendChild(h); s.appendChild(axis(v.z)); p.near.forEach(function (j) { ul.appendChild(course(j, v.z, true)); }); s.appendChild(ul);
    if (p.far.length) moreRows(s, ul, p.far, v.z, fill(W.main_more, {n: p.far.length}), true); box.appendChild(s);
  }
  function group(k, list, z) {
    var s = el('section', 'group g' + k), h = el('div', 'ghead'), ul = el('ul', 'rows'), folded = k >= 2 && list.length > 0; s.id = 'g' + k;
    var t = el('h3', '', W.g[k]); t.tabIndex = -1; t.appendChild(el('span', 'n', list.length)); h.appendChild(t); h.appendChild(el('p', '', list.length ? W.gd[k] : W.empty[k])); s.appendChild(h);
    if (list.length) {
      var ax = null;
      if (k < 3) ax = axis(z);
      var add = function () { put(ul, list, z); };
      if (folded) {
        ul.hidden = true; if (ax) ax.hidden = true; var b = el('button', 'btn fold', fill(W.show, {n: list.length})); b.type = 'button'; b.setAttribute('aria-expanded', 'false');
        s.open_ = function (on) { if (on && !ul.children.length) add(); ul.hidden = !on; if (ax) ax.hidden = !on; b.setAttribute('aria-expanded', String(on)); b.textContent = on ? W.hide : fill(W.show, {n: list.length}); };
        b.addEventListener('click', function () { s.open_(ul.hidden); filter(); }); s.appendChild(b);
      } else { var long = list.length > FIRST + 3, now = long ? list.slice(0, FIRST) : list; put(ul, now, z); }
      if (ax) s.appendChild(ax); s.appendChild(ul);
      if (!folded && list.length > FIRST + 3) moreRows(s, ul, list.slice(FIRST), z, fill(W.more, {n: list.length - FIRST}));
    }
    return s;
  }
  function draw(all, v) {
    var p = split(all, v.s), g = p.rest; mainCourse(p, v);
    var tiles = $('tiles'), lists = $('lists'); tiles.textContent = ''; lists.textContent = ''; $('q').value = '';
    $('out-l').textContent = fill(W.res_line, {z: v.z.toFixed(4), d: W.dist[v.d], s: W.streams['BMCAET'.indexOf(v.s)]});
    [0, 1, 2].forEach(function (k) {
      var b = el('button', 'tile g' + k); b.type = 'button'; b.appendChild(el('b', '', g[k].length)); b.appendChild(el('span', '', W.g[k]));
      b.addEventListener('click', function () { var s = $('g' + k); if (s.open_) s.open_(true); filter(); s.scrollIntoView({behavior: calm() ? 'auto' : 'smooth'}); s.querySelector('h3').focus({preventScroll: true}); }); tiles.appendChild(b);
    });
    [0, 1, 2, 3].forEach(function (k) { if (k < 3 || g[k].length) lists.appendChild(group(k, g[k], v.z)); });
    var r = $('rank'), rc = rankCheck(v); r.textContent = ''; r.hidden = !rc.length;
    if (rc.length) { r.appendChild(el('h3', '', W.rk)); rc.forEach(function (o) { r.appendChild(el('p', o.key === 'rk_o' || o.key === 'rk_out_i' ? 'out_' : 'in_', fill(W[o.key], {r: num(o.r), n: num(o.n || 0), m: o.m, q: o.q, t: o.t, d: W.dist[v.d], c: v.s === 'B' ? W.med : W.eng}))); }); r.appendChild(el('p', 'small', W.rk_src)); }
    var none = el('p', 'none'); none.id = 'none'; none.hidden = true; lists.appendChild(none);
  }
  function filter() {
    var q = $('q').value.trim().toLowerCase().slice(0, 60), hit = 0;
    document.querySelectorAll('#first .group, #lists .group').forEach(function (s) {
      if (q && s.open_ && s.querySelector('.rows').hidden) s.open_(true); if (q && s.rest_) s.rest_();
      var n = 0; s.querySelectorAll('.row').forEach(function (r) { var ok = !q || r.dataset.find.indexOf(q) >= 0; r.hidden = !ok; if (ok) n++; }); hit += n; s.hidden = !!q && !n; s.querySelectorAll('.shared').forEach(function (x) { x.hidden = !!q; });
    });
    var none = $('none'); if (!none) return; none.textContent = ''; none.hidden = !q || hit > 0;
    if (q && !hit) { none.appendChild(el('span', '', fill(W.nofind, {q: q}) + ' ')); var b = el('button', 'link', W.clear); b.type = 'button'; b.addEventListener('click', function () { $('q').value = ''; filter(); $('q').focus(); }); none.appendChild(b); }
  }
  $('q').addEventListener('input', filter);
  function calm() { return window.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches; }

  /* save the search (Netlify Forms). It must never disturb the student: errors are ignored, the same search is sent once, at most 30 per visit. */
  var sent = {}, count = 0;
  function save(v, g) {
    var o = {'form-name': 'searches', website: '', language: W.lang, stream: {B: 'Biology', M: 'Maths', C: 'Commerce', A: 'Arts', E: 'Engineering Technology', T: 'Biosystems Technology'}[v.s], district: v.d, zscore: v.z.toFixed(2), district_rank_range: range(v.dr), island_rank_range: range(v.ir), very_likely: g[0].length, possible: g[1].length, unlikely: g[2].length};
    var body = new URLSearchParams(o).toString(); if (sent[body] || count >= 30) return; sent[body] = 1; count++;
    try { fetch('/saved.html', {method: 'POST', headers: {'Content-Type': 'application/x-www-form-urlencoded'}, body: body, keepalive: true}).catch(function () {}); } catch (e) { /* offline */ }
  }

  var turn = 0;
  form.addEventListener('submit', function (e) {
    e.preventDefault(); tried = true; var c = checkAll(read()), b = form.querySelector('.go'); report(c.errors);
    if (!c.ok) { $('errors').focus(); return; }
    var v = c.value, me = ++turn; flag(v.z); b.disabled = true; b.textContent = W.busy;
    Promise.all([get('/data/courses.json?v=' + W.data), get('/data/' + v.d + '.json?v=' + W.data)]).then(function (r) {
      if (me !== turn) return; if (!sound(r[0], r[1])) throw new Error('data');
      YEARS = r[0].years; var g = find(r[0].courses, r[1], v); shown = v; draw(g, v); $('out').hidden = false; document.body.classList.add('done');
      $('out').scrollIntoView({behavior: calm() ? 'auto' : 'smooth'}); $('out-h').focus({preventScroll: true}); save(v, g);
    }).catch(function () {
      var box = $('errors'); box.textContent = ''; box.appendChild(el('strong', '', W.e_load)); var a = el('button', 'link', W.retry); a.type = 'button'; a.addEventListener('click', function () { box.hidden = true; form.requestSubmit(); }); box.appendChild(a); box.hidden = false; box.focus();
    }).then(function () { b.disabled = false; b.textContent = W.go; });
  });
  $('edit').addEventListener('click', function () { form.scrollIntoView({behavior: calm() ? 'auto' : 'smooth'}); $('z').focus({preventScroll: true}); $('z').select(); });
  window.addEventListener('beforeprint', function () { document.querySelectorAll('#lists .group').forEach(function (s) { if (s.rest_) s.rest_(); }); });
  $('print').addEventListener('click', function () { window.print(); }); // very likely and possible; unlikely only if the student opened it
  $('wa').href = 'https://wa.me/?text=' + encodeURIComponent(W.share_text + ' ' + location.origin + (W.lang === 'en' ? '/' : '/' + W.lang + '/'));
  $('play').addEventListener('click', function () { var f = el('iframe'); f.src = 'https://www.youtube-nocookie.com/embed/' + this.dataset.v + '?autoplay=1&rel=0&hl=' + W.lang; f.title = this.querySelector('img').alt; f.allow = 'autoplay; encrypted-media; picture-in-picture'; f.allowFullscreen = true; $('player').replaceChildren(f); });
})(typeof globalThis !== 'undefined' ? globalThis : this);
