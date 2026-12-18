# Task 3 Results - Fix + Verification (Properties 1 and 2)

Status: ALL CHECKS PASS on FIXED code. The only application change is one
line in `js/app.js` `init()`, placed right after `restoreTasks()` next to
the `task-add` binding:

```js
document.getElementById('task-sort').addEventListener('click', toggleTaskSortDir);
```

`toggleTaskSortDir`, `renderTaskSortButton`, `sortTasks`, `persistTaskSort`,
and `restoreTasks` are unchanged; `index.html` and `css/style.css` are
untouched (`node --check js/app.js` passes).

## Sub-task 3.1 - Fix implemented

`js/app.js`, Task module block of `init()` (search for
`// Task module (tasks 4.1-4.7).`): the new wiring line sits directly below
`restoreTasks();` and above the `task-add` click binding, matching the
existing wiring style. Validated against Requirements 2.1-2.4 (click path)
and 3.1-3.4 (nothing else changes).

## Sub-task 3.2 - Property 1 (Expected Behavior) re-run on fixed code

Same files as Task 1, unchanged assertions:

- `static-wiring-check.ps1` -> exit 0. Every required control now reports a
  click binding, including `task-sort` (2 `getElementById('task-sort')`
  occurrences in `js/app.js`: the new binding plus `renderTaskSortButton`),
  and theme-toggle, timer-start, timer-stop, timer-reset, task-add, and
  link-add all still report PASS.
- `node dom-reproduction-check.js` -> exit 0. Seeded tasks
  ["Write report", "Buy milk", "Call dentist"], absent `dashboard.tasksSort`;
  clicking `#task-sort` reverses the rendered order to
  ["Write report", "Call dentist", "Buy milk"], flips the label to
  "Sort Z-A", sets `aria-pressed="true"`, and persists
  `dashboard.tasksSort="desc"`. The involution probe passes: two direct
  `toggleTaskSortDir()` calls restore the original order, label, and
  effective direction, and an empty-list toggle flips label and storage
  without errors.
- Browser-console counterparts (`console-reproduction.js`,
  `console-involution-probe.js`) assert the same facts against the real
  page; the Node run above loads the real `js/app.js` through the same
  `DOMContentLoaded` -> `init()` entry point, so the executed evidence
  covers the same code path.

## Check-harness correction applied during verification (user-approved)

The first fixed-code re-run reproduced the bug-condition checks and passed
everything except the involution probe section inside
`dom-reproduction-check.js`, which failed only because its first-toggle
assertions hardcoded an `asc` starting direction. That assumption held on
unfixed code solely because the preceding reproduction click was a no-op;
once the click works it leaves `desc`, so the probe's first direct toggle
legitimately goes `desc -> asc`. Per user choice the probe assertions were
made direction-relative (assert the flip of whatever direction/label the
probe starts from):

- `checks/dom-reproduction-check.js`: involution probe now uses
  `flippedLabel()` / `flippedDir()` helpers; no reproduction-side assertion
  changed.
- `checks/console-involution-probe.js`: same direction-relative assertions,
  plus the snapshot now captures `stored` (previously absent, which made the
  storage assertions compare `undefined` and always fail) and an
  `aria-pressed` flip assertion was added for parity.

Neither change weakens an assertion; every original invariant still fails
when the bug condition holds.

## Sub-task 3.3 - Property 2 (Preservation) re-run on fixed code

`node dom-preservation-check.js` -> exit 0, same seeded RNG
(0x5EEDCA7E / printed seed 1592642174) as the Task 2 baseline: all 12
randomized CRUD scenarios (asc / desc / absent-key defaults; 0/1/3 seeds
including mixed-case names, a done task, and a raw duplicate that restore
dedupes) and the widget scenario PASS. Each scenario keeps the rendered
list equal to the case-insensitive alphabetical order under the current
direction after every mutation, persists `dashboard.tasks`, reloads to the
persisted direction with the matching button label and `aria-pressed`,
rejects empty and duplicate task names with the exact feedback messages,
and leaves theme, timer, and quick link behavior identical to the recorded
baseline. `console-preservation.js` encodes the same two-phase assertions
for a live browser.

## Checkpoint (parent task 3)

- Static wiring check: PASS (task-sort binding present; all six sibling
  bindings still present).
- Reproduction / involution checks: PASS (order reverses, label and
  aria-pressed flip, `dashboard.tasksSort` persists, double toggle restores
  original state, empty-list toggle is error-free).
- Preservation checks: PASS (non-sort behavior byte-for-byte identical to
  the Task 2 baseline).
