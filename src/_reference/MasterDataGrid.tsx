import { useNavigate } from 'react-router-dom';
import {
    Building2, UserCog, ChevronRight, FlaskConical, Database,
} from 'lucide-react';
import { cn } from '@/lib/utils';

// ─── Dashboard Tile Definitions ───────────────────────────────────────────────

export interface DashboardTile {
    slug: string;
    label: string;
    description: string;
    icon: React.ComponentType<{ className?: string }>;
    gradient: string;
    iconBg: string;
    iconColor: string;
    badge?: string;
}

export const TILES: DashboardTile[] = [
    {
        slug: 'lab-tests',
        label: 'Lab Tests',
        description: 'Manage laboratory tests, pricing, parameters, and sample types.',
        icon: FlaskConical,
        gradient: 'from-violet-500/10 to-violet-50',
        iconBg: 'bg-violet-100',
        iconColor: 'text-violet-600',
    },
    {
        slug: 'departments',
        label: 'Departments',
        description: 'Configure hospital departments such as Cardiology, Radiology, etc.',
        icon: Building2,
        gradient: 'from-sky-500/10 to-sky-50',
        iconBg: 'bg-sky-100',
        iconColor: 'text-sky-600',
    },
    {
        slug: 'designations',
        label: 'Designations',
        description: 'Manage employee job titles like Consultant, Nurse, Technician.',
        icon: UserCog,
        gradient: 'from-emerald-500/10 to-emerald-50',
        iconBg: 'bg-emerald-100',
        iconColor: 'text-emerald-600',
    },
    {
        slug: 'patientType',
        label: 'Patient Type',
        description: 'Manage Patient Type titles like Indoor, Outdoor, Emergency, etc.',
        icon: UserCog,
        gradient: 'from-emerald-500/10 to-emerald-50',
        iconBg: 'bg-emerald-100',
        iconColor: 'text-emerald-600',
    },
];

// ─── Component ────────────────────────────────────────────────────────────────

export default function MasterDataGrid() {
    const navigate = useNavigate();

    return (
        <div className="max-w-6xl mx-auto space-y-8 pb-12">
            {/* Header */}
            <div className="flex items-start gap-4">
                <div className="p-3 bg-primary/10 rounded-xl">
                    <Database className="w-7 h-7 text-primary" />
                </div>
                <div>
                    <h1 className="text-2xl font-bold text-slate-900 tracking-tight">Master Data Setup</h1>
                    <p className="text-sm text-slate-500 mt-1">Configure system-wide lookup data used across all modules.</p>
                </div>
            </div>

            {/* Grid */}
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-2 xl:grid-cols-2 gap-5">
                {TILES.map(tile => {
                    const Icon = tile.icon;
                    return (
                        <button
                            key={tile.slug}
                            onClick={() => navigate(tile.slug)}
                            className={cn(
                                'group relative text-left rounded-2xl border border-slate-200 bg-gradient-to-br p-6 shadow-sm',
                                'hover:shadow-lg hover:-translate-y-0.5 transition-all duration-200 cursor-pointer',
                                tile.gradient,
                            )}
                        >
                            {/* Icon */}
                            <div className={cn('w-13 h-13 rounded-xl flex items-center justify-center mb-4 p-3 w-14 h-14', tile.iconBg)}>
                                <Icon className={cn('w-7 h-7', tile.iconColor)} />
                            </div>

                            {/* Content */}
                            <div className="space-y-1.5">
                                <h3 className="text-base font-bold text-slate-900 group-hover:text-primary transition-colors">
                                    {tile.label}
                                </h3>
                                <p className="text-sm text-slate-500 leading-relaxed">
                                    {tile.description}
                                </p>
                            </div>

                            {/* Arrow */}
                            <div className="absolute top-5 right-5 opacity-0 group-hover:opacity-100 transition-opacity">
                                <ChevronRight className="w-5 h-5 text-slate-400" />
                            </div>
                        </button>
                    );
                })}
            </div>
        </div>
    );
}
