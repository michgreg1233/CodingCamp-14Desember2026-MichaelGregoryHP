# Requirements Document

## Introduction

This document specifies a "To Do List Life Dashboard" website: a single-page, client-side personal start page that combines a live clock and time-based greeting, a 25-minute focus timer, a to-do list, and quick links to favorite websites. The dashboard is built with plain HTML, one CSS file, and one vanilla JavaScript file, stores all data in the browser's Local Storage, requires no backend, and works in modern browsers and as a standalone web app suitable for GitHub Pages hosting.

## Glossary

- **Dashboard**: The single web page that hosts the greeting, focus timer, to-do list, and quick links sections described in this document.
- **Focus Timer**: The countdown component that starts at 25 minutes and supports start, stop, and reset actions.
- **Task**: A single to-do item with a text label, a unique identifier, and a done/not-done state. Duplicate tasks sharing the same task name are not permitted.
- **Sort Order**: The alphabetical ordering of the task list by task name, either ascending (A to Z) or descending (Z to A), ignoring letter case when comparing names.
- **Quick Link**: A user-managed button that opens a favorite website in a new browser tab.
- **Theme**: The visual color scheme (light or dark) applied to the whole Dashboard.
- **Local Storage**: The browser Web Storage API used to persist tasks and quick links client-side.
- **User**: The person viewing and interacting with the Dashboard in their browser.

## Requirements

### Requirement 1: Time And Greeting

**User Story:** As a user, I want the Dashboard to greet me with the current time, date, and a time-of-day greeting so that it feels personal every time I open my browser.

#### Acceptance Criteria

1.1 THE Dashboard SHALL display the current time, updating at least once per minute.

1.2 THE Dashboard SHALL display the current date.

1.3 WHEN the current hour is in the morning range, THE Dashboard SHALL display a morning greeting.

1.4 WHEN the current hour is in the afternoon range, THE Dashboard SHALL display an afternoon greeting.

1.5 WHEN the current hour is in the evening or night range, THE Dashboard SHALL display an evening or night greeting.

### Requirement 2: Focus Timer

**User Story:** As a user, I want a 25-minute focus timer with start, stop, and reset controls so that I can run focused work sessions.

#### Acceptance Criteria

2.1 THE Dashboard SHALL display the Focus Timer initialized at 25 minutes.

2.2 WHEN the User activates start, THE Dashboard SHALL count the Focus Timer down from its current remaining time.

2.3 WHEN the User activates stop, THE Dashboard SHALL pause the Focus Timer and retain the remaining time.

2.4 WHEN the User activates reset, THE Dashboard SHALL return the Focus Timer display to 25 minutes.

2.5 WHEN the Focus Timer reaches zero minutes and zero seconds, THE Dashboard SHALL display a visual completion notice and return the display to 25 minutes.

2.6 WHILE the Focus Timer is stopped or reset, THE Dashboard SHALL NOT continue counting down.

### Requirement 3: To-Do Tasks

**User Story:** As a user, I want to add, edit, complete, delete, and sort my to-do tasks by name, and have them persist between visits, so that I can manage my day without losing data.

#### Acceptance Criteria

3.1 WHEN the User submits new task text, THE Dashboard SHALL add the task to the task list with a not-done state.

3.2 WHEN the User activates edit on a task, THE Dashboard SHALL allow the User to change the task text and save the change.

3.3 WHEN the User activates the done control on a task, THE Dashboard SHALL mark the task as done and show it visually distinct from not-done tasks.

3.4 WHEN the User activates delete on a task, THE Dashboard SHALL remove the task from the task list.

3.5 WHEN a task is added, edited, completed, or deleted, THE Dashboard SHALL save the full task list to Local Storage.

3.6 WHEN the Dashboard is reopened in the same browser, THE Dashboard SHALL load and display the saved tasks from Local Storage.

3.7 IF new task text is empty or whitespace only, THE Dashboard SHALL reject the submission and NOT add a task.

3.8 THE Dashboard SHALL assign a unique identifier to every Task.

3.9 IF new or edited task text matches the name of an existing task, ignoring case and surrounding whitespace, THE Dashboard SHALL reject the duplicate and keep the task list unchanged.

3.10 THE Dashboard SHALL provide a sort control for ordering the task list by task name.

3.11 WHEN the User activates the sort control, THE Dashboard SHALL display the tasks ordered by task name according to the current Sort Order.

3.12 WHEN the User activates the sort control while the task list is already sorted, THE Dashboard SHALL reverse the Sort Order between ascending and descending.

3.13 WHEN the User changes the Sort Order, THE Dashboard SHALL save the selection to Local Storage.

3.14 WHEN the Dashboard is reopened in the same browser, THE Dashboard SHALL load the saved Sort Order and display the tasks in that order.

### Requirement 4: Quick Links

**User Story:** As a user, I want a set of my own quick link buttons that persist between visits, so that I can open my favorite websites with one click.

#### Acceptance Criteria

4.1 THE Dashboard SHALL display one button for each saved Quick Link.

4.2 WHEN the User activates a Quick Link button, THE Dashboard SHALL open the link's website in a new browser tab.

4.3 WHEN the User adds a new Quick Link with a name and URL, THE Dashboard SHALL add a corresponding button and save the link list to Local Storage.

4.4 WHEN the User deletes a Quick Link, THE Dashboard SHALL remove its button and save the updated link list to Local Storage.

4.5 WHEN the User edits an existing Quick Link's name or URL, THE Dashboard SHALL update the corresponding button and save the change to Local Storage.

4.6 WHEN the Dashboard is reopened in the same browser, THE Dashboard SHALL load and display the saved Quick Links from Local Storage.

### Requirement 5: Theme Toggle

**User Story:** As a user, I want to switch between light and dark themes and have my choice remembered, so that the Dashboard is comfortable in any lighting.

#### Acceptance Criteria

5.1 THE Dashboard SHALL provide a control for switching between a light theme and a dark theme.

5.2 WHEN the User activates the theme control, THE Dashboard SHALL apply the selected theme immediately without a page reload.

5.3 WHEN the User changes the theme, THE Dashboard SHALL save the selection to Local Storage.

5.4 WHEN the Dashboard is reopened in the same browser, THE Dashboard SHALL load and apply the saved theme from Local Storage.

### Requirement 6: Static App Delivery

**User Story:** As a user, I want the Dashboard to run as a fast, simple, static web app so that it loads quickly and works without setup.

#### Acceptance Criteria

6.1 THE Dashboard SHALL be implemented as HTML structure, one CSS file inside the css/ folder, and one vanilla JavaScript file inside the js/ folder, with no frameworks and no backend server.

6.2 THE Dashboard SHALL render a usable interface without lag noticeable to the User when tasks or Quick Links are updated.

6.3 THE Dashboard SHALL display a clean, minimal interface with clear visual hierarchy and readable typography.

6.4 THE Dashboard SHALL function in current versions of Chrome, Firefox, Edge, and Safari, including use as a standalone web app or browser extension page.
