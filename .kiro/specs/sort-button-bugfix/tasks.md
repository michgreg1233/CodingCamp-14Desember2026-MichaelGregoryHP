# Implementation Plan

- [x] 1. Write bug condition exploration test
  - **Property 1: Bug Condition** - Sort Button Reverses Task Order
  - **CRITICAL**: This test MUST FAIL on unfixed code - failure confirms the bug exists
  - **DO NOT attempt to fix the test or the code when it fails**
  - **NOTE**: This test encodes the expected behavior - it will validate the fix when it passes after implementation
  - **GOAL**: Surface counterexamples that demonstrate the bug exists
  - **Scoped PBT Approach**: Scope the property to the concrete failing case - a click on `#task-sort` while `js/app.js` has no click listener attached to that button
  - Static wiring check (Node-free, no libraries): search `js/app.js` for a binding that attaches a `click` listener to the element with id `task-sort` (pattern: `getElementById('task-sort')` with `.addEventListener('click', ...)`). Assert exactly such a binding exists. Run with a short PowerShell script or any text search; also record that bindings exist for `theme-toggle`, `timer-start`, `timer-stop`, `timer-reset`, `task-add`, and `link-add` to show the check detects wiring when present
  - Console reproduction on the unfixed page (local or deployed): seed Local Storage with `dashboard.tasks` = ["Write report", "Buy milk", "Call dentist"], reload, record rendered order and `#task-sort` label, call `document.getElementById('task-sort').click()`, then assert order reversed and label flipped
  - Console involution probe: call `toggleTaskSortDir(); toggleTaskSortDir();` and confirm the list order returns to the original, isolating the defect to wiring rather than the toggle machinery
  - Run both checks on UNFIXED code
  - **EXPECTED OUTCOME**: Static check reports no `task-sort` binding (FAIL); console reproduction records unchanged order and label (FAIL). Document the counterexamples (e.g., "click on #task-sort leaves list as Buy milk, Call dentist, Write report and label stays 'Sort A–Z'")
  - Mark task complete when checks are written, run, and the failures are documented
  - _Requirements: 1.1, 1.2, 1.3, 1.4_

- [x] 2. Write preservation property tests (BEFORE implementing fix)
  - **Property 2: Preservation** - Non-Sort Behavior Unchanged
  - **IMPORTANT**: Follow observation-first methodology
  - Observe on UNFIXED code: adding, editing, completing, and deleting tasks keeps the list sorted under the current direction and persists to `dashboard.tasks`; reloading restores saved tasks and the saved sort direction (list order and button label) from `dashboard.tasksSort`; theme, timer, and quick link controls respond as usual; empty and duplicate task names are rejected
  - Write loop-driven console property checks (no test libraries) capturing the observed behavior: (a) for randomized generated task name sets, the rendered list equals the case-insensitive alphabetical order under the current direction after each CRUD mutation; (b) reload with a persisted direction renders the matching order and label; (c) a generated sequence of non-sort interactions produces the recorded baseline state
  - Verify tests PASS on UNFIXED code
  - **EXPECTED OUTCOME**: All preservation checks pass on unfixed code, establishing the baseline to protect
  - Mark task complete when checks are written, run, and passing on unfixed code
  - _Requirements: 3.1, 3.2, 3.3, 3.4_

- [x] 3. Fix for the dead sort button (#task-sort click does nothing)

  - [x] 3.1 Implement the fix
    - In `js/app.js` inside `init()`, in the Task module block next to the existing `task-add` / `task-input` bindings (after `restoreTasks()`), add: `document.getElementById('task-sort').addEventListener('click', toggleTaskSortDir);`
    - Make no other changes: keep `toggleTaskSortDir`, `renderTaskSortButton`, `sortTasks`, `persistTaskSort`, and `restoreTasks` as they are; do not modify `index.html` or `css/style.css`
    - _Bug_Condition: isBugCondition(input) where input is a click on `#task-sort` and no click listener is attached to that button_
    - _Expected_Behavior: clicking `#task-sort` reverses the Sort Order, re-renders the list, flips the label and `aria-pressed`, and persists `dashboard.tasksSort` (Requirements 2.1–2.4)_
    - _Preservation: all non-sort behavior — task CRUD sorting/persistence, restore-on-reload of tasks and sort direction, theme, timer, and quick link behavior — remains identical (Requirements 3.1–3.4)_
    - _Requirements: 2.1, 2.2, 2.3, 2.4, 3.1, 3.2, 3.3, 3.4_

  - [x] 3.2 Verify bug condition exploration test now passes
    - **Property 1: Expected Behavior** - Sort Button Reverses Task Order
    - **IMPORTANT**: Re-run the SAME checks from task 1 - do NOT write new tests
    - Re-run the static wiring check: it now finds the `task-sort` click binding in `js/app.js`
    - Re-run the console reproduction: clicking `#task-sort` now reverses the task order, flips the label between "Sort A–Z" and "Sort Z–A", updates `aria-pressed`, and writes the new direction to `dashboard.tasksSort`; clicking twice restores the original order, label, and stored value; an empty-list click still toggles label and storage without errors
    - **EXPECTED OUTCOME**: Both checks PASS (confirms bug is fixed)
    - _Requirements: 2.1, 2.2, 2.3, 2.4_

  - [x] 3.3 Verify preservation tests still pass
    - **Property 2: Preservation** - Non-Sort Behavior Unchanged
    - **IMPORTANT**: Re-run the SAME checks from task 2 - do NOT write new tests
    - Re-run the preservation console checks: randomized CRUD sequences keep the list sorted under the current direction and persist correctly; reload restores saved tasks, sort direction, and matching button label; theme, timer, and quick link behavior is unchanged
    - **EXPECTED OUTCOME**: All checks PASS (confirms no regressions)

- [ ] 4. Checkpoint - Ensure all tests pass
  - Ensure all checks pass: static wiring check, console reproduction/involution checks, and all preservation checks, ask the user if questions arise.
