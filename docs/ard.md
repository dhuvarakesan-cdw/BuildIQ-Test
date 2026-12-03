> **Baseline excerpt:** The supplied baseline ends mid-line in `ARD-API-001`. This revision updates the supplied text and specifies the edit behavior at the storage boundary. The omitted remainder is needed to verify the exact storage key and record format.

# Architecture Requirements Document (ARD)

> Replace all `<PLACEHOLDER>` values. Every material architecture decision or constraint should have a stable ID that feature specifications can reference.

## Document Metadata

- **Product/Application:** Personal Task Management Application
- **Document ID:** ARD-PTMA
- **Version:** 0.3
- **Status:** Draft
- **Architecture Owner:** TBD — see ARC-OQ-001
- **Contributors:** Product Owner TBD, Engineering Lead TBD
- **Last Updated:** 2026-11-26
- **Reference PRD:** `PRD.md`

---

## 1. Architecture Summary

The Personal Task Management Application will be a static, browser-only React MVP built with Vite, React, and TypeScript. It will provide personal task creation, viewing, filtering, editing, overdue identification, responsive layout, and basic accessible interactions for individual employees. The title, description, due date, priority, and completion status of saved active or completed tasks can be edited. Changes take effect only after a successful Save; Cancel discards unsaved changes. Saved tasks cannot be deleted in the application.

The architecture intentionally avoids backend services, account management, authentication, synchronization, collaboration, notifications, and analytics. Task state will be managed in the React client and persisted to browser `localStorage` through a dedicated storage adapter. The app will be deployed as static assets to Netlify or Vercel, with the final provider TBD. CI will build, lint, typecheck, test, run accessibility checks, scan dependencies, and generate an SBOM for release artifacts.

Key drivers are the 2-week MVP constraint, small-business operational simplicity, local data privacy, and reliable completion of the core task flows during manual usability testing.

## 2. Architecture Drivers

- PRD-FR-001 — Users must be able to create personal tasks with title, description, due date, priority, and completion status.
- PRD-FR-002 — Users must be able to view tasks in a single list and filter by all, active, and completed. Saved tasks cannot be deleted.
- PRD-FR-006 — Task data must persist locally in browser storage with no backend, login, or authentication. Saved edits must survive a refresh without duplicating the task.
- PRD-FR-007 — Active overdue tasks should be visually distinguished.
- PRD-FR-008 — Users must be able to edit all five task fields on saved active and completed tasks. Only a successful Save applies changes; Cancel discards the draft.
- PRD-NFR-001 — Core flows, including editing, must support labeled controls and keyboard operation.
- PRD-NFR-002 — The app, including edit fields and actions, must be usable on desktop and mobile-width browsers without horizontal scrolling.
- PRD-NFR-003 — Task data must remain in browser local storage and must not be sent to backend services, including during editing.
- CON-001 — The MVP is for a small business context and should avoid unnecessary operational complexity.
- CON-002 — The application must be React-based.
- CON-003 — The initial release must use browser local storage only, with no backend, user accounts, or authentication.
- CON-004 — The MVP target release expectation is within 2 weeks.
- CON-005 — Collaboration, assignments, notifications, reporting, manager workflows, external customer use, and team shared boards are out of scope.

## 3. Architecture Principles

1. Prefer the simplest browser-only design that satisfies the MVP requirements.
2. Keep task data local to the user’s browser profile and do not transmit task content to backend systems.
3. Reuse established repository and platform patterns where appropriate.
4. Keep presentation, orchestration, domain, integration, and persistence concerns separated.
5. Make core task flows testable through isolated domain utilities, state hooks, and storage adapters.
6. Preserve accessibility and responsive behavior as first-class implementation constraints rather than final polish.

## 4. System Context

### 4.1 Actors

- Individual Employee — Uses the React app in a browser to create, view, filter, and edit personal tasks.
- Browser Runtime — Executes the static React application and provides `localStorage` for task persistence.
- Static Hosting Provider — Serves the compiled application assets over HTTPS.
- CI/CD System — Builds, tests, scans, packages, and deploys static assets.

### 4.2 External Systems

