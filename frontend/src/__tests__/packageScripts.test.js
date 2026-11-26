import { readFileSync } from 'node:fs';
import { join } from 'node:path';

const packageJson = JSON.parse(
  readFileSync(join(process.cwd(), 'package.json'), 'utf8'),
);

describe('frontend package scripts', () => {
  /**
   * run_id: 6d703823588d46c7a05ec4d6b39d33fc; task_id: TASK-001;
   * AC-002: verifies the scaffold exposes every required npm script.
   */
  it('defines the required Vite, TypeScript, lint, and test scripts', () => {
    expect(packageJson.scripts).toEqual(
      expect.objectContaining({
        dev: expect.stringContaining('vite'),
        build: expect.stringContaining('vite build'),
        preview: expect.stringContaining('vite preview'),
        lint: expect.stringContaining('eslint'),
        'type-check': expect.stringContaining('tsc --noEmit'),
        test: expect.stringContaining('vitest'),
      }),
    );
  });
});
