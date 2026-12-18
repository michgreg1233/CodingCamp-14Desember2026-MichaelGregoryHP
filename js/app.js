/* To Do Life Dashboard - js/app.js
 * Vanilla JavaScript, no frameworks. One file, section-per-widget.
 */

/* ============================================================
 * Storage helpers (shared)
 * ========================================================== */

function loadState(key, fallback) {
  try {
    const raw = window.localStorage.getItem(key);
    if (raw === null) {
      return fallback;
    }
    return JSON.parse(raw);
  } catch (err) {
    return fallback;
  }
}

function saveState(key, value) {
  try {
    window.localStorage.setItem(key, JSON.stringify(value));
  } catch (err) {
    /* storage unavailable or quota exceeded: keep in-memory state */
  }
}

/* ============================================================
 * Greeting module
 * ========================================================== */

function renderClock() {
  const now = new Date();
  const timeText = new Intl.DateTimeFormat(undefined, {
    hour: '2-digit',
    minute: '2-digit',
    second: '2-digit'
  }).format(now);
  const dateText = new Intl.DateTimeFormat(undefined, {
    weekday: 'long',
    year: 'numeric',
    month: 'long',
    day: 'numeric'
  }).format(now);

  document.getElementById('clock-time').textContent = timeText;
  document.getElementById('clock-date').textContent = dateText;
  document.getElementById('greeting-text').textContent =
    greetingForHour(now.getHours());
}

function startClock() {
  renderClock();
  window.setInterval(function onSecond() {
    renderClock();
    tick(); // shared interval: clock display + timer countdown
  }, 1000);
}

function greetingForHour(hour) {
  if (hour >= 5 && hour < 12) {
    return 'Good morning!';
  }
  if (hour >= 12 && hour < 18) {
    return 'Good afternoon!';
  }
  if (hour >= 18 && hour < 22) {
    return 'Good evening!';
  }
  return 'Good night!';
}

/* ============================================================
 * Focus Timer module
 * ========================================================== */

const TIMER = {
  durationMs: 25 * 60 * 1000,
  remainingMs: 25 * 60 * 1000,
  running: false,
  endAt: null
};

function persistTimer() {
  saveState('dashboard.timer', {
    remainingMs: TIMER.remainingMs,
    endAt: TIMER.endAt
  });
}

function renderTimer() {
  const totalSeconds = Math.max(0, Math.ceil(TIMER.remainingMs / 1000));
  const minutes = String(Math.floor(totalSeconds / 60)).padStart(2, '0');
  const seconds = String(totalSeconds % 60).padStart(2, '0');
  document.getElementById('timer-display').textContent = minutes + ':' + seconds;
}

function showTimerNotice(show) {
  document.getElementById('timer-notice').hidden = !show;
}

function startTimer() {
  TIMER.endAt = Date.now() + TIMER.remainingMs;
  TIMER.running = true;
  showTimerNotice(false);
  renderTimer();
  persistTimer();
}

function stopTimer() {
  if (TIMER.running) {
    TIMER.remainingMs = Math.max(0, TIMER.endAt - Date.now());
  }
  TIMER.running = false;
  TIMER.endAt = null;
  renderTimer();
  persistTimer();
}

function resetTimer() {
  TIMER.running = false;
  TIMER.endAt = null;
  TIMER.remainingMs = TIMER.durationMs;
  showTimerNotice(false);
  renderTimer();
  persistTimer();
}

function tick() {
  if (!TIMER.running) {
    return; // never count down while stopped or reset (Requirement 2.6)
  }
  TIMER.remainingMs = Math.max(0, TIMER.endAt - Date.now());
  renderTimer();
  persistTimer();
  if (TIMER.remainingMs <= 0) {
    TIMER.running = false;
    TIMER.endAt = null;
    TIMER.remainingMs = TIMER.durationMs;
    showTimerNotice(true);
    renderTimer();
    persistTimer();
  }
}