| ID | System | Purpose | Interface | Owner |
|---|---|---|---|---|
| EXT-001 | Browser `localStorage` | Persist task data within the current browser profile | Browser Storage API | Browser vendor and user device owner |
| EXT-002 | Static hosting provider, Netlify or Vercel | Serve compiled static assets for preview and production environments | REST/static asset delivery | Provider TBD — see ARC-OQ-002 |
| EXT-003 | CI/CD platform | Run build, lint, typecheck, tests, scans, SBOM generation, and deployment | Pipeline | Engineering Lead TBD — see ARC-OQ-001 |

## 5. Technology Stack

| Layer | Technology | Version/Constraint | Rationale |
|---|---|---|---|
| Frontend | React with TypeScript | React version TBD by project setup; TypeScript required | Satisfies React mandate and improves maintainability for task models and validation |
| Build Tooling | Vite | Version TBD by project setup | Fast static React build suitable for a 2-week MVP |
| UI Styling | Plain React components with lightweight CSS modules or app CSS | No full component library required for MVP | Minimizes dependency and design-system overhead while supporting responsive layout |
| Backend | None | Backend services, user accounts, authentication, and APIs are out of scope | Enforces PRD local-only architecture and reduces operational complexity |
| Data | Browser `localStorage` | One user per browser profile; no cross-device sync | Directly satisfies local persistence and privacy requirements |
| Hosting | Netlify or Vercel static hosting | Final provider TBD; HTTPS required | Simple static hosting with preview and production workflows |
| CI/CD | Repository pipeline | Must run build, lint, typecheck, tests, accessibility checks, dependency scan, and SBOM generation | Creates release confidence without introducing backend operations |

## 6. Logical Architecture

### 6.1 Components

#### COMP-001 — Static React Application Shell

- **Responsibility:** Bootstraps the React application, wires top-level layout, loads task state, and composes task management components.
- **Inputs:** Browser page load, compiled static assets, user interactions.
- **Outputs:** Rendered application UI and calls to task state actions.
- **Dependencies:** COMP-002, COMP-003, COMP-004, COMP-005, EXT-002.
- **Repository Area:** `src/App.tsx` and `src/main.tsx`.

#### COMP-002 — Task UI Components

- **Responsibility:** Render the task creation form, task list, filters, validation messages, empty states, and overdue indicators. Provide an Edit action for saved active and completed tasks. Initialize a transient draft from the selected task’s five saved field values and keep draft changes separate from the saved list. Provide labeled edit fields and keyboard-operable Save and Cancel controls usable at desktop and mobile widths without horizontal scrolling. Display validation or persistence errors without discarding the draft (PRD-FR-001, PRD-FR-002, PRD-FR-007, PRD-FR-008, PRD-NFR-001, PRD-NFR-002).
- **Inputs:** Task view model, filter state, validation results, edit save result, user events.
- **Outputs:** Create and filter commands, and an update command carrying the selected task identity and draft values on Save. Cancel discards the draft without issuing an update.
- **Dependencies:** COMP-003, COMP-004.
- **Repository Area:** `src/components/`.

#### COMP-003 — Task State Hook

- **Responsibility:** Own client-side task collection state, expose create, filter, and update commands, and coordinate validation and persistence. Creation appends a task with its selected completion status. An update targets an existing record by stable task identity, not by title or filtered row position, and replaces that record without changing its identity, appending a duplicate, or changing other records. Publish the edited collection only after persistence succeeds. No command removes saved records (PRD-FR-001, PRD-FR-002, PRD-FR-006, PRD-FR-008).
- **Inputs:** UI commands, persisted task records from COMP-005.
- **Outputs:** Current tasks, active filter, validation state, persistence writes, and update success or failure.
- **Dependencies:** COMP-004, COMP-005.
- **Repository Area:** `src/hooks/useTasks.ts`.

#### COMP-004 — Task Domain Utilities

- **Responsibility:** Define task types, shared creation and edit validation rules, filter logic, and overdue calculation using the currently saved completion status and due date. Reject an empty title and allow a missing due date, including when an existing date is cleared (PRD-FR-001, PRD-FR-002, PRD-FR-007, PRD-FR-008).
- **Inputs:** Task records, current date, user-provided task fields, filter selection.
- **Outputs:** Validated task objects, filtered task lists, overdue flags, domain errors.
- **Dependencies:** None.
- **Repository Area:** `src/domain/task.ts`.

