import { expect, test, type Locator, type Page } from '@playwright/test';

import { editButton, editExample, openSavedTasks, tabTo, taskEditor } from '../../support/taskEditor';
import { expectTaskDetails, loadTaskManagementSeed, scenarioTasks, taskCard, taskScenario, type TaskPriority } from '../../support/taskManagementSeed';

const facId = 'FAC-018';
const tags = { tag: ['@FEAT-001', '@FAC-018'] };

async function changePriorityWithKeyboard(page: Page, control: Locator, from: TaskPriority, to: TaskPriority) {
  const order = ['low', 'medium', 'high'];
  await tabTo(page, control);
  const difference = order.indexOf(to) - order.indexOf(from);
  for (let moves = 0; moves < Math.abs(difference); moves += 1) {
    await page.keyboard.press(difference > 0 ? 'ArrowDown' : 'ArrowUp');
  }
  await expect(control).toHaveValue(to);
}

test('Edit, save, and cancel using only the keyboard', tags, async ({ page }) => {
  const { tasks, task, updated: saved } = editExample(facId, 'saveWithKeyboard');
  const { updated: discarded } = editExample(facId, 'cancelWithKeyboard');
  const editor = taskEditor(page);
  const edit = editButton(page, task.title);

  await test.step('Given an employee is using only the keyboard on a list with a saved design review task', async () => {
    await openSavedTasks(page, tasks);
  });

  await test.step('When the employee reaches and activates Edit for the task', async () => {
    await tabTo(page, edit);
    await page.keyboard.press('Enter');
  });

  await test.step("Then focus moves to the editor's Title field", async () => {
    await expect(editor.title).toBeFocused();
  });

  await test.step('And the employee can reach and identify the labeled title, description, due date, priority, and status fields', async () => {
    for (const [field, name] of [
      [editor.title, 'Edit title'],
      [editor.description, 'Edit description'],
      [editor.dueDate, 'Edit due date'],
      [editor.priority, 'Edit priority'],
      [editor.completed, 'Edit completed'],
    ] as const) {
      await tabTo(page, field);
      await expect(field).toHaveAccessibleName(name);
    }
  });

  await test.step('When the employee changes the priority and activates Save using the keyboard', async () => {
    await changePriorityWithKeyboard(page, editor.priority, task.priority, saved.priority);
    await tabTo(page, editor.save);
    await page.keyboard.press('Enter');
  });

  await test.step('Then the editor closes, the new priority is shown, and focus returns to Edit', async () => {
    await expect(editor.form).toHaveCount(0);
    await expectTaskDetails(page, saved);
    await expect(edit).toBeFocused();
  });

  await test.step('When the employee reopens the editor, changes the priority again, and activates Cancel using the keyboard', async () => {
    await page.keyboard.press('Enter');
    await changePriorityWithKeyboard(page, editor.priority, saved.priority, discarded.priority);
    await tabTo(page, editor.cancel);
    await page.keyboard.press('Enter');
  });

  await test.step('Then the editor closes, the saved priority remains, and focus returns to Edit', async () => {
    await expect(editor.form).toHaveCount(0);
    await expectTaskDetails(page, saved);
    await expect(edit).toBeFocused();
  });
});

for (const name of taskScenario(facId).viewportNames ?? []) {
  const viewport = loadTaskManagementSeed().viewports.find((entry) => entry.name === name);
  if (!viewport) throw new Error(`Missing viewport fixture ${name} for ${facId}`);
  const { width, height } = viewport;

  test.describe(name, () => {
    test('Use the task editor without horizontal scrolling', tags, async ({ page }) => {
      const tasks = scenarioTasks(facId);
      const [task] = tasks;
      const editor = taskEditor(page);

      await test.step(`Given an employee views a saved design review task in a ${name.toLowerCase()}-width browser`, async () => {
        await page.setViewportSize({ width, height });
        await openSavedTasks(page, tasks);
        await expect(taskCard(page, task.title)).toBeVisible();
      });

      await test.step('When the employee opens the editor', async () => {
        await editButton(page, task.title).click();
      });

      await test.step('Then all five labeled fields and both Save and Cancel are reachable and usable without horizontal scrolling', async () => {
        for (const field of [editor.title, editor.description, editor.dueDate, editor.priority]) {
          await expect(field).toBeEditable();
        }
        for (const control of [editor.title, editor.description, editor.dueDate, editor.priority, editor.completed, editor.save, editor.cancel]) {
          await expect(control).toHaveAccessibleName(/\S/);
          await control.click({ trial: true });
          const bounds = await control.evaluate((element) => {
            const { left, right } = element.getBoundingClientRect();
            const { clientWidth, scrollWidth } = document.documentElement;
            return { left, right, clientWidth, scrollWidth, scrollX: window.scrollX };
          });
          expect(bounds.left).toBeGreaterThanOrEqual(0);
          expect(bounds.right).toBeLessThanOrEqual(bounds.clientWidth);
          expect(bounds.scrollWidth).toBeLessThanOrEqual(bounds.clientWidth);
          expect(bounds.scrollX).toBe(0);
        }
      });
    });
  });
}
