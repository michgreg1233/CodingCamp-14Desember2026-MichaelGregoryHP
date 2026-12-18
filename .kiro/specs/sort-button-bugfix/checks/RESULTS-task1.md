# Task 1 Results - Bug Condition Exploration (Property 1)

Status: EXPECTED FAIL OBSERVED (bug confirmed). No application code
(js/app.js, index.html, css/style.css) was modified.

## Checks (all reusable unchanged for Task 3.2)

| Check | File | How to run |
|---|---|---|
| Static wiring check | `static-wiring-check.ps1` | `powershell -NoProfile -ExecutionPolicy Bypass -File static-wiring-check.ps1` |
| Node-driven reproduction + involution (DOM shim over the real js/app.js) | `dom-reproduction-check.js` | `node dom-reproduction-check.js` |
| Browser-console reproduction (for a live/deployed page) | `console-reproduction.js` | paste whole file into the dashboard console |
| Browser-console involution probe | `console-involution-probe.js` | paste whole file into the dashboard console |

Property tested: **Property 1: Bug Condition - Sort Button Reverses Task Order**
Validates: Requirements 1.1, 1.2, 1.3, 1.4 of `.kiro/specs/sort-button-bugfix/bugfix.md`.

## Static wiring check output (UNFIXED code) - FAIL as expected

```
PASS  click wiring present for 'theme-toggle' (1 binding(s))
PASS  click wiring present for 'timer-start' (1 binding(s))
PASS  click wiring present for 'timer-stop' (1 binding(s))
PASS  click wiring present for 'timer-reset' (1 binding(s))
PASS  click wiring present for 'task-add' (1 binding(s))
FAIL  no click listener binding found for 'task-sort'
PASS  click wiring present for 'link-add' (1 binding(s))
All addEventListener call sites reached by this pattern:
  - theme-toggle (click)
  - timer-start (click)
  - timer-stop (click)
  - timer-reset (click)
  - task-add (click)
  - task-input (keydown)
  - task-input (click)
  - link-add (DOMContentLoaded)
Total getElementById occurrences for 'task-sort' in js/app.js: 1
RESULT: FAIL - missing click wiring for: task-sort
```

The single `getElementById('task-sort')` occurrence is inside
`renderTaskSortButton()` (js/app.js, around line 386), which only sets the
label and `aria-pressed`; it never attaches a click listener. `init()`
(js/app.js, around line 678 onward) wires every other control but not the
sort button, and no delegated listener, inline `onclick`, or other call site
of `toggleTaskSortDir` exists anywhere in the file.

## Reproduction check output (UNFIXED code) - FAIL as expected

Run via `node dom-reproduction-check.js`: a minimal DOM/localStorage shim
loads the real `js/app.js`, seeds `dashboard.tasks` with
["Write report", "Buy milk", "Call dentist"] and no `dashboard.tasksSort`,
runs the same `DOMContentLoaded` -> `init()` entry point the browser runs,
then dispatches a click on `#task-sort`:

```
--- reproduction check (click on #task-sort) ---
before: order=["Buy milk","Call dentist","Write report"] label="Sort A–Z" aria-pressed="false" stored=null
after : order=["Buy milk","Call dentist","Write report"] label="Sort A–Z" aria-pressed="false" stored=null
REPRODUCTION CHECK: FAIL (bug confirmed)
Counterexample: click on #task-sort leaves list as ["Buy milk","Call dentist","Write report"] and label stays "Sort A–Z"
  - post-click order stayed ["Buy milk","Call dentist","Write report"] instead of reversing to ["Write report","Call dentist","Buy milk"]
  - post-click label stayed "Sort A–Z" instead of flipping to "Sort Z–A"
  - post-click aria-pressed was "false" instead of "true"
  - dashboard.tasksSort after click was null instead of persisted "desc"
```

This executes the identical assertions encoded for a live browser in
`console-reproduction.js` (seed storage, reload/init, click `#task-sort`,
assert reversal, label flip, aria-pressed, persistence). A live-browser run
of that script is expected to print the same FAIL lines on unfixed code; the
Node run provides the recorded counterexample without a controllable browser.

## Involution probe output (UNFIXED code) - PASS as expected (machinery intact)

```
--- involution probe (toggleTaskSortDir twice) ---
involution: once={"order":"[\"Write report\",\"Call dentist\",\"Buy milk\"]","label":"Sort Z–A","dir":"desc","storedRaw":"\"desc\""}
            twice={"order":"[\"Buy milk\",\"Call dentist\",\"Write report\"]","label":"Sort A–Z","dir":"asc"}
empty-list toggle label "Sort A–Z" -> "Sort Z–A", stored "\"asc\"" -> "\"desc\""
INVOLUTION PROBE: PASS (machinery works when invoked directly)
```

`toggleTaskSortDir()` invoked directly reverses the list to Z-A, flips the
label to "Sort Z–A", persists `dashboard.tasksSort` = "desc", and a second
invocation restores the original order, label, and direction. With an empty
task list the direction, label, and stored value still toggle without error.
The defect is therefore isolated to wiring: `toggleTaskSortDir` exists but is
unreachable from any user interaction.

## Derived counterexample for a live browser (static evidence)

Because no controllable browser session exists in this environment, the
browser outcomes are derived from the executed Node run plus static facts:
(1) `js/app.js` attaches no click listener to `#task-sort`, so
`element.click()` in the page can only run listeners registered on that
element, and none exist - the click therefore changes nothing (order, label,
aria-pressed, and `dashboard.tasksSort` all stay as recorded above);
(2) `toggleTaskSortDir` is reachable only via a direct console call, which the
involution probe shows works. These derivations match the executed shim run.

## Counterexample summary

- Click on `#task-sort` with seeded tasks leaves the list as
  ["Buy milk", "Call dentist", "Write report"] and the label as "Sort A–Z",
  with `aria-pressed="false"` and no write to `dashboard.tasksSort`
  (violates Requirements 2.1-2.4 on fixed code; here documents bug condition
  per Requirements 1.1-1.4).
- No click listener binding for `task-sort` exists in `js/app.js` while
  bindings exist for theme-toggle, timer-start, timer-stop, timer-reset,
  task-add, and link-add.
- The toggle machinery itself is functional when invoked directly.

## Re-running after the fix (Task 3.2)

Run the same four files unchanged; expected results then are:
static wiring check PASS (task-sort binding found), Node reproduction PASS
(order reverses, label flips, aria-pressed true, storage "desc"),
involution probe PASS, and the two console scripts PASS when pasted into the
live page. Two implementation notes for the recorded checks: stored-direction
involution compares effective direction (absent key = 'asc') because
persisting on every toggle is intended; the persisted-direction assertion
snapshots storage immediately after the first toggle, before the second
toggle restores 'asc'.
