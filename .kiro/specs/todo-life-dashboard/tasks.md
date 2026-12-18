# Implementation Plan: To Do Life Dashboard

## Overview

This plan implements the static, dependency-free Dashboard described in the design: one `index.html`, one `css/style.css`, and one `js/app.js`, with Local Storage persistence for tasks, quick links, sort order, and theme. Task groups follow the module boundaries from the design document, ending with manual verification against the design checklist and a GitHub Pages deployment checkpoint. Properties 1–3 from the design are verified in task group 7 because the project uses no test framework.

## Tasks

- [x] 1. Scaffold the static app shell
  - [x] 1.1 Create `index.html` with the four sections (`#greeting-section`, `#timer-section`, `#tasks-section`, `#links-section`) and a `defer` script tag loading `js/app.js`. _Requirements: 6.1_
  - [x] 1.2 Create `css/style.css` with all colors as custom properties on `:root`, a `body[data-theme="dark"]` override block, layout grid for the four sections, and task/link item styles using only those variables. _Requirements: 5.1, 5.2, 6.3_
  - [x] 1.3 Create `js/app.js` with the shared storage helpers `loadState(key, fallback)` and `saveState(key, value)`, including JSON parse guards and try/catch around writes, plus the `init()` entry point bound to `DOMContentLoaded`. _Requirements: 3.5, 3.6, 4.3, 4.6, 5.3, 5.4_
  - [x] 1.4 Create the empty module sections inside `js/app.js` for greeting, timer, tasks, and links so each later task fills one section. _Requirements: 6.1_

- [x] 2. Build the greeting and clock module
  - [x] 2.1 Implement `startClock()` with a 1-second interval that renders the current time and current date using `Intl.DateTimeFormat`. _Requirements: 1.1, 1.2_
  - [x] 2.2 Implement `greetingForHour(hour)` returning the morning, afternoon, evening, or night string, and render it from the same clock interval. _Requirements: 1.3, 1.4, 1.5_

- [x] 3. Build the focus timer module
  - [x] 3.1 Implement the `TIMER` state object, `renderTimer()` showing `mm:ss`, and the initial 25-minute display. _Requirements: 2.1_
  - [x] 3.2 Implement `startTimer()` recording `endAt`, `stopTimer()` deriving and retaining `remainingMs`, and `resetTimer()` returning the display to 25:00. _Requirements: 2.2, 2.3, 2.4_
  - [x] 3.3 Implement the shared `tick()` that only counts down while running, and at zero shows the completion notice element and resets to 25:00. _Requirements: 2.5, 2.6_
  - [x] 3.4 Add Start, Stop, and Reset buttons to `#timer-section` and bind them in `init()`. _Requirements: 2.2, 2.3, 2.4_
  - [x] 3.5 Persist `remainingMs`/`endAt` to the `dashboard.timer` key on every state change and restore on load. _Requirements: 3.5_

- [x] 4. Build the task module with uniqueness and sorting
  - [x] 4.1 Implement the in-memory `tasks` array, `renderTasks()`, and list markup with done toggle, edit, and delete controls per item. _Requirements: 3.1, 3.3, 3.4_
  - [x] 4.2 Implement `taskNameKey(text)` producing the trimmed, case-insensitive comparison key, and ID generation for new tasks. _Requirements: 3.8, 3.9_
  - [x] 4.3 Implement `addTask(text)` and `editTask(id, newText)` that trim input, reject empty text, and reject any name matching an existing task via `taskNameKey` without mutating the list. _Requirements: 3.2, 3.7, 3.9_
  - [x] 4.4 Implement inline edit flow (Edit swaps the label for an input with Save/Cancel) and the done state rendering that visually distinguishes done tasks. _Requirements: 3.2, 3.3_
  - [x] 4.5 Implement `taskSortDir`, `sortTasks()`, and `renderTasks()` ordering by task name with `localeCompare` in the current direction. _Requirements: 3.11_
  - [x] 4.6 Add the sort button to `#tasks-section`, toggle direction between `'asc'` and `'desc'` on activation, persist via `persistTaskSort()` to `dashboard.tasksSort`, and restore the direction on load. _Requirements: 3.10, 3.12, 3.13, 3.14_
  - [x] 4.7 Implement `persistTasks()` writing the full list to `dashboard.tasks` after every add, edit, toggle, delete, and sort, and load the saved list in `init()`. _Requirements: 3.5, 3.6_

