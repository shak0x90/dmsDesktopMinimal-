import { Link } from 'react-router-dom';
import { FlaskConical, ChevronRight, Database, ArrowLeft } from 'lucide-react';
import LabManagement from '../LabManagement';
import { cn } from '@/lib/utils';
import { TILES } from './MasterDataGrid';

export default function LabTestsView() {
    const tile = TILES.find(t => t.slug === 'lab-tests')!;

    return (
        <div className="space-y-4">
            {/* Breadcrumb */}
            <div className="flex items-center gap-2 text-sm text-slate-500">
                <Link
                    to="/admin/master-data"
                    className="hover:text-primary transition-colors font-medium flex items-center gap-1.5"
                >
                    <Database className="w-3.5 h-3.5" />
                    Master Data
                </Link>
                <ChevronRight className="w-3.5 h-3.5 text-slate-300" />
                <span className="text-slate-800 font-semibold">Lab Tests</span>
            </div>

            {/* Back button + title */}
            <div className="flex items-center gap-3">
                <Link
                    to="/admin/master-data"
                    className="w-9 h-9 flex items-center justify-center rounded-xl border border-slate-200 bg-white hover:bg-slate-50 text-slate-500 hover:text-slate-800 shadow-sm transition-colors"
                    title="Back to Master Data"
                >
                    <ArrowLeft className="w-4 h-4" />
                </Link>
                <div className={cn('p-2.5 rounded-xl', tile.iconBg)}>
                    <FlaskConical className={cn('w-5 h-5', tile.iconColor)} />
                </div>
                <div>
                    <h2 className="text-xl font-bold text-slate-900">Lab Tests</h2>
                    <p className="text-xs text-slate-500">Manage laboratory tests, pricing and parameters</p>
                </div>
            </div>

            {/* Lab management content */}
            <LabManagement />
        </div>
    );
}
