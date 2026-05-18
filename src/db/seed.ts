import { getDB, getMeta, setMeta } from './client';
import { STORES, type LabTest, type ResultTemplate } from './schema';

const SEEDED_KEY = 'seeded';
const SEEDED_PTCA_KEY = 'seeded_ptca';

const CAG_TEMPLATE: ResultTemplate = {
  layout: 'sections',
  printStyle: 'lab-table',
  headerFields: [],
  signature: { showRefDoctor: false },
  conclusion: { comment: true, recommendation: true },
  sections: [
    {
      id: 'procedure',
      title: 'Procedure Details',
      fields: [
        {
          id: 'drugs_used',
          label: 'Drugs Used',
          type: 'select',
          options: [
            'Diapaque 350',
            'Omnipaque 350',
            'Ultravist 370',
            'Visipaque 320',
            'Iopamidol 370',
            'Iohexol 350',
          ],
        },
        {
          id: 'access_site',
          label: 'Access Site',
          type: 'select',
          options: ['Right Radial', 'Left Radial', 'Right Femoral', 'Left Femoral', 'Right Brachial'],
        },
        {
          id: 'dominance',
          label: 'Dominance',
          type: 'select',
          options: ['Right Dominant', 'Left Dominant', 'Co-Dominant'],
        },
      ],
    },
    {
      id: 'vessels',
      title: 'Coronary Vessels',
      fields: [
        {
          id: 'lmca',
          label: 'LMCA',
          type: 'textarea',
          options: [
            'Free of disease',
            'Mild disease, no significant stenosis',
            'Ostial 50% stenosis',
            'Significant 70% stenosis',
            'Critical 90% stenosis',
          ],
        },
        {
          id: 'lad',
          label: 'LAD',
          type: 'textarea',
          options: [
            'Free of disease',
            'Proximal 50% stenosis',
            'Proximal 70% stenosis',
            'Proximal 90% stenosis',
            'Mid total occlusion with TIMI 0 flow',
          ],
        },
        {
          id: 'lcx',
          label: 'LCX',
          type: 'textarea',
          options: [
            'Free of disease',
            'Mild diffuse disease, no significant stenosis',
            'Mid 70% stenosis',
            'Total occlusion',
          ],
        },
        {
          id: 'rca',
          label: 'RCA',
          type: 'textarea',
          options: [
            'Free of disease',
            'Mid 70% stenosis',
            'Distal 90% stenosis',
            'Total occlusion',
          ],
        },
      ],
    },
  ],
  presets: [
    {
      id: 'normal_study',
      name: 'Normal study',
      values: {
        drugs_used: 'Omnipaque 350',
        access_site: 'Right Radial',
        dominance: 'Right Dominant',
        lmca: 'Free of disease',
        lad: 'Free of disease',
        lcx: 'Free of disease',
        rca: 'Free of disease',
      },
    },
    {
      id: 'triple_vessel_disease',
      name: 'Triple vessel disease',
      values: {
        drugs_used: 'Omnipaque 350',
        access_site: 'Right Femoral',
        dominance: 'Right Dominant',
        lmca: 'Mild disease, no significant stenosis',
        lad: 'Proximal 90% stenosis',
        lcx: 'Mid 70% stenosis',
        rca: 'Mid 70% stenosis',
      },
    },
  ],
};

const CBC_TEMPLATE: ResultTemplate = {
  layout: 'parameters',
  printStyle: 'lab-table',
  headerFields: [],
  signature: { showRefDoctor: false },
  conclusion: { comment: true, recommendation: false },
  sections: [
    {
      id: 'main',
      title: 'Parameters',
      fields: [
        { id: 'hb', label: 'Hemoglobin', type: 'number', unit: 'g/dL', refRange: '13.0-17.0' },
        { id: 'wbc', label: 'WBC Count', type: 'number', unit: 'x10^3/μL', refRange: '4.0-11.0' },
        { id: 'rbc', label: 'RBC Count', type: 'number', unit: 'x10^6/μL', refRange: '4.5-5.9' },
        { id: 'platelets', label: 'Platelets', type: 'number', unit: 'x10^3/μL', refRange: '150-450' },
        { id: 'hct', label: 'Hematocrit', type: 'number', unit: '%', refRange: '40-50' },
      ],
    },
  ],
  presets: [],
};

