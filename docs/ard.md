# Architecture Requirements Document (ARD)

> Every material architecture decision or constraint has a stable ID that feature specifications can reference.

## Document Metadata

- **Product/Application:** Personal Task Management Application
- **Document ID:** ARD-PTMA
- **Version:** 0.1
- **Status:** Draft
- **Architecture Owner:** Engineering TBD
- **Contributors:** Product Manager, Solution Architect, Engineering TBD
- **Last Updated:** 2026-11-26
- **Reference PRD:** `PRD.md`

---

## 1. Architecture Summary

The Personal Task Management Application will be a static, single-user React web application built with Vite, React, TypeScript, npm scripts, semantic HTML, and scoped or modular CSS. It will run entirely in the browser and persist task data only to browser `localStorage` using a versioned JSON envelope with migration hooks. No backend API, database, authentication, collaboration, notifications, or cloud sync will be included in the first release.

The architecture prioritizes low operational complexity for a small business, fast core CRUD workflows, responsive and accessible UI behavior, privacy-preserving local-only storage, and testable separation between UI components, task domain logic, application orchestration/state, and the browser storage adapter.

## 2. Architecture Drivers

- PRD-FR-001 — Users must create tasks with title, description, due date, priority, and completion status.
- PRD-FR-002 — Users must view persisted tasks in a clear task list.
- PRD-FR-003 — Users must edit existing task details with validation.
- PRD-FR-004 — Users must delete tasks only after a warning confirmation.
- PRD-FR-005 — Users must track task status as pending, in progress, or completed.
- PRD-FR-006 — Users must filter tasks by status.
- PRD-FR-007 — Users must sort tasks by due date or priority.
- PRD-FR-008 — Users should be able to search title and description.
- PRD-FR-009 — Users could add optional categories or tags.
- PRD-NFR-001 — The UI must be responsive for common desktop and mobile browser viewport sizes.
- PRD-NFR-002 — Core controls must have accessible labels and keyboard navigation.
- PRD-NFR-003 — Task data must be stored only in browser local storage with no backend requests for task CRUD.
- CON-001 — The company context is small business.
- CON-002 — The first release must be React-based.
- CON-003 — The first release must use browser local storage and no backend service.
- CON-004 — The first release must not include user accounts, collaboration, notifications, or backend sync.
- CON-005 — There is no fixed deadline; release occurs when Must-priority requirements are accepted.
- CON-006 — Core task flows must be usable without training.

## 3. Architecture Principles

1. Keep the first release browser-only and static to minimize operational burden.
2. Treat browser local storage as the only system of record for task data in the first release.
3. Reuse established repository and platform patterns where appropriate.
4. Keep presentation, orchestration, domain, integration, and persistence concerns separated.
5. Prefer semantic, accessible UI primitives over unnecessary component-library complexity.
6. Do not collect, transmit, or log user-entered task content by default.

## 4. System Context

### 4.1 Actors

- Small-Business Employee — Uses the browser app to create, view, edit, delete, filter, sort, search, and track personal daily tasks.
- Small-Business Owner — Sponsors or evaluates the lightweight task tool during pilot rollout.
- Product Manager — Owns product decisions and first-release acceptance against the PRD.
- Engineering TBD — Builds, tests, deploys, and maintains the static web application.
- Browser Runtime — Hosts the client application, renders UI, and provides `localStorage` persistence.
- Static Hosting Platform — Serves the compiled frontend assets for pilot and first release.
- GitHub Actions — Runs build, test, lint, accessibility, security scan, SBOM, and deployment workflows.

### 4.2 External Systems

| ID | System | Purpose | Interface | Owner |
|---|---|---|---|---|
| EXT-001 | Browser `localStorage` | Persist task data locally in the user's browser profile | File | Browser vendor / User device |
| EXT-002 | Static hosting platform, Netlify or Vercel | Serve compiled static web assets | REST/File | Engineering TBD / Hosting provider |
| EXT-003 | GitHub repository and GitHub Actions | Source control and CI/CD automation | REST/Event | Engineering TBD / GitHub |
| EXT-004 | Dependency vulnerability database used by CI tooling | Identify vulnerable dependencies during scans | REST | Tooling provider TBD |

