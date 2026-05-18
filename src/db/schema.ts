export type FieldType = 'text' | 'number' | 'textarea' | 'select' | 'multiselect';

export interface TemplateField {
  id: string;
  label: string;
  type: FieldType;
  unit?: string;
  refRange?: string;
  options?: string[];
}

export interface TemplateSection {
  id: string;
  title: string;
  fields: TemplateField[];
}

export interface PresetPack {
  id: string;
  name: string;
  values: Record<string, string>;
}

export type PrintStyle = 'lab-table' | 'procedure';

export interface TemplateSignature {
  defaultConsultantId?: string;
  showRefDoctor: boolean;
}

export interface ResultTemplate {
  layout: 'parameters' | 'sections';
  printStyle: PrintStyle;
  sections: TemplateSection[];
  headerFields: TemplateField[];
  presets: PresetPack[];
  conclusion: { comment: boolean; recommendation: boolean };
  signature: TemplateSignature;
}

export interface LabTest {
  test_code: string;
  test_name: string;
  short_name: string;
  test_category: string;
  sample_type: string;
  price: number;
  instructions?: string;
  is_active: boolean;
  template: ResultTemplate;
  created_at: string;
  updated_at: string;
}

export interface Patient {
  patient_id: string;
  name: string;
  name_lc: string;
  age_year: number;
  gender: 'Male' | 'Female' | 'Other';
  mobile: string;
  address?: string;
  referred_by?: string;
  notes?: string;
  created_at: string;
  updated_at: string;
}

export interface Result {
  result_id: string;
  patient_id: string;
  test_code: string;
  template_snapshot: ResultTemplate;
  values: Record<string, string>;
  header_values?: Record<string, string>;
  consultant_id?: string;
  ref_doctor?: string;
  report_no?: string;
  comment?: string;
  recommendation?: string;
  created_at: string;
}

export interface MasterDataItem {
  id?: number;
  xtype: string;
  xcode: string;
  description?: string;
  is_active: boolean;
}

export type Severity = 'normal' | 'mild' | 'moderate' | 'severe' | 'critical';

export interface Finding {
  id?: number;
  test_code: string;
  field_id: string;
  value: string;
  severity: Severity;
  is_active: boolean;
}

export interface Consultant {
  consultant_id: string;
  name: string;
  credentials: string;
  designation?: string;
  institution?: string;
  is_active: boolean;
  created_at: string;
}

export interface MetaEntry {
  key: string;
  value: unknown;
}

export const DB_NAME = 'dms-local';
export const DB_VERSION = 2;

export const STORES = {
  masterData: 'masterData',
  labTests: 'labTests',
  findings: 'findings',
  patients: 'patients',
  results: 'results',
  consultants: 'consultants',
  meta: 'meta',
} as const;

export const MASTER_DATA_TYPES = {
  Department: 'Department',
  Designation: 'Designations',
  TestCategory: 'Test Categories',
  SampleType: 'Sample Types',
  PatientType: 'Patient Type',
} as const;

export type MasterDataType =
  (typeof MASTER_DATA_TYPES)[keyof typeof MASTER_DATA_TYPES];

/** Fill in defaults for older templates that may be missing new fields. */
export function normalizeTemplate(t: Partial<ResultTemplate> | undefined): ResultTemplate {
  return {
    layout: t?.layout ?? 'parameters',
    printStyle: t?.printStyle ?? 'lab-table',
    sections: t?.sections ?? [{ id: 'main', title: 'Parameters', fields: [] }],
    headerFields: t?.headerFields ?? [],
    presets: t?.presets ?? [],
    conclusion: t?.conclusion ?? { comment: true, recommendation: false },
    signature: t?.signature ?? { showRefDoctor: false },
  };
}
