import { test } from '@playwright/test';
import { verifyEnvelopeScenario } from '../../support/envelope-scenario';

test('Versioned task data is read from the browser localStorage envelope', { tag: ['@FEAT-000', '@FAC-003'] }, async ({ page, baseURL }) => {
  await verifyEnvelopeScenario(page, baseURL!, 'FAC-003');
});
