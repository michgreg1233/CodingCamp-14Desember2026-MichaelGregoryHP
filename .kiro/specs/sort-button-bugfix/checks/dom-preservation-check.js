// Node-driven preservation checks for the sort button bugfix spec
// (Task 2 / Task 3.3). Run: node dom-preservation-check.js
//
// Property 2: Preservation - Non-Sort Behavior Unchanged
// Validates: Requirements 3.1, 3.2, 3.3, 3.4 of
// .kiro/specs/sort-button-bugfix/bugfix.md
//
// No test libraries: like checks/dom-reproduction-check.js from Task 1, this
// file builds a minimal DOM/localStorage shim, loads the REAL js/app.js
// source into that context, and drives the same DOMContentLoaded -> init()
// entry point the browser runs. Loop-driven, seeded randomness makes every
// scenario reproducible from the printed RNG seed.
//
// These checks capture OBSERVED behavior on UNFIXED code and must PASS on
// it. They never click #task-sort (the bug condition input); the sort
// button is only READ (label / aria-pressed) to verify restore-on-reload.
//
// Coverage:
//   (a) Requirement 3.1 + 3.4: for many randomized generated task name sets
//       (mixed case, varying counts), randomized CRUD sequences via real DOM
//       handlers keep the rendered list equal to the case-insensitive
//       alphabetical order under the current direction, done/not-done tasks
//       interleaved in that order, with dashboard.tasks persisted after
//       every mutation; empty and duplicate (case-insensitive) names are
//       rejected with the existing feedback messages.
//   (b) Requirement 3.2: reloading (fresh boot reading the same storage)
//       restores saved tasks, the saved direction (dashboard.tasksSort),
//       the matching rendered order, and the matching sort button label and
//       aria-pressed, for both 'asc' and 'desc' and for an absent key.
//   (c) Requirement 3.3: generated sequences of non-sort interactions
//       (theme toggle, timer start/stop/reset, quick link add via click and
//       via Enter, edit, delete, empty-input rejection, restore filtering)
//       produce the recorded baseline observable state and persistence.
//
// Exit code 0 == all preservation checks pass (expected on UNFIXED code).

'use strict';
const fs = require('fs');
const path = require('path');
const vm = require('vm');

const repo = path.resolve(__dirname, '..', '..', '..', '..');
const appSource = fs.readFileSync(path.join(repo, 'js', 'app.js'), 'utf8');

/* ---------- seeded RNG (reproducible scenarios) ---------- */

const RNG_SEED = 0x5EEDCA7E;
let rngState = RNG_SEED >>> 0;
function rand() {
  rngState = (rngState + 0x6D2B79F5) >>> 0;
  let t = rngState;
  t = Math.imul(t ^ (t >>> 15), t | 1);
  t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
  return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
}
function randInt(n) { return Math.floor(rand() * n) % n; }
function pick(arr) { return arr[randInt(arr.length)]; }

/* ---------- minimal DOM shim (same contract as Task 1's runner) ---------- */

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
    if (selector && selector[0] === '.') { return findByClass(el, selector.slice(1)); }
    return null;
  };
  el.focus = function () {};
  el.select = function () {};
  return el;
}

function findByClass(node, cls) {
  for (const child of (node.children || [])) {
    if (String(child.className).split(/\s+/).indexOf(cls) !== -1) { return child; }
    const deep = findByClass(child, cls);
    if (deep) { return deep; }
  }
  return null;
}

function boot() {
  const reg = {};
  [
    'clock-time', 'clock-date', 'greeting-text', 'timer-display', 'timer-notice',
    'theme-toggle', 'timer-start', 'timer-stop', 'timer-reset',
    'task-input', 'task-add', 'task-sort', 'task-feedback', 'task-list',
    'link-name', 'link-url', 'link-add', 'link-grid'
  ].forEach(function (id) { reg[id] = makeElement(id); });
  reg['task-sort']._text = 'Sort A\u2013Z'; // initial label from index.html
  reg['task-sort'].attributes['aria-pressed'] = 'false';
  reg['timer-notice'].hidden = true;
  reg['timer-display']._text = '25:00';

  const documentShim = {
    body: makeElement('body'),
    getElementById: function (id) { return reg[id] || null; },
    createElement: function () { return makeElement(''); },
    addEventListener: function () { /* DOMContentLoaded captured below */ }
  };

  const localStorageShim = {
    getItem: function (k) { return storageBacking.has(k) ? storageBacking.get(k) : null; },
    setItem: function (k, v) { storageBacking.set(k, String(v)); },
    removeItem: function (k) { storageBacking.delete(k); }
  };
  const windowShim = {
    localStorage: localStorageShim,
    setInterval: function () { return 0; } // clock/timer ticking is out of scope
  };

  const context = vm.createContext({
    document: documentShim,
    window: windowShim,
    localStorage: localStorageShim,
    Date: Date, Intl: Intl, JSON: JSON, Math: Math, String: String,
    Number: Number, Array: Array, Object: Object, Boolean: Boolean,
    console: console
  });
  vm.runInContext(appSource, context, { filename: 'js/app.js' });
  vm.runInContext('init();', context, { filename: 'init-invocation.js' });

  return { reg: reg, document: documentShim, storage: localStorageShim };
}

