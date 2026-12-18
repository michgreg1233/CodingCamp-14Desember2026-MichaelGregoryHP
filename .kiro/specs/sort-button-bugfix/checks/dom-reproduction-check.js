// Node-driven reproduction of the browser-console checks for the sort button
// bugfix spec (Task 1 / Task 3.2). Run: node dom-reproduction-check.js
//
// Property 1: Bug Condition - Sort Button Reverses Task Order
// Validates: Requirements 1.1, 1.2, 1.3, 1.4 (exploration) and 2.1-2.4 (after fix).
//
// No test libraries: this file builds a minimal DOM/localStorage shim, loads
// the REAL js/app.js source into the same global context, fires the same
// DOMContentLoaded entry point the browser fires, then runs the same assertions
// as checks/console-reproduction.js and checks/console-involution-probe.js:
//
//   1) reproduction: click #task-sort -> order reverses, label flips,
//      aria-pressed updates, dashboard.tasksSort persists "desc";
//   2) involution: toggleTaskSortDir() twice returns to the original state,
//      and an empty-list toggle still flips label and storage.
//
// On UNFIXED code check (1) fails and prints the counterexample, which
// confirms the bug. Check (2) passes because the toggle machinery itself is
// intact; only the wiring is missing. Exit code 1 == bug still present.

'use strict';
const fs = require('fs');
const path = require('path');
const vm = require('vm');

const repo = path.resolve(__dirname, '..', '..', '..', '..');
const appSource = fs.readFileSync(path.join(repo, 'js', 'app.js'), 'utf8');

/* ---------- minimal DOM shim ---------- */

function makeElement(id, initialText) {
  const el = {
    tagName: 'DIV',
    id: id || '',
    className: '',
    type: 'button',
    hidden: false,
    disabled: false,
    value: '',
    children: [],
    listeners: {},
    attributes: {},
    dataset: {},
    _text: initialText == null ? '' : initialText
  };
  Object.defineProperty(el, 'textContent', {
    get() { return el._text; },
    set(v) { el._text = String(v); el.children = []; }
  });
  el.appendChild = function (child) { el.children.push(child); return child; };
  el.insertBefore = function (node, ref) {
    const i = el.children.indexOf(ref);
    if (i === -1) { el.children.push(node); } else { el.children.splice(i, 0, node); }
    return node;
  };
  el.setAttribute = function (k, v) { el.attributes[k] = String(v); };
  el.getAttribute = function (k) {
    return Object.prototype.hasOwnProperty.call(el.attributes, k) ? el.attributes[k] : null;
  };
  el.removeAttribute = function (k) { delete el.attributes[k]; };
  el.addEventListener = function (type, fn) {
    (el.listeners[type] = el.listeners[type] || []).push(fn);
  };
  el.click = function () {
    (el.listeners.click || []).slice().forEach(function (fn) { fn({ type: 'click' }); });
  };
  el.querySelector = function (selector) {
    // Supports the plain '.class' selectors used by the task edit flow.
    if (selector && selector[0] === '.') {
      const cls = selector.slice(1);
      return el.children.find(function (c) {
        return String(c.className).split(/\s+/).indexOf(cls) !== -1;
      }) || null;
    }
    return null;
  };
  el.focus = function () {};
  el.select = function () {};
  return el;
}

const registry = {};
function el(id, initialText) {
  if (!registry[id]) { registry[id] = makeElement(id, initialText); }
  return registry[id];
}

// Every id that index.html provides and js/app.js looks up.
[
  'clock-time', 'clock-date', 'greeting-text', 'timer-display', 'timer-notice',
  'theme-toggle', 'timer-start', 'timer-stop', 'timer-reset',
  'task-input', 'task-add', 'task-sort', 'task-feedback', 'task-list',
  'link-name', 'link-url', 'link-add', 'link-grid'
].forEach(function (id) { el(id); });
el('task-sort', 'Sort A\u2013Z'); // initial label from index.html
el('timer-notice').hidden = true;