- [x] 5. Build the quick links module
  - [x] 5.1 Implement the in-memory `links` array, `renderLinks()` rendering each link as an `<a target="_blank" rel="noopener noreferrer">` button in `#link-grid`. _Requirements: 4.1, 4.2_
  - [x] 5.2 Implement `addLink(name, url)` with URL normalization (prefix `https://` when the scheme is missing) and rejection of empty name or URL. _Requirements: 4.3_
  - [x] 5.3 Implement `editLink(id, name, url)` and `deleteLink(id)` with inline edit controls on each link card. _Requirements: 4.4, 4.5_
  - [x] 5.4 Implement `persistLinks()` writing to `dashboard.links` on every mutation, and load the saved list in `init()`. _Requirements: 4.3, 4.4, 4.5, 4.6_

- [x] 6. Wire the theme toggle
  - [x] 6.1 Add the theme control to the page, toggle the `data-theme` attribute on `body` without a reload, persist the choice to Local Storage, and apply the saved theme during `init()`. _Requirements: 5.1, 5.2, 5.3, 5.4_

- [x] 7. Verify behavior against the design checklist
  - [x] 7.1 Serve the app locally and confirm clock, date, and all four greeting ranges update correctly. _Requirements: 1.1, 1.2, 1.3, 1.4, 1.5_
  - [x] 7.2 Exercise the timer: start counts down, stop retains remaining time, reset returns to 25:00, running to zero shows the notice and resets, and reload mid-session restores state. _Requirements: 2.1, 2.2, 2.3, 2.4, 2.5, 2.6_
  - [x] 7.3 Exercise task uniqueness and sorting per Property 1 and Property 2: attempt duplicate adds and edits ignoring case and whitespace, confirm rejection; sort ascending, re-sort, toggle twice, confirm order restoration. _Requirements: 3.9, 3.11, 3.12_
  - [x] 7.4 Exercise persistence round trip per Property 3: reload after each mutation of tasks, links, sort direction, and theme, and confirm each value is restored. _Requirements: 3.5, 3.6, 3.13, 3.14, 4.3, 4.4, 4.5, 4.6, 5.3, 5.4_
  - [x] 7.5 Check the browser console stays error-free across all flows in Chrome, Firefox, Edge, and Safari, and confirm the `css/` and `js/` single-file layout with no frameworks or backend. _Requirements: 6.1, 6.2, 6.4_

- [ ] 8. Deployment checkpoint
  - [ ] 8.1 Deploy to GitHub Pages and re-run the checklist items from task 7 against the deployed URL, confirming persistence and timer restore still work in each browser. _Requirements: 6.4, 3.6, 4.6, 5.4_

## Notes

- Task groups 1–6 are coding; group 7 is the verification checkpoint; group 8 is the deployment checkpoint.
- Subtasks 7.3 and 7.4 verify the design's Correctness Properties (Property 1: task name uniqueness; Property 2: sort reversal involution; Property 3: persistence round trip) through repeated manual flows, since the project constraints exclude a property-based test library.

## Task Dependency Graph

```json
{
  "waves": [
    { "id": 0, "tasks": ["1.1", "1.2", "1.3", "1.4"] },
    { "id": 1, "tasks": ["2.1", "2.2", "3.1", "3.2", "3.3", "3.4", "3.5", "4.1", "4.2", "4.3", "4.4", "4.5", "4.6", "4.7", "5.1", "5.2", "5.3", "5.4", "6.1"] },
    { "id": 2, "tasks": ["7.1", "7.2", "7.3", "7.4", "7.5"] },
    { "id": 3, "tasks": ["8.1"] }
  ]
}
```