## 5. Technology Stack

| Layer | Technology | Version/Constraint | Rationale |
|---|---|---|---|
| Frontend | React with TypeScript | Version TBD by Engineering before implementation | Satisfies the React mandate while improving type safety for task data and UI state |
| Build Tooling | Vite with npm scripts | Version TBD by Engineering before implementation | Lightweight static frontend build suitable for a small browser-only app |
| Styling | Plain CSS modules or scoped CSS with semantic HTML | No mandatory UI component library | Keeps the UI accessible, responsive, and low-complexity |
| Backend | None | Backend services are out of scope | PRD requires local-only storage and no backend service |
| Data | Browser `localStorage` | Versioned JSON envelope with migration hooks | Meets PRD local persistence requirement while allowing future schema evolution |
| Hosting | Netlify or Vercel static hosting | Final provider selected by Engineering before deployment | Supports static deployment, preview deployments, and rollback to previous static deployment |
| CI/CD | GitHub Actions | Repository and workflow configuration owned by Engineering TBD | Automates required quality and security gates |

## 6. Logical Architecture

### 6.1 Components

#### COMP-001 — React Application Shell

- **Responsibility:** Bootstraps the app, wires application state, layout, routing if needed, and top-level error boundaries.
- **Inputs:** Browser load event, task state from COMP-004.
- **Outputs:** Rendered application UI and user interaction events.
- **Dependencies:** COMP-002, COMP-003, COMP-004.
- **Repository Area:** `src/App.tsx` and `src/main.tsx` (assumption)

#### COMP-002 — Task UI Components

- **Responsibility:** Render task forms, task list, filter controls, sort controls, search controls, status controls, validation messages, empty states, and delete confirmations.
- **Inputs:** Task view models, validation state, filter/sort/search state, user actions.
- **Outputs:** Accessible DOM, user interaction callbacks.
- **Dependencies:** COMP-003, COMP-004.
- **Repository Area:** `src/components/` (assumption)

#### COMP-003 — Task Domain Logic

- **Responsibility:** Define task entity rules, supported statuses, priority ordering, validation, filtering, sorting, searching, and optional tag/category behavior.
- **Inputs:** Task records, user-entered task fields, filter/sort/search criteria.
- **Outputs:** Validated tasks, validation errors, derived task lists.
- **Dependencies:** None beyond standard TypeScript runtime utilities.
- **Repository Area:** `src/domain/` (assumption)

#### COMP-004 — App State and Orchestration

- **Responsibility:** Coordinate create, read, update, delete, status changes, filter/sort/search state, persistence calls, and persistence error handling.
- **Inputs:** UI events from COMP-002, persisted records from COMP-005.
- **Outputs:** Updated task state, UI state, persistence requests, non-blocking persistence error state.
- **Dependencies:** COMP-003, COMP-005.
- **Repository Area:** `src/state/` or `src/features/tasks/` (assumption)

#### COMP-005 — Local Storage Adapter

- **Responsibility:** Read, write, validate, and migrate the versioned task data envelope in browser `localStorage`; verify writes by reading back stored data.
- **Inputs:** Versioned task collection, storage key, migration functions.
- **Outputs:** Persisted task collection, storage read results, storage write results, recoverable errors.
- **Dependencies:** EXT-001.
- **Repository Area:** `src/storage/` (assumption)

#### COMP-006 — Static Build and Deployment Pipeline

- **Responsibility:** Build static assets, run quality gates, generate SBOM, scan dependencies, deploy previews, deploy production, and support rollback.
- **Inputs:** GitHub commits and pull requests.
- **Outputs:** CI results, preview deployments, production deployment artifacts, SBOM, scan reports.
- **Dependencies:** EXT-002, EXT-003, EXT-004.
- **Repository Area:** `.github/workflows/` (assumption)

### 6.2 Data Flow