function restoreTimer() {
  const saved = loadState('dashboard.timer', null);
  if (saved && typeof saved === 'object') {
    const remaining = Number(saved.remainingMs);
    const endAt = Number(saved.endAt);
    if (Number.isFinite(endAt) && saved.endAt !== null && endAt > Date.now()) {
      // A running session survived the reload: resume it.
      TIMER.running = true;
      TIMER.endAt = endAt;
      TIMER.remainingMs = Math.max(0, endAt - Date.now());
    } else {
      TIMER.running = false;
      TIMER.endAt = null;
      TIMER.remainingMs = Number.isFinite(remaining)
        ? Math.min(Math.max(remaining, 0), TIMER.durationMs)
        : TIMER.durationMs;
    }
  }
  renderTimer();
}

/* ============================================================
 * Task module
 * ========================================================== */

const tasks = [];            // in-memory mirror of stored tasks
let taskSortDir = 'asc';     // 'asc' | 'desc', loaded from dashboard.tasksSort

function taskNameKey(text) {
  // Trimmed, case-insensitive comparison key for duplicate checks (3.9).
  return String(text == null ? '' : text).trim().toLowerCase();
}

function createTaskId() {
  // Unique identifier for every task (3.8).
  return Date.now().toString(36) + Math.random().toString(36).slice(2, 7);
}

function findTask(id) {
  return tasks.find(function (t) {
    return t.id === id;
  });
}

function isDuplicateName(nameKey, ignoreId) {
  return tasks.some(function (t) {
    return t.id !== ignoreId && taskNameKey(t.text) === nameKey;
  });
}

function showTaskFeedback(message) {
  const el = document.getElementById('task-feedback');
  if (el) {
    el.textContent = message;
  }
}

function clearTaskFeedback() {
  showTaskFeedback('');
}

function compareTaskNames(a, b) {
  const result = String(a.text).localeCompare(String(b.text), undefined, {
    sensitivity: 'base'
  });
  return taskSortDir === 'desc' ? -result : result;
}

function renderTasks() {
  const list = document.getElementById('task-list');
  list.textContent = '';
  const ordered = tasks.slice().sort(compareTaskNames);
  ordered.forEach(function (task) {
    list.appendChild(renderTaskItem(task));
  });
}

function renderTaskItem(task) {
  const li = document.createElement('li');
  li.className = 'task-item' + (task.done ? ' done' : '');
  li.dataset.taskId = task.id;

  const doneToggle = document.createElement('button');
  doneToggle.type = 'button';
  doneToggle.className = 'task-done-toggle';
  doneToggle.textContent = task.done ? 'Undo' : 'Done';
  doneToggle.addEventListener('click', function () {
    toggleTask(task.id);
  });
  li.appendChild(doneToggle);

  const label = document.createElement('span');
  label.className = 'task-text';
  label.textContent = task.text;
  li.appendChild(label);

  const editButton = document.createElement('button');
  editButton.type = 'button';
  editButton.className = 'task-edit';
  editButton.textContent = 'Edit';
  editButton.addEventListener('click', function () {
    startTaskEdit(li, task);
  });
  li.appendChild(editButton);

  const deleteButton = document.createElement('button');
  deleteButton.type = 'button';
  deleteButton.className = 'task-delete';
  deleteButton.textContent = 'Delete';
  deleteButton.addEventListener('click', function () {
    deleteTask(task.id);
  });
  li.appendChild(deleteButton);

  return li;
}

function startTaskEdit(li, task) {
  // Inline edit flow: swap the label for an input with Save/Cancel (3.2).
  const label = li.querySelector('.task-text');
  const editButton = li.querySelector('.task-edit');
  if (!label || editButton.disabled) {
    return;
  }
  editButton.disabled = true;
  editButton.hidden = true;

  const input = document.createElement('input');
  input.type = 'text';
  input.className = 'task-edit-input';
  input.value = task.text;
  label.hidden = true;
  li.insertBefore(input, label);

  const saveButton = document.createElement('button');
  saveButton.type = 'button';
  saveButton.className = 'task-edit-save';
  saveButton.textContent = 'Save';

  const cancelButton = document.createElement('button');
  cancelButton.type = 'button';
  cancelButton.className = 'task-edit-cancel';
  cancelButton.textContent = 'Cancel';

  li.insertBefore(saveButton, editButton);
  li.insertBefore(cancelButton, editButton);

  saveButton.addEventListener('click', function () {
    editTask(task.id, input.value);
  });
  cancelButton.addEventListener('click', function () {
    renderTasks(); // discard the edit and redraw the item
  });
  input.addEventListener('keydown', function (event) {
    if (event.key === 'Enter') {
      editTask(task.id, input.value);
    } else if (event.key === 'Escape') {
      renderTasks();
    }
  });

  input.focus();
  input.select();
}

