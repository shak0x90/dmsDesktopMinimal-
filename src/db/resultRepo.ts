import { getDB } from './client';
import { uuid } from '@/lib/id';
import { STORES, type Result } from './schema';

export type NewResult = Omit<Result, 'result_id' | 'created_at'>;

export const resultRepo = {
  async list(): Promise<Result[]> {
    const db = await getDB();
    const rows = await db.getAll(STORES.results);
    return rows.sort((a, b) => b.created_at.localeCompare(a.created_at));
  },

  async get(result_id: string): Promise<Result | undefined> {
    const db = await getDB();
    return db.get(STORES.results, result_id);
  },

  async listForPatient(patient_id: string): Promise<Result[]> {
    const db = await getDB();
    const rows = await db.getAllFromIndex(STORES.results, 'by-patient', patient_id);
    return rows.sort((a, b) => b.created_at.localeCompare(a.created_at));
  },

  async create(input: NewResult): Promise<Result> {
    const db = await getDB();
    const result: Result = {
      ...input,
      result_id: uuid(),
      created_at: new Date().toISOString(),
    };
    await db.add(STORES.results, result);
    return result;
  },

  async delete(result_id: string): Promise<void> {
    const db = await getDB();
    await db.delete(STORES.results, result_id);
  },
};