// Storage backing shared across boots within one scenario so a second boot()
// behaves exactly like a page reload reading persisted state.
const storageBacking = new Map();

/* ---------- assertion helpers ---------- */

const failures = [];
function fail(msg) { failures.push(msg); console.log('  FAIL ' + msg); }
function check(cond, msg) { if (!cond) { fail(msg); } return cond; }

function cmpBase(a, b) {
  return String(a).localeCompare(String(b), undefined, { sensitivity: 'base' });
}
function expectedOrder(texts, dir) {
  const sorted = texts.slice().sort(cmpBase);
  return dir === 'desc' ? sorted.slice().reverse() : sorted;
}

function readRendered(reg) {
  return reg['task-list'].children.map(function (li) {
    const label = findByClass(li, 'task-text');
    return label ? label.textContent : '';
  });
}

function readModel(reg) {
  return reg['task-list'].children.map(function (li) {
    const label = findByClass(li, 'task-text');
    return {
      id: li.dataset.taskId,
      text: label ? label.textContent : '',
      done: /\bdone\b/.test(String(li.className))
    };
  });
}

function readStoredTasks() {
  const raw = storageBacking.get('dashboard.tasks');
  try { return JSON.parse(raw || '[]'); } catch (e) { return null; }
}

// Requirement 3.1/3.4 invariant: rendered order equals the case-insensitive
// alphabetical order of the live task texts under the current direction, and
// (once a mutation has persisted) dashboard.tasks holds the same task set
// (text + done flags) as rendered. The very first render after boot is
// checked for ORDER only: the restore path renders from the saved array
// without rewriting it, so raw saved duplicates remain in storage until
// the first CRUD mutation persists the normalized array (observed behavior).
function assertTaskInvariant(b, dir, tag, checkStorage) {
  const model = readModel(b.reg);
  const rendered = readRendered(b.reg);
  const expected = expectedOrder(model.map(function (m) { return m.text; }), dir);
  if (JSON.stringify(rendered) !== JSON.stringify(expected)) {
    fail(tag + ': rendered order ' + JSON.stringify(rendered) +
      ' != expected ' + JSON.stringify(expected));
    return false;
  }
  // Done and not-done tasks are listed together in name order: the expected
  // order was computed from texts only, so any done-flag reordering would
  // already have failed above. Record that both states coexist when present.
  const stored = readStoredTasks();
  if (!Array.isArray(stored)) {
    fail(tag + ': dashboard.tasks is not a JSON array');
    return false;
  }
  if (!checkStorage) { return true; }
  const norm = function (list) {
    return list.map(function (t) { return { text: t.text, done: !!t.done }; })
      .sort(function (x, y) { return cmpBase(x.text, y.text); });
  };
  if (JSON.stringify(norm(stored)) !== JSON.stringify(norm(model))) {
    fail(tag + ': dashboard.tasks ' + JSON.stringify(norm(stored)) +
      ' != rendered task set ' + JSON.stringify(norm(model)));
    return false;
  }
  return true;
}

function effectiveDir() {
  const raw = storageBacking.get('dashboard.tasksSort');
  if (raw === undefined) { return 'asc'; }
  try { return JSON.parse(raw) === 'desc' ? 'desc' : 'asc'; } catch (e) { return 'asc'; }
}

function fireKey(el, key) {
  (el.listeners.keydown || []).slice().forEach(function (fn) { fn({ key: key }); });
}

/* ---------- name generation ---------- */