const documentShim = {
  body: makeElement('body'),
  getElementById: function (id) { return registry[id] || null; },
  createElement: function () { return makeElement(''); },
  addEventListener: function (type, fn) {
    if (type === 'DOMContentLoaded') { documentShim._domReady = fn; }
  }
};

const storageBacking = new Map();
const localStorageShim = {
  getItem: function (k) { return storageBacking.has(k) ? storageBacking.get(k) : null; },
  setItem: function (k, v) { storageBacking.set(k, String(v)); },
  removeItem: function (k) { storageBacking.delete(k); }
};

const windowShim = {
  localStorage: localStorageShim,
  setInterval: function () { return 0; } // clock/timer ticking is out of scope here
};

/* ---------- shared context: load the real app, then drive it ---------- */

const context = vm.createContext({
  document: documentShim,
  window: windowShim,
  localStorage: localStorageShim,
  Date: Date,
  Intl: Intl,
  JSON: JSON,
  Math: Math,
  String: String,
  Number: Number,
  Array: Array,
  Object: Object,
  Boolean: Boolean,
  console: console
});
vm.runInContext(appSource, context, { filename: 'js/app.js' });

// Seed storage exactly as checks/console-reproduction.js does, THEN run init().
storageBacking.set('dashboard.tasks', JSON.stringify([
  { id: 't1', text: 'Write report', done: false },
  { id: 't2', text: 'Buy milk', done: false },
  { id: 't3', text: 'Call dentist', done: false }
]));
storageBacking.delete('dashboard.tasksSort');
vm.runInContext('init();', context, { filename: 'init-invocation.js' });

/* ---------- assertions ---------- */

function renderedOrder() {
  return vm.runInContext(
    "Array.prototype.map.call(" +
    "(function(){var l=document.getElementById('task-list');" +
    "return l.children;}())," +
    "function(item){var t=item.querySelector('.task-text');" +
    "return t?t.textContent:'';});",
    context);
}

const failures = [];
const expectedAsc = ['Buy milk', 'Call dentist', 'Write report'];
const expectedDesc = ['Write report', 'Call dentist', 'Buy milk'];

const button = registry['task-sort'];
const beforeOrder = renderedOrder();
const beforeLabel = button.textContent;
const beforePressed = button.getAttribute('aria-pressed');
const beforeStored = localStorageShim.getItem('dashboard.tasksSort');

// Reproduction: a real user click on #task-sort.
button.click();

const afterOrder = renderedOrder();
const afterLabel = button.textContent;
const afterPressed = button.getAttribute('aria-pressed');
const afterStored = localStorageShim.getItem('dashboard.tasksSort');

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
if (afterStored !== JSON.stringify('desc')) {
  failures.push('dashboard.tasksSort after click was ' + JSON.stringify(afterStored) +
    ' instead of persisted "desc"');
}

console.log('--- reproduction check (click on #task-sort) ---');
console.log('before: order=' + JSON.stringify(beforeOrder) +
  ' label=' + JSON.stringify(beforeLabel) +
  ' aria-pressed=' + JSON.stringify(beforePressed) +
  ' stored=' + JSON.stringify(beforeStored));
console.log('after : order=' + JSON.stringify(afterOrder) +
  ' label=' + JSON.stringify(afterLabel) +
  ' aria-pressed=' + JSON.stringify(afterPressed) +
  ' stored=' + JSON.stringify(afterStored));

// Stored-direction normalization: an absent key means the default 'asc',
// so involution compares effective directions, not raw storage presence
// (persisting on every toggle is intended behavior, Requirement 2.3).
function effectiveDir(storedRaw) {
  if (storedRaw === null || storedRaw === undefined) { return 'asc'; }
  try { return JSON.parse(storedRaw) === 'desc' ? 'desc' : 'asc'; } catch (e) { return 'asc'; }
}

// Direction-relative involution helpers: the probe must pass regardless of
// the direction it starts from (e.g. 'desc' left behind by a preceding
// reproduction click on FIXED code, or 'asc' on freshly seeded storage).
function flippedLabel(label) {
  return label === 'Sort A\u2013Z' ? 'Sort Z\u2013A' : 'Sort A\u2013Z';
}
function flippedDir(dir) {
  return dir === 'desc' ? 'asc' : 'desc';
}