1. Small-Business Employee enters task data through COMP-002.
2. COMP-002 sends user actions to COMP-004.
3. COMP-004 calls COMP-003 to validate task fields and apply domain rules.
4. COMP-004 sends valid task changes to COMP-005 for persistence in EXT-001.
5. COMP-005 writes the versioned JSON envelope to `localStorage`, reads it back to validate persistence, and returns success or a recoverable error.
6. COMP-004 updates application state and sends task view data to COMP-002.
7. COMP-002 renders the current task list, validation messages, filters, sorting, search results, and delete confirmation state.
8. COMP-006 builds and deploys static assets to EXT-002 after required CI quality gates pass.

## 7. Architecture Decisions

### ARD-DEC-001 — Static Browser-Only React Architecture

- **Status:** Accepted
- **Related Requirements:** PRD-FR-001, PRD-FR-002, PRD-FR-003, PRD-FR-004, PRD-FR-005, PRD-FR-006, PRD-FR-007, PRD-NFR-003

**Decision**

Implement the first release as a static Vite + React + TypeScript application with no backend service, no database, no authentication service, and no cloud sync.

**Rationale**

The PRD requires a simple React-based single-user application that stores task data only in browser local storage and excludes backend services, accounts, collaboration, notifications, and sync.

**Consequences**

- Low hosting and operations complexity for a small business.
- Task data remains local to the browser profile and is not recoverable if browser storage is cleared.
- Cross-device usage, account recovery, and collaboration are not supported in the first release.

**Alternatives Considered**

- React with Node.js API and database — Not selected because backend persistence is explicitly out of scope.
- Next.js with server capabilities — Not selected because server behavior is unnecessary for the first release.
- React Native — Not selected because mobile-native delivery is out of scope.

### ARD-DEC-002 — Versioned Local Storage Envelope

- **Status:** Accepted
- **Related Requirements:** PRD-FR-001, PRD-FR-002, PRD-FR-003, PRD-FR-004, PRD-FR-005, PRD-NFR-003

**Decision**

Persist tasks in a single versioned JSON envelope in `localStorage`, including a schema version and migration hook structure for future schema changes.

**Rationale**

A versioned envelope keeps the current local-only implementation simple while reducing future migration risk if optional search, categories, tags, or new task fields are introduced.

**Consequences**

- Storage reads and writes are centralized and testable.
- Future schema changes can be handled without replacing the storage architecture.
- The implementation must handle malformed or unavailable storage gracefully.

**Alternatives Considered**

- Simple unversioned JSON array — Not selected because future schema evolution would be riskier.
- One key per task — Not selected because it complicates consistency and migration.
- IndexedDB — Not selected because localStorage is mandated and sufficient for first-release scale.

### ARD-DEC-003 — Layered Frontend Module Boundaries

- **Status:** Accepted
- **Related Requirements:** PRD-FR-001, PRD-FR-003, PRD-FR-006, PRD-FR-007, PRD-FR-008, PRD-FR-009, PRD-NFR-002

**Decision**

Separate UI components, task domain logic, localStorage adapter, and app orchestration/state modules.

**Rationale**

Separation keeps validation, sorting, filtering, searching, and persistence behavior testable without over-engineering the small application.

**Consequences**

- Unit tests can target domain and storage behavior directly.
- UI components remain focused on rendering and accessibility.
- Slightly more structure is required than placing all logic in React components.

**Alternatives Considered**

- All logic inside React components — Not selected because it reduces testability and maintainability.
- Global state library with persistence middleware — Not selected unless future complexity requires it.
- Full clean architecture with dependency injection — Not selected because it is too heavy for first-release scope.

### ARD-DEC-004 — Semantic HTML and Scoped CSS

- **Status:** Accepted
- **Related Requirements:** PRD-NFR-001, PRD-NFR-002

**Decision**

Use semantic HTML and plain CSS modules or scoped CSS rather than a required UI component library.

**Rationale**

The app needs responsive and accessible core controls, but first-release scope does not require a large design system or component framework.

**Consequences**

- Accessibility behavior is directly controlled by the implementation.
- Bundle and dependency footprint remain small.
- Engineering must implement responsive styling and accessible interaction patterns consistently.

**Alternatives Considered**