const SYLLABLES = ['ka', 'mi', 'zo', 'tre', 'ba', 'lu', 'qi', 'fa', 'ne', 'os', 'vex', 'ryn'];
function rawName() {
  let base = pick(SYLLABLES) + (rand() < 0.5 ? pick(SYLLABLES) : '');
  return base.split('').map(function (ch) {
    return rand() < 0.3 ? ch.toUpperCase() : ch;
  }).join('');
}
function uniqueName(usedCI) {
  for (let i = 0; i < 50; i += 1) {
    const candidate = rawName();
    if (candidate && !usedCI.has(candidate.toLowerCase())) { return candidate; }
  }
  return 'fallback' + Math.floor(rand() * 1e9);
}
function caseVariant(text) {
  const up = text.toUpperCase();
  if (up !== text) { return up; }
  const low = text.toLowerCase();
  if (low !== text) { return low; }
  return text + 'x';
}

/* ---------- CRUD interaction drivers (real DOM handlers only) ---------- */

function doAdd(b, name, viaEnter) {
  b.reg['task-input'].value = name;
  if (viaEnter) { fireKey(b.reg['task-input'], 'Enter'); }
  else { b.reg['task-add'].click(); }
}
function doToggleDone(b, li) {
  const btn = findByClass(li, 'task-done-toggle');
  if (btn) { btn.click(); }
}
function doEdit(b, li, newName) {
  const editBtn = findByClass(li, 'task-edit');
  editBtn.click();
  const input = findByClass(li, 'task-edit-input');
  input.value = newName;
  findByClass(li, 'task-edit-save').click();
}
function doDelete(b, li) {
  findByClass(li, 'task-delete').click();
}

/* ---------- (a)+(b) randomized task CRUD + reload scenarios ---------- */

