# Sort Button Bugfix Design

## Overview

The sort control in the To-Do Tasks section (`button#task-sort`, labeled "Sort A–Z" / "Sort Z–A") is dead on the deployed dashboard: clicking it changes nothing. Every piece of the sort feature exists in `js/app.js` — direction state (`taskSortDir`), comparison (`compareTaskNames`), sorting and persistence (`sortTasks`, `persistTaskSort`), label rendering (`renderTaskSortButton`), the toggle function (`toggleTaskSortDir`), and reload restoration (`restoreTasks`) — but no code path ever attaches a click listener to the button, so `toggleTaskSortDir` can never run. The fix is a one-line event wiring in `init()` in `js/app.js`, matching the pattern already used for `#task-add`, `#task-add`'s sibling controls, and the other widgets. No changes to `index.html` or `css/style.css` are needed; the button, its id, and its styling are already correct.

## Glossary

- **Bug_Condition (C)**: The state in which a click on `#task-sort` reaches the DOM but no click listener is attached to that button, so the sort feature is unreachable from the UI.
- **Property (P)**: The desired behavior for buggy inputs — clicking `#task-sort` reverses the Sort Order, re-renders the list, updates the label and `aria-pressed`, and persists the direction.
- **Preservation**: All behavior outside the bug condition that must remain identical after the fix: task CRUD and its sorting/persistence, sort-direction restore on reload, all non-sort controls, and case-insensitive list ordering.
- **Sort Order**: Ascending (A to Z) or descending (Z to A) alphabetical ordering of tasks by name, compared case-insensitively (`compareTaskNames`).
- **toggleTaskSortDir**: The function in `js/app.js` (defined around line 395) that flips `taskSortDir`, persists `dashboard.tasksSort`, updates the button label, and calls `sortTasks`.
- **init()**: The entry-point function in `js/app.js` (starting around line 678) that restores state and binds event listeners; it runs on `DOMContentLoaded`.
- **dashboard.tasksSort**: The Local Storage key holding the persisted sort direction ("asc" or "desc").

## Bug Details

### Bug Condition

The bug manifests whenever a user click lands on the task sort button while the page is loaded normally (script `js/app.js` loaded with `defer`, `init()` executed on `DOMContentLoaded`). The button exists and is visible, the click event fires on it, but the dashboard takes no action because no `click` listener is attached to `#task-sort` and `toggleTaskSortDir` is not referenced by any other invocation path.

**Formal Specification:**
```
FUNCTION isBugCondition(input)
  INPUT: input of type ClickOnSortButton (a user click event targeting the DOM)
  OUTPUT: boolean

  RETURN input.eventType = 'click'
         AND input.targetElementId = 'task-sort'
         AND elementExists('#task-sort')
         AND scriptLoaded('js/app.js')
         AND initHasRun()
         AND NOT clickListenerAttached('#task-sort')
END FUNCTION
```

In practice, `NOT clickListenerAttached('#task-sort')` is the discriminating clause: a static inspection of `js/app.js` shows listeners bound for `theme-toggle`, `timer-start`, `timer-stop`, `timer-reset`, `task-add`, `task-input` (keydown), `link-add`, `link-name`, and `link-url`, plus per-item listeners created while rendering tasks and links — but nothing for `task-sort`. There are no delegated listeners on ancestors, no inline `onclick` attributes in `index.html`, and no other call sites of `toggleTaskSortDir`.

### Examples

- Tasks "Write report", "Buy milk", "Call dentist" are listed A to Z as "Buy milk", "Call dentist", "Write report". The user clicks "Sort A–Z". Expected: list becomes "Write report", "Call dentist", "Buy milk" and the label becomes "Sort Z–A". Actual: nothing changes — same order, same label.
- Local Storage holds `dashboard.tasksSort` = "desc" from a prior session, so the page loads with tasks in Z to A order and the label "Sort A–Z" (indicating the next direction). The user clicks the button. Expected: list flips to A to Z, label becomes "Sort Z–A", storage updated to "asc". Actual: no change.
- The task list is empty. The user clicks "Sort A–Z". Expected: direction flips, label becomes "Sort Z–A", `dashboard.tasksSort` set to "desc", empty list renders without error. Actual: no change.
- Edge case for after the fix: the user clicks the sort button twice in a row. Expected: the list, label, and stored direction return exactly to their pre-click state (involution, original spec Property 2).

## Expected Behavior

### Preservation Requirements

**Unchanged Behaviors:**
- Adding, editing, completing, and deleting tasks must keep working, including rejection of empty and duplicate names, immediate re-sorting of the list under the current Sort Order, and persistence of `dashboard.tasks`.
- Reloading the page must keep restoring saved tasks and the saved Sort Order from Local Storage, rendering the list in that order and the sort button label matching the restored direction.
- The theme toggle, focus timer controls, task input (Add button and Enter key), per-task Done/Edit/Delete controls, and all quick link controls must behave exactly as before.
- Task ordering at render time must remain case-insensitive by name under the current Sort Order, with done and not-done tasks listed together.

