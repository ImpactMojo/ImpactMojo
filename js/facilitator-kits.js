/* The Facilitator Kits bench: a kit's own text on the left, the step it becomes
   beside it. The steps come from the .md files through build_teaching.py. The
   thirty people are an illustration and the page says so. */
(function () {
  var KITS = JSON.parse(document.getElementById('kitData').textContent);
  var $ = function (id) { return document.getElementById(id); };
  var kit = 0, step = 0, state = [], N = 30;

  function esc(s) { return s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;'); }
  function inline(s) {
    return esc(s).replace(/\[([^\]]+)\]\((https?:[^)\s]+)\)/g, '<a href="$2">$1</a>')
      .replace(/\*\*([^*]+)\*\*/g, '<b>$1</b>').replace(/\*([^*]+)\*/g, '<i>$1</i>');
  }
  function render(md) {
    return md.split(/\n\s*\n/).map(function (b) {
      var l = b.split('\n');
      if (/^\|/.test(l[0])) {
        var rows = l.filter(function (r) { return !/^\|[\s|:-]+$/.test(r); }).map(function (r, i) {
          return '<tr>' + r.replace(/^\||\|\s*$/g, '').split('|').map(function (c) {
            return (i ? '<td>' : '<th>') + inline(c.trim()) + (i ? '</td>' : '</th>');
          }).join('') + '</tr>';
        });
        return '<table>' + rows.join('') + '</table>';
      }
      if (/^- /.test(l[0])) return '<ul>' + l.map(function (x) { return '<li>' + inline(x.replace(/^- /, '')) + '</li>'; }).join('') + '</ul>';
      if (/^\d+\. /.test(l[0])) return '<ol>' + l.map(function (x) { return '<li>' + inline(x.replace(/^\d+\. /, '')) + '</li>'; }).join('') + '</ol>';
      if (/^> /.test(l[0])) return '<blockquote>' + inline(b.replace(/^> ?/gm, '')) + '</blockquote>';
      return '<p>' + inline(l.join(' ')) + '</p>';
    }).join('');
  }
  function quiz(md) {
    return md.split(/^## /m).slice(1).map(function (q) {
      var l = q.trim().split('\n');
      return '<fieldset><legend>' + inline(l[0]) + '</legend>' + l.filter(function (x) { return /^- \[/.test(x); }).map(function (x) {
        return '<button type="button" class="opt" data-ok="' + (/^- \[x\]/.test(x) ? 1 : 0) + '">' + inline(x.replace(/^- \[.\] /, '')) + '</button>';
      }).join('') + '<p class="mark" role="status"></p></fieldset>';
    }).join('');
  }
  function mix(i) { var x = Math.sin((kit + 1) * 97 + (i + 1) * 31.7) * 1e4; return x - Math.floor(x); }

  function people() {
    var ahead = 0, here = 0, stuck = 0, h = '';
    for (var i = 0; i < N; i++) {
      var at = step + (mix(i) > .72 ? 1 : mix(i) > .2 ? 0 : -1), c = at > step ? 'ahead' : at < step ? 'behind' : 'here';
      if (mix(i + 40 + step) > .9 && c !== 'ahead') c = 'stuck';
      if (i === 0) c = state[step] === 'stuck' ? 'stuck' : 'here';
      if (c === 'ahead') ahead++; else if (c === 'stuck') stuck++; else here++;
      h += '<li class="' + c + (i ? '' : ' you') + '"></li>';
    }
    $('people').innerHTML = h;
    $('roomSay').innerHTML = '<b class="s">' + stuck + ' stuck</b> <b class="h">' + here + ' working</b> <b class="a">' + ahead + ' ahead</b>';
  }
  function draw(move) {
    var k = KITS[kit], s = k.s[step], body = s.md.split('\n').slice(1).join('\n').trim();
    $('fname').textContent = k.f;
    $('ftext').innerHTML = k.s.map(function (x, i) {
      return '<span class="blk' + (i === step ? ' on' : '') + '">' + esc(x.md).replace(/^(#.*)$/gm, '<b>$1</b>') + '\n\n</span>';
    }).join('');
    var on = $('ftext').querySelector('.on');
    $('ftext').scrollTop = on.offsetTop - 12;
    $('where').textContent = 'Step ' + (step + 1) + ' of ' + k.s.length;
    $('dots').innerHTML = k.s.map(function (x, i) { return '<li class="' + (i < step ? 'past' : i === step ? 'now' : '') + (x.q ? ' q' : '') + '"></li>'; }).join('');
    $('scr').innerHTML = '<h3>' + inline(s.t) + '</h3>' + (s.q ? quiz(s.md) : render(body));
    $('scr').scrollTop = 0;
    $('doneBtn').textContent = step === k.s.length - 1 ? 'Start again' : 'Done';
    $('stuckBtn').setAttribute('aria-pressed', state[step] === 'stuck' ? 'true' : 'false');
    $('stuckBtn').textContent = state[step] === 'stuck' ? 'Help is coming' : 'Stuck';
    $('backBtn').disabled = step === 0;
    people();
  }
  $('tabs').addEventListener('click', function (e) {
    var b = e.target.closest('button');
    if (!b) return;
    kit = Number(b.dataset.i); step = 0; state = [];
    [].forEach.call($('tabs').children, function (x) { x.setAttribute('aria-pressed', x === b ? 'true' : 'false'); });
    draw();
  });
  $('doneBtn').addEventListener('click', function () { state[step] = 'done'; step = (step + 1) % KITS[kit].s.length; if (!step) state = []; draw(); });
  $('backBtn').addEventListener('click', function () { if (step) { step--; draw(); } });
  $('stuckBtn').addEventListener('click', function () { state[step] = state[step] === 'stuck' ? '' : 'stuck'; draw(); });
  $('scr').addEventListener('click', function (e) {
    var b = e.target.closest('.opt');
    if (!b) return;
    var f = b.parentNode, ok = b.dataset.ok === '1';
    [].forEach.call(f.querySelectorAll('.opt'), function (x) { x.classList.remove('yes', 'no'); });
    b.classList.add(ok ? 'yes' : 'no');
    f.querySelector('.mark').textContent = ok ? 'Correct.' : 'Not that one. Try again.';
  });
  ['tabs', 'doneBtn', 'stuckBtn', 'backBtn', 'room'].forEach(function (i) { $(i).hidden = false; });
  $('scr').tabIndex = 0;
  $('scr').setAttribute('role', 'region');
  $('scr').setAttribute('aria-label', 'The step on a phone');
  draw();
})();