function sortTasks() {
  // Order the in-memory array by name per taskSortDir, persist, re-render.
  tasks.sort(compareTaskNames);
  persistTasks();
  renderTasks();
}

function addTask(text) {
  const trimmed = String(text == null ? '' : text).trim();
  if (!trimmed) {
    showTaskFeedback('A task needs some text.'); // reject empty (3.7)
    return false;
  }
  if (isDuplicateName(taskNameKey(trimmed))) {
    showTaskFeedback('That task already exists.'); // reject duplicate (3.9)
    return false;
  }
  clearTaskFeedback();
  tasks.push({ id: createTaskId(), text: trimmed, done: false });
  persistTasks();
  renderTasks();
  return true;
}

function editTask(id, newText) {
  const task = findTask(id);
  const trimmed = String(newText == null ? '' : newText).trim();
  if (!task) {
    return false;
  }
  if (!trimmed) {
    showTaskFeedback('A task needs some text.');
    return false;
  }
  if (isDuplicateName(taskNameKey(trimmed), id)) {
    showTaskFeedback('That task already exists.');
    return false;
  }
  clearTaskFeedback();
  task.text = trimmed;
  persistTasks();
  renderTasks();
  return true;
}

function toggleTask(id) {
  const task = findTask(id);
  if (!task) {
    return;
  }
  task.done = !task.done;
  persistTasks();
  renderTasks();
}

function deleteTask(id) {
  const index = tasks.findIndex(function (t) {
    return t.id === id;
  });
  if (index === -1) {
    return;
  }
  tasks.splice(index, 1);
  persistTasks();
  renderTasks();
}

function persistTasks() {
  saveState('dashboard.tasks', tasks);
}

function persistTaskSort() {
  saveState('dashboard.tasksSort', taskSortDir);
}

function renderTaskSortButton() {
  const button = document.getElementById('task-sort');
  if (button) {
    button.textContent = taskSortDir === 'desc' ? 'Sort Z–A' : 'Sort A–Z';
    button.setAttribute('aria-pressed', String(taskSortDir === 'desc'));
  }
}

function toggleTaskSortDir() {
  taskSortDir = taskSortDir === 'asc' ? 'desc' : 'asc'; // reverse order (3.12)
  persistTaskSort();                                     // save selection (3.13)
  renderTaskSortButton();
  sortTasks();                                           // reorder display (3.11)
}

function restoreTasks() {
  const saved = loadState('dashboard.tasks', []);
  if (Array.isArray(saved)) {
    saved.forEach(function (item) {
      if (
        item &&
        typeof item === 'object' &&
        typeof item.text === 'string' &&
        item.text.trim() &&
        !isDuplicateName(taskNameKey(item.text))
      ) {
        tasks.push({
          id: typeof item.id === 'string' && item.id ? item.id : createTaskId(),
          text: item.text,
          done: Boolean(item.done)
        });
      }
    });
  }
  const savedDir = loadState('dashboard.tasksSort', 'asc');
  taskSortDir = savedDir === 'desc' ? 'desc' : 'asc';
  sortTasks();
  renderTaskSortButton();
}

/* ============================================================
 * Quick Link module
 * ========================================================== */

const links = [];            // in-memory mirror of stored links

function createLinkId() {
  return Date.now().toString(36) + Math.random().toString(36).slice(2, 7);
}

function findLink(id) {
  return links.find(function (l) {
    return l.id === id;
  });
}