**Scope:**
All inputs that do NOT involve a click on `#task-sort` should be completely unaffected by this fix. This includes:
- All task-management interactions (input, add, edit, done, delete) and their Local Storage persistence.
- Reload/restore behavior for tasks, sort direction, timer, links, and theme.
- All timer, theme, and quick link interactions.
- Page load and rendering itself (the fix adds one listener binding inside the existing `init()` flow).

## Hypothesized Root Cause

Based on code inspection of `js/app.js` and `index.html`:

1. **Missing event wiring (primary)**: `init()` never calls `addEventListener('click', ...)` for `#task-sort`, so `toggleTaskSortDir` is defined but unreachable. Every other control is wired in `init()` following the same pattern; the sort button's binding was omitted.
2. **Element id mismatch (refuted)**: `index.html` declares `button#task-sort` and `renderTaskSortButton` looks up `document.getElementById('task-sort')`, so the ids agree. Not the cause.
3. **Script load timing (refuted)**: The script is loaded with `defer` and `init()` runs on `DOMContentLoaded`, so the button exists before `init()` executes. Not the cause.
4. **Runtime error in the sort path (refuted statically)**: `toggleTaskSortDir` only flips a string flag, writes storage, updates the button, and re-sorts; there is no throw path for these operations, and nothing indicates the handler ever runs and fails. The handler simply never runs.

## Correctness Properties

Property 1: Bug Condition - Sort Button Reverses Task Order

_For any_ click on `#task-sort` while the dashboard is loaded (the bug condition holds when no click listener is attached to the button), the fixed code SHALL invoke the sort toggle so that the task list is re-rendered in the reversed Sort Order, the button label switches between "Sort A–Z" and "Sort Z–A", the `aria-pressed` attribute reflects the new direction, and the direction is saved to Local Storage under `dashboard.tasksSort`.

**Validates: Requirements 2.1, 2.2, 2.3, 2.4**

Property 2: Preservation - Non-Sort Behavior Unchanged

_For any_ interaction that is NOT a click on `#task-sort` (task add/edit/done/delete, page reload with persisted state, theme, timer, and quick link interactions, including rendering of the list under a persisted direction), the fixed code SHALL produce exactly the same observable result as the original code, preserving all existing dashboard behavior.

**Validates: Requirements 3.1, 3.2, 3.3, 3.4**

## Fix Implementation

### Changes Required

Assuming our root cause analysis is correct:

**File**: `js/app.js`

**Function**: `init()`

**Specific Changes**:
1. **Bind the sort button**: Add `document.getElementById('task-sort').addEventListener('click', toggleTaskSortDir);` inside `init()`, alongside the existing task-module bindings that follow `restoreTasks()` (currently the block wiring `task-add` and `task-input`), so the listener is attached once at startup using the already-defined toggle function.
2. **No HTML changes**: `index.html` already contains the correctly-styled `button#task-sort` with the initial label "Sort A–Z"; nothing needs to change there.
3. **No CSS changes**: `css/style.css` already styles `#task-sort`; nothing needs to change there.
4. **No state or storage changes**: `toggleTaskSortDir`, `persistTaskSort`, `renderTaskSortButton`, `sortTasks`, and `restoreTasks` already implement the expected behavior; the fix only makes them reachable.
5. **Placement note**: Keep the binding unconditional and idempotent-with-load (attached once during `init()`), matching the existing wiring style; do not introduce delegation or new abstractions, per the project's vanilla, no-build constraints.

## Testing Strategy

### Validation Approach

The testing strategy follows a two-phase approach: first, surface counterexamples that demonstrate the bug on unfixed code, then verify the fix works correctly and preserves existing behavior. The project forbids test libraries and build steps, so verification uses small self-contained checks: a Node-free static wiring check (a scripted search over `js/app.js`, runnable from PowerShell or any text tool) and browser-console reproduction scripts pasted into the deployed or locally opened page.

### Exploratory Bug Condition Checking

**Goal**: Surface counterexamples that demonstrate the bug BEFORE implementing the fix. Confirm or refute the root cause analysis. If we refute, we will need to re-hypothesize.

**Test Plan**: Run a static wiring check asserting that `js/app.js` contains a `click` listener binding for `task-sort`, then run a console reproduction on the unfixed page confirming a real click changes nothing.

