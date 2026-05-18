import { Link } from 'react-router-dom';
import {
  Database,
  FlaskConical,
  Users,
  Briefcase,
  TestTube2,
  ListTree,
  UserRound,
} from 'lucide-react';
import { MASTER_DATA_TYPES } from '@/db/schema';

interface Tile {
  slug: string;
  label: string;
  description: string;
  icon: React.ElementType;
  xtype?: string;
}

export const TILES: Tile[] = [
  {
    slug: 'lab-tests',
    label: 'Lab Tests',
    description: 'Define tests, parameters, and result templates',
    icon: FlaskConical,
  },
  {
    slug: 'consultants',
    label: 'Consultants',
    description: 'Signing doctors with credentials shown on the report footer',
    icon: UserRound,
  },
  {
    slug: 'test-categories',
    label: 'Test Categories',
    description: 'Group tests for reporting',
    icon: ListTree,
    xtype: MASTER_DATA_TYPES.TestCategory,
  },
  {
    slug: 'sample-types',
    label: 'Sample Types',
    description: 'EDTA, Serum, Urine, etc.',
    icon: TestTube2,
    xtype: MASTER_DATA_TYPES.SampleType,
  },
  {
    slug: 'departments',
    label: 'Departments',
    description: 'Cardiology, Pathology, …',
    icon: Briefcase,
    xtype: MASTER_DATA_TYPES.Department,
  },
  {
    slug: 'designations',
    label: 'Designations',
    description: 'Consultant, Technician, …',
    icon: Users,
    xtype: MASTER_DATA_TYPES.Designation,
  },
  {
    slug: 'patient-type',
    label: 'Patient Type',
    description: 'Indoor / Outdoor / Walk-in',
    icon: Users,
    xtype: MASTER_DATA_TYPES.PatientType,
  },
];

export default function MasterDataHome() {
  return (
    <div className="max-w-5xl">
      <div className="mb-6 flex items-center gap-3">
        <Database className="w-6 h-6 text-primary" />
        <div>
          <h1 className="text-xl font-bold text-text-primary">Master Data</h1>
          <p className="text-sm text-text-muted">
            Set up the data the rest of the app depends on.
          </p>
        </div>
      </div>
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
        {TILES.map((t) => (
          <Link
            key={t.slug}
            to={`/master-data/${t.slug}`}
            className="bg-white border border-border rounded-xl p-5 hover:border-primary hover:shadow-md transition-all group"
          >
            <div className="flex items-start gap-3">
              <div className="w-10 h-10 bg-primary/10 text-primary rounded-lg flex items-center justify-center shrink-0 group-hover:bg-primary group-hover:text-white transition-colors">
                <t.icon className="w-5 h-5" />
              </div>
              <div className="min-w-0">
                <h3 className="font-semibold text-text-primary">{t.label}</h3>
                <p className="text-xs text-text-muted mt-0.5">{t.description}</p>
              </div>
            </div>
          </Link>
        ))}
      </div>
    </div>
  );
}