#### COMP-005 — Local Storage Adapter

- **Responsibility:** Serialize, deserialize, read, and write task data in browser `localStorage` behind a narrow interface. Persist the collection after a creation or validated update using the same storage key and record format. Return write failures to the caller; do not persist drafts (PRD-FR-006, PRD-FR-008, PRD-NFR-003).
- **Inputs:** Task collection from COMP-003 and browser storage availability.
- **Outputs:** Persisted task collection or recoverable persistence errors.
- **Dependencies:** EXT-001.
- **Repository Area:** `src/storage/localTaskStorage.ts`.

#### COMP-006 — Static Deployment Pipeline

- **Responsibility:** Build, validate, scan, generate SBOM artifacts, and deploy static assets to preview and production hosting.
- **Inputs:** Repository changes, CI secrets for hosting deployment, dependency manifest.
- **Outputs:** Preview deployment, production deployment, build artifacts, scan results, SBOM.
- **Dependencies:** EXT-002, EXT-003.
- **Repository Area:** `.github/workflows/` or provider-equivalent CI configuration.

### 6.2 Data Flow

1. Individual Employee loads the application from EXT-002 into the browser runtime.
2. COMP-001 initializes the app and asks COMP-003 to load existing tasks.
3. COMP-003 calls COMP-005 to read serialized task data from EXT-001.
4. COMP-005 deserializes stored data and returns task records to COMP-003.
5. COMP-002 sends create and filter commands to COMP-003 based on user interaction. When the employee opens an edit, COMP-002 copies the selected task’s saved field values into a draft. Cancel drops the draft without a write; Save submits the draft and task identity to COMP-003.
6. COMP-003 uses COMP-004 to validate new tasks and edits and to derive the filtered list from saved task values. An invalid edit displays a validation message without changing the task or writing to storage.
7. On valid creation, COMP-003 appends the new task to React state and calls COMP-005 to persist the collection to EXT-001. For a valid edit, COMP-003 prepares a collection with the targeted record replaced and calls COMP-005 before publishing the updated collection to React state. On write failure, the saved values remain in the list, the edit stays open, and COMP-002 displays an error. Viewing, filtering, and editing a draft do not write to storage.
8. COMP-002 renders the current filtered task list, validation messages, empty states, and overdue indicators. After a successful edit, it closes the editor and renders the list under the current filter using the updated saved values. A status change moves the task to its new status filter while keeping it under all; changes to due date or status are reflected in the overdue indicator.
9. No task data is transmitted to backend APIs, analytics services, or external task systems.

## 7. Architecture Decisions

### ARD-DEC-001 — Use a Static Browser-Only React Architecture

- **Status:** Accepted
- **Related Requirements:** PRD-FR-001, PRD-FR-002, PRD-FR-006, PRD-FR-008, PRD-NFR-003

**Decision**

Build the MVP as a static React application with no backend services, no user accounts, no authentication, and no server-side task API.

**Rationale**

The PRD requires a simple React-based MVP with browser local storage only. A static browser-only architecture minimizes delivery risk for the 2-week target and avoids unnecessary small-business operational complexity.

**Consequences**

- Lower hosting and operations complexity.
- Task data is not synchronized across devices or browser profiles.
- Backend-backed collaboration, reporting, notifications, authentication, and manager workflows remain out of scope.

**Alternatives Considered**

- Backend API with database and authentication — not selected because CON-003 excludes backend services and accounts.
- Next.js server-rendered application — not selected because server capabilities are unnecessary for a local-only MVP.

### ARD-DEC-002 — Use Vite, React, and TypeScript

- **Status:** Accepted
- **Related Requirements:** PRD-FR-001, PRD-FR-006, PRD-NFR-001, PRD-NFR-002

**Decision**

Use Vite with React and TypeScript as the frontend project stack.

**Rationale**

Vite supports fast local development and static builds. TypeScript provides stronger modeling for task entities, validation, persistence contracts, and component props without adding backend complexity.

**Consequences**

- Developers must maintain type definitions for tasks and domain utilities.
- CI must include TypeScript typechecking as a blocking release check.

**Alternatives Considered**

- Vite with JavaScript — not selected because it provides less compile-time protection for task data shapes.
- Create React App — not selected because Vite is lighter and more current for static React MVPs.
- Next.js static export — not selected because routing and framework features are not needed for the MVP.