- Tailwind CSS — Not selected because utility-first styling is not required for the small app.
- Material UI — Not selected because a full component library adds dependency and customization overhead.
- Existing design system — Not selected because no existing design system was provided.

### ARD-DEC-005 — Static Hosting with Preview and Rollback

- **Status:** Accepted
- **Related Requirements:** PRD-NFR-001, PRD-NFR-002, PRD-NFR-003

**Decision**

Deploy the static app to Netlify or Vercel, selected by Engineering before deployment, with preview deployments per pull request, production deployment from `main`, and rollback to a previous static deployment.

**Rationale**

Static hosting aligns with the no-backend architecture and provides simple pilot distribution, preview validation, and rollback.

**Consequences**

- The exact hosting provider remains an open architecture decision before release.
- Hosting configuration must prevent accidental introduction of backend persistence for task CRUD.
- Rollback restores static assets but does not roll back local user task data.

**Alternatives Considered**

- GitHub Pages — Not selected as the primary target because preview and rollback capabilities may be less integrated.
- Company-managed static hosting — Not selected because no company hosting standard was provided.
- Local-only distribution — Not selected because pilot rollout benefits from hosted access.

### ARD-DEC-006 — Privacy-Preserving Observability

- **Status:** Accepted
- **Related Requirements:** PRD-NFR-003

**Decision**

Use client-side error logging only if configured, with no task content captured and no analytics by default.

**Rationale**

Task content is confidential user-entered work data and the PRD requires local-only persistence with no backend task CRUD.

**Consequences**

- Operational insight is intentionally limited.
- Errors can be diagnosed only if they avoid task content and respect local-only data constraints.
- Product analytics are not available by default.

**Alternatives Considered**

- Full product analytics — Not selected because it may capture sensitive task metadata and exceeds first-release scope.
- No observability — Not selected because minimal client-side errors can help support pilot validation.
- Server-side logs — Not selected because there is no backend API.

## 8. API and Integration Architecture

### ARD-API-001 — Browser Local Storage Persistence Interface

- **Type:** File
- **Operation/Topic:** `localStorage.getItem`, `localStorage.setItem`, `localStorage.removeItem`
- **Provider:** COMP-005 — Local Storage Adapter
- **Consumers:** COMP-004 — App State and Orchestration
- **Authentication:** None; browser profile/device access is the access boundary
- **Versioning:** Versioned JSON envelope with `schemaVersion` and migration hooks

**Request/Input Contract**

Writes use a JSON-serializable envelope under a single application storage key, with this logical shape: `{ schemaVersion: number, tasks: Task[], updatedAt: string }`. Each `Task` includes an ID, title, description, due date, priority, status, and optional category/tag fields if implemented.

**Response/Output Contract**

Reads return either a validated task collection for the current schema version, a migrated task collection, an empty task collection for first use, or a recoverable storage error. User-entered task content must not be sent to any backend service.

**Error Handling**

The adapter must handle missing, malformed, unavailable, or quota-limited `localStorage`. Writes must be verified by reading back stored data. Persistence failures must surface a non-blocking error to the app state and must not silently discard entered task data.

### ARD-API-002 — Static Asset Deployment Interface

- **Type:** File
- **Operation/Topic:** Static asset upload/deployment from CI to selected hosting provider
- **Provider:** COMP-006 — Static Build and Deployment Pipeline
- **Consumers:** EXT-002 — Static hosting platform
- **Authentication:** Hosting provider deployment token stored as a CI secret
- **Versioning:** Immutable deployment artifacts associated with Git commit SHA

**Request/Input Contract**

The CI workflow uploads the Vite production build output after type-check, lint, test, accessibility, E2E, dependency scan, and SBOM steps pass.

**Response/Output Contract**

The hosting platform returns preview or production deployment URLs and deployment status. Production deployments must be traceable to a Git commit SHA.

**Error Handling**

Failed deployments block release. Rollback uses the hosting provider's previous successful static deployment mechanism or redeploys a prior build artifact.

## 9. Data Architecture

### DATA-001 — Task

