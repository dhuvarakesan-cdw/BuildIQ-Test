Feature: FEAT-001 Task List Management

  @FEAT-001 @FAC-001
  Scenario: Create a task with every supported detail
    Given an employee is on the task list page
    When the employee saves a new task with a title, description, due date, priority, and initial status
    Then the task list shows the saved task with all those details

  @FEAT-001 @FAC-002
  Scenario: Reject empty titles while creating
    Given an employee is filling out the form for a new task
    When the employee tries to save it without a title
    Then no new task is added
    And a visible title validation message is shown

  @FEAT-001 @FAC-003
  Scenario: Create a task without a due date
    Given an employee is filling out the form for a new task
    When the employee saves the task with a title and leaves the due date blank
    Then the task is saved into the list
    And the saved task clearly shows that no due date is set

  @FEAT-001 @FAC-004
  Scenario: Filter all, active, completed, and empty task lists
    Given an employee has both active and completed tasks
    When the employee chooses All
    Then active and completed tasks are shown together
    When the employee chooses Active
    Then only active tasks are shown
    When the employee chooses Completed
    Then only completed tasks are shown
    Given the employee opens a task list with only completed tasks
    When the employee chooses Active
    Then a visible empty-state message is shown

  @FEAT-001 @FAC-008
  Scenario: Distinguish active overdue tasks from non-overdue tasks
    Given it is November 27, 2026 and the employee has tasks with and without due dates
    When the employee reviews the saved task list
    Then an active task with a past due date is visually marked overdue
    And a completed task with a past due date is not treated as active overdue
    And a task without a due date is not treated as active overdue

  @FEAT-001 @FAC-009
  Scenario: Create, view, and filter tasks using only the keyboard
    Given an employee is using only the keyboard on an empty task list
    When the employee reaches each labeled form field and saves a completed task
    Then the saved task and its details are visible in the list
    When the employee submits the form again without a title using the keyboard
    Then a visible title validation message is shown
    When the employee selects Active using the keyboard
    Then a visible empty-state message is shown
    When the employee selects Completed using the keyboard
    Then the saved task is visible again

  @FEAT-001 @FAC-010
  Scenario: Use task management on desktop and mobile viewports
    Given an employee opens the task list in a desktop-width browser
    When the employee creates a task, views it in the list, and switches filters
    Then the form, list, and filters remain usable without horizontal scrolling
    Given the employee opens the task list in a mobile-width browser
    When the employee creates a task, views it in the list, and switches filters
    Then the form, list, and filters remain usable without horizontal scrolling

  @FEAT-001 @FAC-011
  Scenario: Edit saved active and completed tasks without a Delete option
    Given an employee has a saved active task and a saved completed task
    When the employee views both saved tasks
    Then each task offers Edit but not Delete
    When the employee chooses Edit for the active task
    Then the editor shows its saved title, description, due date, priority, and status
    And the editor does not offer Delete
    When the employee cancels and chooses Edit for the completed task
    Then the editor shows its saved title, description, due date, priority, and status
    And the editor does not offer Delete

  @FEAT-001 @FAC-012
  Scenario: Find new tasks under All and their initial status filters
    Given an employee starts with an empty task list
    When the employee saves one new task as active and another as completed
    And the employee chooses All
    Then both new tasks are visible
    When the employee chooses Active
    Then the new active task is visible and the new completed task is not
    When the employee chooses Completed
    Then the new completed task is visible and the new active task is not

  @FEAT-001 @FAC-013
  Scenario: Save changes to an existing task without adding a copy
    Given an employee has a saved design review task and a saved invoice task
    When the employee edits the design review title and priority and chooses Save
    Then the editor closes
    And the original design review task appears exactly once with the new title and priority
    And its description, due date, and status stay unchanged
    And the invoice task stays unchanged

  @FEAT-001 @FAC-013
  Scenario: Clear a saved due date
    Given an employee has a saved design review task with a due date
    When the employee clears its due date in the editor and chooses Save
    Then the editor closes
    And the task displays "No due date"
    And its title, description, priority, and status stay unchanged

  @FEAT-001 @FAC-014
  Scenario: Cancel edits and reopen the saved task
    Given an employee has a saved design review task
    When the employee changes its title, description, and due date and chooses Cancel
    Then the editor closes and all saved values stay unchanged
    When the employee chooses Edit for the same task again
    Then all five fields show the saved values rather than the discarded changes

  @FEAT-001 @FAC-015
  Scenario: Keep the edit draft when the title is empty
    Given an employee has a saved design review task
    When the employee clears its title, changes its description, and chooses Save
    Then a visible validation message explains that a title is required
    And the editor stays open with the empty title and changed description available for correction
    And all previously saved task values stay unchanged

  @FEAT-001 @FAC-016
  Scenario Outline: Move a task between status filters when an edit is saved
    Given an employee has one active task and one completed task
    And the employee has selected the <previous status> filter
    When the employee edits the only visible task to be <new status> and chooses Save
    Then the <previous status> filter stays selected and immediately shows the empty state
    When the employee chooses All
    Then the edited task appears exactly once with its new status
    When the employee chooses the <new status> filter
    Then the edited task is visible
    When the employee returns to the <previous status> filter
    Then the edited task is absent and the empty state is visible

    Examples:
      | previous status | new status |
      | Active          | Completed  |
      | Completed       | Active     |

  @FEAT-001 @FAC-017
  Scenario: Remove the overdue cue when an overdue task is completed
    Given it is November 27, 2026 and an active license renewal task is marked overdue
    When the employee changes the task to completed in the editor without saving
    Then the saved task is still marked overdue
    When the employee chooses Save
    Then the completed task is no longer marked overdue

  @FEAT-001 @FAC-017
  Scenario: Remove the overdue cue when a past due date is cleared
    Given it is November 27, 2026 and an active license renewal task is marked overdue
    When the employee clears the due date in the editor without saving
    Then the saved task is still marked overdue
    When the employee chooses Save
    Then the active task shows "No due date" and is no longer marked overdue

  @FEAT-001 @FAC-017
  Scenario: Restore the overdue cue when a past due task becomes active
    Given it is November 27, 2026 and a completed archive task with a past due date is not marked overdue
    When the employee changes the task to active in the editor without saving
    Then the saved task is still not marked overdue
    When the employee chooses Save
    Then the active task is marked overdue

  @FEAT-001 @FAC-018
  Scenario: Edit, save, and cancel using only the keyboard
    Given an employee is using only the keyboard on a list with a saved design review task
    When the employee reaches and activates Edit for the task
    Then focus moves to the editor's Title field
    And the employee can reach and identify the labeled title, description, due date, priority, and status fields
    When the employee changes the priority and activates Save using the keyboard
    Then the editor closes, the new priority is shown, and focus returns to Edit
    When the employee reopens the editor, changes the priority again, and activates Cancel using the keyboard
    Then the editor closes, the saved priority remains, and focus returns to Edit

  @FEAT-001 @FAC-018
  Scenario Outline: Use the task editor without horizontal scrolling
    Given an employee views a saved design review task in a <viewport>-width browser
    When the employee opens the editor
    Then all five labeled fields and both Save and Cancel are reachable and usable without horizontal scrolling

    Examples:
      | viewport |
      | desktop  |
      | mobile   |

  @FEAT-001 @FAC-019
  Scenario: Keep the draft and saved task when a local write fails
    Given an employee can view a saved invoice task but browser storage will reject the edit write
    When the employee changes its title and description and chooses Save
    Then a visible error explains that the changes could not be saved
    And the editor stays open with the changed title and description
    And the saved task still shows all previously saved values
    And no save success message is shown
