import { getDB } from './client';
import { uuid } from '@/lib/id';
import { STORES, type Consultant } from './schema';

export type NewConsultant = Omit<Consultant, 'consultant_id' | 'created_at'>;

export const consultantRepo = {
  async list(): Promise<Consultant[]> {
    const db = await getDB();
    const rows = await db.getAll(STORES.consultants);
    return rows.sort((a, b) => a.name.localeCompare(b.name));
  },

  async listActive(): Promise<Consultant[]> {
    const all = await this.list();
    return all.filter((c) => c.is_active);
  },

  async get(consultant_id: string): Promise<Consultant | undefined> {
    const db = await getDB();
    return db.get(STORES.consultants, consultant_id);
  },

  async create(input: NewConsultant): Promise<Consultant> {
    const db = await getDB();
    const consultant: Consultant = {
      ...input,
      consultant_id: `C-${uuid().slice(0, 8)}`,
      created_at: new Date().toISOString(),
    };
    await db.add(STORES.consultants, consultant);
    return consultant;
  },

  async update(consultant_id: string, patch: Partial<NewConsultant>): Promise<Consultant> {
    const db = await getDB();
    const existing = await db.get(STORES.consultants, consultant_id);
    if (!existing) throw new Error(`Consultant ${consultant_id} not found`);
    const merged: Consultant = { ...existing, ...patch, consultant_id };
    await db.put(STORES.consultants, merged);
    return merged;
  },

  async delete(consultant_id: string): Promise<void> {
    const db = await getDB();
    await db.delete(STORES.consultants, consultant_id);
  },
};