function normalizeLinkUrl(url) {
  // Prefix https:// when the scheme is missing (design: URL normalization).
  const trimmed = String(url == null ? '' : url).trim();
  if (!trimmed) {
    return '';
  }
  if (/^[a-zA-Z][a-zA-Z0-9+.-]*:/.test(trimmed)) {
    return trimmed;
  }
  return 'https://' + trimmed;
}

function renderLinks() {
  const grid = document.getElementById('link-grid');
  grid.textContent = '';
  links.forEach(function (link) {
    grid.appendChild(renderLinkCard(link));
  });
}

function renderLinkCard(link) {
  const card = document.createElement('div');
  card.className = 'link-card';
  card.dataset.linkId = link.id;

  // The quick link button itself: opens the site in a new tab (4.1, 4.2).
  const anchor = document.createElement('a');
  anchor.className = 'link-btn';
  anchor.href = link.url;
  anchor.target = '_blank';
  anchor.rel = 'noopener noreferrer';
  anchor.textContent = link.name;
  card.appendChild(anchor);

  const controls = document.createElement('div');
  controls.className = 'link-controls';

  const editButton = document.createElement('button');
  editButton.type = 'button';
  editButton.className = 'link-edit';
  editButton.textContent = 'Edit';
  editButton.addEventListener('click', function () {
    startLinkEdit(card, link);
  });
  controls.appendChild(editButton);

  const deleteButton = document.createElement('button');
  deleteButton.type = 'button';
  deleteButton.className = 'link-delete';
  deleteButton.textContent = 'Delete';
  deleteButton.addEventListener('click', function () {
    deleteLink(link.id);
  });
  controls.appendChild(deleteButton);

  card.appendChild(controls);
  return card;
}

function startLinkEdit(card, link) {
  // Inline edit flow: swap the card content for name/URL inputs with
  // Save/Cancel, mirroring the task edit pattern (4.5).
  card.textContent = '';

  const fields = document.createElement('div');
  fields.className = 'link-edit-fields';

  const nameInput = document.createElement('input');
  nameInput.type = 'text';
  nameInput.className = 'link-edit-name';
  nameInput.value = link.name;

  const urlInput = document.createElement('input');
  urlInput.type = 'text';
  urlInput.className = 'link-edit-url';
  urlInput.value = link.url;

  fields.appendChild(nameInput);
  fields.appendChild(urlInput);

  const controls = document.createElement('div');
  controls.className = 'link-controls';

  const saveButton = document.createElement('button');
  saveButton.type = 'button';
  saveButton.className = 'link-edit-save';
  saveButton.textContent = 'Save';

  const cancelButton = document.createElement('button');
  cancelButton.type = 'button';
  cancelButton.className = 'link-edit-cancel';
  cancelButton.textContent = 'Cancel';

  controls.appendChild(cancelButton);
  controls.appendChild(saveButton);

  card.appendChild(fields);
  card.appendChild(controls);

  function save() {
    editLink(link.id, nameInput.value, urlInput.value);
  }

  saveButton.addEventListener('click', save);
  cancelButton.addEventListener('click', function () {
    renderLinks(); // discard the edit and redraw the card
  });
  nameInput.addEventListener('keydown', function (event) {
    if (event.key === 'Enter') {
      save();
    } else if (event.key === 'Escape') {
      renderLinks();
    }
  });
  urlInput.addEventListener('keydown', function (event) {
    if (event.key === 'Enter') {
      save();
    } else if (event.key === 'Escape') {
      renderLinks();
    }
  });

  nameInput.focus();
  nameInput.select();
}

function addLink(name, url) {
  const trimmedName = String(name == null ? '' : name).trim();
  const normalizedUrl = normalizeLinkUrl(url);
  if (!trimmedName || !normalizedUrl) {
    // Reject empty name or URL; leave inputs for correction (4.3).
    return false;
  }
  links.push({ id: createLinkId(), name: trimmedName, url: normalizedUrl });
  persistLinks();
  renderLinks();
  return true;
}

