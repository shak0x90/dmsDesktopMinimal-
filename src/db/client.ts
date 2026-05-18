import { openDB, type DBSchema, type IDBPDatabase } from 'idb';
import {
  DB_NAME,
  DB_VERSION,
  STORES,
  type Consultant,
  type Finding,
  type LabTest,
  type MasterDataItem,
  type MetaEntry,
  type Patient,
  type Result,
} from './schema';

interface DMSDB extends DBSchema {
  masterData: {
    key: number;
    value: MasterDataItem;
    indexes: { 'by-xtype': string };
  };
  labTests: {
    key: string;
    value: LabTest;
    indexes: { 'by-category': string; 'by-active': string };
  };
  findings: {
    key: number;
    value: Finding;
    indexes: { 'by-test-field': [string, string]; 'by-test': string };
  };
  patients: {
    key: string;
    value: Patient;
    indexes: { 'by-mobile': string; 'by-name-lc': string };
  };
  results: {
    key: string;
    value: Result;
    indexes: { 'by-patient': string; 'by-test': string; 'by-date': string };
  };
  consultants: {
    key: string;
    value: Consultant;
    indexes: { 'by-active': string };
  };
  meta: {
    key: string;
    value: MetaEntry;
  };
}

let dbPromise: Promise<IDBPDatabase<DMSDB>> | null = null;
let openDb: IDBPDatabase<DMSDB> | null = null;

export function getDB(): Promise<IDBPDatabase<DMSDB>> {
  if (!dbPromise) {
    dbPromise = openDB<DMSDB>(DB_NAME, DB_VERSION, {
      blocked(currentVersion, blockedVersion) {
        // Another tab/window is holding an older version open. Surface it.
        console.warn(
          `IndexedDB upgrade blocked: this tab wants v${blockedVersion} but another connection is on v${currentVersion}. Close other tabs of this app and reload.`,
        );
      },
      blocking() {
        // A newer version of the app is trying to upgrade — release our hold so it can proceed.
        console.warn('IndexedDB blocking() — closing this connection so a newer version can upgrade.');
        openDb?.close();
        dbPromise = null;
        openDb = null;
      },
      terminated() {
        console.warn('IndexedDB connection terminated unexpectedly.');
        dbPromise = null;
        openDb = null;
      },
      upgrade(db, oldVersion) {
        if (oldVersion < 1) {
          const s1 = db.createObjectStore(STORES.masterData, {
            keyPath: 'id',
            autoIncrement: true,
          });
          s1.createIndex('by-xtype', 'xtype');

          const s2 = db.createObjectStore(STORES.labTests, { keyPath: 'test_code' });
          s2.createIndex('by-category', 'test_category');
          s2.createIndex('by-active', 'is_active');

          const s3 = db.createObjectStore(STORES.findings, {
            keyPath: 'id',
            autoIncrement: true,
          });
          s3.createIndex('by-test-field', ['test_code', 'field_id']);
          s3.createIndex('by-test', 'test_code');

          const s4 = db.createObjectStore(STORES.patients, { keyPath: 'patient_id' });
          s4.createIndex('by-mobile', 'mobile');
          s4.createIndex('by-name-lc', 'name_lc');

          const s5 = db.createObjectStore(STORES.results, { keyPath: 'result_id' });
          s5.createIndex('by-patient', 'patient_id');
          s5.createIndex('by-test', 'test_code');
          s5.createIndex('by-date', 'created_at');

          db.createObjectStore(STORES.meta, { keyPath: 'key' });
        }
        if (oldVersion < 2) {
          const s = db.createObjectStore(STORES.consultants, { keyPath: 'consultant_id' });
          s.createIndex('by-active', 'is_active');
        }
      },
    }).then((db) => {
      openDb = db;
      return db;
    });
  }
  return dbPromise;
}

export async function getMeta<T = unknown>(key: string): Promise<T | undefined> {
  const db = await getDB();
  const row = await db.get(STORES.meta, key);
  return row?.value as T | undefined;
}

export async function setMeta(key: string, value: unknown): Promise<void> {
  const db = await getDB();
  await db.put(STORES.meta, { key, value });
}
