import { getDB } from './client';
import { STORES, type MasterDataItem } from './schema';

export const masterDataRepo = {
  async list(xtype?: string): Promise<MasterDataItem[]> {
    const db = await getDB();
    if (!xtype) return db.getAll(STORES.masterData);
    return db.getAllFromIndex(STORES.masterData, 'by-xtype', xtype);
  },

  async add(item: Omit<MasterDataItem, 'id'>): Promise<MasterDataItem> {
    const db = await getDB();
    const id = (await db.add(STORES.masterData, item as MasterDataItem)) as number;
    return { ...item, id };
  },

  async update(id: number, patch: Partial<MasterDataItem>): Promise<MasterDataItem> {
    const db = await getDB();
    const existing = await db.get(STORES.masterData, id);
    if (!existing) throw new Error(`Master data row ${id} not found`);
    const merged: MasterDataItem = { ...existing, ...patch, id };
    await db.put(STORES.masterData, merged);
    return merged;
  },

  async delete(id: number): Promise<void> {
    const db = await getDB();
    await db.delete(STORES.masterData, id);
  },

  async toggleActive(id: number, is_active: boolean): Promise<MasterDataItem> {
    return this.update(id, { is_active });
  },
};