### ARD-DEC-003 — Separate UI, State, Domain, and Persistence Concerns

- **Status:** Accepted
- **Related Requirements:** PRD-FR-001, PRD-FR-002, PRD-FR-007, PRD-FR-008, PRD-NFR-001, PRD-NFR-002

**Decision**

Structure the app with plain React UI components, a task state hook, task domain utilities, and a local storage adapter. Keep edit drafts in the UI and use the existing hook, domain utilities, and adapter to validate and commit edits only on Save. Derive list membership and overdue indicators from saved values, not draft values.

**Rationale**

This separation keeps the app simple while making validation, filtering, overdue logic, and persistence independently testable.

**Consequences**

- Slightly more structure than a single-file prototype.
- Easier unit and integration testing for the task domain and storage behavior.
- Edit verification covers prefilled fields, unchanged fields, Cancel, empty-title rejection, clearing the due date, filter changes in both status directions, overdue recalculation, keyboard operation, and desktop and mobile layouts.

**Alternatives Considered**

- All logic in one `App` component — not selected because it would make validation and persistence harder to test.
- Redux or another global state library — not selected because MVP state is small and local.

### ARD-DEC-004 — Persist Tasks in Browser `localStorage`

- **Status:** Accepted
- **Related Requirements:** PRD-FR-006, PRD-FR-008, PRD-NFR-003

**Decision**

Persist task data in browser `localStorage` using a dedicated adapter and a stable storage key. Save edits by replacing the targeted task in the collection written through the existing adapter; do not add a separate draft store or change the persisted task fields for editing.

**Rationale**

The PRD explicitly requires browser local storage persistence and prohibits backend transmission of task data.

**Consequences**

- Data remains local to the browser profile.
- Users can lose data if browser storage is cleared or unavailable.
- Storage read/write failures must be handled with user-visible messaging where they affect task persistence.
- Verify that a refresh shows the updated task exactly once after a successful edit, and that an unsuccessful write does not replace the previously saved values or report success.

**Alternatives Considered**

- IndexedDB — not selected because the task data model is small and `localStorage` is explicitly required.
- Backend database — not selected because backend storage is out of scope.

### ARD-DEC-005 — Use Static Hosting with CI-Driven Deployment

- **Status:** Accepted
- **Related Requirements:** PRD-NFR-002, PRD-NFR-003

**Decision**

Deploy compiled static assets to Netlify or Vercel using CI, with rollback by redeploying the previous successful build.

**Rationale**

Static hosting matches the browser-only architecture and supports simple preview and production delivery without server operations.

**Consequences**

- Final provider selection remains open.
- Environment configuration should remain minimal and repository-managed where the chosen provider supports it.

**Alternatives Considered**

- Developer-run local build only — not selected because pilot users need an accessible hosted app.
- Blue-green backend deployment — not selected because there is no backend service.

### ARD-DEC-006 — Avoid Analytics and Remote Error Telemetry in the MVP

- **Status:** Accepted
- **Related Requirements:** PRD-NFR-003

**Decision**

Use client-side console/error logging only and do not transmit task data, analytics events, session replay, or telemetry to external services for the MVP.

**Rationale**

The PRD emphasizes local data privacy and no backend data transmission. Manual usability testing is the MVP measurement method.

**Consequences**

- Production diagnostics are limited.
- Usability evidence must be gathered manually rather than through analytics.

**Alternatives Considered**

- Frontend monitoring service — not selected for MVP because privacy and simplicity are higher priorities.
- Full analytics/session replay — not selected because it conflicts with the privacy-focused MVP scope.

## 8. API and Integration Architecture

### ARD-API-001 — Browser Local Task Storage Contract

- **Type:** File
- **Operation/Topic:** Read and write the task collection in `localStorage` under the existing stable storage key.
- **Edit behavior:** COMP-003 passes COMP-005 the complete collection with the selected task replaced and all other tasks unchanged. COMP-005 writes it using the existing record format and returns success or a recoverable error. After success, a read returns the updated task once. Cancelled and invalid edits do not call the write operation. No edit data is sent over the network (PRD-FR-006, PRD-FR-008, PRD-NFR-003).