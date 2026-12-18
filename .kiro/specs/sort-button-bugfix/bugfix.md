# Bugfix Requirements Document

## Introduction

On the deployed To Do Life Dashboard, the task sort control — the button labeled "Sort A–Z" / "Sort Z–A" with id `task-sort` in the To-Do Tasks section — does nothing when clicked. The task list keeps its current order, the button label does not change, and no sort-direction change is persisted. The underlying sort machinery exists in `js/app.js` (`compareTaskNames`, `sortTasks`, `toggleTaskSortDir`, `renderTaskSortButton`, `persistTaskSort`, and the restore path in `restoreTasks`), but the button is never wired to any event handler, so `toggleTaskSortDir` is unreachable from any user interaction. This bugfix restores the observable behavior required by the original spec (`.kiro/specs/todo-life-dashboard/requirements.md`, acceptance criteria 3.10–3.14): activating the sort control reverses the task list order, updates the control's label, and persists the selection.

## Bug Analysis

### Current Behavior (Defect)

1.1 WHEN the User clicks the `#task-sort` button THEN the system performs no action: the displayed task order is unchanged, the button label stays the same, and `toggleTaskSortDir` is never invoked.

1.2 WHEN the User clicks the `#task-sort` button while the task list is sorted ascending (the default, or a persisted "asc") THEN the system fails to switch the task list to descending (Z to A) order or update the button label to "Sort Z–A".

1.3 WHEN the User clicks the `#task-sort` button while the task list is sorted descending (a persisted "desc" restored on reload) THEN the system fails to switch the task list to ascending (A to Z) order or update the button label to "Sort A–Z".

1.4 WHEN the User clicks the `#task-sort` button THEN the system leaves the button's `aria-pressed` attribute unchanged and saves nothing to Local Storage, so the sort direction cannot be changed through the UI at all.

### Expected Behavior (Correct)

2.1 WHEN the User clicks the `#task-sort` button THEN the system SHALL reverse the current Sort Order between ascending and descending, re-render the task list in the new order, update the button label to "Sort Z–A" or "Sort A–Z" accordingly, and update the button's `aria-pressed` attribute.

2.2 WHEN the User clicks the `#task-sort` button a second time after an initial click THEN the system SHALL restore the previous Sort Order and the previous button label, so toggling the sort control twice leaves the task list in its original order.

2.3 WHEN the User clicks the `#task-sort` button THEN the system SHALL save the new Sort Order to Local Storage under the existing sort-preference key.

2.4 WHEN the User clicks the `#task-sort` button while the task list is empty or holds a single task THEN the system SHALL still toggle the Sort Order, update the button label, and persist the selection, with the (empty or single-item) list rendered without error.

### Unchanged Behavior (Regression Prevention)

3.1 WHEN tasks are added, edited, marked done, or deleted THEN the system SHALL CONTINUE TO sort the task list by the current Sort Order, persist the task list to Local Storage, and reject empty and duplicate task names exactly as before.

3.2 WHEN the Dashboard is reopened in the same browser THEN the system SHALL CONTINUE TO load the saved tasks and the saved Sort Order from Local Storage and display the tasks in that order, including rendering the sort button label that matches the restored direction.

3.3 WHEN the User interacts with any control other than the sort button (theme toggle, timer start/stop/reset, task input and per-task Done/Edit/Delete controls, quick link add/edit/delete) THEN the system SHALL CONTINUE TO behave exactly as it does before the fix.

3.4 WHEN the Dashboard renders the task list at any time THEN the system SHALL CONTINUE TO order tasks by name using case-insensitive comparison per the current Sort Order, with done and not-done tasks listed together in that order.
