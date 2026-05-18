import { getMeta, setMeta } from '@/db/client';

export function uuid(): string {
  if (typeof crypto !== 'undefined' && 'randomUUID' in crypto) {
    return crypto.randomUUID();
  }
  return `id-${Date.now()}-${Math.random().toString(36).slice(2, 10)}`;
}

export function slugify(input: string): string {
  return (
    input
      .toLowerCase()
      .trim()
      .replace(/[^a-z0-9]+/g, '_')
      .replace(/^_+|_+$/g, '')
      .slice(0, 40) || `f_${Date.now().toString(36)}`
  );
}

export async function nextPatientId(): Promise<string> {
  const last = (await getMeta<number>('lastPatientNum')) ?? 0;
  const next = last + 1;
  await setMeta('lastPatientNum', next);
  return `P-${next.toString().padStart(6, '0')}`;
}

function yymm(d = new Date()): string {
  const yy = d.getFullYear().toString().slice(-2);
  const mm = (d.getMonth() + 1).toString().padStart(2, '0');
  return `${yy}${mm}`;
}

/** Generates the AN code printed in the procedure report header. */
export async function nextReportNo(): Promise<string> {
  const last = (await getMeta<number>('lastReportNum')) ?? 0;
  const next = last + 1;
  await setMeta('lastReportNum', next);
  return `AN${yymm()}${next.toString().padStart(6, '0')}`;
}

/** Derives the HN code (hospital number) shown on the procedure report from a patient_id. */
export function hospitalNumberFor(patient_id: string, created_at?: string): string {
  const numeric = patient_id.replace(/[^0-9]/g, '') || '0';
  const date = created_at ? new Date(created_at) : new Date();
  return `H${yymm(date)}${numeric.padStart(6, '0')}`;
}

/** Derives the RP (report print) code from a result_id. */
export function rpCodeFor(result_id: string, created_at?: string): string {
  const compact = result_id.replace(/-/g, '').slice(0, 10).toUpperCase();
  const date = created_at ? new Date(created_at) : new Date();
  return `DSI${yymm(date)}${compact}`;
}
