import { expect, test, type Locator, type Page } from '@playwright/test';
import { scenarioSeed } from '../../support/foundation-seed';

async function expectVisibleFocus(locator: Locator) {
  await expect(locator).toBeFocused();
  await expect(locator).toBeInViewport();
  await expect(locator).not.toHaveCSS('outline-style', 'none');
  await expect(locator).not.toHaveCSS('outline-width', '0px');
}

test('Responsive shell stays keyboard accessible', { tag: ['@FEAT-000', '@FAC-006'] }, async ({ page, context }) => {
  const seed = scenarioSeed('FAC-006');
  const shell = await test.step('Given seed record REC-FEAT-000-RESPONSIVE-KEYBOARD-SHELL', async () => {
    return seed.record<{ viewportIds: string[] }>('REC-FEAT-000-RESPONSIVE-KEYBOARD-SHELL', 'scenario-context');
  });

  const viewports = await test.step('And viewport records VIEWPORT-FEAT-000-MOBILE and VIEWPORT-FEAT-000-DESKTOP', async () => {
    return shell.viewportIds.map((id) => seed.record<{ width: number; height: number }>(id, 'viewport'));
  });

  const screens: { page: Page; id: string }[] = [];
  await test.step('When a keyboard-only user navigates the application shell', async () => {
    for (const [index, { id, width, height }] of viewports.entries()) {
      const screen = index === 0 ? page : await context.newPage();
      screens.push({ page: screen, id });
      await screen.setViewportSize({ width, height });
      await screen.goto('/');

      const skip = screen.getByRole('link', { name: 'Skip to task content' });
      const navigation = screen.getByRole('navigation', { name: /^(primary|primary navigation)$/i });
      const navLinks = ['Task list', 'Create task', 'Organize'];
      await screen.keyboard.press('Tab');
      await expectVisibleFocus(skip);
      for (const name of navLinks) {
        await screen.keyboard.press('Tab');
        await expectVisibleFocus(navigation.getByRole('link', { name, exact: true }));
      }
      for (const name of [...navLinks.slice(0, -1).reverse(), 'Skip to task content']) {
        await screen.keyboard.press('Shift+Tab');
        await expect(name === 'Skip to task content' ? skip : navigation.getByRole('link', { name, exact: true })).toBeFocused();
      }
      await screen.keyboard.press('Enter');
    }
  });

  await test.step('Then the shell exposes reachable navigation and task content landmarks', async () => {
    for (const { page: screen, id } of screens) {
      await expect(screen.getByRole('banner'), id).toBeVisible();
      await expect(screen.getByRole('navigation', { name: /^(primary|primary navigation)$/i }), id).toBeVisible();
      const main = screen.getByRole('main');
      await expect(main, id).toBeFocused();
      await expect(main.getByRole('heading', { name: "Review today's work" }), id).toBeVisible();
    }
  });

  await test.step('And the layout remains usable on mobile and desktop viewport records', async () => {
    for (const { page: screen, id } of screens) {
      const layout = await screen.evaluate(() => ({
        viewportWidth: document.documentElement.clientWidth,
        contentWidth: Math.max(document.documentElement.scrollWidth, document.body.scrollWidth),
      }));
      expect(layout.contentWidth, `${id} should not overflow horizontally`).toBeLessThanOrEqual(layout.viewportWidth);
      await expect(screen.getByRole('main'), id).toBeInViewport();
    }
  });
});
