# Design Document

## Overview

The Dashboard is a single static page composed of four independent widgets: a clock/greeting header, a focus timer, a to-do list, and a quick links panel. All state lives client-side; tasks and quick links are persisted to Local Storage on every mutation and restored on page load. The implementation is intentionally dependency-free: one `index.html`, one file in `css/`, and one file in `js/`, so it can be hosted directly on GitHub Pages or loaded as an extension page.

### Key Decisions

- **Single-file script, section-per-widget.** One vanilla JavaScript file organized into four internal modules (greeting, timer, tasks, links) plus shared storage helpers. This satisfies the folder rules while keeping widget code isolated.
- **Render-on-mutation.** Each widget keeps an in-memory model array, mutates it, persists it, then re-renders its own section of the DOM. Lists stay small (tens of items), so full-section re-render is fast and avoids DOM-diffing complexity.
- **Theme via CSS custom properties.** All colors are defined as CSS custom properties on `:root` and a `body[data-theme="dark"]` override; toggling swaps one attribute, so no page reload or per-element class changes are needed.
- **Central `store.js` helpers.** Read and write Local Storage behind two small functions with JSON parsing and corruption guards, so every widget handles storage errors the same way.
- **Case-insensitive task identity.** Task names are trimmed and compared case-insensitively for duplicate rejection, and the same normalized comparison (`localeCompare` with `sensitivity: "base"`) drives alphabetical sorting, so uniqueness and ordering use one consistent notion of a task name.
- **`setInterval`-based clock and timer.** One 1-second interval drives the clock display and the timer countdown; a timestamp-based remaining calculation avoids drift during a running session.
- **Timestamp-based timer state.** On start, record the target end time; the display derives remaining time from `Date.now()`, so a paused timer resumes exactly where it stopped.

## Architecture

```mermaid
flowchart TD
  subgraph Browser
    HTML[index.html] --> CSS[css/style.css]
    HTML --> JS[js/app.js]
    JS --> DOM[DOM sections: header / timer / tasks / links]
    JS --> LS[(Local Storage)]
  end
  LS -->|load on start| JS
  JS -->|save on mutation| LS
```

Folder layout:

```
/index.html
/css/style.css
/js/app.js
```

### Widget Diagram

```mermaid
flowchart LR
  subgraph app.js
    Greeting[Greeting module]
    Timer[Focus Timer module]
    Tasks[Task module]
    Links[Quick Link module]
    Store[Storage helpers]
  end
  Greeting --> DOM1[#greeting-section]
  Timer --> DOM2[#timer-section]
  Tasks --> DOM3[#tasks-section]
  Links --> DOM4[#links-section]
  Tasks --> Store
  Links --> Store
  Timer --> Store
```

The timer module also uses Local Storage to persist remaining time so an accidental reload does not lose a running session. (Design addition beyond requirements; harmless if omitted, but listed in tasks.)

## Components and Interfaces

### HTML structure (`index.html`)

- `<header id="greeting-section">`: containers for time, date, and greeting text.
- `<section id="timer-section">`: timer display, Start, Stop, Reset buttons, completion notice element.
- `<section id="tasks-section">`: text input, add button, sort button, `<ul id="task-list">`, task-item template rendered by JS.
- `<section id="links-section">`: name and URL inputs, add button, link edit controls, `<div id="link-grid">`.
- Script tag loads `js/app.js` with `defer`.

### `js/app.js` internal interfaces

```js
// Storage helpers (shared)
function loadState(key, fallback)   // parse JSON from Local Storage; return fallback on missing/corrupt data
function saveState(key, value)     // serialize value to Local Storage; catch quota/security errors

// Greeting module
function startClock()              // 1-second interval; updates time, date, greeting text
function greetingForHour(hour)     // returns morning/afternoon/evening/night string

// Focus Timer module
const TIMER = { durationMs, remainingMs, running, endAt }
function renderTimer()
function startTimer()              // sets endAt = Date.now() + remainingMs
function stopTimer()               // computes remainingMs from endAt; clears run state
function resetTimer()              // remainingMs = durationMs; renders 25:00
function tick()                    // if running, derive remainingMs from endAt; at zero -> completion notice + reset

// Task module
const tasks = []                    // in-memory mirror of stored tasks
let taskSortDir = 'asc'             // 'asc' | 'desc', loaded from dashboard.tasksSort
function taskNameKey(text)         // trimmed, case-insensitive comparison key for duplicate checks
function renderTasks()             // renders tasks ordered per taskSortDir using localeCompare
function sortTasks()               // orders the in-memory array by name per taskSortDir, persists, re-renders
function addTask(text)             // trims; ignores empty; rejects duplicate by taskNameKey; push {id, text, done:false}
function editTask(id, newText)     // trims; ignores empty; rejects duplicate by taskNameKey; updates text
function toggleTask(id)            // flips done
function deleteTask(id)            // removes item
function persistTasks()            // saveState('dashboard.tasks', tasks)
function persistTaskSort()         // saveState('dashboard.tasksSort', taskSortDir)

// Quick Link module
const links = []                    // in-memory mirror of stored links
function renderLinks()
function addLink(name, url)        // normalizes URL; push {id, name, url}
function editLink(id, name, url)
function deleteLink(id)
function persistLinks()            // saveState('dashboard.links', links)

// Entry point
function init()                    // load state, render all widgets, bind events, start clock
document.addEventListener('DOMContentLoaded', init)
```

