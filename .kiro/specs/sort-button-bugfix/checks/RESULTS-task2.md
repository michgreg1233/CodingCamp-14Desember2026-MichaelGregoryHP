# Task 2 Results - Preservation Property Tests (Property 2)

Status: ALL CHECKS PASS ON UNFIXED CODE (baseline established). No
application code (js/app.js, index.html, css/style.css) was modified, and
no `#task-sort` wiring was added or exercised: the checks never click the
sort button; they only READ its label and `aria-pressed` to verify
restore-on-reload.

Property tested: **Property 2: Preservation - Non-Sort Behavior Unchanged**
Validates: Requirements 3.1, 3.2, 3.3, 3.4 of
`.kiro/specs/sort-button-bugfix/bugfix.md`.

## Checks (all reusable unchanged for Task 3.3)

| Check | File | How to run |
|---|---|---|
| Node-driven preservation checks (DOM shim over the real js/app.js, loop-driven with seeded RNG) | `dom-preservation-check.js` | `node dom-preservation-check.js` (exit 0 = pass) |
| Browser-console preservation checks (two-phase: reload via `location.reload()`) | `console-preservation.js` | paste whole file into the dashboard console, page reloads, paste again for phase B |

Both scripts use the same seeded RNG (0x5EEDCA7E) so generated cases are
reproducible; the Node runner prints the seed on every run.

## What the checks assert (requirement mapping)

- **3.1 (task CRUD sorting/persistence/rejection)**: 12 randomized scenarios
  (dirs `asc`, `desc`, and absent-key default; 0/1/3 seeded tasks including
  mixed-case names, a done task, and a case-insensitive duplicate in the raw
  saved array that restore dedupes) each run a 40-op randomized CRUD loop of
  adds (button path and Enter-key path), done toggles, inline edits, and
  deletes driven through the REAL DOM handlers, plus forced one-of-each
  mutations and duplicate/empty rejection probes. After every mutation the
  rendered order must equal the case-insensitive alphabetical order of the
  live texts under the current direction, `dashboard.tasks` must match the
  rendered task set (text + done flags), rejected adds must leave list and
  storage untouched with the exact feedback messages ("That task already
  exists." / "A task needs some text."), and the task input must clear after
  successful adds.
- **3.2 (reload restore)**: every scenario re-boots the app over the same
  persisted storage (the shim equivalent of a page reload) and asserts the
  rendered order equals the persisted-direction ordering, the sort button
  label matches the restored direction ("Sort A–Z" / "Sort Z–A"), and
  `aria-pressed` matches. The widget scenario also reloads and asserts theme,
  timer (reset state renders "25:00"), and quick links are restored.
- **3.3 (non-sort controls)**: the widget scenario exercises the theme
  toggle (label, `aria-pressed`, `data-theme`, `dashboard.theme`
  persistence), timer start/stop/reset (`dashboard.timer` shape: future
  `endAt` while running, cleared `endAt` and valid `remainingMs` after stop,
  reset restores 25:00 and the full duration), and quick links: add via
  button click, add via Enter on `#link-name`, URL normalization to an
  `https://` prefix, input clearing on success and retention on invalid
  input, inline edit (name + URL), delete, and restore-time filtering of an
  invalid saved link entry, followed by a reload asserting all of it.
- **3.4 (case-insensitive ordering, done/not-done together)**: expected
  orders are computed from task texts only using `localeCompare` with
  `sensitivity: 'base'`, so any done-flag grouping or case-sensitive ordering
  deviation fails the invariant; scenarios always include mixed-case names
  and toggled-done tasks while the invariant holds.

## Node run output (UNFIXED code) - PASS

Run: `node .kiro/specs/sort-button-bugfix/checks/dom-preservation-check.js`
(Node v26.14.0, exit code 0):

```
--- preservation checks (Property 2, Requirements 3.1-3.4) ---
RNG seed: 1592642174
PASS  scenario 0 (dir=asc, seeds=0): CRUD sorting/persistence, rejection, reload restore
PASS  scenario 1 (dir=desc, seeds=1): CRUD sorting/persistence, rejection, reload restore
PASS  scenario 2 (dir=absent, seeds=3): CRUD sorting/persistence, rejection, reload restore
PASS  scenario 3 (dir=asc, seeds=0): CRUD sorting/persistence, rejection, reload restore
PASS  scenario 4 (dir=desc, seeds=1): CRUD sorting/persistence, rejection, reload restore
PASS  scenario 5 (dir=absent, seeds=3): CRUD sorting/persistence, rejection, reload restore
PASS  scenario 6 (dir=asc, seeds=0): CRUD sorting/persistence, rejection, reload restore
PASS  scenario 7 (dir=desc, seeds=1): CRUD sorting/persistence, rejection, reload restore
PASS  scenario 8 (dir=absent, seeds=3): CRUD sorting/persistence, rejection, reload restore
PASS  scenario 9 (dir=asc, seeds=0): CRUD sorting/persistence, rejection, reload restore
PASS  scenario 10 (dir=desc, seeds=1): CRUD sorting/persistence, rejection, reload restore
PASS  scenario 11 (dir=absent, seeds=3): CRUD sorting/persistence, rejection, reload restore
PASS  widget scenario: theme/timer/link interactions and restore baseline
PRESERVATION CHECKS: PASS (all non-sort behavior preserved)
```

Per-scenario totals: each CRUD scenario runs 40 randomized ops plus forced
done-toggle/edit/delete plus duplicate and empty rejection probes, i.e. 12
scenarios x ~45 assertions families; every assertion is order+storage
based, not mock-based.

## Browser-console counterpart (recorded for a live page)

`console-preservation.js` encodes the same assertions against the real
browser DOM and `localStorage` in two phases: phase A seeds
`dashboard.tasks` / `dashboard.tasksSort` (asc) into localStorage and
reloads; phase B verifies reload restore (order, label, aria-pressed), then
runs the same randomized CRUD loop, rejection probes, and theme/timer/link
interaction assertions, ending with `PRESERVATION (phase B): PASS`.
No controllable browser session exists in this environment, so the executed
evidence is the Node run above, which loads the REAL `js/app.js` and drives
the same `DOMContentLoaded` -> `init()` entry point the browser runs. Phase A
prints a NOTE that it replaces the task storage keys for the duration of
the check.

## Observed-behavior notes captured by the baseline (not defects)

- The restore paths (`restoreTasks`, `restoreLinks`) render from the saved
  arrays but do not rewrite storage, so a raw saved case-insensitive
  duplicate task (deduped at render) or an invalid saved link entry stays in
  storage until the first CRUD mutation persists the normalized array. The
  checks assert exactly this sequencing so Task 3.3 re-verifies it.
- `dashboard.tasks` is persisted in the in-memory array order (sorted by the
  current direction after any mutation that re-sorts; insertion order for a
  fresh add until the next re-sort), so storage comparisons are made as a
  text+done multiset, which is what `restoreTasks` consumes on reload.

## Re-running after the fix (Task 3.3)

Run the same two files unchanged; expected results then are identical
(Node exit 0 with the PASS lines above, console phase B PASS), proving the
one-line `#task-sort` wiring changed nothing outside the bug condition.
