// Browser-console reproduction script for the sort button bugfix spec
// (Task 1 / Task 3.2). Paste the WHOLE file into the console of the
// dashboard page (index.html) and read the RESULT line.
//
// Property 1: Bug Condition - Sort Button Reverses Task Order
// Validates: Requirements 1.1, 1.2, 1.3, 1.4 (exploration) and 2.1-2.4 (after fix).
//
// Seeds Local Storage with three tasks, reloads, records the rendered order
// and #task-sort label, clicks #task-sort, and asserts the order reversed,
// the label flipped, aria-pressed updated, and dashboard.tasksSort persisted.
// On UNFIXED code the assertions fail and the counterexample is printed.
//
// NOTE: the page reloads itself as part of the run; paste once, then read
// the final RESULT line after the reload settles.

(function runSortButtonReproduction() {
  var seeded = sessionStorage.getItem('sort-check-seeded');
  if (!seeded) {
    localStorage.setItem('dashboard.tasks', JSON.stringify([
      { id: 't1', text: 'Write report', done: false },
      { id: 't2', text: 'Buy milk', done: false },
      { id: 't3', text: 'Call dentist', done: false }
    ]));
    localStorage.removeItem('dashboard.tasksSort');
    sessionStorage.setItem('sort-check-seeded', '1');
    location.reload();
    return;
  }
  sessionStorage.removeItem('sort-check-seeded');

  function renderedOrder() {
    return Array.prototype.map.call(
      document.querySelectorAll('#task-list .task-text'),
      function (el) { return el.textContent; }
    );
  }

  var button = document.getElementById('task-sort');
  var beforeOrder = renderedOrder();
  var beforeLabel = button.textContent;
  var beforePressed = button.getAttribute('aria-pressed');

  button.click();

  var afterOrder = renderedOrder();
  var afterLabel = button.textContent;
  var afterPressed = button.getAttribute('aria-pressed');
  var storedSort = localStorage.getItem('dashboard.tasksSort');

  var failures = [];
  var expectedAsc = ['Buy milk', 'Call dentist', 'Write report'];
  var expectedDesc = ['Write report', 'Call dentist', 'Buy milk'];

  if (JSON.stringify(beforeOrder) !== JSON.stringify(expectedAsc)) {
    failures.push('pre-click order was ' + JSON.stringify(beforeOrder) +
      ' instead of ' + JSON.stringify(expectedAsc));
  }
  if (beforeLabel !== 'Sort A\u2013Z') {
    failures.push('pre-click label was ' + JSON.stringify(beforeLabel) +
      ' instead of "Sort A\u2013Z"');
  }
  if (JSON.stringify(afterOrder) !== JSON.stringify(expectedDesc)) {
    failures.push('post-click order stayed ' + JSON.stringify(afterOrder) +
      ' instead of reversing to ' + JSON.stringify(expectedDesc));
  }
  if (afterLabel !== 'Sort Z\u2013A') {
    failures.push('post-click label stayed ' + JSON.stringify(afterLabel) +
      ' instead of flipping to "Sort Z\u2013A"');
  }
  if (afterPressed !== 'true') {
    failures.push('post-click aria-pressed was ' + JSON.stringify(afterPressed) +
      ' instead of "true"');
  }
  if (storedSort !== JSON.stringify('desc')) {
    failures.push('dashboard.tasksSort after click was ' + JSON.stringify(storedSort) +
      ' instead of persisted "desc"');
  }

  if (failures.length > 0) {
    console.log('SORT-BUTTON CHECK: FAIL');
    console.log('Counterexample: click on #task-sort leaves list as ' +
      JSON.stringify(afterOrder) + ' and label stays ' + JSON.stringify(afterLabel));
    failures.forEach(function (f) { console.log('  - ' + f); });
  } else {
    console.log('SORT-BUTTON CHECK: PASS - click reversed the order, flipped the label, updated aria-pressed, and persisted dashboard.tasksSort="desc".');
  }
})();