**Test Cases**:
1. **Static Wiring Check**: A scripted search of `js/app.js` for a pattern binding a `click` listener to the `task-sort` element (e.g. `getElementById('task-sort')` followed by `.addEventListener('click', ...)`). On unfixed code this finds no match for `task-sort` while finding matches for every other control id — failing as expected and confirming the omitted wiring.
2. **Console Reproduction**: On the deployed page, add three tasks with names out of alphabetical order, record the rendered order and the button label, call `document.getElementById('task-sort').click()`, then compare. Expected failure on unfixed code: order and label are unchanged.
3. **Console Involution Probe**: After forcing the toggle path directly (`toggleTaskSortDir(); toggleTaskSortDir();`) verify the list order returns to the original — showing the toggle machinery itself works when invoked, isolating the defect to wiring.
4. **Edge Case Probe**: With an empty task list, click `#task-sort` via console. Expected failure on unfixed code: label unchanged, `dashboard.tasksSort` in Local Storage unchanged.

**Expected Counterexamples**:
- The static check reports zero `task-sort` listener bindings while reporting bindings for theme, timer, task-add, and link controls.
- The console reproduction records identical before/after order and label.
- Possible causes: omitted `init()` wiring (confirmed), element id mismatch (refuted), script timing (refuted), handler runtime error (refuted).

### Fix Checking

**Goal**: Verify that for all inputs where the bug condition holds, the fixed function produces the expected behavior.

**Pseudocode:**
```
FOR ALL input WHERE isBugCondition(input) DO
  result := fixedDashboard(input)
  ASSERT taskListRenderedIn(reversedSortOrder)
         AND buttonLabelMatches(newDirection)
         AND ariaPressedMatches(newDirection)
         AND localStorage.tasksSort = newDirection
END FOR
```

**Concrete checks after the fix**: re-run the static wiring check (now passes), re-run the console reproduction (order reverses, label flips), click twice and confirm the original order/label/storage return, and repeat with an empty list (label and storage still toggle).

### Preservation Checking

**Goal**: Verify that for all inputs where the bug condition does NOT hold, the fixed function produces the same result as the original function.

**Pseudocode:**
```
FOR ALL input WHERE NOT isBugCondition(input) DO
  ASSERT originalDashboard(input) = fixedDashboard(input)
END FOR
```

**Testing Approach**: Property-based testing is recommended for preservation checking because:
- It generates many test cases automatically across the input domain
- It catches edge cases that manual unit tests might miss
- It provides strong guarantees that behavior is unchanged for all non-buggy inputs

Within this project's no-library constraint, property-based checks take the form of loop-driven console scripts that generate many randomized cases in-page and assert invariants.

**Test Plan**: Observe behavior on UNFIXED code first for task management, restore-on-reload, and the other widgets, then write console scripts capturing that behavior and re-run them after the fix.

**Test Cases**:
1. **Task CRUD Preservation**: On the unfixed page, add, rename, complete, and delete a series of tasks and record that the list stays sorted per the current direction and storage updates. After the fix, repeat the same generated sequence and assert identical results.
2. **Restore Preservation**: Persist a task set and a sort direction, reload the unfixed page, and record the rendered order and button label. After the fix, repeat with the same stored state and assert the same order and label.
3. **Other Widget Preservation**: Exercise theme toggle, timer start/stop/reset, and quick link add/delete on the unfixed page and record outcomes. After the fix, repeat and assert identical outcomes.
4. **Sorting Invariant Preservation**: For several generated task name sets (including mixed-case names), assert the rendered list equals the case-insensitive alphabetical ordering under the current direction — before and after the fix.

### Unit Tests

Given the no-library constraint, unit-level checks are the static wiring check and targeted console probes:
- Static: `js/app.js` contains exactly the expected binding pattern for `task-sort`; ids referenced by `init()` all exist in `index.html`.
- Console: clicking `#task-sort` toggles direction, label, `aria-pressed`, and storage (fixed behavior).
- Console: clicking twice restores the original state (involution).
- Console: empty-list and single-task clicks toggle without errors.

### Property-Based Tests

- Generate randomized task name sets (varying count, mixed case, duplicates to be rejected) in the console; assert that for each set, one sort click yields the reversed case-insensitive alphabetical order and a second click restores the original order (Property 1 across many inputs).
- Generate randomized sequences of non-sort interactions (add/edit/done/delete/link/theme/timer); assert dashboard state after each sequence matches the recorded unfixed baseline (Property 2 across many inputs).

### Integration Tests

- Full manual flow: open the deployed page, add several tasks, click sort, observe reordering and label change, reload the page, and confirm the persisted direction is applied with the matching label.
- Context-switching flow: interleave sort clicks with task edits and deletions and confirm the list re-sorts under the current direction after each mutation.
- Persistence flow: toggle sort to descending, reload, toggle back to ascending, reload again, and confirm both the displayed order and the stored `dashboard.tasksSort` value at each step.
