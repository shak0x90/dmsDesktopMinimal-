import { getDB } from './client';
import { STORES } from './schema';

const ALL_STORES = Object.values(STORES) as Array<keyof typeof STORES>;

interface BackupFile {
  version: number;
  exportedAt: string;
  data: Record<string, unknown[]>;
}

export async function exportAll(): Promise<Blob> {
  const db = await getDB();
  const data: Record<string, unknown[]> = {};
  for (const store of ALL_STORES) {
    data[store] = await db.getAll(store);
  }
  const payload: BackupFile = {
    version: 1,
    exportedAt: new Date().toISOString(),
    data,
  };
  return new Blob([JSON.stringify(payload, null, 2)], { type: 'application/json' });
}

export async function importAll(
  file: File,
  mode: 'replace' | 'merge',
): Promise<{ added: number; replaced: number; skipped: number }> {
  const text = await file.text();
  const parsed = JSON.parse(text) as BackupFile;
  if (!parsed || parsed.version !== 1 || !parsed.data) {
    throw new Error('Invalid backup file');
  }
  const db = await getDB();
  let added = 0;
  let replaced = 0;
  let skipped = 0;
  for (const store of ALL_STORES) {
    const rows = parsed.data[store];
    if (!Array.isArray(rows)) continue;
    const tx = db.transaction(store, 'readwrite');
    if (mode === 'replace') {
      await tx.store.clear();
    }
    for (const row of rows) {
      try {
        if (mode === 'merge') {
          // For keyPath stores, put is idempotent. For autoIncrement, we drop the id to avoid collisions.
          if (store === 'masterData' || store === 'findings') {
            const { id: _id, ...rest } = row as { id?: number; [k: string]: unknown };
            void _id;
            await tx.store.add(rest as never);
            added++;
          } else {
            await tx.store.put(row as never);
            replaced++;
          }
        } else {
          if (store === 'masterData' || store === 'findings') {
            const { id: _id, ...rest } = row as { id?: number; [k: string]: unknown };
            void _id;
            await tx.store.add(rest as never);
          } else {
            await tx.store.add(row as never);
          }
          added++;
        }
      } catch {
        skipped++;
      }
    }
    await tx.done;
  }
  return { added, replaced, skipped };
}
