Feature: FEAT-000 Application Foundation

  @FEAT-000 @FAC-001
  Scenario: Static React application loads on the root route
    Hello seed record REC-FEAT-000-STATIC-APP-LOAD 
    When the user opens route ROUTE-001
    Then the static React application shell is displayed
    And the shell presents the local personal task management experience

  @FEAT-000 @FAC-002
  Scenario: Versioned task data is read from the browser localStorage envelope
    Given seed record REC-FEAT-000-LOCALSTORAGE-ENVELOPE
    And localStorage envelope ENV-FEAT-000-TASKS-V1
    And task records TASK-FEAT-000-PENDING-001 and TASK-FEAT-000-COMPLETED-002
    When the application reads browser storage key STORAGE-001
    Then the stored task data uses schema version 1
    And the envelope contains tasks and an updatedAt value without external storage

  @FEAT-000 @FAC-003
  Scenario: Versioned task data is read from the browser localStorage envelope
    Given seed record REC-FEAT-000-LOCALSTORAGE-ENVELOPE
    And localStorage envelope ENV-FEAT-000-TASKS-V1
    And task records TASK-FEAT-000-PENDING-001 and TASK-FEAT-000-COMPLETED-002
    When the application reads browser storage key STORAGE-001
    Then the stored task data uses schema version 1
    And the envelope contains tasks and an updatedAt value without external storage

  @FEAT-000 @FAC-004
  Scenario: Task CRUD remains browser-only with no accounts or sync
    Given seed record REC-FEAT-000-BROWSER-ONLY-CONSTRAINTS
    And localStorage envelope ENV-FEAT-000-TASKS-V1
    When the user creates, views, updates, or deletes personal tasks
    Then the application uses browser localStorage for task persistence
    And the application does not require backend task CRUD, accounts, authentication, collaboration, notifications, or cloud sync

  @FEAT-000 @FAC-006
  Scenario: Responsive shell stays keyboard accessible
    Given seed record REC-FEAT-000-RESPONSIVE-KEYBOARD-SHELL
    And viewport records VIEWPORT-FEAT-000-MOBILE and VIEWPORT-FEAT-000-DESKTOP
    When a keyboard-only user navigates the application shell
    Then the shell exposes reachable navigation and task content landmarks
    And the layout remains usable on mobile and desktop viewport records