- **Purpose:** Represents a user's daily work item for creation, viewing, editing, deletion, filtering, sorting, searching, and status tracking.
- **System of Record:** Browser `localStorage` in the user's browser profile.
- **Classification:** Confidential
- **Retention:** Retained indefinitely until the user edits, deletes, or clears browser storage.
- **Key Relationships:** Belongs to the local browser profile; may include optional category/tag values if FEAT-004 is implemented.

### DATA-002 — Task Collection Envelope

- **Purpose:** Stores schema metadata and the set of tasks for local persistence and future migration.
- **System of Record:** Browser `localStorage` in the user's browser profile.
- **Classification:** Confidential
- **Retention:** Retained indefinitely until the user edits, deletes, or clears browser storage.
- **Key Relationships:** Contains zero or more DATA-001 Task records and schema version metadata.

### DATA-003 — UI Preference State

- **Purpose:** Represents non-task display state such as current filter, sort, or search UI state if persisted.
- **System of Record:** Browser memory or browser `localStorage` if Engineering chooses to persist preferences.
- **Classification:** Internal
- **Retention:** TBD by Engineering; if stored locally, retained until user or browser clears storage.
- **Key Relationships:** Applies to local display of DATA-001 records only.

### Data Migration

- **Required:** No for initial release.
- **Approach:** The initial localStorage schema must include `schemaVersion` and migration hooks so future releases can migrate local task data in place. There is no migration from an existing backend or prior product because none is in scope.

## 10. Security Architecture

### ARD-SEC-001 — Local-Only Access Model

- **Related Requirements:** PRD-NFR-003

The implementation must:

- Store task data only in browser `localStorage` for the first release.
- Avoid backend network requests for task create, read, update, or delete operations.
- Treat browser profile and device access as the practical access boundary.
- Communicate local-only persistence risk where appropriate in the UI or release notes.

The implementation must not:

- Add user accounts, authentication, collaboration, notifications, backend sync, or backend task persistence in the first release.
- Transmit user-entered task content to an external service by default.

### ARD-SEC-002 — Client-Side Content Safety

- **Related Requirements:** PRD-FR-001, PRD-FR-003, PRD-FR-008, PRD-FR-009

The implementation must:

- Render task title, description, category, and tag content as text.
- Avoid dangerous HTML injection APIs for user-entered task content.
- Validate required fields before creating or updating tasks.
- Avoid logging task content in console, telemetry, CI, or client-side error logs.

The implementation must not:

- Interpret task descriptions as trusted HTML.
- Add rich text, Markdown rendering, or HTML sanitization bypasses unless a future architecture decision supersedes this one.

### ARD-SEC-003 — Supply Chain Security Gate

- **Related Requirements:** PRD-NFR-001, PRD-NFR-002, PRD-NFR-003

The implementation must:

- Run dependency/CVE scanning in CI.
- Block release for high and critical vulnerabilities.
- Generate an SBOM for releases.
- Keep deployment tokens and other secrets in CI secret storage.

The implementation must not:

- Commit deployment tokens, access tokens, or secrets to the repository.
- Ship a release while known high or critical dependency vulnerabilities remain unresolved unless a documented risk exception is approved.

### Security Controls

- **Authentication:** None in the first release; no app-level accounts or login.
- **Authorization:** None in the first release; access is limited by browser profile/device access.
- **Secrets Management:** CI/CD deployment tokens stored in GitHub Actions secrets or hosting-provider-approved secret storage.
- **Encryption:** HTTPS required for hosted static assets; browser local storage encryption at rest is not provided by the app and depends on the user's device/browser environment.
- **Audit Logging:** No application audit log for task CRUD because there is no backend and task content must remain local.
- **Dependency/CVE Scanning:** CI scan blocks high and critical vulnerabilities.
- **SBOM:** Required for release builds.

## 11. Reliability, Performance, and Scalability

### ARD-OPS-001 — Local Persistence Reliability

- **Target:** Create, update, status change, and delete operations must either persist successfully to `localStorage` or surface a non-blocking persistence error without silently discarding entered task data.
- **Validation Method:** Unit and integration tests covering successful writes, read-back verification, malformed data, unavailable storage, and quota/error paths.

### ARD-OPS-002 — Core Interaction Performance

