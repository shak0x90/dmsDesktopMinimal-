import { getDB } from './client';
import { STORES, type Finding } from './schema';

export const findingsRepo = {
  async listFor(test_code: string, field_id?: string): Promise<Finding[]> {
    const db = await getDB();
    if (field_id) {
      return db.getAllFromIndex(STORES.findings, 'by-test-field', [test_code, field_id]);
    }
    return db.getAllFromIndex(STORES.findings, 'by-test', test_code);
  },

  async create(finding: Omit<Finding, 'id'>): Promise<Finding> {
    const db = await getDB();
    const id = (await db.add(STORES.findings, finding as Finding)) as number;
    return { ...finding, id };
  },

  async update(id: number, patch: Partial<Finding>): Promise<Finding> {
    const db = await getDB();
    const existing = await db.get(STORES.findings, id);
    if (!existing) throw new Error(`Finding ${id} not found`);
    const merged: Finding = { ...existing, ...patch, id };
    await db.put(STORES.findings, merged);
    return merged;
  },

  async delete(id: number): Promise<void> {
    const db = await getDB();
    await db.delete(STORES.findings, id);
  },
};