function runCrudScenario(index) {
  const dirChoice = ['asc', 'desc', 'absent'][index % 3];
  const dir = dirChoice === 'absent' ? 'asc' : dirChoice;
  const seedCount = [0, 1, 3][index % 3];
  const tag = 'scenario ' + index + ' (dir=' + dirChoice + ', seeds=' + seedCount + ')';

  storageBacking.clear();
  if (dirChoice !== 'absent') {
    storageBacking.set('dashboard.tasksSort', JSON.stringify(dir));
  }
  const usedCI = new Set();
  if (seedCount > 0) {
    const pool = [
      { id: 's1', text: 'Write report', done: false },
      { id: 's2', text: 'buy Milk', done: true },
      { id: 's3', text: 'call DENTIST', done: false }
    ].slice(0, seedCount);
    if (seedCount >= 2) {
      pool.push({ id: 's4', text: pool[0].text.toUpperCase(), done: false }); // restore dedupes this
    }
    storageBacking.set('dashboard.tasks', JSON.stringify(pool));
    pool.slice(0, seedCount).forEach(function (t) { usedCI.add(t.text.toLowerCase()); });
  }

  let b = boot();
  check(readModel(b.reg).length === seedCount,
    tag + ': restore loaded ' + readModel(b.reg).length + ' task(s), expected ' + seedCount);
  assertTaskInvariant(b, dir, tag + ' initial render', false);

  // Randomized CRUD sequence: add (button and Enter paths), done toggles,
  // edits, deletes, each followed by the full sort/persist invariant.
  const OPS = 40;
  for (let op = 0; op < OPS; op += 1) {
    const roll = rand();
    const items = b.reg['task-list'].children;
    const opTag = tag + ' op ' + op;
    if (roll < 0.5 || items.length === 0) {
      const name = uniqueName(usedCI);
      usedCI.add(name.toLowerCase());
      doAdd(b, name, rand() < 0.3);
      check(b.reg['task-input'].value === '', opTag + ': task input not cleared after add');
    } else if (roll < 0.7) {
      doToggleDone(b, items[randInt(items.length)]);
    } else if (roll < 0.88) {
      const li = items[randInt(items.length)];
      const model = readModel(b.reg);
      const target = model.filter(function (m) { return m.id === li.dataset.taskId; })[0];
      const newName = uniqueName(usedCI);
      usedCI.add(newName.toLowerCase());
      usedCI.delete(String(target && target.text).toLowerCase());
      doEdit(b, li, newName);
    } else {
      doDelete(b, items[randInt(items.length)]);
      // NOTE: model texts cannot be recovered from the removed li; rebuild
      // the used-case set from the surviving DOM below.
    }
    // Rebuild the case-insensitive used-name set from live DOM (deletes and
    // edits change it), then assert the 3.1/3.4 invariant after each mutation.
    const modelNow = readModel(b.reg);
    usedCI.clear();
    modelNow.forEach(function (m) { usedCI.add(m.text.toLowerCase()); });
    assertTaskInvariant(b, effectiveDir(), opTag);
  }

  // Forced coverage of each mutation type at least once per scenario.
  const items = b.reg['task-list'].children;
  if (items.length > 0) {
    doToggleDone(b, items[randInt(items.length)]);
    assertTaskInvariant(b, effectiveDir(), tag + ' forced done-toggle');
    const li = b.reg['task-list'].children[randInt(b.reg['task-list'].children.length)];
    const model = readModel(b.reg);
    const target = model.filter(function (m) { return m.id === li.dataset.taskId; })[0];
    const newName = uniqueName(usedCI);
    doEdit(b, li, newName);
    assertTaskInvariant(b, effectiveDir(), tag + ' forced edit');
  }
  if (b.reg['task-list'].children.length >= 2) {
    doDelete(b, b.reg['task-list'].children[randInt(b.reg['task-list'].children.length)]);
    assertTaskInvariant(b, effectiveDir(), tag + ' forced delete');
  }

  // Rejection probes: duplicate (case-insensitive) and empty names must not
  // mutate the list or storage, and must surface the existing feedback text.
  const modelBefore = readModel(b.reg);
  const storedBefore = storageBacking.get('dashboard.tasks');
  if (modelBefore.length > 0) {
    const dup = caseVariant(modelBefore[randInt(modelBefore.length)].text);
    doAdd(b, dup, false);
    check(b.reg['task-feedback'].textContent === 'That task already exists.',
      tag + ': duplicate add feedback was ' + JSON.stringify(b.reg['task-feedback'].textContent));
    check(JSON.stringify(readModel(b.reg)) === JSON.stringify(modelBefore),
      tag + ': duplicate add mutated the rendered list');
    check(storageBacking.get('dashboard.tasks') === storedBefore,
      tag + ': duplicate add mutated dashboard.tasks');
  }
  doAdd(b, '   ', false);
  check(b.reg['task-feedback'].textContent === 'A task needs some text.',
    tag + ': empty add feedback was ' + JSON.stringify(b.reg['task-feedback'].textContent));
  check(JSON.stringify(readModel(b.reg)) === JSON.stringify(modelBefore),
    tag + ': empty add mutated the rendered list');
  check(storageBacking.get('dashboard.tasks') === storedBefore,
    tag + ': empty add mutated dashboard.tasks');

  // (b) Reload preservation: fresh boot over the same persisted storage.
  const finalDir = effectiveDir();
  const finalModel = readModel(b.reg);
  const expectedReload = expectedOrder(finalModel.map(function (m) { return m.text; }), finalDir);
  const expectedLabel = finalDir === 'desc' ? 'Sort Z\u2013A' : 'Sort A\u2013Z';
  const expectedPressed = String(finalDir === 'desc');
  b = boot(); // reload
  check(JSON.stringify(readRendered(b.reg)) === JSON.stringify(expectedReload),
    tag + ': after reload order ' + JSON.stringify(readRendered(b.reg)) +
    ' != expected ' + JSON.stringify(expectedReload));
  check(b.reg['task-sort'].textContent === expectedLabel,
    tag + ': after reload label ' + JSON.stringify(b.reg['task-sort'].textContent) +
    ' != ' + JSON.stringify(expectedLabel));
  check(b.reg['task-sort'].getAttribute('aria-pressed') === expectedPressed,
    tag + ': after reload aria-pressed ' +
    JSON.stringify(b.reg['task-sort'].getAttribute('aria-pressed')) + ' != ' + expectedPressed);
  const storedTasks = readStoredTasks();
  check(Array.isArray(storedTasks) && storedTasks.length === finalModel.length,
    tag + ': after reload dashboard.tasks holds ' +
    (storedTasks && storedTasks.length) + ' task(s), expected ' + finalModel.length);

  console.log('PASS  ' + tag + ': CRUD sorting/persistence, rejection, reload restore');
}

/* ---------- (c) non-sort widget interaction baseline ---------- */