### Event binding

Each module binds its own listeners inside `init`. Task edit uses a prompt-free inline flow: an Edit button swaps the task label for a text input with Save/Cancel. The task sort button toggles `taskSortDir` between `'asc'` and `'desc'`, then calls `sortTasks()`. Link editing uses the same inline pattern on the link card. Quick Link buttons are rendered as `<a>` elements with `target="_blank"` and `rel="noopener noreferrer"`.

## Data Models

Local Storage keys (single shared prefix to avoid collisions):

- `dashboard.tasks`: JSON array of `{ "id": string, "text": string, "done": boolean }`
- `dashboard.tasksSort`: JSON string, `"asc"` or `"desc"`, written whenever the User toggles the sort control.
- `dashboard.links`: JSON array of `{ "id": string, "name": string, "url": string }`
- `dashboard.timer`: JSON object `{ "remainingMs": number, "endAt": number|null }` written on every timer state change.

IDs are generated as `Date.now().toString(36) + Math.random().toString(36).slice(2, 7)`, unique enough for a client-side list. URLs are normalized with a `https://` prefix when the user omits a scheme. Time and date are formatted with `Intl.DateTimeFormat` for locale-appropriate output across browsers.

## Error Handling

- **Missing or corrupt Local Storage data:** `loadState` returns the fallback (empty arrays, default timer) and the app continues rather than crashing.
- **Storage write failures (quota, disabled storage):** `saveState` catches the exception; the UI continues working with in-memory state for the session.
- **Empty task text:** `addTask` and `editTask` trim input and return without mutating when the result is empty (Requirement 3.7).
- **Duplicate task names:** `addTask` and `editTask` compare the trimmed, case-insensitive task name against existing tasks via `taskNameKey`; a match returns without mutating the list (Requirement 3.9).
- **Empty or invalid link input:** `addLink`/`editLink` require both a non-empty name and a URL; invalid submissions are ignored and inputs are left for correction.
- **Timer completion:** `tick` displays a visible completion notice and returns the display to 25:00 (Requirement 2.5); no audio or browser notification is used.

## Testing Strategy

No test framework is required by the constraints, so validation is a manual test checklist executed against a local static server and after GitHub Pages deployment, in Chrome, Firefox, Edge, and Safari:

- Clock shows correct time/date; greeting changes when system time is shifted across morning, afternoon, evening, and night ranges.
- Timer: start counts down, stop freezes and retains remaining time, reset returns to 25:00, running to zero shows the notice and resets.
- Tasks: add, edit, toggle done, delete, reload persistence, empty-input rejection.
- Task uniqueness: adding a task whose name matches an existing task ignoring case and whitespace is rejected for both add and edit; the list stays unchanged.
- Task sorting: activating the sort control orders tasks alphabetically by name; a second activation reverses the order; the chosen order survives a reload.
- Links: add opens site in a new tab, edit updates the button, delete removes it, reload persistence.
- Theme: toggling applies light or dark mode immediately without a reload, and the choice survives a reload.
- Console stays free of errors during all flows; reload mid-session restores timer state.

Requirements traceability: the checklist items map one-to-one to acceptance criteria 1.1–6.4.

## Correctness Properties

Formal property-based test tooling is not required by the project constraints, so these properties are verified through the manual checklist and repeated-flow repetition rather than a generator library. They are stated universally so they can later be automated if a test framework is added.

### Property 1: Task Name Uniqueness

For every task list reachable by any sequence of add, edit, and delete operations, no two stored tasks share the same trimmed, case-insensitive name, and every task carries a distinct identifier (Requirement 3.8). **Validates: Requirements 3.9**

### Property 2: Sort Reversal Involution

For every task list, sorting by name in one direction and then sorting again in the same direction yields the identical display order, and toggling the sort control twice restores the original direction while leaving the set of tasks unchanged (Requirement 3.11). **Validates: Requirements 3.12**

### Property 3: Persistence Round Trip

For every mutation of tasks, quick links, sort order, or theme, saving state to Local Storage and reloading the page reproduces the same tasks, quick links, sort order, and theme (Requirements 3.5, 3.6, 3.13, 3.14, 4.3, 4.4, 4.5, 4.6, 5.3, and 5.4). **Validates: Requirements 5.4**

## Requirements Coverage

- Requirement 1 (Time And Greeting): Greeting module, `startClock`, `greetingForHour` — criteria 1.1–1.5.
- Requirement 2 (Focus Timer): Timer module with timestamp-based countdown — criteria 2.1–2.6.
- Requirement 3 (To-Do Tasks): Task module plus storage helpers, `taskNameKey` duplicate rejection, `taskSortDir`/`sortTasks` ordering, persisted sort key — criteria 3.1–3.14.
- Requirement 4 (Quick Links): Link module plus storage helpers — criteria 4.1–4.6.
- Requirement 5 (Theme Toggle): CSS custom properties with the `body[data-theme]` attribute swap — criteria 5.1–5.4.
- Requirement 6 (Static App Delivery): single-file layout, render-on-mutation rendering, minimal CSS hierarchy — criteria 6.1–6.4.
