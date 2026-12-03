import { readFileSync } from 'node:fs';
import { join } from 'node:path';

type SeedRecord = { id: string; type: string };

export type TaskRecord = {
  id: string;
  title: string;
  description: string;
  dueDate: string;
  priority: string;
  status: string;
  tags?: string[];
};

export type StorageEnvelope = {
  schemaVersion: number;
  tasks: TaskRecord[];
  updatedAt: string;
};

export type StorageSeed = {
  storageKey: string;
  value: StorageEnvelope;
};

const seed = JSON.parse(readFileSync(
  join(__dirname, '../fixtures/feat-000-application-foundation.seed.json'),
  'utf8',
)) as {
  records: Record<string, SeedRecord>;
  scenarios?: Record<string, string[]>;
};

const envelopeRecords = [
  'REC-FEAT-000-LOCALSTORAGE-ENVELOPE',
  'STORAGE-001',
  'ENV-FEAT-000-TASKS-V1',
  'TASK-FEAT-000-PENDING-001',
  'TASK-FEAT-000-COMPLETED-002',
];

const recordsNamedInScenarios: Record<string, string[]> = {
  'FAC-001': ['REC-FEAT-000-STATIC-APP-LOAD', 'ROUTE-001'],
  'FAC-002': envelopeRecords,
  'FAC-003': envelopeRecords,
  'FAC-004': ['REC-FEAT-000-BROWSER-ONLY-CONSTRAINTS', 'ENV-FEAT-000-TASKS-V1'],
  'FAC-006': [
    'REC-FEAT-000-RESPONSIVE-KEYBOARD-SHELL',
    'VIEWPORT-FEAT-000-MOBILE',
    'VIEWPORT-FEAT-000-DESKTOP',
  ],
};

export function scenarioSeed(facId: string) {
  const recordIds = seed.scenarios?.[facId] ?? recordsNamedInScenarios[facId];

  function record<Fields>(id: string, type: string): SeedRecord & Fields {
    const value = seed.records[id];
    if (!value || value.type !== type) {
      throw new Error(`Expected ${type} seed record ${id} for ${facId}`);
    }
    return value as SeedRecord & Fields;
  }

  return {
    record<Fields>(id: string, type: string) {
      if (!recordIds?.includes(id)) {
        throw new Error(`Seed record ${id} is not assigned to ${facId}`);
      }
      return record<Fields>(id, type);
    },
    reference: record,
  };
}