- **Target:** Core UI actions complete within 200 ms with up to 500 stored tasks on a typical modern browser.
- **Validation Method:** Performance test or measured automated browser test using seeded localStorage data and create, edit, filter, sort, search, status-change, and delete interactions.

### ARD-OPS-003 — Static App Availability

- **Target:** Hosted app availability is bounded by the selected static hosting provider; no application backend availability target applies in the first release.
- **Validation Method:** Deployment health check confirms static assets load after production deployment and after rollback.

### ARD-OPS-004 — Browser Compatibility

- **Target:** Core flows work on latest stable Chrome, Edge, Firefox, and Safari on desktop, plus latest stable Chrome and Safari mobile.
- **Validation Method:** Manual or automated cross-browser acceptance testing for create, view, edit, delete, status, filter, sort, responsive layout, and keyboard navigation.

### ARD-OPS-005 — Accessibility Operability

- **Target:** Core task-management controls are keyboard operable and have accessible names.
- **Validation Method:** Automated accessibility checks plus keyboard-only acceptance testing for create, edit, delete, status, filter, sort, search where implemented, and save controls.

## 12. Observability

- **Logging:** Client-side error logging only if configured; logs must exclude task title, description, due date, priority, status, categories, tags, and full localStorage payloads.
- **Metrics:** No product analytics by default; CI and deployment metrics may track build, test, scan, and deployment status.
- **Tracing:** Not required because there is no backend service or distributed request path.
- **Alerting:** CI/CD failure notifications should be configured for failed build, test, scan, SBOM, or deployment steps; runtime alerting is TBD if client-side error logging is adopted.
- **Sensitive Data Restrictions:** User-entered task content is confidential and must not be transmitted, logged, or included in telemetry by default.

## 13. Deployment Architecture

- **Environments:** Pull request preview deployments, production static deployment from `main`; local developer environment via Vite dev server.
- **Deployment Model:** Static web app deployment to Netlify or Vercel, with final provider selected by Engineering before deployment.
- **CI/CD:** GitHub Actions runs type-check, lint, unit tests, integration tests, accessibility checks, E2E acceptance tests, dependency/CVE scan, SBOM generation, build, preview deploy, and production deploy.
- **Configuration Management:** Build-time configuration through environment variables where needed; no runtime backend configuration for task CRUD.
- **Rollback:** Roll back to a previous successful static deployment or redeploy a prior build artifact; rollback affects app code/assets only, not local task data already stored in each browser.
- **Infrastructure as Code:** GitHub Actions workflow files and hosting configuration files where supported by the selected provider; full cloud infrastructure IaC is not required for first-release static hosting.

## 14. Testing Architecture

Required test levels:

- Unit tests
- Integration tests
- Contract tests
- End-to-end tests
- Security tests
- Performance tests, where applicable

Minimum quality expectations:

- **Coverage Threshold:** 80% line coverage for domain, storage, and UI orchestration code.
- **Blocking Security Severity:** High and critical dependency/CVE findings block release.
- **Required Build/Lint Checks:** Type-check, lint, production build, unit tests, integration tests, accessibility checks, E2E acceptance tests for PRD Must flows, dependency scan, and SBOM generation must pass.

Contract testing focus:

- Validate the DATA-002 localStorage envelope shape, schema version handling, task field validation, supported statuses, and migration hook behavior.

End-to-end testing focus:

- Cover PRD-FR-001 through PRD-FR-007 and PRD-NFR-001 through PRD-NFR-003 before release.
- Cover PRD-FR-008 if FEAT-003 is implemented.
- Cover PRD-FR-009 if FEAT-004 is implemented.

## 15. Architecture Constraints

- ARC-CON-001 — The company context is small business, so the architecture must avoid unnecessary operational overhead.
- ARC-CON-002 — The first release must be React-based.
- ARC-CON-003 — The first release must use browser `localStorage` and no backend service for task CRUD.
- ARC-CON-004 — The first release must not include user accounts, authentication, collaboration, notifications, or backend sync.
- ARC-CON-005 — There is no fixed release deadline; release occurs when Must-priority requirements are accepted.
- ARC-CON-006 — Core task flows must be usable without training.
- ARC-CON-007 — Task data is confidential user-entered work data retained locally until the user edits, deletes, or clears browser storage.
- ARC-CON-008 — User-entered task content must not be transmitted or logged by default.
- ARC-CON-009 — Release builds must generate an SBOM and block high and critical dependency vulnerabilities.
- ARC-CON-010 — The architecture must support responsive and accessible use on the supported browser targets.