function editLink(id, name, url) {
  const link = findLink(id);
  if (!link) {
    return false;
  }
  const trimmedName = String(name == null ? '' : name).trim();
  const normalizedUrl = normalizeLinkUrl(url);
  if (!trimmedName || !normalizedUrl) {
    return false; // reject empty name or URL without mutating
  }
  link.name = trimmedName;
  link.url = normalizedUrl;
  persistLinks();
  renderLinks();
  return true;
}

function deleteLink(id) {
  const index = links.findIndex(function (l) {
    return l.id === id;
  });
  if (index === -1) {
    return;
  }
  links.splice(index, 1);
  persistLinks();
  renderLinks();
}

function persistLinks() {
  saveState('dashboard.links', links);
}

function restoreLinks() {
  const saved = loadState('dashboard.links', []);
  if (Array.isArray(saved)) {
    saved.forEach(function (item) {
      if (
        item &&
        typeof item === 'object' &&
        typeof item.name === 'string' &&
        item.name.trim() &&
        typeof item.url === 'string' &&
        item.url.trim()
      ) {
        links.push({
          id: typeof item.id === 'string' && item.id ? item.id : createLinkId(),
          name: item.name,
          url: item.url
        });
      }
    });
  }
  renderLinks();
}

/* ============================================================
 * Theme module
 * ========================================================== */

let theme = 'light';         // 'light' | 'dark', loaded from dashboard.theme

function applyTheme(next) {
  theme = next === 'dark' ? 'dark' : 'light';
  if (theme === 'dark') {
    document.body.setAttribute('data-theme', 'dark');
  } else {
    document.body.removeAttribute('data-theme');
  }
  renderThemeButton();
}

function persistTheme() {
  saveState('dashboard.theme', theme);
}

function renderThemeButton() {
  const button = document.getElementById('theme-toggle');
  if (button) {
    button.textContent = theme === 'dark' ? 'Light theme' : 'Dark theme';
    button.setAttribute('aria-pressed', String(theme === 'dark'));
  }
}

function toggleTheme() {
  applyTheme(theme === 'dark' ? 'light' : 'dark'); // apply immediately, no reload (5.2)
  persistTheme();                                  // save selection (5.3)
}

function restoreTheme() {
  applyTheme(loadState('dashboard.theme', 'light')); // apply saved theme (5.4)
}

/* ============================================================
 * Entry point
 * ========================================================== */

function init() {
  // Theme module (task 6.1): apply the saved theme before widgets render.
  restoreTheme();
  document.getElementById('theme-toggle').addEventListener('click', toggleTheme);

  // Greeting / clock module (tasks 2.1, 2.2).
  startClock();

  // Focus Timer module (tasks 3.1-3.5).
  restoreTimer();
  document.getElementById('timer-start').addEventListener('click', startTimer);
  document.getElementById('timer-stop').addEventListener('click', stopTimer);
  document.getElementById('timer-reset').addEventListener('click', resetTimer);

  // Task module (tasks 4.1-4.7).
  restoreTasks();
  document.getElementById('task-sort').addEventListener('click', toggleTaskSortDir);
  document.getElementById('task-add').addEventListener('click', function () {
    addTask(document.getElementById('task-input').value);
    document.getElementById('task-input').value = '';
    document.getElementById('task-input').focus();
  });
  document.getElementById('task-input').addEventListener('keydown', function (event) {
    if (event.key === 'Enter') {
      addTask(document.getElementById('task-input').value);
      document.getElementById('task-input').value = '';
    }
  });
  // Quick Link module (tasks 5.1-5.4).
  restoreLinks();
  document.getElementById('link-add').addEventListener('click', function () {
    const nameInput = document.getElementById('link-name');
    const urlInput = document.getElementById('link-url');
    if (addLink(nameInput.value, urlInput.value)) {
      nameInput.value = '';
      urlInput.value = '';
      nameInput.focus();
    } // invalid input is left in place for correction
  });
  ['link-name', 'link-url'].forEach(function (inputId) {
    document.getElementById(inputId).addEventListener('keydown', function (event) {
      if (event.key === 'Enter') {
        document.getElementById('link-add').click();
      }
    });
  });
}

document.addEventListener('DOMContentLoaded', init);