// Involution probe: the toggle machinery invoked directly (no click path).
console.log('--- involution probe (toggleTaskSortDir twice) ---');
const involFailures = [];
const involBefore = {
  order: JSON.stringify(renderedOrder()),
  label: button.textContent,
  dir: effectiveDir(localStorageShim.getItem('dashboard.tasksSort'))
};
vm.runInContext('toggleTaskSortDir();', context);
const involOnce = {
  order: JSON.stringify(renderedOrder()),
  label: button.textContent,
  dir: effectiveDir(localStorageShim.getItem('dashboard.tasksSort')),
  storedRaw: localStorageShim.getItem('dashboard.tasksSort')
};
vm.runInContext('toggleTaskSortDir();', context);
const involTwice = {
  order: JSON.stringify(renderedOrder()),
  label: button.textContent,
  dir: effectiveDir(localStorageShim.getItem('dashboard.tasksSort'))
};

if (involOnce.label !== flippedLabel(involBefore.label)) {
  involFailures.push('after first direct toggle, label was ' +
    JSON.stringify(involOnce.label) + ' instead of ' +
    JSON.stringify(flippedLabel(involBefore.label)));
}
if (involOnce.order === involBefore.order) {
  involFailures.push('after first direct toggle, multi-item list order did not change');
}
if (involOnce.storedRaw !== JSON.stringify(flippedDir(involBefore.dir))) {
  involFailures.push('after first direct toggle, dashboard.tasksSort was ' +
    JSON.stringify(involOnce.storedRaw) +
    ' instead of persisted ' + JSON.stringify(flippedDir(involBefore.dir)));
}
if (involTwice.order !== involBefore.order || involTwice.label !== involBefore.label ||
    involTwice.dir !== involBefore.dir) {
  involFailures.push('after two direct toggles the state did not return to original: ' +
    JSON.stringify(involTwice) + ' vs ' + JSON.stringify(involBefore));
}

// Empty-list edge case: direction, label, and storage must still toggle.
storageBacking.set('dashboard.tasks', JSON.stringify([]));
vm.runInContext('tasks.length = 0; renderTasks();', context);
const emptyBeforeLabel = button.textContent;
const emptyBeforeStored = localStorageShim.getItem('dashboard.tasksSort');
vm.runInContext('toggleTaskSortDir();', context);
const emptyAfterLabel = button.textContent;
const emptyAfterStored = localStorageShim.getItem('dashboard.tasksSort');
if (emptyAfterLabel === emptyBeforeLabel) {
  involFailures.push('empty-list direct toggle did not flip the label');
}
if (emptyAfterStored === emptyBeforeStored) {
  involFailures.push('empty-list direct toggle did not change dashboard.tasksSort');
}
vm.runInContext('toggleTaskSortDir();', context); // restore direction

console.log('involution: once=' + JSON.stringify(involOnce) +
  ' twice=' + JSON.stringify(involTwice));
console.log('empty-list toggle label ' + JSON.stringify(emptyBeforeLabel) +
  ' -> ' + JSON.stringify(emptyAfterLabel) +
  ', stored ' + JSON.stringify(emptyBeforeStored) +
  ' -> ' + JSON.stringify(emptyAfterStored));

/* ---------- result ---------- */

let exit = 0;
if (failures.length > 0) {
  console.log('REPRODUCTION CHECK: FAIL (bug confirmed)');
  console.log('Counterexample: click on #task-sort leaves list as ' +
    JSON.stringify(afterOrder) + ' and label stays ' + JSON.stringify(afterLabel));
  failures.forEach(function (f) { console.log('  - ' + f); });
  exit = 1;
} else {
  console.log('REPRODUCTION CHECK: PASS');
}
if (involFailures.length > 0) {
  console.log('INVOLUTION PROBE: FAIL (toggle machinery itself is broken)');
  involFailures.forEach(function (f) { console.log('  - ' + f); });
  exit = 1;
} else {
  console.log('INVOLUTION PROBE: PASS (machinery works when invoked directly)');
}
process.exit(exit);