## 16. Risks and Trade-offs

| ID | Risk/Trade-off | Impact | Mitigation |
|---|---|---|---|
| ARC-RISK-001 | Browser local storage can be cleared by the user or browser, causing task loss | Users may lose tasks with no server-side recovery | Communicate local-only persistence and handle storage failures without silent data loss |
| ARC-RISK-002 | No backend or account model limits cross-device use and recovery | Users cannot sync or recover tasks across browsers or devices | Keep this explicit in scope and defer sync/accounts to a future PRD and ARD |
| ARC-RISK-003 | Static-hosting provider is not finalized | Deployment configuration cannot be fully finalized until provider selection | Keep hosting abstraction simple and decide Netlify or Vercel before deployment |
| ARC-RISK-004 | Optional search and categories/tags can expand schema and UI complexity | Scope creep may threaten Must-priority delivery | Keep FEAT-003 as Should and FEAT-004 as Could; use versioned storage schema |
| ARC-RISK-005 | Minimal observability limits runtime support insight | Pilot issues may be harder to diagnose | Use privacy-preserving client-side error logging only if configured and exclude task content |
| ARC-RISK-006 | Accessibility quality depends on implementation discipline without a component library | Keyboard or labeling defects could block acceptance | Enforce automated accessibility checks and keyboard-only E2E acceptance tests |

## 17. Open Architecture Questions

| ID | Question | Owner | Status | Decision/Due Date |
|---|---|---|---|---|
| ARC-OQ-001 | Should Netlify or Vercel be the final static hosting provider? | Engineering TBD | Open | TBD before deployment |
| ARC-OQ-002 | Which exact React, Vite, TypeScript, test framework, lint, and accessibility tooling versions will be pinned? | Engineering TBD | Open | TBD before implementation |
| ARC-OQ-003 | If client-side error logging is configured, which provider or local-only mechanism will be used while excluding task content? | Engineering TBD | Open | TBD before pilot |
| ARC-OQ-004 | If FEAT-004 is implemented, should the data model support one category, multiple tags, or both? | Product Manager | Open | TBD |
| ARC-OQ-005 | Who are the named pilot participants for rollout validation? | Small-business owner | Open | TBD |

## 18. Feature Mapping

| Feature | Relevant Components | Decision IDs | Interface IDs | Security IDs |
|---|---|---|---|---|
| FEAT-001 | COMP-001, COMP-002, COMP-003, COMP-004, COMP-005 | ARD-DEC-001, ARD-DEC-002, ARD-DEC-003, ARD-DEC-004 | ARD-API-001 | ARD-SEC-001, ARD-SEC-002, ARD-SEC-003 |
| FEAT-002 | COMP-002, COMP-003, COMP-004, COMP-005 | ARD-DEC-001, ARD-DEC-002, ARD-DEC-003, ARD-DEC-004 | ARD-API-001 | ARD-SEC-001, ARD-SEC-002 |
| FEAT-003 | COMP-002, COMP-003, COMP-004 | ARD-DEC-003, ARD-DEC-004 | ARD-API-001 | ARD-SEC-002 |
| FEAT-004 | COMP-002, COMP-003, COMP-004, COMP-005 | ARD-DEC-002, ARD-DEC-003, ARD-DEC-004 | ARD-API-001 | ARD-SEC-002 |
| Static Deployment | COMP-006 | ARD-DEC-005, ARD-DEC-006 | ARD-API-002 | ARD-SEC-003 |

## 19. Approval

| Role | Name | Decision | Date |
|---|---|---|---|
| Solution Architect | TBD | Pending | TBD |
| Security Reviewer | TBD | Pending | TBD |
| Engineering Lead | Engineering TBD | Pending | TBD |