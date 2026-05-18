import { getDB } from './client';
import { nextPatientId } from '@/lib/id';
import { STORES, type Patient } from './schema';

export type NewPatient = Omit<Patient, 'patient_id' | 'name_lc' | 'created_at' | 'updated_at'>;

export const patientRepo = {
  async list(): Promise<Patient[]> {
    const db = await getDB();
    const rows = await db.getAll(STORES.patients);
    return rows.sort((a, b) => b.created_at.localeCompare(a.created_at));
  },

  async get(patient_id: string): Promise<Patient | undefined> {
    const db = await getDB();
    return db.get(STORES.patients, patient_id);
  },

  async create(input: NewPatient): Promise<Patient> {
    const db = await getDB();
    const patient_id = await nextPatientId();
    const now = new Date().toISOString();
    const patient: Patient = {
      ...input,
      patient_id,
      name_lc: input.name.trim().toLowerCase(),
      created_at: now,
      updated_at: now,
    };
    await db.add(STORES.patients, patient);
    return patient;
  },

  async update(patient_id: string, patch: Partial<NewPatient>): Promise<Patient> {
    const db = await getDB();
    const existing = await db.get(STORES.patients, patient_id);
    if (!existing) throw new Error(`Patient ${patient_id} not found`);
    const merged: Patient = {
      ...existing,
      ...patch,
      patient_id,
      name_lc: (patch.name ?? existing.name).trim().toLowerCase(),
      updated_at: new Date().toISOString(),
    };
    await db.put(STORES.patients, merged);
    return merged;
  },

  async delete(patient_id: string): Promise<void> {
    const db = await getDB();
    await db.delete(STORES.patients, patient_id);
  },

  async search(query: string): Promise<Patient[]> {
    const q = query.trim().toLowerCase();
    if (!q) return this.list();
    const all = await this.list();
    return all.filter(
      (p) =>
        p.name_lc.includes(q) ||
        p.mobile?.includes(q) ||
        p.patient_id.toLowerCase().includes(q),
    );
  },
};
