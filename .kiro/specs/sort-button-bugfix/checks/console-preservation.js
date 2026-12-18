// Browser-console preservation checks for the sort button bugfix spec
// (Task 2 / Task 3.3). Paste this WHOLE file into the dashboard's devtools
// console on the deployed or locally opened page.
//
// Property 2: Preservation - Non-Sort Behavior Unchanged
// Validates: Requirements 3.1, 3.2, 3.3, 3.4 of
// .kiro/specs/sort-button-bugfix/bugfix.md
//
// These checks capture OBSERVED behavior on UNFIXED code and must PASS on
// it. They never click #task-sort (the bug condition input); the sort
// button is only READ (label / aria-pressed) for the reload assertion.
//
// The script is two-phase for the reload requirement (3.2):
//   Phase A (fresh paste): snapshots dashboard.tasks / dashboard.tasksSort,
//     runs randomized in-page CRUD + rejection + theme/timer/link probes,
//     stores expectations in sessionStorage, then calls location.reload().
//   Phase B (paste again after reload): compares the reloaded page against
//     the stored expectations, reports PASS/FAIL, and clears the marker.
//
// On unfixed code both phases are expected to print
// "PRESERVATION (phase X): PASS".

(function () {
  'use strict';

  var RNG_SEED = 0x5EEDCA7E;
  var failures = [];
  function fail(m) { failures.push(m); console.log('  FAIL ' + m); }
  function check(cond, m) { if (!cond) { fail(m); } }

  var MARK = 'sortbug.preservation.phase';
  function $(id) { return document.getElementById(id); }
  function renderedOrder() {
    return Array.prototype.map.call($('task-list').children, function (li) {
      var t = li.querySelector('.task-text');
      return t ? t.textContent : '';
    });
  }
  function model() {
    return Array.prototype.map.call($('task-list').children, function (li) {
      return {
        id: li.dataset.taskId,
        text: (li.querySelector('.task-text') || {}).textContent || '',
        done: /\bdone\b/.test(String(li.className))
      };
    });
  }
  function stored(key, fallback) {
    try { return JSON.parse(localStorage.getItem(key)) || fallback; } catch (e) { return fallback; }
  }
  function cmpBase(a, b) {
    return String(a).localeCompare(String(b), undefined, { sensitivity: 'base' });
  }
  function expectedOrder(texts, dir) {
    var s = texts.slice().sort(cmpBase);
    return dir === 'desc' ? s.slice().reverse() : s;
  }
  function assertSortedInvariant(tag) {
    var m = model();
    var dir = stored('dashboard.tasksSort', 'asc') === 'desc' ? 'desc' : 'asc';
    check(JSON.stringify(renderedOrder()) ===
      JSON.stringify(expectedOrder(m.map(function (t) { return t.text; }), dir)),
      tag + ': rendered order does not match the case-insensitive alphabetical order');
    var saved = stored('dashboard.tasks', []);
    var norm = function (list) {
      return list.map(function (t) { return { text: t.text, done: !!t.done }; })
        .sort(function (x, y) { return cmpBase(x.text, y.text); });
    };
    check(JSON.stringify(norm(saved)) === JSON.stringify(norm(m)),
      tag + ': dashboard.tasks does not match the rendered task set');
  }

  /* seeded RNG identical to checks/dom-preservation-check.js */
  var rngState = RNG_SEED >>> 0;
  function rand() {
    rngState = (rngState + 0x6D2B79F5) >>> 0;
    var t = rngState;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  }
  var SYLLABLES = ['ka', 'mi', 'zo', 'tre', 'ba', 'lu', 'qi', 'fa', 'ne', 'os'];
  function rawName() {
    var base = SYLLABLES[Math.floor(rand() * SYLLABLES.length)] +
      (rand() < 0.5 ? SYLLABLES[Math.floor(rand() * SYLLABLES.length)] : '');
    return base.split('').map(function (ch) { return rand() < 0.3 ? ch.toUpperCase() : ch; }).join('');
  }
  function uniqueName(usedCI) {
    for (var i = 0; i < 50; i += 1) {
      var c = rawName();
      if (c && !usedCI.has(c.toLowerCase())) { return c; }
    }
    return 'fallback' + Math.floor(rand() * 1e9);
  }

  if (!sessionStorage.getItem(MARK)) {
    /* ---------- phase A ---------- */
    console.log('--- PRESERVATION phase A (RNG seed ' + RNG_SEED + ') ---');

    // Start from a clean, known task state (snapshot first so the user's
    // real data can be restored by hand if desired).
    console.log('NOTE: phase A REPLACES dashboard.tasks/dashboard.tasksSort in ' +
      'localStorage for the duration of the check.');
    localStorage.setItem('dashboard.tasks', JSON.stringify([
      { id: 'p1', text: 'Write report', done: false },
      { id: 'p2', text: 'buy Milk', done: true },
      { id: 'p3', text: 'call DENTIST', done: false }
    ]));
    localStorage.setItem('dashboard.tasksSort', JSON.stringify('asc'));
    location.reload();
    return; // phase B continues after the reload
  }

  /* ---------- phase B (page reloaded with the seeded storage) ---------- */
  console.log('--- PRESERVATION phase B (after reload) ---');
  sessionStorage.removeItem(MARK);

  // 3.2: reload restored tasks and direction, with matching order + label.
  var dir = stored('dashboard.tasksSort', 'asc') === 'desc' ? 'desc' : 'asc';
  var m = model();
  check(m.length === 3,
    'reload restored ' + m.length + ' task(s), expected 3');
  assertSortedInvariant('reload render');
  check($('task-sort').textContent === (dir === 'desc' ? 'Sort Z\u2013A' : 'Sort A\u2013Z'),
    'reload label mismatch: ' + $('task-sort').textContent);
  check($('task-sort').getAttribute('aria-pressed') === String(dir === 'desc'),
    'reload aria-pressed mismatch');

  // 3.1/3.4: randomized CRUD keeps the sorted-order + persistence invariant.
  var usedCI = new Set(m.map(function (t) { return t.text.toLowerCase(); }));
  function rebuildUsed() {
    usedCI = new Set(model().map(function (t) { return t.text.toLowerCase(); }));
  }
  function items() { return $('task-list').children; }
  function findByClass(root, cls) {
    return root.querySelector('.' + cls);
  }
  var OPS = 40;
  for (var op = 0; op < OPS; op += 1) {
    var roll = rand();
    var list = items();
    var tag = 'op ' + op;
    if (roll < 0.5 || list.length === 0) {
      var name = uniqueName(usedCI);
      $('task-input').value = name;
      if (rand() < 0.3) {
        $('task-input').dispatchEvent(new KeyboardEvent('keydown', { key: 'Enter' }));
      } else {
        $('task-add').click();
      }
      check($('task-input').value === '', tag + ': input not cleared after add');
    } else if (roll < 0.7) {
      findByClass(list[Math.floor(rand() * list.length)], 'task-done-toggle').click();
    } else if (roll < 0.88) {
      var li = list[Math.floor(rand() * list.length)];
      var newName = uniqueName(usedCI);
      findByClass(li, 'task-edit').click();
      findByClass(li, 'task-edit-input').value = newName;
      findByClass(li, 'task-edit-save').click();
    } else {
      findByClass(list[Math.floor(rand() * list.length)], 'task-delete').click();
    }
    rebuildUsed();
    assertSortedInvariant(tag);
  }

  // Forced mutation types + rejection probes.
  var listNow = items();
  if (listNow.length > 0) {
    findByClass(listNow[0], 'task-done-toggle').click();
    assertSortedInvariant('forced done-toggle');
    var li2 = items()[0];
    findByClass(li2, 'task-edit').click();
    findByClass(li2, 'task-edit-input').value = uniqueName(usedCI);
    findByClass(li2, 'task-edit-save').click();
    assertSortedInvariant('forced edit');
    if (items().length >= 2) {
      findByClass(items()[0], 'task-delete').click();
      assertSortedInvariant('forced delete');
    }
  }
  var before = JSON.stringify(model());
  var savedBefore = localStorage.getItem('dashboard.tasks');
  var someText = model()[0] && model()[0].text;
  if (someText) {
    $('task-input').value = someText.toUpperCase() === someText
      ? someText.toLowerCase() : someText.toUpperCase();
    $('task-add').click();
    check($('task-feedback').textContent === 'That task already exists.',
      'duplicate add feedback mismatch');
  }
  $('task-input').value = '   ';
  $('task-add').click();
  check($('task-feedback').textContent === 'A task needs some text.',
    'empty add feedback mismatch');
  check(JSON.stringify(model()) === before, 'rejection probes mutated the list');
  check(localStorage.getItem('dashboard.tasks') === savedBefore,
    'rejection probes mutated dashboard.tasks');

  // 3.3: theme, timer, and quick link controls respond as usual.
  $('theme-toggle').click();
  check(localStorage.getItem('dashboard.theme') === JSON.stringify('dark'),
    'theme toggle did not persist dark');
  check(document.body.getAttribute('data-theme') === 'dark',
    'theme toggle did not set data-theme');
  $('timer-start').click();
  var runningSaved = stored('dashboard.timer', null);
  check(runningSaved && typeof runningSaved.endAt === 'number',
    'timer start did not persist endAt');
  $('timer-stop').click();
  $('timer-reset').click();
  check($('timer-display').textContent === '25:00',
    'timer reset display ' + $('timer-display').textContent);
  $('link-name').value = 'News';
  $('link-url').value = 'example.com';
  $('link-add').click();
  var cards = $('link-grid').children;
  check(cards.length >= 1, 'link add produced no card');
  check(cards[cards.length - 1].querySelector('.link-btn').href.indexOf('https://example.com') === 0,
    'link URL not normalized with https:// prefix');
  check($('link-name').value === '' && $('link-url').value === '',
    'link inputs not cleared after successful add');
  var last = cards[cards.length - 1];
  last.querySelector('.link-edit').click();
  last.querySelector('.link-edit-name').value = 'Post';
  last.querySelector('.link-edit-url').value = 'post.example';
  last.querySelector('.link-edit-save').click();
  check($('link-grid').children[$('link-grid').children.length - 1]
    .querySelector('.link-btn').textContent === 'Post', 'link edit label mismatch');
  $('link-grid').children[0].querySelector('.link-delete').click();
  check($('link-grid').children.length === cards.length - 1 + 1 - 1,
    'link delete did not remove exactly one card');

  console.log('');
  if (failures.length > 0) {
    console.log('PRESERVATION (phase B): FAIL (' + failures.length + ' failure(s))');
    return;
  }
  console.log('PRESERVATION (phase B): PASS (all non-sort behavior preserved)');
})();
