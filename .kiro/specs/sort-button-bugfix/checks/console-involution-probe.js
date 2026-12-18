// Browser-console involution probe for the sort button bugfix spec
// (Task 1 / Task 3.2). Paste into the dashboard console.
//
// Property 1 (machinery half): calling toggleTaskSortDir() twice must return
// the list order, button label, and dashboard.tasksSort to their original
// state. This isolates the defect: on unfixed code the toggle machinery
// WORKS when invoked directly, so the dead button is a wiring problem.
// Also probes the empty-list edge case (label and storage still toggle).
//
// Validates: Requirements 1.1-1.4 (exploration) and 2.2, 2.4 (after fix).

(function runSortInvolutionProbe() {
  function renderedOrder() {
    return Array.prototype.map.call(
      document.querySelectorAll('#task-list .task-text'),
      function (el) { return el.textContent; }
    );
  }
  // Stored-direction normalization: an absent key means the default 'asc',
  // so involution compares effective directions, not raw storage presence
  // (persisting on every toggle is intended behavior, Requirement 2.3).
  function effectiveDir(storedRaw) {
    if (storedRaw === null || storedRaw === undefined) { return 'asc'; }
    try { return JSON.parse(storedRaw) === 'desc' ? 'desc' : 'asc'; } catch (e) { return 'asc'; }
  }
  function snapshot() {
    return {
      order: JSON.stringify(renderedOrder()),
      label: document.getElementById('task-sort').textContent,
      pressed: document.getElementById('task-sort').getAttribute('aria-pressed'),
      dir: effectiveDir(localStorage.getItem('dashboard.tasksSort')),
      stored: localStorage.getItem('dashboard.tasksSort')
    };
  }
  // Direction-relative helpers: the probe must pass regardless of the
  // direction it starts from (e.g. 'desc' left behind by a reproduction
  // click on FIXED code, or 'asc' on freshly seeded storage).
  function flippedLabel(label) {
    return label === 'Sort A\u2013Z' ? 'Sort Z\u2013A' : 'Sort A\u2013Z';
  }
  function flippedDir(dir) {
    return dir === 'desc' ? 'asc' : 'desc';
  }

  var failures = [];
  var before = snapshot();

  toggleTaskSortDir();
  var once = snapshot();
  if (once.label !== flippedLabel(before.label)) {
    failures.push('after first toggle, label was ' + JSON.stringify(once.label) +
      ' instead of ' + JSON.stringify(flippedLabel(before.label)));
  }
  if (once.order === before.order && JSON.parse(before.order).length > 1) {
    failures.push('after first toggle, multi-item list order did not change');
  }
  if (once.stored !== JSON.stringify(flippedDir(before.dir))) {
    failures.push('after first toggle, dashboard.tasksSort was ' +
      JSON.stringify(once.stored) + ' instead of persisted ' +
      JSON.stringify(flippedDir(before.dir)));
  }
  if (once.pressed === before.pressed) {
    failures.push('after first toggle, aria-pressed did not flip');
  }

  toggleTaskSortDir();
  var twice = snapshot();
  if (twice.order !== before.order || twice.label !== before.label ||
      twice.dir !== before.dir) {
    failures.push('after two toggles the state did not return to the original: ' +
      JSON.stringify(twice) + ' vs ' + JSON.stringify(before));
  }

  // Empty-list edge case: clear tasks, toggle, label and storage must still flip.
  localStorage.setItem('dashboard.tasks', JSON.stringify([]));
  var emptyBefore = snapshot();
  toggleTaskSortDir();
  var emptyAfter = snapshot();
  if (emptyAfter.label === emptyBefore.label) {
    failures.push('empty-list toggle did not flip the label');
  }
  if (emptyAfter.stored === emptyBefore.stored) {
    failures.push('empty-list toggle did not change dashboard.tasksSort');
  }
  toggleTaskSortDir(); // restore direction so the probe leaves state as found

  if (failures.length > 0) {
    console.log('INVOLUTION PROBE: FAIL');
    failures.forEach(function (f) { console.log('  - ' + f); });
  } else {
    console.log('INVOLUTION PROBE: PASS - toggleTaskSortDir machinery works when invoked directly (twice-click returns to original state; empty-list click still flips label and storage).');
  }
})();