function runWidgetScenario() {
  const tag = 'widget scenario';
  storageBacking.clear();
  storageBacking.set('dashboard.theme', JSON.stringify('dark'));
  storageBacking.set('dashboard.links', JSON.stringify([
    { id: 'L1', name: 'Docs', url: 'https://docs.example' },
    { id: 'Lbad', name: 'NoUrl', url: '' } // restore path filters this entry out
  ]));

  let b = boot();
  check(b.document.body.getAttribute('data-theme') === 'dark',
    tag + ': restored theme did not set data-theme=dark');
  check(b.reg['theme-toggle'].textContent === 'Light theme',
    tag + ': restored theme label ' + JSON.stringify(b.reg['theme-toggle'].textContent));
  check(b.reg['theme-toggle'].getAttribute('aria-pressed') === 'true',
    tag + ': restored theme aria-pressed');
  check(b.reg['link-grid'].children.length === 1,
    tag + ': link restore kept ' + b.reg['link-grid'].children.length +
    ' card(s), expected 1 (invalid entry filtered)');
  check(readStoredLinks().length === 2,
    tag + ': restore rewrote dashboard.links before any mutation (raw saved ' +
    'array, including the invalid entry, must survive until the first link ' +
    'mutation persists the normalized array)');
  storageBacking.set('dashboard.links', JSON.stringify([
    { id: 'L1', name: 'Docs', url: 'https://docs.example' }
  ])); // normalize the raw saved array the way the first mutation would

  // Randomized interleaving of theme and timer interactions; each op asserts
  // its own expected observable transition regardless of order.
  const themeOps = [];
  let themeIsDark = true;
  const ops = ['theme', 'timer-start', 'timer-stop', 'timer-reset', 'theme', 'theme'];
  const order = ops.slice().sort(function () { return rand() - 0.5; });
  order.forEach(function (op, i) {
    const opTag = tag + ' interleave[' + op + ' #' + i + ']';
    if (op === 'theme') {
      themeIsDark = !themeIsDark;
      b.reg['theme-toggle'].click();
      check(b.reg['theme-toggle'].textContent === (themeIsDark ? 'Light theme' : 'Dark theme'),
        opTag + ': unexpected theme label ' + JSON.stringify(b.reg['theme-toggle'].textContent));
      check(b.reg['theme-toggle'].getAttribute('aria-pressed') === String(themeIsDark),
        opTag + ': unexpected theme aria-pressed');
      check((b.document.body.getAttribute('data-theme') === 'dark') === themeIsDark,
        opTag + ': data-theme does not match theme state');
      check(storageBacking.get('dashboard.theme') === JSON.stringify(themeIsDark ? 'dark' : 'light'),
        opTag + ': dashboard.theme not persisted on toggle');
    } else if (op === 'timer-start') {
      const before = Date.now();
      b.reg['timer-start'].click();
      const saved = readStoredTimer();
      check(saved && typeof saved.endAt === 'number' && saved.endAt > before,
        opTag + ': running timer not persisted with endAt in the future');
      check(/^\d{2}:\d{2}$/.test(b.reg['timer-display'].textContent),
        opTag + ': timer display not mm:ss, got ' +
        JSON.stringify(b.reg['timer-display'].textContent));
      check(b.reg['timer-notice'].hidden === true, opTag + ': notice visible while running');
    } else if (op === 'timer-stop') {
      b.reg['timer-stop'].click();
      const saved = readStoredTimer();
      check(saved && saved.endAt === null,
        opTag + ': stopped timer did not clear endAt');
      check(saved && typeof saved.remainingMs === 'number' && saved.remainingMs >= 0,
        opTag + ': stopped timer remainingMs invalid');
    } else {
      b.reg['timer-reset'].click();
      const saved = readStoredTimer();
      check(saved && saved.remainingMs === 25 * 60 * 1000,
        opTag + ': reset timer remainingMs ' + (saved && saved.remainingMs));
      check(saved && saved.endAt === null, opTag + ': reset timer endAt not null');
      check(b.reg['timer-display'].textContent === '25:00',
        opTag + ': reset display ' + JSON.stringify(b.reg['timer-display'].textContent));
    }
    themeOps.push(op);
  });
  check(themeIsDark === false, tag + ': expected final theme light after 3 toggles');

  // Timer controls once more in fixed order for state-shape assertions.
  b.reg['timer-start'].click();
  const runningSaved = readStoredTimer();
  check(runningSaved && runningSaved.endAt !== null, tag + ': start did not persist endAt');
  b.reg['timer-stop'].click();
  b.reg['timer-reset'].click();

  // Quick links: add via click, add via Enter, empty-name rejection, edit,
  // delete - all through the real handlers, asserting observables each time.
  b.reg['link-name'].value = 'News';
  b.reg['link-url'].value = 'example.com';
  b.reg['link-add'].click();
  check(b.reg['link-grid'].children.length === 2,
    tag + ': link add produced ' + b.reg['link-grid'].children.length + ' cards, expected 2');
  check(b.reg['link-name'].value === '' && b.reg['link-url'].value === '',
    tag + ': link inputs not cleared after successful add');
  let card = b.reg['link-grid'].children[b.reg['link-grid'].children.length - 1];
  check(anchorOf(card).textContent === 'News', tag + ': new card label');
  check(anchorOf(card).href === 'https://example.com',
    tag + ': URL not normalized to https://, got ' + JSON.stringify(anchorOf(card).href));

  b.reg['link-name'].value = 'Mail';
  b.reg['link-url'].value = 'http://mail.test';
  fireKey(b.reg['link-name'], 'Enter');
  check(b.reg['link-grid'].children.length === 3,
    tag + ': Enter-path link add produced ' + b.reg['link-grid'].children.length + ' cards');
  card = b.reg['link-grid'].children[b.reg['link-grid'].children.length - 1];
  check(anchorOf(card).href === 'http://mail.test',
    tag + ': scheme-bearing URL rewritten unexpectedly: ' + JSON.stringify(anchorOf(card).href));

  b.reg['link-name'].value = '';
  b.reg['link-url'].value = 'keep.test';
  b.reg['link-add'].click();
  check(b.reg['link-grid'].children.length === 3,
    tag + ': empty-name link add created a card');
  check(b.reg['link-url'].value === 'keep.test',
    tag + ': invalid link input was cleared instead of retained for correction');

  card = b.reg['link-grid'].children[b.reg['link-grid'].children.length - 1];
  findByClass(card, 'link-edit').click();
  findByClass(card, 'link-edit-name').value = 'Post';
  findByClass(card, 'link-edit-url').value = 'post.example';
  findByClass(card, 'link-edit-save').click();
  card = b.reg['link-grid'].children[b.reg['link-grid'].children.length - 1];
  check(anchorOf(card).textContent === 'Post', tag + ': edited card label');
  check(anchorOf(card).href === 'https://post.example',
    tag + ': edited card href ' + JSON.stringify(anchorOf(card).href));

  const linksBeforeDelete = readStoredLinks();
  const victim = b.reg['link-grid'].children[0];
  findByClass(victim, 'link-delete').click();
  check(b.reg['link-grid'].children.length === 2,
    tag + ': link delete left ' + b.reg['link-grid'].children.length + ' cards');
  check(readStoredLinks().length === linksBeforeDelete.length - 1,
    tag + ': dashboard.links not persisted after delete');

  // Reload: theme, timer reset state, and surviving links are restored.
  b = boot();
  check(b.reg['theme-toggle'].textContent === 'Dark theme',
    tag + ': after reload theme label ' + JSON.stringify(b.reg['theme-toggle'].textContent));
  check(b.document.body.getAttribute('data-theme') === null,
    tag + ': after reload body still carries data-theme for a light theme');
  check(b.reg['timer-display'].textContent === '25:00',
    tag + ': after reload timer display ' + JSON.stringify(b.reg['timer-display'].textContent));
  check(b.reg['link-grid'].children.length === 2,
    tag + ': after reload link cards ' + b.reg['link-grid'].children.length + ', expected 2');
  const restored = readStoredLinks();
  check(restored.length === 2 &&
    restored.some(function (l) { return l.name === 'Post' && l.url === 'https://post.example'; }),
    tag + ': after reload dashboard.links missing the edited entry');

  console.log('PASS  ' + tag + ': theme/timer/link interactions and restore baseline');
}

function anchorOf(card) { return findByClass(card, 'link-btn'); }
function readStoredLinks() {
  try { return JSON.parse(storageBacking.get('dashboard.links') || '[]'); } catch (e) { return []; }
}
function readStoredTimer() {
  try { return JSON.parse(storageBacking.get('dashboard.timer') || 'null'); } catch (e) { return null; }
}

/* ---------- run ---------- */

console.log('--- preservation checks (Property 2, Requirements 3.1-3.4) ---');
console.log('RNG seed: ' + RNG_SEED);
const SCENARIOS = 12;
for (let i = 0; i < SCENARIOS; i += 1) { runCrudScenario(i); }
runWidgetScenario();
console.log('');
if (failures.length > 0) {
  console.log('PRESERVATION CHECKS: FAIL (' + failures.length + ' failure(s))');
  process.exit(1);
}
console.log('PRESERVATION CHECKS: PASS (all non-sort behavior preserved)');
process.exit(0);
