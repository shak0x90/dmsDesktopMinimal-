import { getDB } from './client';
import { STORES, normalizeTemplate, type LabTest, type ResultTemplate } from './schema';

function normalize(t: LabTest): LabTest {
  return { ...t, template: normalizeTemplate(t.template) };
}

export const labTestRepo = {
  async list(): Promise<LabTest[]> {
    const db = await getDB();
    const rows = await db.getAll(STORES.labTests);
    return rows.map(normalize);
  },

  async get(test_code: string): Promise<LabTest | undefined> {
    const db = await getDB();
    const row = await db.get(STORES.labTests, test_code);
    return row ? normalize(row) : undefined;
  },

  async create(test: LabTest): Promise<LabTest> {
    const db = await getDB();
    await db.add(STORES.labTests, normalize(test));
    return test;
  },

  async update(test_code: string, patch: Partial<LabTest>): Promise<LabTest> {
    const db = await getDB();
    const existing = await db.get(STORES.labTests, test_code);
    if (!existing) throw new Error(`Lab test ${test_code} not found`);
    const merged: LabTest = normalize({
      ...existing,
      ...patch,
      test_code: existing.test_code,
      updated_at: new Date().toISOString(),
    });
    await db.put(STORES.labTests, merged);
    return merged;
  },

  async delete(test_code: string): Promise<void> {
    const db = await getDB();
    await db.delete(STORES.labTests, test_code);
  },

  async toggleActive(test_code: string, is_active: boolean): Promise<LabTest> {
    return this.update(test_code, { is_active });
  },

  async saveTemplate(test_code: string, template: ResultTemplate): Promise<LabTest> {
    return this.update(test_code, { template });
  },
};

export function emptyTemplate(): ResultTemplate {
  return {
    layout: 'parameters',
    printStyle: 'lab-table',
    sections: [{ id: 'main', title: 'Parameters', fields: [] }],
    headerFields: [],
    presets: [],
    conclusion: { comment: true, recommendation: false },
    signature: { showRefDoctor: false },
  };
}
