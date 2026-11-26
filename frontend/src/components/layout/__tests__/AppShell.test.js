import { readFileSync } from 'node:fs';
import { join } from 'node:path';

const componentSource = readFileSync(
  join(process.cwd(), 'src/components/layout/AppShell.tsx'),
  'utf8',
);

const cssSource = readFileSync(
  join(process.cwd(), 'src/components/layout/AppShell.module.css'),
  'utf8',
);

describe('AppShell source contract', () => {
  /**
   * run_id: 6d703823588d46c7a05ec4d6b39d33fc; task_id: TASK-004;
   * AC-007: verifies the shell source exposes landmarks and a skip link target.
   */
  it('defines accessible header, navigation, main, sections, and skip link landmarks', () => {
    expect(componentSource).toContain('<header');
    expect(componentSource).toContain('<nav');
    expect(componentSource).toContain('aria-label="Primary"');
    expect(componentSource).toContain('<main');
    expect(componentSource).toContain('id="task-content"');
    expect(componentSource).toContain('href="#task-content"');
    expect(componentSource).toContain('<section');
  });

  /**
   * run_id: 6d703823588d46c7a05ec4d6b39d33fc; task_id: TASK-004;
   * AC-008: verifies responsive CSS constrains width and collapses layout for mobile.
   */
  it('defines responsive layout rules that avoid horizontal overflow', () => {
    expect(cssSource).toContain('width: min(1120px, calc(100% - 32px))');
    expect(cssSource).toContain('min-width: 0');
    expect(cssSource).toContain('@media (max-width: 820px)');
    expect(cssSource).toContain('grid-template-columns: 1fr');
    expect(cssSource).toContain('min-height: 44px');
  });
});
