/* Crowns: a one-crown-per-row/column/region logic puzzle. Plain JS, no libraries. */
(function () {
  'use strict';

  // ---------- Seeded random ----------
  function mulberry32(a) {
    return function () {
      a |= 0; a = (a + 0x6D2B79F5) | 0;
      var t = Math.imul(a ^ (a >>> 15), 1 | a);
      t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
  }
  function shuffle(arr, rnd) {
    for (var i = arr.length - 1; i > 0; i--) {
      var j = Math.floor(rnd() * (i + 1)); var t = arr[i]; arr[i] = arr[j]; arr[j] = t;
    }
    return arr;
  }
  function range(n) { var a = []; for (var i = 0; i < n; i++) a.push(i); return a; }

  // ---------- Generator ----------
  // A random placement: one crown per row and column, no two touching.
  function randomPlacement(n, rnd) {
    var cols = new Array(n), used = new Array(n).fill(false);
    function place(r) {
      if (r === n) return true;
      var order = shuffle(range(n), rnd);
      for (var k = 0; k < n; k++) {
        var c = order[k];
        if (used[c]) continue;
        if (r > 0 && Math.abs(cols[r - 1] - c) < 2) continue;
        cols[r] = c; used[c] = true;
        if (place(r + 1)) return true;
        used[c] = false;
      }
      return false;
    }
    place(0);
    return cols;
  }

  // Grow n coloured regions outward from the crowns.
  function growRegions(n, cols, rnd) {
    var reg = new Array(n * n).fill(-1);
    for (var r = 0; r < n; r++) reg[r * n + cols[r]] = r;
    var left = n * n - n;
    while (left > 0) {
      // pick a random region, then a random free neighbour of it
      var order = shuffle(range(n), rnd), grown = false;
      for (var k = 0; k < n && !grown; k++) {
        var id = order[k], cand = [];
        for (var i = 0; i < n * n; i++) {
          if (reg[i] !== id) continue;
          var y = (i / n) | 0, x = i % n;
          if (y > 0 && reg[i - n] < 0) cand.push(i - n);
          if (y < n - 1 && reg[i + n] < 0) cand.push(i + n);
          if (x > 0 && reg[i - 1] < 0) cand.push(i - 1);
          if (x < n - 1 && reg[i + 1] < 0) cand.push(i + 1);
        }
        if (cand.length) { reg[cand[Math.floor(rnd() * cand.length)]] = id; left--; grown = true; }
      }
    }
    return reg;
  }

  // Count solutions (stops at `limit`). Returns {count, first, second}.
  function solve(n, reg, limit) {
    var colUsed = new Array(n).fill(false), regUsed = new Array(n).fill(false);
    var cols = new Array(n), out = { count: 0, sols: [] };
    function step(r) {
      if (out.count >= limit) return;
      if (r === n) { out.count++; out.sols.push(cols.slice()); return; }
      for (var c = 0; c < n; c++) {
        var g = reg[r * n + c];
        if (colUsed[c] || regUsed[g]) continue;
        if (r > 0 && Math.abs(cols[r - 1] - c) < 2) continue;
        cols[r] = c; colUsed[c] = true; regUsed[g] = true;
        step(r + 1);
        colUsed[c] = false; regUsed[g] = false;
      }
    }
    step(0);
    return out;
  }

  // Is region `id` still connected if cell `skip` is removed from it?
  function connectedWithout(n, reg, id, skip) {
    var cells = [];
    for (var i = 0; i < n * n; i++) if (reg[i] === id && i !== skip) cells.push(i);
    if (!cells.length) return false;
    var seen = {}, stack = [cells[0]]; seen[cells[0]] = true; var cnt = 1;
    while (stack.length) {
      var i2 = stack.pop(), y = (i2 / n) | 0, x = i2 % n;
      var nb = [];
      if (y > 0) nb.push(i2 - n); if (y < n - 1) nb.push(i2 + n);
      if (x > 0) nb.push(i2 - 1); if (x < n - 1) nb.push(i2 + 1);
      for (var k = 0; k < nb.length; k++) {
        var j = nb[k];
        if (j !== skip && reg[j] === id && !seen[j]) { seen[j] = true; cnt++; stack.push(j); }
      }
    }
    return cnt === cells.length;
  }

  // Build a puzzle with exactly one solution. Repairs boards with extra
  // solutions by moving a cell used only by a wrong solution to a
  // neighbouring region.
  function generate(n, seed) {
    var rnd = mulberry32(seed);
    for (var attempt = 0; attempt < 200; attempt++) {
      var cols = randomPlacement(n, rnd);
      var reg = growRegions(n, cols, rnd);
      var isQueen = {};
      for (var r = 0; r < n; r++) isQueen[r * n + cols[r]] = true;
      for (var fix = 0; fix < 60; fix++) {
        var res = solve(n, reg, 2);
        if (res.count === 1) return { n: n, regions: reg, solution: res.sols[0] };
        var wrong = res.sols[0].join() === cols.join() ? res.sols[1] : res.sols[0];
        // cells in the wrong solution that aren't real crowns
        var targets = shuffle(range(n).map(function (r2) { return r2 * n + wrong[r2]; })
          .filter(function (i) { return !isQueen[i]; }), rnd);
        var moved = false;
        for (var t = 0; t < targets.length && !moved; t++) {
          var cell = targets[t], from = reg[cell];
          if (!connectedWithout(n, reg, from, cell)) continue;
          var y = (cell / n) | 0, x = cell % n, nb = [];
          if (y > 0) nb.push(cell - n); if (y < n - 1) nb.push(cell + n);
          if (x > 0) nb.push(cell - 1); if (x < n - 1) nb.push(cell + 1);
          shuffle(nb, rnd);
          for (var k = 0; k < nb.length; k++) {
            if (reg[nb[k]] !== from) { reg[cell] = reg[nb[k]]; moved = true; break; }
          }
        }
        if (!moved) break;
      }
    }
    return null;
  }

  // ---------- Game UI ----------
  var COLORS = ['#F4A6A6', '#A8D8B9', '#A7C7F2', '#F7D58B', '#C9B3E8',
                '#F2B8D8', '#9FD9D6', '#D9C9A8', '#C4D98B', '#F5C29E'];
  var CROWN = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M3 18h18l-1.5-10-4.5 4-3-7-3 7-4.5-4z" fill="currentColor"/><rect x="3" y="19.5" width="18" height="2" rx="1" fill="currentColor"/></svg>';

  var root = document.getElementById('crowns-app');
  var boardEl = root.querySelector('.cr-board');
  var timerEl = root.querySelector('.cr-timer');
  var msgEl = root.querySelector('.cr-msg');
  var sizeEl = root.querySelector('.cr-size');
  var modeEl = root.querySelector('.cr-mode');

  var state = null, timer = null, startTs = 0, elapsed = 0, solved = false;

  function todaySeed(n) {
    var d = new Date();
    return (d.getFullYear() * 10000 + (d.getMonth() + 1) * 100 + d.getDate()) * 31 + n;
  }
  function todayStr() {
    var d = new Date();
    return d.getFullYear() + '-' + ('0' + (d.getMonth() + 1)).slice(-2) + '-' + ('0' + d.getDate()).slice(-2);
  }
  function fmt(ms) {
    var s = Math.floor(ms / 1000);
    return Math.floor(s / 60) + ':' + ('0' + (s % 60)).slice(-2);
  }
  function tick() { timerEl.textContent = fmt(Date.now() - startTs); }

  // autoStart = true when the player pressed "New game"; otherwise wait for Start
  function newGame(autoStart) {
    var n = parseInt(sizeEl.value, 10);
    var seed = modeEl.value === 'daily' ? todaySeed(n) : Math.floor(Math.random() * 1e9);
    msgEl.textContent = 'Generating…';
    setTimeout(function () {
      var p = generate(n, seed);
      if (!p) { msgEl.textContent = 'Could not build a puzzle, try again.'; return; }
      state = { n: n, regions: p.regions, solution: p.solution, marks: new Array(n * n).fill(0),
                mode: modeEl.value, date: todayStr(), hints: 0 };
      closeBoard();
      solved = false;
      render();
      clearInterval(timer); timerEl.textContent = '0:00';
      if (autoStart === true) startGame(); else showStart();
    }, 20);
  }

  // ---------- Start screen: the timer only runs after Start ----------
  var startPanel = root.querySelector('.cr-start');
  function showStart() {
    state.started = false;
    boardEl.classList.add('cr-waiting');
    startPanel.querySelector('.cr-start-title').textContent =
      (state.mode === 'daily' ? 'Daily puzzle' : 'Random puzzle') + ' \u00b7 ' + state.n + ' \u00d7 ' + state.n;
    startPanel.hidden = false;
    msgEl.textContent = 'Pick a mode and size above, then press Start.';
  }
  function startGame() {
    state.started = true;
    startPanel.hidden = true;
    boardEl.classList.remove('cr-waiting');
    msgEl.textContent = 'One crown in every row, column and colour. Crowns can\u2019t touch.';
    clearInterval(timer); startTs = Date.now(); tick(); timer = setInterval(tick, 500);
  }
  root.querySelector('.cr-go').addEventListener('click', function () { if (state) startGame(); });

  function conflicts() {
    var n = state.n, bad = {}, crowns = [];
    for (var i = 0; i < n * n; i++) if (state.marks[i] === 2) crowns.push(i);
    for (var a = 0; a < crowns.length; a++) for (var b = a + 1; b < crowns.length; b++) {
      var i1 = crowns[a], i2 = crowns[b];
      var r1 = (i1 / n) | 0, c1 = i1 % n, r2 = (i2 / n) | 0, c2 = i2 % n;
      if (r1 === r2 || c1 === c2 || state.regions[i1] === state.regions[i2] ||
          (Math.abs(r1 - r2) <= 1 && Math.abs(c1 - c2) <= 1)) { bad[i1] = true; bad[i2] = true; }
    }
    return { bad: bad, count: crowns.length };
  }

  function render() {
    var n = state.n, cf = conflicts();
    // fixed, equal tracks so a cell never grows when it gets an × or a crown
    boardEl.style.gridTemplateColumns = 'repeat(' + n + ', minmax(0, 1fr))';
    boardEl.style.gridTemplateRows = 'repeat(' + n + ', minmax(0, 1fr))';
    boardEl.style.setProperty('--n', n);
    boardEl.innerHTML = '';
    for (var i = 0; i < n * n; i++) {
      var r = (i / n) | 0, c = i % n, g = state.regions[i];
      var cell = document.createElement('button');
      cell.className = 'cr-cell';
      cell.style.background = COLORS[g % COLORS.length];
      // thicker borders between regions
      if (r === 0 || state.regions[i - n] !== g) cell.classList.add('bt');
      if (c === 0 || state.regions[i - 1] !== g) cell.classList.add('bl');
      if (r === n - 1 || state.regions[i + n] !== g) cell.classList.add('bb');
      if (c === n - 1 || state.regions[i + 1] !== g) cell.classList.add('br');
      if (state.marks[i] === 1) cell.innerHTML = '<span class="cr-x">×</span>';
      if (state.marks[i] === 2) cell.innerHTML = CROWN;
      if (cf.bad[i]) cell.classList.add('bad');
      if (state.hl && state.hl.cause[i]) cell.classList.add('hl-cause');
      if (state.hl && state.hl.added[i]) cell.classList.add('hl-new');
      cell.dataset.i = i;
      cell.setAttribute('aria-label', 'Row ' + (r + 1) + ' column ' + (c + 1));
      boardEl.appendChild(cell);
    }
    if (!solved && cf.count === n && Object.keys(cf.bad).length === 0) win();
  }

  function win() {
    solved = true; clearInterval(timer);
    elapsed = Date.now() - startTs;
    timerEl.textContent = fmt(elapsed);
    root.classList.add('cr-won');
    msgEl.textContent = 'Solved in ' + fmt(elapsed) + '! 🎉';
    setTimeout(function () { root.classList.remove('cr-won'); }, 1200);
    var score = { size: state.n, mode: state.mode, date: state.date, timeMs: elapsed,
                  hints: state.hints, solvedAt: new Date().toISOString() };
    Scores.save(score).then(function (saved) {
      openBoard(score, saved ? 'Score saved ✓' : 'Could not save your score.');
    });
  }

  // ---------- Logic hints ----------
  // Each hint finds ONE deduction and returns the cells it rules out (×),
  // the cells that explain why, and a sentence for the player.
  var COLOR_NAMES = ['red', 'green', 'blue', 'yellow', 'purple', 'pink', 'teal', 'sand', 'lime', 'orange'];
  function regionName(g) { return 'the ' + COLOR_NAMES[g % COLOR_NAMES.length] + ' region'; }

  function nextHint(st) {
    var n = st.n, reg = st.regions, marks = st.marks, sol = st.solution;
    var N = n * n, i, r, c, g;
    function rowOf(x) { return (x / n) | 0; }
    function colOf(x) { return x % n; }
    function isSolution(x) { return sol[rowOf(x)] === colOf(x); }
    function touches(a, b) {
      var ra = rowOf(a), ca = colOf(a), rb = rowOf(b), cb = colOf(b);
      return ra === rb || ca === cb || reg[a] === reg[b] || (Math.abs(ra - rb) <= 1 && Math.abs(ca - cb) <= 1);
    }

    // 1. A crown in the wrong place: take it away (everything else depends on it).
    for (i = 0; i < N; i++) if (marks[i] === 2 && !isSolution(i)) {
      return { kind: 'removeCrown', cells: [i], cause: [i], msg: 'This crown can’t be right, so I took it off the board.' };
    }
    // 2. An × on the one cell that needs a crown.
    for (i = 0; i < N; i++) if (marks[i] === 1 && isSolution(i)) {
      return { kind: 'removeX', cells: [i], cause: [i], msg: 'One of your × marks is on a cell that still could hold a crown, so I cleared it.' };
    }

    var crowns = [];
    for (i = 0; i < N; i++) if (marks[i] === 2) crowns.push(i);

    // 3. Cells in line with, in the same colour as, or next to a crown.
    var fromCrowns = [];
    for (i = 0; i < N; i++) if (marks[i] === 0) {
      for (var k = 0; k < crowns.length; k++) if (touches(i, crowns[k])) { fromCrowns.push(i); break; }
    }
    if (fromCrowns.length) {
      return { kind: 'x', cells: fromCrowns, cause: crowns.slice(),
        msg: 'A crown rules out its whole row, column and colour, plus the 8 cells around it.' };
    }

    // From here on: "open" = empty cells that could still take a crown.
    var open = [];
    for (i = 0; i < N; i++) open[i] = marks[i] === 0;
    var rowDone = [], colDone = [], regDone = [];
    crowns.forEach(function (x) { rowDone[rowOf(x)] = true; colDone[colOf(x)] = true; regDone[reg[x]] = true; });
    // groups: rows, columns, regions; each = list of open cells
    var groups = [];
    for (r = 0; r < n; r++) if (!rowDone[r]) {
      var cellsR = []; for (c = 0; c < n; c++) if (open[r * n + c]) cellsR.push(r * n + c);
      groups.push({ type: 'row', id: r, cells: cellsR, name: 'row ' + (r + 1) });
    }
    for (c = 0; c < n; c++) if (!colDone[c]) {
      var cellsC = []; for (r = 0; r < n; r++) if (open[r * n + c]) cellsC.push(r * n + c);
      groups.push({ type: 'col', id: c, cells: cellsC, name: 'column ' + (c + 1) });
    }
    for (g = 0; g < n; g++) if (!regDone[g]) {
      var cellsG = []; for (i = 0; i < N; i++) if (open[i] && reg[i] === g) cellsG.push(i);
      groups.push({ type: 'reg', id: g, cells: cellsG, name: regionName(g) });
    }
    function allCells(type, id) {
      var out = [];
      for (i = 0; i < N; i++) {
        if ((type === 'row' && rowOf(i) === id) || (type === 'col' && colOf(i) === id) || (type === 'reg' && reg[i] === id)) out.push(i);
      }
      return out;
    }
    function keyOf(type, x) { return type === 'row' ? rowOf(x) : type === 'col' ? colOf(x) : reg[x]; }

    // 5. Confinement: k groups of one kind squeezed into k groups of another kind
    //    (e.g. a region that fits only in one row, or two regions sharing two rows).
    var kinds = [['reg', 'row'], ['reg', 'col'], ['row', 'reg'], ['col', 'reg'], ['row', 'col'], ['col', 'row']];
    for (var size = 1; size <= 3; size++) {
      for (var kk = 0; kk < kinds.length; kk++) {
        var inner = kinds[kk][0], outer = kinds[kk][1];
        var pool = groups.filter(function (gr) { return gr.type === inner; });
        var found = confine(pool, size, inner, outer);
        if (found) return found;
      }
    }
    function confine(pool, size, inner, outer) {
      var combo = [];
      function pick(start) {
        if (combo.length === size) return test();
        for (var p = start; p < pool.length; p++) {
          combo.push(pool[p]); var res = pick(p + 1); combo.pop();
          if (res) return res;
        }
        return null;
      }
      function test() {
        var outerSet = {}, innerSet = {}, members = [];
        combo.forEach(function (gr) {
          innerSet[gr.id] = true;
          gr.cells.forEach(function (x) { outerSet[keyOf(outer, x)] = true; members.push(x); });
        });
        var outs = Object.keys(outerSet);
        if (outs.length !== size) return null;
        var kill = [];
        outs.forEach(function (o) {
          allCells(outer, +o).forEach(function (x) { if (open[x] && !innerSet[keyOf(inner, x)]) kill.push(x); });
        });
        if (!kill.length) return null;
        var innerNames = combo.map(function (gr) { return gr.name; });
        var outerNames = outs.map(function (o) { return outer === 'reg' ? regionName(+o) : (outer === 'row' ? 'row ' : 'column ') + (+o + 1); });
        var msg = size === 1
          ? cap(innerNames[0]) + ' can only get its crown in ' + outerNames[0] + ', so nothing else there can have one.'
          : cap(join(innerNames)) + (size === 2 ? ' both fit inside ' : ' all fit inside ') + join(outerNames) + ', so those ' + size + ' crowns use them up. The other cells there are out.';
        return { kind: 'x', cells: kill, cause: members, msg: msg };
      }
      return pick(0);
    }

    // 6. Blocking: a crown here would leave some row/column/region with no space.
    var best = null;
    for (i = 0; i < N; i++) if (open[i]) {
      for (var b = 0; b < groups.length; b++) {
        var gr = groups[b];
        if (gr.cells.indexOf(i) >= 0) continue;
        var left = gr.cells.filter(function (x) { return !touches(i, x); });
        if (!left.length) {
          if (!best || gr.cells.length < best.cause.length) {
            best = { kind: 'x', cells: [i], cause: gr.cells.slice(),
              msg: 'A crown here would block every free cell of ' + gr.name + '.' };
          }
          break;
        }
      }
    }
    if (best) return best;

    // 6b. Only one spot left in a row/column/region: that's where the crown goes.
    for (var a = 0; a < groups.length; a++) if (groups[a].cells.length === 1) {
      var only = groups[a].cells[0];
      return { kind: 'crown', cells: [only], cause: allCells(groups[a].type, groups[a].id),
        msg: 'There’s only one spot left in ' + groups[a].name + ', so the crown goes here.' };
    }

    // 7. Nothing simple left: reveal one crown.
    for (r = 0; r < n; r++) {
      var s = r * n + sol[r];
      if (marks[s] !== 2) return { kind: 'crown', cells: [s], cause: [s], msg: 'This one needs a bigger leap, so here’s a crown.' };
    }
    return null;
  }
  function cap(s) { return s.charAt(0).toUpperCase() + s.slice(1); }
  function join(list) { return list.length < 2 ? list.join('') : list.slice(0, -1).join(', ') + ' and ' + list[list.length - 1]; }

  // apply a hint to the board and highlight it
  function useHint() {
    if (!state || solved || !state.started) return;
    var h = nextHint(state);
    if (!h) return;
    state.hints++;
    var penalty = h.kind === 'crown' ? 20000 : 10000;
    startTs -= penalty;
    h.cells.forEach(function (x) {
      if (h.kind === 'x') state.marks[x] = 1;
      else if (h.kind === 'crown') state.marks[x] = 2;
      else state.marks[x] = 0;
    });
    state.hl = { cause: {}, added: {} };
    h.cause.forEach(function (x) { state.hl.cause[x] = true; });
    h.cells.forEach(function (x) { state.hl.added[x] = true; });
    msgEl.textContent = '💡 ' + h.msg + ' (+' + penalty / 1000 + 's)';
    tick();
    render();
  }

  // ---------- Scores (Domo AppDB, with a browser-only fallback) ----------
  var COLLECTION = 'crowns_scores';
  var Scores = (function () {
    var domo = window.domo;
    var inDomo = !!(domo && domo.post && domo.env && domo.env.userId);
    var me = null;
    function local() {
      try { return JSON.parse(localStorage.getItem(COLLECTION) || '[]'); } catch (e) { return []; }
    }
    function whoAmI() {
      if (me) return Promise.resolve(me);
      if (!inDomo) { me = { id: 'local', name: 'You' }; return Promise.resolve(me); }
      var id = String(domo.env.userId);
      me = { id: id, name: domo.env.userName || 'Player ' + id };
      return domo.get('/domo/users/v1/' + id + '?includeDetails=false')
        .then(function (u) { if (u && u.displayName) me.name = u.displayName; return me; })
        .catch(function () { return me; });
    }
    function save(score) {
      return whoAmI().then(function (who) {
        score.userId = who.id; score.userName = who.name;
        if (!inDomo) {
          var all = local(); all.push(score);
          try { localStorage.setItem(COLLECTION, JSON.stringify(all)); } catch (e) { return false; }
          return true;
        }
        return domo.post('/domo/datastores/v1/collections/' + COLLECTION + '/documents/', { content: score })
          .then(function () { return true; })
          .catch(function (e) { console.error('[Crowns] save failed', e); return false; });
      });
    }
    // filter: content fields to match, e.g. {size: 8, mode: 'daily', date: '2026-12-10'}
    function find(filter) {
      if (!inDomo) {
        return Promise.resolve(local().filter(function (s) {
          return Object.keys(filter).every(function (k) { return s[k] === filter[k]; });
        }));
      }
      var q = {};
      Object.keys(filter).forEach(function (k) { q['content.' + k] = filter[k]; });
      return domo.post('/domo/datastores/v1/collections/' + COLLECTION + '/documents/query', q)
        .then(function (docs) { return (docs || []).map(function (d) { return d.content; }); })
        .catch(function (e) { console.error('[Crowns] query failed', e); return null; });
    }
    return { save: save, find: find, whoAmI: whoAmI, inDomo: inDomo };
  })();

  // best time per player, fastest first
  function bestPerPlayer(list) {
    var best = {};
    list.forEach(function (s) {
      if (!best[s.userId] || s.timeMs < best[s.userId].timeMs) best[s.userId] = s;
    });
    return Object.keys(best).map(function (k) { return best[k]; })
      .sort(function (a, b) { return a.timeMs - b.timeMs; });
  }

  var boardPanel = root.querySelector('.cr-lb');
  var lbTab = 'today';
  function closeBoard() { boardPanel.hidden = true; }
  function openBoard(justSaved, note) {
    boardPanel.hidden = false;
    if (justSaved) lbTab = justSaved.mode === 'daily' ? 'today' : 'all';
    boardPanel.querySelector('.cr-lb-note').textContent = note || '';
    renderBoard();
  }
  function renderBoard() {
    var n = parseInt(sizeEl.value, 10);
    var list = boardPanel.querySelector('.cr-lb-list');
    var sub = boardPanel.querySelector('.cr-lb-sub');
    var foot = boardPanel.querySelector('.cr-lb-me');
    boardPanel.querySelectorAll('.cr-tab').forEach(function (t) {
      t.classList.toggle('on', t.dataset.tab === lbTab);
    });
    sub.textContent = (lbTab === 'today' ? 'Today’s daily puzzle' : 'All-time best') + ' · ' + n + ' × ' + n;
    list.innerHTML = '<li class="cr-lb-empty">Loading…</li>';
    foot.textContent = '';
    var filter = lbTab === 'today' ? { size: n, mode: 'daily', date: todayStr() } : { size: n };
    Promise.all([Scores.find(filter), Scores.whoAmI()]).then(function (r) {
      var rows = r[0], who = r[1];
      list.innerHTML = '';
      if (rows === null) { list.innerHTML = '<li class="cr-lb-empty">Couldn’t load scores.</li>'; return; }
      var ranked = bestPerPlayer(rows);
      if (!ranked.length) list.innerHTML = '<li class="cr-lb-empty">No scores yet. Be the first!</li>';
      ranked.slice(0, 10).forEach(function (s, i) {
        var li = document.createElement('li');
        if (s.userId === who.id) li.className = 'me';
        var pos = document.createElement('span'); pos.className = 'pos'; pos.textContent = (i + 1);
        var name = document.createElement('span'); name.className = 'name'; name.textContent = s.userName || 'Player';
        var t = document.createElement('span'); t.className = 'time';
        t.textContent = fmt(s.timeMs) + (s.hints ? ' 💡' + s.hints : '');
        li.appendChild(pos); li.appendChild(name); li.appendChild(t);
        list.appendChild(li);
      });
      var mine = -1;
      for (var k = 0; k < ranked.length; k++) if (ranked[k].userId === who.id) { mine = k; break; }
      foot.textContent = mine >= 0
        ? 'Your best: ' + fmt(ranked[mine].timeMs) + ' (#' + (mine + 1) + ' of ' + ranked.length + ')'
        : 'You haven’t solved this one yet.';
      if (!Scores.inDomo) foot.textContent += ' · saved in this browser only';
    });
  }
  root.querySelector('.cr-trophy').addEventListener('click', function () { openBoard(null, ''); });
  boardPanel.querySelector('.cr-lb-close').addEventListener('click', closeBoard);
  boardPanel.querySelectorAll('.cr-tab').forEach(function (t) {
    t.addEventListener('click', function () { lbTab = t.dataset.tab; renderBoard(); });
  });

  // click: empty -> X -> crown -> empty. Drag with the mouse to mark many X's.
  var dragging = false, dragDidMark = false;
  boardEl.addEventListener('pointerdown', function (e) {
    var t = e.target.closest('.cr-cell'); if (!t || solved || !state.started) return;
    dragging = true; dragDidMark = false; boardEl._start = +t.dataset.i; state.hl = null;
  });
  boardEl.addEventListener('pointerover', function (e) {
    if (!dragging || solved) return;
    var t = e.target.closest('.cr-cell'); if (!t) return;
    var i = +t.dataset.i;
    if (!dragDidMark && state.marks[boardEl._start] === 0) { state.marks[boardEl._start] = 1; dragDidMark = true; }
    if (dragDidMark && state.marks[i] === 0) { state.marks[i] = 1; render(); }
  });
  window.addEventListener('pointerup', function (e) {
    if (!dragging) return; dragging = false;
    if (dragDidMark) { render(); return; }
    var t = e.target.closest && e.target.closest('.cr-cell');
    if (!t || solved || +t.dataset.i !== boardEl._start) return;
    var i = +t.dataset.i; state.marks[i] = (state.marks[i] + 1) % 3; state.hl = null; render();
  });

  root.querySelector('.cr-new').addEventListener('click', function () { newGame(true); });
  root.querySelector('.cr-clear').addEventListener('click', function () {
    if (!state || solved || !state.started) return; state.marks.fill(0); state.hl = null; render();
  });
  root.querySelector('.cr-hint').addEventListener('click', useHint);
  sizeEl.addEventListener('change', newGame);
  modeEl.addEventListener('change', newGame);

  // expose generator for testing outside the browser
  if (typeof window !== 'undefined') window.__crowns = { generate: generate, solve: solve };
  newGame();
})();
