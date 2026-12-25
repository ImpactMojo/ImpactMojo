/* The Game Library page (game-library.html): finding a puzzle, playing it and
   remembering which ones are finished. The list itself is in the page, written
   by scripts/landing/build_games_studios.py. The questions are fetched from
   data/puzzles.json when a puzzle is first wanted. Finished games are kept in
   localStorage under 'im-puzzle-progress', the key the simulations also write. */
(function () {
  'use strict';

  var ICONS = {
    check: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" aria-hidden="true"><path d="M20 6L9 17l-5-5"/></svg>'
  };
  var TYPE_LABEL = { crossword: 'Crossword', wordsearch: 'Word Search', quiz: 'Quiz', matching: 'Matching', sequence: 'Sequence', categorize: 'Sort', cloze: 'Fill-in' };
  var $ = function (s, r) { return [].slice.call((r || document).querySelectorAll(s)); };
  var byId = function (id) { return document.getElementById(id); };
  var ROWS = {};
  $('.deck').forEach(function (li) { ROWS[li.id] = li; });

  var PROGRESS = loadProgress();
  function loadProgress() {
    try { return JSON.parse(localStorage.getItem('im-puzzle-progress') || '{}') || {}; }
    catch (e) { return {}; }
  }
  function saveProgress() {
    try { localStorage.setItem('im-puzzle-progress', JSON.stringify(PROGRESS)); } catch (e) {}
  }
  function markDone(id, extra) {
    PROGRESS[id] = Object.assign({ done: true }, PROGRESS[id] || {}, extra || {});
    saveProgress(); showProgress();
  }
  function esc(s) { return String(s).replace(/[&<>"]/g, function (c) { return ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]; }); }

  /* ---------------- Crossword generator ---------------- */
  function buildCrossword(entries) {
    var words = entries.map(function (e) {
      return { answer: String(e.a).toUpperCase().replace(/[^A-Z]/g, ''), clue: e.c };
    }).filter(function (w) { return w.answer.length > 1; });
    words.sort(function (a, b) { return b.answer.length - a.answer.length; });

    var grid = {}, placed = [];
    function cell(r, c) { return grid[r + ',' + c]; }
    function canPlace(word, r, c, dir) {
      var dr = dir === 'D' ? 1 : 0, dc = dir === 'A' ? 1 : 0, hits = 0, i;
      if (cell(r - dr, c - dc)) return -1;
      if (cell(r + dr * word.length, c + dc * word.length)) return -1;
      for (i = 0; i < word.length; i++) {
        var cr = r + dr * i, cc = c + dc * i, ex = cell(cr, cc);
        if (ex) {
          if (ex.ch !== word[i]) return -1;
          hits++;
        } else if (dir === 'A') {
          if (cell(cr - 1, cc) || cell(cr + 1, cc)) return -1;
        } else {
          if (cell(cr, cc - 1) || cell(cr, cc + 1)) return -1;
        }
      }
      return hits;
    }
    function put(word, clue, r, c, dir) {
      var dr = dir === 'D' ? 1 : 0, dc = dir === 'A' ? 1 : 0;
      for (var i = 0; i < word.length; i++) grid[(r + dr * i) + ',' + (c + dc * i)] = { ch: word[i] };
      placed.push({ answer: word, clue: clue, row: r, col: c, dir: dir });
    }
    put(words[0].answer, words[0].clue, 0, 0, 'A');
    for (var w = 1; w < words.length; w++) {
      var word = words[w].answer, clue = words[w].clue, best = null, key;
      for (key in grid) {
        var parts = key.split(','), gr = +parts[0], gc = +parts[1], gch = grid[key].ch;
        for (var i = 0; i < word.length; i++) {
          if (word[i] !== gch) continue;
          ['A', 'D'].forEach(function (dir) {
            var dr = dir === 'D' ? 1 : 0, dc = dir === 'A' ? 1 : 0;
            var r = gr - dr * i, c = gc - dc * i, score = canPlace(word, r, c, dir);
            if (score > 0 && (!best || score > best.score)) best = { r: r, c: c, dir: dir, score: score };
          });
        }
      }
      if (best) { put(word, clue, best.r, best.c, best.dir); }
      else {
        var maxR = 0; for (key in grid) maxR = Math.max(maxR, +key.split(',')[0]);
        put(word, clue, maxR + 2, 0, 'A');
      }
    }
    // normalise
    var minR = Infinity, minC = Infinity, maxR = -Infinity, maxC = -Infinity, k;
    for (k in grid) { var p = k.split(','), r = +p[0], c = +p[1]; minR = Math.min(minR, r); minC = Math.min(minC, c); maxR = Math.max(maxR, r); maxC = Math.max(maxC, c); }
    var H = maxR - minR + 1, W = maxC - minC + 1, cells = [], rr, cc;
    for (rr = 0; rr < H; rr++) { cells.push(new Array(W).fill(null)); }
    for (k in grid) { var pp = k.split(','); cells[+pp[0] - minR][+pp[1] - minC] = { ch: grid[k].ch }; }
    placed.forEach(function (pl) { pl.row -= minR; pl.col -= minC; });
    // numbering
    var num = 0, numAt = {}, across = [], down = [];
    for (rr = 0; rr < H; rr++) for (cc = 0; cc < W; cc++) {
      if (!cells[rr][cc]) continue;
      var sA = (cc === 0 || !cells[rr][cc - 1]) && (cc + 1 < W && cells[rr][cc + 1]);
      var sD = (rr === 0 || !cells[rr - 1][cc]) && (rr + 1 < H && cells[rr + 1][cc]);
      if (sA || sD) { num++; cells[rr][cc].num = num; numAt[rr + ',' + cc] = num; }
    }
    placed.forEach(function (pl) {
      var n = numAt[pl.row + ',' + pl.col]; pl.number = n;
      (pl.dir === 'A' ? across : down).push({ number: n, clue: pl.clue, answer: pl.answer, row: pl.row, col: pl.col, dir: pl.dir });
    });
    across.sort(function (a, b) { return a.number - b.number; });
    down.sort(function (a, b) { return a.number - b.number; });
    return { cells: cells, H: H, W: W, across: across, down: down };
  }

  function renderCrossword(puzzle, area) {
    var model = buildCrossword(puzzle.entries);
    var clues = model.across.concat(model.down);
    var cellSize = Math.max(26, Math.min(40, Math.floor(520 / model.W)));

    var html = '';
    html += '<p class="play-intro">' + esc(puzzle.blurb || '') + ' Click a square or a clue, then type. Letters auto-advance.</p>';
    html += '<div class="toolbar">' +
      '<button class="btn btn-primary" data-act="check">' + ICONS.check + 'Check</button>' +
      '<button class="btn" data-act="reveal">Reveal all</button>' +
      '<button class="btn btn-ghost" data-act="clear">Clear</button>' +
      '</div>';
    html += '<div class="banner win" id="cwBanner">Solved. Every answer is correct. </div>';
    html += '<div class="cw-cluebar"><button class="cw-nav" data-nav="-1" aria-label="Previous clue">‹</button><div class="cw-cluebar-text" id="cwClue">Tap a square or clue to begin.</div><button class="cw-nav" data-nav="1" aria-label="Next clue">›</button></div>';
    html += '<div class="cw-layout"><div class="grid-scroll"><div class="cw-grid" id="cwGrid" style="--cw:' + cellSize + 'px; --cwn:' + model.W + '; grid-template-columns:repeat(' + model.W + ', ' + cellSize + 'px);"></div></div>';
    html += '<div class="cw-clues"><div><h4>Across</h4><ol id="cwAcross"></ol></div><div><h4>Down</h4><ol id="cwDown"></ol></div></div></div>';
    area.innerHTML = html;

    var grid = area.querySelector('#cwGrid');
    var inputs = {}; // "r,c" -> input
    for (var r = 0; r < model.H; r++) {
      for (var c = 0; c < model.W; c++) {
        var cm = model.cells[r][c];
        var div = document.createElement('div');
        div.className = 'cw-cell' + (cm ? '' : ' block');
        if (cm) {
          if (cm.num) { var sp = document.createElement('span'); sp.className = 'cw-num'; sp.textContent = cm.num; div.appendChild(sp); }
          var inp = document.createElement('input');
          inp.maxLength = 1; inp.size = 1; inp.dataset.r = r; inp.dataset.c = c; inp.setAttribute('inputmode', 'text'); inp.setAttribute('aria-label', 'cell ' + (r + 1) + ',' + (c + 1));
          div.appendChild(inp); inputs[r + ',' + c] = inp;
        }
        grid.appendChild(div);
      }
    }

    var dir = 'A', activeWord = null;
    function wordCells(entry) {
      var arr = [], dr = entry.dir === 'D' ? 1 : 0, dc = entry.dir === 'A' ? 1 : 0;
      for (var i = 0; i < entry.answer.length; i++) arr.push((entry.row + dr * i) + ',' + (entry.col + dc * i));
      return arr;
    }
    function findWord(r, c, d) {
      var list = d === 'A' ? model.across : model.down;
      for (var i = 0; i < list.length; i++) {
        if (wordCells(list[i]).indexOf(r + ',' + c) !== -1) return list[i];
      }
      return null;
    }
    function highlight() {
      Object.keys(inputs).forEach(function (key) { inputs[key].parentNode.classList.remove('active-word', 'active-cell'); });
      area.querySelectorAll('.cw-clues li').forEach(function (li) { li.classList.remove('active'); });
      if (!activeWord) return;
      wordCells(activeWord).forEach(function (key) { if (inputs[key]) inputs[key].parentNode.classList.add('active-word'); });
      var li = area.querySelector('.cw-clues li[data-key="' + activeWord.dir + activeWord.number + '"]');
      if (li) li.classList.add('active');
      var cb = area.querySelector('#cwClue');
      if (cb) cb.textContent = (activeWord.dir === 'A' ? 'Across ' : 'Down ') + activeWord.number + '. ' + activeWord.clue;
    }
    function focusCell(r, c) {
      var inp = inputs[r + ',' + c]; if (inp) { inp.focus(); inp.select(); inp.parentNode.classList.add('active-cell'); } // selected, so a letter typed over a crossing square replaces it and moves on
    }
    function selectCell(r, c, toggle) {
      var w = findWord(r, c, dir);
      if (toggle && (!w || (activeWord && activeWord.dir === dir))) {
        dir = dir === 'A' ? 'D' : 'A'; w = findWord(r, c, dir) || findWord(r, c, dir === 'A' ? 'D' : 'A');
        if (w) dir = w.dir;
      }
      if (!w) { w = findWord(r, c, 'A') || findWord(r, c, 'D'); if (w) dir = w.dir; }
      activeWord = w; highlight(); focusCell(r, c);
    }

    grid.addEventListener('click', function (e) {
      var inp = e.target.closest('input'); if (!inp) return;
      var r = +inp.dataset.r, c = +inp.dataset.c;
      var same = (inputs[r + ',' + c] === document.activeElement);
      selectCell(r, c, same);
    });
    grid.addEventListener('input', function (e) {
      var inp = e.target; if (inp.tagName !== 'INPUT') return;
      inp.value = (inp.value || '').toUpperCase().replace(/[^A-Z]/g, '');
      inp.parentNode.classList.remove('wrong', 'correct');
      if (inp.value && activeWord) {
        var cellsArr = wordCells(activeWord), idx = cellsArr.indexOf(inp.dataset.r + ',' + inp.dataset.c);
        if (idx > -1 && idx + 1 < cellsArr.length) { var nk = cellsArr[idx + 1].split(','); focusCell(+nk[0], +nk[1]); }
      }
      checkComplete(false);
    });
    grid.addEventListener('keydown', function (e) {
      var inp = e.target; if (inp.tagName !== 'INPUT') return;
      var r = +inp.dataset.r, c = +inp.dataset.c;
      if (e.key === 'Backspace' && !inp.value && activeWord) {
        var arr = wordCells(activeWord), idx = arr.indexOf(r + ',' + c);
        if (idx > 0) { var pk = arr[idx - 1].split(','); focusCell(+pk[0], +pk[1]); }
      } else if (e.key === 'ArrowRight') { e.preventDefault(); if (inputs[r + ',' + (c + 1)]) { dir = 'A'; selectCell(r, c + 1, false); } }
      else if (e.key === 'ArrowLeft') { e.preventDefault(); if (inputs[r + ',' + (c - 1)]) { dir = 'A'; selectCell(r, c - 1, false); } }
      else if (e.key === 'ArrowDown') { e.preventDefault(); if (inputs[(r + 1) + ',' + c]) { dir = 'D'; selectCell(r + 1, c, false); } }
      else if (e.key === 'ArrowUp') { e.preventDefault(); if (inputs[(r - 1) + ',' + c]) { dir = 'D'; selectCell(r - 1, c, false); } }
    });

    function renderClueList(list, el) {
      el.innerHTML = list.map(function (entry) {
        return '<li data-key="' + entry.dir + entry.number + '" data-r="' + entry.row + '" data-c="' + entry.col + '" data-dir="' + entry.dir + '"><b>' + entry.number + '</b><span>' + esc(entry.clue) + '</span></li>';
      }).join('');
    }
    renderClueList(model.across, area.querySelector('#cwAcross'));
    renderClueList(model.down, area.querySelector('#cwDown'));
    area.querySelectorAll('.cw-clues li').forEach(function (li) {
      li.addEventListener('click', function () { dir = li.dataset.dir; selectCell(+li.dataset.r, +li.dataset.c, false); });
    });

    function checkComplete(announce) {
      var allFilled = true, allCorrect = true;
      Object.keys(inputs).forEach(function (key) {
        var p = key.split(','), want = model.cells[+p[0]][+p[1]].ch, got = inputs[key].value;
        if (!got) allFilled = false;
        if (got !== want) allCorrect = false;
      });
      if (allFilled && allCorrect) {
        area.querySelector('#cwBanner').classList.add('show');
        markDone(puzzle.id);
        return true;
      }
      if (announce) area.querySelector('#cwBanner').classList.remove('show');
      return false;
    }

    area.querySelector('[data-act="check"]').addEventListener('click', function () {
      Object.keys(inputs).forEach(function (key) {
        var p = key.split(','), want = model.cells[+p[0]][+p[1]].ch, inp = inputs[key];
        inp.parentNode.classList.remove('correct', 'wrong');
        if (inp.value) inp.parentNode.classList.add(inp.value === want ? 'correct' : 'wrong');
      });
      checkComplete(true);
    });
    area.querySelector('[data-act="reveal"]').addEventListener('click', function () {
      Object.keys(inputs).forEach(function (key) {
        var p = key.split(','); inputs[key].value = model.cells[+p[0]][+p[1]].ch;
        inputs[key].parentNode.classList.remove('wrong'); inputs[key].parentNode.classList.add('correct');
      });
      area.querySelector('#cwBanner').classList.add('show');
    });
    area.querySelector('[data-act="clear"]').addEventListener('click', function () {
      Object.keys(inputs).forEach(function (key) { inputs[key].value = ''; inputs[key].parentNode.classList.remove('correct', 'wrong'); });
      area.querySelector('#cwBanner').classList.remove('show');
    });

    area.querySelector('.cw-cluebar').addEventListener('click', function (e) {
      var b = e.target.closest('.cw-nav'); if (!b) return;
      var idx = -1, i;
      if (activeWord) { for (i = 0; i < clues.length; i++) { if (clues[i].dir === activeWord.dir && clues[i].number === activeWord.number) { idx = i; break; } } }
      idx = (idx + (+b.dataset.nav) + clues.length) % clues.length;
      var entry = clues[idx]; dir = entry.dir; selectCell(entry.row, entry.col, false);
    });

    if (model.across[0]) { selectCell(model.across[0].row, model.across[0].col, false); }
  }

  /* ---------------- Word search ---------------- */
  var DIRS = [[0, 1], [1, 0], [1, 1], [-1, 1], [0, -1], [-1, 0], [-1, -1], [1, -1]];
  function buildWordSearch(words, size) {
    var clean = words.map(function (w) { return String(w.w).toUpperCase().replace(/[^A-Z]/g, ''); });
    var maxLen = clean.reduce(function (m, w) { return Math.max(m, w.length); }, 0);
    var N = Math.max(size || 0, maxLen + 1, 10);
    var grid, placements, attempt;
    for (attempt = 0; attempt < 40; attempt++) {
      grid = []; for (var i = 0; i < N; i++) grid.push(new Array(N).fill(''));
      placements = {}; var ok = true;
      var order = clean.slice().sort(function (a, b) { return b.length - a.length; });
      for (var wi = 0; wi < order.length; wi++) {
        if (!placeWord(grid, N, order[wi], placements)) { ok = false; break; }
      }
      if (ok) break;
    }
    for (var r = 0; r < N; r++) for (var c = 0; c < N; c++) if (!grid[r][c]) grid[r][c] = String.fromCharCode(65 + Math.floor(Math.random() * 26));
    return { grid: grid, N: N, placements: placements };
  }
  function placeWord(grid, N, word, placements) {
    for (var t = 0; t < 250; t++) {
      var d = DIRS[Math.floor(Math.random() * DIRS.length)];
      var sr = Math.floor(Math.random() * N), sc = Math.floor(Math.random() * N);
      var er = sr + d[0] * (word.length - 1), ec = sc + d[1] * (word.length - 1);
      if (er < 0 || er >= N || ec < 0 || ec >= N) continue;
      var fits = true, cells = [], i;
      for (i = 0; i < word.length; i++) {
        var rr = sr + d[0] * i, cc = sc + d[1] * i, cur = grid[rr][cc];
        if (cur && cur !== word[i]) { fits = false; break; }
        cells.push(rr + ',' + cc);
      }
      if (!fits) continue;
      for (i = 0; i < word.length; i++) grid[sr + d[0] * i][sc + d[1] * i] = word[i];
      placements[word] = cells;
      return true;
    }
    return false;
  }

  function renderWordSearch(puzzle, area) {
    var model = buildWordSearch(puzzle.words, puzzle.size);
    var found = {}, foundCells = {};
    var cellSize = Math.max(22, Math.min(34, Math.floor(560 / model.N)));

    var html = '';
    html += '<p class="play-intro">' + esc(puzzle.blurb || '') + ' Click and drag (or tap-drag) across letters to select a word. Words run in any of 8 directions.</p>';
    html += '<div class="toolbar"><button class="btn btn-ghost" data-act="reveal">Reveal remaining</button></div>';
    html += '<div class="banner win" id="wsBanner">All words found. Nicely done. </div>';
    html += '<div class="ws-layout"><div><div class="grid-scroll"><div class="ws-grid" id="wsGrid" style="grid-template-columns:repeat(' + model.N + ', ' + cellSize + 'px); --ws:' + cellSize + 'px; --wsn:' + model.N + ';"></div></div>' +
      '<div class="status-line" id="wsStatus"></div></div>';
    html += '<div><h4 style="margin-top:0;">Find these (' + puzzle.words.length + ')</h4><ul class="ws-words" id="wsWords"></ul></div></div>';
    area.innerHTML = html;

    var grid = area.querySelector('#wsGrid'), cellEls = {};
    for (var r = 0; r < model.N; r++) for (var c = 0; c < model.N; c++) {
      var d = document.createElement('div');
      d.className = 'ws-cell'; d.dataset.r = r; d.dataset.c = c; d.textContent = model.grid[r][c];
      grid.appendChild(d); cellEls[r + ',' + c] = d;
    }
    area.querySelector('#wsWords').innerHTML = puzzle.words.map(function (w) {
      var key = String(w.w).toUpperCase().replace(/[^A-Z]/g, '');
      return '<li data-w="' + key + '"><span class="w">' + esc(w.w) + '</span>' + (w.h ? '<span class="h">' + esc(w.h) + '</span>' : '') + '</li>';
    }).join('');

    function updateStatus() {
      var n = Object.keys(found).length;
      area.querySelector('#wsStatus').textContent = n + ' / ' + puzzle.words.length + ' found';
      if (n === puzzle.words.length) { area.querySelector('#wsBanner').classList.add('show'); markDone(puzzle.id); }
    }
    function clearSel() { Object.keys(cellEls).forEach(function (k) { if (!foundCells[k]) cellEls[k].classList.remove('sel'); }); }
    function lineCells(a, b) {
      var dr = Math.sign(b.r - a.r), dc = Math.sign(b.c - a.c);
      var lenR = Math.abs(b.r - a.r), lenC = Math.abs(b.c - a.c);
      if (!(lenR === 0 || lenC === 0 || lenR === lenC)) return null; // must be straight line
      var len = Math.max(lenR, lenC), cells = [];
      for (var i = 0; i <= len; i++) cells.push((a.r + dr * i) + ',' + (a.c + dc * i));
      return cells;
    }
    var dragging = false, startCell = null;
    function cellFromEvent(e) {
      var t = e.touches ? document.elementFromPoint(e.touches[0].clientX, e.touches[0].clientY) : e.target;
      if (t && t.classList && t.classList.contains('ws-cell')) return { r: +t.dataset.r, c: +t.dataset.c };
      return null;
    }
    function begin(e) { var cc = cellFromEvent(e); if (!cc) return; dragging = true; startCell = cc; clearSel(); cellEls[cc.r + ',' + cc.c].classList.add('sel'); e.preventDefault(); }
    function move(e) {
      if (!dragging) return; var cc = cellFromEvent(e); if (!cc) return;
      var cells = lineCells(startCell, cc); clearSel();
      if (cells) cells.forEach(function (k) { cellEls[k].classList.add('sel'); });
      e.preventDefault();
    }
    function end(e) {
      if (!dragging) return; dragging = false;
      var selected = Object.keys(cellEls).filter(function (k) { return cellEls[k].classList.contains('sel') && !foundCells[k]; });
      // reconstruct ordered string via current selection path
      var path = area.querySelectorAll('.ws-cell.sel');
      var word = ''; var keys = [];
      path.forEach(function (el) { word += el.textContent; keys.push(el.dataset.r + ',' + el.dataset.c); });
      var rev = word.split('').reverse().join('');
      var matchKey = null;
      area.querySelectorAll('#wsWords li').forEach(function (li) {
        var target = li.dataset.w;
        if (!found[target] && (word === target || rev === target)) matchKey = target;
      });
      if (matchKey) {
        found[matchKey] = true;
        keys.forEach(function (k) { foundCells[k] = true; cellEls[k].classList.remove('sel'); cellEls[k].classList.add('found'); });
        var li = area.querySelector('#wsWords li[data-w="' + matchKey + '"]'); if (li) li.classList.add('found');
        updateStatus();
      } else { clearSel(); }
    }
    grid.addEventListener('mousedown', begin); grid.addEventListener('mousemove', move); document.addEventListener('mouseup', end);
    grid.addEventListener('touchstart', begin, { passive: false }); grid.addEventListener('touchmove', move, { passive: false }); grid.addEventListener('touchend', end);

    area.querySelector('[data-act="reveal"]').addEventListener('click', function () {
      Object.keys(model.placements).forEach(function (word) {
        if (found[word]) return; found[word] = true;
        model.placements[word].forEach(function (k) { foundCells[k] = true; cellEls[k].classList.add('found'); });
        var li = area.querySelector('#wsWords li[data-w="' + word + '"]'); if (li) li.classList.add('found');
      });
      updateStatus();
    });
    updateStatus();
  }

  /* ---------------- Quiz ---------------- */
  function renderQuiz(puzzle, area) {
    var chosen = {};
    var html = '<p class="play-intro">' + esc(puzzle.blurb || '') + ' Choose an answer for each question, then submit to see your score and explanations.</p>';
    html += '<div class="quiz" id="quizBody"></div>';
    html += '<div class="toolbar" style="justify-content:center;"><button class="btn btn-primary" id="quizSubmit">' + ICONS.check + 'Submit answers</button> <button class="btn btn-ghost" id="quizRetry" style="display:none;">Try again</button></div>';
    html += '<div class="quiz-score" id="quizScore"></div>';
    area.innerHTML = html;
    var body = area.querySelector('#quizBody');

    body.innerHTML = puzzle.questions.map(function (q, qi) {
      var opts = q.options.map(function (o, oi) {
        return '<button class="q-opt" data-q="' + qi + '" data-o="' + oi + '">' + esc(o) + '</button>';
      }).join('');
      return '<div class="q-item" data-q="' + qi + '"><div class="q-num">Question ' + (qi + 1) + ' of ' + puzzle.questions.length + '</div>' +
        '<div class="q-text">' + esc(q.q) + '</div>' + opts +
        '<div class="q-explain" data-explain="' + qi + '"><b>Answer.</b> ' + esc(q.explanation) + '</div></div>';
    }).join('');

    var graded = false;
    body.addEventListener('click', function (e) {
      var btn = e.target.closest('.q-opt'); if (!btn || graded) return;
      var qi = btn.dataset.q;
      body.querySelectorAll('.q-opt[data-q="' + qi + '"]').forEach(function (b) { b.classList.remove('chosen'); });
      btn.classList.add('chosen'); chosen[qi] = +btn.dataset.o;
    });

    area.querySelector('#quizSubmit').addEventListener('click', function () {
      if (graded) return;
      var score = 0;
      puzzle.questions.forEach(function (q, qi) {
        var correct = q.answer, pick = chosen[qi];
        body.querySelectorAll('.q-opt[data-q="' + qi + '"]').forEach(function (b) {
          b.disabled = true;
          var oi = +b.dataset.o;
          if (oi === correct) b.classList.add('correct');
          else if (oi === pick) b.classList.add('incorrect');
        });
        area.querySelector('[data-explain="' + qi + '"]').classList.add('show');
        if (pick === correct) score++;
      });
      graded = true;
      var pct = Math.round(score / puzzle.questions.length * 100);
      area.querySelector('#quizScore').textContent = 'You scored ' + score + ' / ' + puzzle.questions.length + '  (' + pct + '%)';
      area.querySelector('#quizSubmit').style.display = 'none';
      area.querySelector('#quizRetry').style.display = 'inline-flex';
      markDone(puzzle.id, { score: pct });
    });
    area.querySelector('#quizRetry').addEventListener('click', function () { renderQuiz(puzzle, area); });
  }

  /* ---------------- Shared ---------------- */
  function shuffle(arr) {
    arr = arr.slice();
    for (var i = arr.length - 1; i > 0; i--) { var j = Math.floor(Math.random() * (i + 1)); var t = arr[i]; arr[i] = arr[j]; arr[j] = t; }
    return arr;
  }

  /* ---------------- Matching ---------------- */
  function renderMatching(puzzle, area) {
    var pairs = puzzle.pairs;
    var lefts = pairs.map(function (p, i) { return { txt: p.l, id: i }; });
    var rights = shuffle(pairs.map(function (p, i) { return { txt: p.r, id: i }; }));
    var matched = {}, selLeft = null;
    var html = '<p class="play-intro">' + esc(puzzle.blurb || '') + ' Click a term on the left, then the matching item on the right.</p>';
    html += '<div class="status-line" id="mStatus"></div>';
    html += '<div class="banner win" id="mBanner">All matched. Well done.</div>';
    html += '<div class="match-grid"><div class="match-col" id="mLeft"></div><div class="match-col" id="mRight"></div></div>';
    area.innerHTML = html;
    var grid = area.querySelector('.match-grid'), left = area.querySelector('#mLeft'), right = area.querySelector('#mRight');
    left.innerHTML = lefts.map(function (o) { return '<button class="match-item" data-side="L" data-id="' + o.id + '">' + esc(o.txt) + '</button>'; }).join('');
    right.innerHTML = rights.map(function (o) { return '<button class="match-item" data-side="R" data-id="' + o.id + '">' + esc(o.txt) + '</button>'; }).join('');
    function status() { area.querySelector('#mStatus').textContent = Object.keys(matched).length + ' / ' + pairs.length + ' matched'; }
    function clearSel() { var b = left.querySelector('.match-item.sel'); if (b) b.classList.remove('sel'); selLeft = null; }
    status();
    grid.addEventListener('click', function (e) {
      var b = e.target.closest('.match-item'); if (!b || b.classList.contains('done')) return;
      if (b.dataset.side === 'L') { clearSel(); selLeft = +b.dataset.id; b.classList.add('sel'); return; }
      if (selLeft === null) return;
      var rid = +b.dataset.id, lb = left.querySelector('.match-item[data-id="' + selLeft + '"]');
      if (rid === selLeft) {
        matched[selLeft] = true;
        if (lb) { lb.classList.remove('sel'); lb.classList.add('done'); lb.disabled = true; }
        b.classList.add('done'); b.disabled = true; selLeft = null; status();
        if (Object.keys(matched).length === pairs.length) { area.querySelector('#mBanner').classList.add('show'); markDone(puzzle.id); }
      } else {
        b.classList.add('bad'); if (lb) lb.classList.add('bad');
        setTimeout(function () { b.classList.remove('bad'); if (lb) lb.classList.remove('bad'); clearSel(); }, 480);
      }
    });
  }

  /* ---------------- Sequence (ordering) ---------------- */
  function renderSequence(puzzle, area) {
    var correct = puzzle.items;
    var order = shuffle(correct.map(function (_, i) { return i; }));
    if (order.length > 1 && order.every(function (v, i) { return v === i; })) order.push(order.shift());
    var html = '<p class="play-intro">' + esc(puzzle.blurb || '') + ' ' + esc(puzzle.prompt || 'Put these in the correct order using the arrows.') + '</p>';
    html += '<div class="toolbar"><button class="btn btn-primary" data-act="check">' + ICONS.check + 'Check order</button><button class="btn" data-act="reveal">Reveal</button></div>';
    html += '<div class="banner win" id="sBanner">Correct order. Nicely done.</div>';
    html += '<ol class="seq-list" id="seqList"></ol>';
    area.innerHTML = html;
    var list = area.querySelector('#seqList');
    function render() {
      list.innerHTML = order.map(function (idx, pos) {
        return '<li class="seq-item" data-pos="' + pos + '"><span class="seq-num">' + (pos + 1) + '</span><span class="seq-text">' + esc(correct[idx]) + '</span>' +
          '<span class="seq-btns"><button class="seq-mv" data-dir="-1" data-pos="' + pos + '" aria-label="Move up"' + (pos === 0 ? ' disabled' : '') + '>&#9650;</button>' +
          '<button class="seq-mv" data-dir="1" data-pos="' + pos + '" aria-label="Move down"' + (pos === order.length - 1 ? ' disabled' : '') + '>&#9660;</button></span></li>';
      }).join('');
    }
    render();
    list.addEventListener('click', function (e) {
      var b = e.target.closest('.seq-mv'); if (!b) return;
      var p = +b.dataset.pos, np = p + (+b.dataset.dir);
      if (np < 0 || np >= order.length) return;
      var t = order[p]; order[p] = order[np]; order[np] = t; render();
    });
    area.querySelector('[data-act="check"]').addEventListener('click', function () {
      var ok = true;
      list.querySelectorAll('.seq-item').forEach(function (li, pos) {
        li.classList.remove('correct', 'wrong');
        if (order[pos] === pos) li.classList.add('correct'); else { li.classList.add('wrong'); ok = false; }
      });
      if (ok) { area.querySelector('#sBanner').classList.add('show'); markDone(puzzle.id); }
    });
    area.querySelector('[data-act="reveal"]').addEventListener('click', function () {
      order = correct.map(function (_, i) { return i; }); render();
      list.querySelectorAll('.seq-item').forEach(function (li) { li.classList.add('correct'); });
      area.querySelector('#sBanner').classList.add('show');
    });
  }

  /* ---------------- Categorize (sort) ---------------- */
  function renderCategorize(puzzle, area) {
    var cats = puzzle.categories;
    var items = shuffle(puzzle.items.map(function (it, i) { return { t: it.t, c: it.c, id: i, at: null }; }));
    var sel = null;
    var html = '<p class="play-intro">' + esc(puzzle.blurb || '') + ' Click an item, then the category it belongs to. Click an item in a bucket to send it back.</p>';
    html += '<div class="toolbar"><button class="btn btn-primary" data-act="check">' + ICONS.check + 'Check</button></div>';
    html += '<div class="banner win" id="catBanner">All sorted correctly.</div>';
    html += '<div id="catRoot"><div class="cat-tray" id="catTray"></div><div class="cat-buckets">' +
      cats.map(function (c, ci) { return '<div class="cat-bucket" data-cat="' + ci + '"><h4>' + esc(c) + '</h4><div class="cat-drop" data-cat="' + ci + '"></div></div>'; }).join('') +
      '</div></div>';
    area.innerHTML = html;
    var root = area.querySelector('#catRoot'), tray = area.querySelector('#catTray');
    function find(id) { for (var i = 0; i < items.length; i++) if (items[i].id === id) return items[i]; }
    function chip(it) { return '<button class="cat-chip' + (sel === it.id ? ' sel' : '') + '" data-id="' + it.id + '">' + esc(it.t) + '</button>'; }
    function render() {
      tray.innerHTML = items.filter(function (it) { return it.at === null; }).map(chip).join('') || '<span class="cat-empty">All items placed. Press Check.</span>';
      cats.forEach(function (c, ci) { root.querySelector('.cat-drop[data-cat="' + ci + '"]').innerHTML = items.filter(function (it) { return it.at === ci; }).map(chip).join(''); });
    }
    render();
    root.addEventListener('click', function (e) {
      var chipEl = e.target.closest('.cat-chip');
      if (chipEl) {
        var it = find(+chipEl.dataset.id);
        if (it.at !== null) { it.at = null; sel = null; render(); return; }
        sel = (sel === it.id ? null : it.id); render(); return;
      }
      var drop = e.target.closest('[data-cat]');
      if (drop && sel !== null) { find(sel).at = +drop.dataset.cat; sel = null; render(); }
    });
    area.querySelector('[data-act="check"]').addEventListener('click', function () {
      var ok = true;
      root.querySelectorAll('.cat-chip').forEach(function (el) {
        var it = find(+el.dataset.id); el.classList.remove('correct', 'wrong');
        if (it.at === it.c) el.classList.add('correct'); else { el.classList.add('wrong'); ok = false; }
      });
      if (items.some(function (it) { return it.at === null; })) ok = false;
      if (ok) { area.querySelector('#catBanner').classList.add('show'); markDone(puzzle.id); }
    });
  }

  /* ---------------- Cloze (fill-in-the-blank) ---------------- */
  function renderCloze(puzzle, area) {
    var items = puzzle.items, bank = puzzle.bank || [];
    var opts = shuffle(bank);
    var html = '<p class="play-intro">' + esc(puzzle.blurb || '') + ' Choose the right word for each blank from the word bank.</p>';
    if (bank.length) html += '<div class="cloze-bank"><b>Word bank:</b> ' + opts.map(function (w) { return '<span class="bank-word">' + esc(w) + '</span>'; }).join(' ') + '</div>';
    html += '<div class="toolbar"><button class="btn btn-primary" data-act="check">' + ICONS.check + 'Check</button><button class="btn" data-act="reveal">Reveal</button></div>';
    html += '<div class="banner win" id="zBanner">All correct.</div><ol class="cloze-list" id="clozeList"></ol>';
    area.innerHTML = html;
    var list = area.querySelector('#clozeList');
    list.innerHTML = items.map(function (it, i) {
      var parts = String(it.text).split('{}');
      var sel = '<select class="cloze-sel" data-i="' + i + '" aria-label="blank ' + (i + 1) + '"><option value="">Choose…</option>' +
        opts.map(function (w) { return '<option value="' + esc(w) + '">' + esc(w) + '</option>'; }).join('') + '</select>';
      return '<li class="cloze-item">' + esc(parts[0]) + sel + esc(parts[1] || '') + '</li>';
    }).join('');
    area.querySelector('[data-act="check"]').addEventListener('click', function () {
      var ok = true;
      items.forEach(function (it, i) {
        var s = list.querySelector('.cloze-sel[data-i="' + i + '"]'); s.classList.remove('correct', 'wrong');
        if (s.value && s.value.toUpperCase() === String(it.answer).toUpperCase()) s.classList.add('correct');
        else { s.classList.add('wrong'); ok = false; }
      });
      if (ok) { area.querySelector('#zBanner').classList.add('show'); markDone(puzzle.id); }
    });
    area.querySelector('[data-act="reveal"]').addEventListener('click', function () {
      items.forEach(function (it, i) { var s = list.querySelector('.cloze-sel[data-i="' + i + '"]'); s.value = it.answer; s.classList.remove('wrong'); s.classList.add('correct'); });
      area.querySelector('#zBanner').classList.add('show');
    });
  }

  /* ---------------- Progress ---------------- */
  function isDone(id) { return !!(PROGRESS[id] && PROGRESS[id].done); }
  function showProgress() {
    var all = 0, total = 0;
    $('.toc').forEach(function (t) {
      var n = 0, rows = $('.deck', t);
      rows.forEach(function (li) {
        var done = isDone(li.id), tag = li.querySelector('.ok');
        if (done) n++;
        if (done && !tag) { tag = document.createElement('em'); tag.className = 'ok'; tag.textContent = ', done'; li.querySelector('span').appendChild(tag); }
        if (!done && tag) tag.remove();
      });
      all += n; total += rows.length;
      t.querySelector('summary span').textContent = n ? n + ' of ' + rows.length + ' done' : rows.length;
    });
    var p = byId('progressLabel');
    p.hidden = !all;
    p.textContent = 'You have finished ' + all + ' of ' + total + ' games.';
  }

  /* ---------------- Finding a puzzle ---------------- */
  var TOCS = $('.toc'), search = byId('gameSearch'), kind = byId('gameKind'), level = byId('gameLevel');
  var wasOpen = null;
  function filter() {
    var q = search.value.trim().toLowerCase(), k = kind.value, l = level.value, on = !!(q || k || l), n = 0;
    if (on && !wasOpen) wasOpen = TOCS.map(function (t) { return t.open; });
    TOCS.forEach(function (t, i) {
      var c = 0;
      $('.deck', t).forEach(function (li) {
        var ok = (!q || (li.textContent + ' ' + li.dataset.s).toLowerCase().indexOf(q) > -1) && (!k || li.dataset.kind === k) && (!l || li.dataset.level === l);
        li.hidden = !ok; if (ok) c++;
      });
      n += c; t.hidden = on && !c;
      if (on) t.open = c > 0; else if (wasOpen) t.open = wasOpen[i];
    });
    if (!on) wasOpen = null;
    byId('found').textContent = on ? (n ? n + ' found' : 'Nothing found. Try a shorter word or another kind.') : '';
  }
  search.addEventListener('input', filter);
  kind.addEventListener('change', filter);
  level.addEventListener('change', filter);

  /* ---------------- Playing ---------------- */
  var data = null;
  function load() {
    if (!data) {
      data = fetch('/data/puzzles.json', { cache: 'no-cache' }).then(function (r) {
        if (!r.ok) throw new Error('HTTP ' + r.status);
        return r.json();
      });
      data.catch(function () { data = null; });
    }
    return data;
  }
  var box = byId('overlay'), area = byId('playArea'), from = null, playing = null;
  var RENDER = { crossword: renderCrossword, wordsearch: renderWordSearch, quiz: renderQuiz, matching: renderMatching, sequence: renderSequence, categorize: renderCategorize, cloze: renderCloze };

  // push: true when the reader chose the puzzle on this page, so that the
  // browser's Back button returns to the list. A link that arrives with the
  // puzzle already in the address adds nothing to the history.
  function openPuzzle(id, push) {
    var row = ROWS[id];
    if (!row) return;
    var link = row.querySelector('a');
    if (row.dataset.kind === 'simulation') { location.href = link.href; return; }
    playing = id; from = link;
    byId('overlayTitle').textContent = link.querySelector('b').textContent;
    byId('overlaySub').textContent = '';
    area.innerHTML = '<p class="play-intro">Opening the puzzle.</p>';
    if (!box.open) box.showModal();
    box.scrollTop = 0;
    document.documentElement.style.overflow = 'hidden';
    if (push) history.pushState({ imPuzzle: id }, '', '#' + id);
    byId('backBtn').focus();
    load().then(function (d) {
      if (playing !== id) return;
      var p = d.puzzles.filter(function (x) { return x.id === id; })[0];
      byId('overlaySub').textContent = p.course + ' · ' + TYPE_LABEL[p.type] + ' · ' + (p.difficulty || '');
      area.innerHTML = '';
      RENDER[p.type](p, area);
    }).catch(function (err) {
      if (window.console) console.error('Puzzle did not open:', err);
      if (playing === id) area.innerHTML = '<p class="play-intro">This puzzle did not open. Check your connection, go back to the library and choose it again.</p>';
    });
  }
  function shut() {
    playing = null; area.innerHTML = '';
    document.documentElement.style.overflow = '';
    if (box.open) box.close();
    if (from) {
      var t = from.closest('.toc');
      if (t && !t.hidden) t.open = true;
      from.focus();
    }
  }
  function closePuzzle() {
    var pushed = history.state && history.state.imPuzzle;
    shut();
    if (pushed) history.back(); else history.replaceState(null, '', location.pathname + location.search);
  }
  byId('backBtn').addEventListener('click', closePuzzle);
  box.addEventListener('cancel', function (e) { e.preventDefault(); closePuzzle(); });
  window.addEventListener('popstate', function () { if (playing) shut(); });
  window.addEventListener('hashchange', function () {
    var id = location.hash.slice(1);
    if (ROWS[id] && playing !== id) openPuzzle(id, false);
  });
  document.addEventListener('click', function (e) {
    var a = e.target.closest('.deck a');
    if (!a || e.metaKey || e.ctrlKey || e.shiftKey || e.button) return;
    var li = a.closest('.deck');
    if (li.dataset.kind === 'simulation') return;
    e.preventDefault(); openPuzzle(li.id, true);
  });
  // The questions start to load when a finger or pointer first nears the list.
  document.addEventListener('pointerover', function near(e) {
    if (!e.target.closest || !e.target.closest('.toc')) return;
    document.removeEventListener('pointerover', near); load().catch(function () {});
  });

  /* ---------------- Today's puzzle ---------------- */
  // One of the ordering puzzles, a different one each day by the date in India.
  (function () {
    var list = JSON.parse(byId('todaySet').textContent), root = byId('today'), ol = root.querySelector('.ord'), say = root.querySelector('.ans');
    var day = Math.floor((Date.now() + 19800000) / 86400000), p = list[day % list.length];
    byId('todayTitle').textContent = p.title;
    root.querySelector('.q').textContent = p.q;
    ol.innerHTML = p.mix.map(function (i) {
      var t = esc(p.right[i]);
      return '<li><span>' + t + '</span><button type="button" data-up aria-label="Move up: ' + t + '">↑</button><button type="button" data-dn aria-label="Move down: ' + t + '">↓</button></li>';
    }).join('');
    ol.addEventListener('click', function (e) {
      var b = e.target.closest('button'); if (!b) return;
      var li = b.parentNode, up = b.hasAttribute('data-up'), o = up ? li.previousElementSibling : li.nextElementSibling;
      if (o) { ol.insertBefore(up ? li : o, up ? o : li); b.focus(); say.textContent = ''; }
    });
    byId('todayCheck').addEventListener('click', function () {
      var n = $('span', ol).filter(function (s, i) { return s.textContent === p.right[i]; }).length;
      say.textContent = n === p.right.length ? 'All ' + p.count + ' are in order.' : n + ' of ' + p.right.length + ' are in the right place.';
      if (n === p.right.length) markDone(p.id);
    });
  })();

  /* ---------------- Start ---------------- */
  showProgress();
  window.addEventListener('pageshow', function (e) { if (e.persisted) { PROGRESS = loadProgress(); showProgress(); } });
  // ?track=<subject>, ?type=<kind> open the library on one part of it.
  var qs = new URLSearchParams(location.search), qTrack = byId('track-' + qs.get('track')), qType = qs.get('type');
  if (qTrack) { TOCS.forEach(function (t) { t.open = t === qTrack; }); qTrack.scrollIntoView(); }
  if (qType && [].some.call(kind.options, function (o) { return o.value === qType; })) { kind.value = qType; filter(); }
  if (location.hash) openPuzzle(location.hash.slice(1), false);
})();