const PTCA_TEMPLATE: ResultTemplate = {
  layout: 'sections',
  printStyle: 'procedure',
  headerFields: [
    { id: 'doa', label: 'DOA', type: 'text' },
    { id: 'date', label: 'Date', type: 'text' },
    { id: 'route', label: 'Route', type: 'select', options: ['Transradial', 'Transfemoral', 'Transbrachial'] },
    { id: 'contrast_media', label: 'Contrast Media', type: 'text' },
  ],
  signature: { showRefDoctor: true },
  conclusion: { comment: false, recommendation: false },
  sections: [
    {
      id: 'material_used',
      title: 'Material Used',
      fields: [
        { id: 'guide_catheter', label: 'Guide Catheter', type: 'text' },
        { id: 'guide_wire', label: 'Guide Wire', type: 'text' },
        { id: 'stent', label: 'Stent', type: 'text' },
        { id: 'balloon', label: 'Balloon', type: 'text' },
      ],
    },
    {
      id: 'procedure',
      title: 'Procedure',
      fields: [
        {
          id: 'procedure_narrative',
          label: 'Procedure narrative',
          type: 'textarea',
          options: [
            'Primary PTCA Reports: PCI to RCA : After engaging RCA with a 6Fr. JR guide catheter and crossing the lesion with a runthrough wire, then lesion directly stented with a 3.0x28mm Promus Elite (Everolimus Eluting) coronary stent at 14 ATM pressure for 30 seconds. Post-dilatation done with a 3.5x15mm NC balloon at 16 ATM Pressure for 20 seconds. TIMI-3 distal flow was achieved without any immediate complications.\n\nThe entire procedure was well tolerated by the patient without haemodynamic compromise. Patient was shifted to CCU. The sheath was removed after 02 hours and proper hemostasis done.',
          ],
        },
      ],
    },
  ],
  presets: [],
};

const seedTests: LabTest[] = [
  {
    test_code: 'CAG',
    test_name: 'Coronary Angiogram',
    short_name: 'CAG',
    test_category: 'Cardiology',
    sample_type: 'In-vivo',
    price: 0,
    instructions: '',
    is_active: true,
    template: CAG_TEMPLATE,
    created_at: new Date().toISOString(),
    updated_at: new Date().toISOString(),
  },
  {
    test_code: 'CBC',
    test_name: 'Complete Blood Count',
    short_name: 'CBC',
    test_category: 'Hematology',
    sample_type: 'EDTA Blood',
    price: 0,
    instructions: '',
    is_active: true,
    template: CBC_TEMPLATE,
    created_at: new Date().toISOString(),
    updated_at: new Date().toISOString(),
  },
];

const ptcaSeedTest: LabTest = {
  test_code: 'PTCA',
  test_name: 'PTCA Report',
  short_name: 'PTCA',
  test_category: 'Cardiology',
  sample_type: 'In-vivo',
  price: 0,
  instructions: '',
  is_active: true,
  template: PTCA_TEMPLATE,
  created_at: new Date().toISOString(),
  updated_at: new Date().toISOString(),
};

export async function ensureSeeded(): Promise<void> {
  const db = await getDB();

  // Initial seed (CAG + CBC) — runs only on a fresh DB.
  const seeded = await getMeta<boolean>(SEEDED_KEY);
  if (!seeded) {
    const tx = db.transaction(STORES.labTests, 'readwrite');
    for (const t of seedTests) {
      const exists = await tx.store.get(t.test_code);
      if (!exists) await tx.store.add(t);
    }
    await tx.done;
    await setMeta(SEEDED_KEY, true);
  }

  // PTCA seed — runs once even on existing installs, so a re-loaded app picks it up.
  const ptcaSeeded = await getMeta<boolean>(SEEDED_PTCA_KEY);
  if (!ptcaSeeded) {
    const tx = db.transaction(STORES.labTests, 'readwrite');
    const exists = await tx.store.get(ptcaSeedTest.test_code);
    if (!exists) await tx.store.add(ptcaSeedTest);
    await tx.done;
    await setMeta(SEEDED_PTCA_KEY, true);
  }
}
