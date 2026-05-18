import { useState, useRef, useEffect } from 'react';
import { ChevronDown, X, RotateCcw } from 'lucide-react';
import { cn } from '@/lib/utils';

// ─── CAG Report Field Definitions ─────────────────────────────────────────────

interface CagField {
    id: string;
    label: string;
    category: 'procedure' | 'vessel' | 'summary';
    options: string[];
    placeholder: string;
}

export const CAG_FIELDS: CagField[] = [
    // Procedure
    {
        id: 'drugs_used',
        label: 'Drugs Used',
        category: 'procedure',
        placeholder: 'Select or type contrast agent...',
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
        category: 'procedure',
        placeholder: 'Select access site...',
        options: [
            'Right Radial',
            'Left Radial',
            'Right Femoral',
            'Left Femoral',
            'Right Brachial',
        ],
    },
    {
        id: 'dominance',
        label: 'Dominance',
        category: 'procedure',
        placeholder: 'Select dominance...',
        options: ['Right Dominant', 'Left Dominant', 'Co-Dominant'],
    },
    // Vessels
    {
        id: 'lmca',
        label: 'LMCA',
        category: 'vessel',
        placeholder: 'Select or type LMCA finding...',
        options: [
            'Free of disease',
            'Normal, good size vessel',
            'Mild disease, no significant stenosis',
            'Ostial 30% stenosis',
            'Ostial 50% stenosis',
            'Distal 50% stenosis involving bifurcation',
            'Significant 70% stenosis',
            'Critical 90% stenosis',
            'Short LMCA, normal',
        ],
    },
    {
        id: 'lad',
        label: 'LAD',
        category: 'vessel',
        placeholder: 'Select or type LAD finding...',
        options: [
            'Free of disease',
            'Type III artery, good size vessel free of disease',
            'Type II artery, normal course',
            'Mild diffuse disease, no significant stenosis',
            'Proximal 50% stenosis',
            'Proximal 70% stenosis',
            'Proximal 90% stenosis',
            'Mid 70% stenosis',
            'Mid 90% stenosis with TIMI III flow',
            'Mid total occlusion with TIMI 0 flow',
            'Diffuse disease proximal to mid 60-70% stenosis',
            'Proximal 80% stenosis, mid 70% stenosis (tandem lesion)',
            'Good size vessel, wraps around apex',
            'Small caliber vessel, no significant disease',
        ],
    },
    {
        id: 'lcx',
        label: 'LCX',
        category: 'vessel',
        placeholder: 'Select or type LCX finding...',
        options: [
            'Free of disease',
            'Good size vessel free of disease',
            'Non-dominant, small vessel, free of disease',
            'Mild diffuse disease, no significant stenosis',
            'Proximal 50% stenosis',
            'Proximal 70% stenosis',
            'Proximal 90% stenosis',
            'OM1 ostial 70% stenosis',
            'OM1 70% stenosis, OM2 50% stenosis',
            'Mid total occlusion',
            'Diffuse disease with 60-70% stenosis',
            'Large caliber, co-dominant vessel',
        ],
    },
    {
        id: 'rca',
        label: 'RCA',
        category: 'vessel',
        placeholder: 'Select or type RCA finding...',
        options: [
            'Free of disease',
            'Dominant good size vessel free of disease',
            'Dominant vessel, mild diffuse disease',
            'Non-dominant, small vessel, free of disease',
            'Proximal 50% stenosis',
            'Proximal 70% stenosis',
            'Proximal 90% stenosis',
            'Mid 70% stenosis',
            'Mid 90% stenosis',
            'Mid total occlusion with TIMI 0 flow',
            'Distal 70% stenosis at crux',
            'Diffuse disease proximal to mid 60-70% stenosis',
            'Ectatic vessel, no significant stenosis',
            'Dominant vessel giving PDA and PLB',
        ],
    },
    {
        id: 'ri',
        label: 'RI (Ramus)',
        category: 'vessel',
        placeholder: 'Select or type RI finding...',
        options: [
            'Free of disease',
            'Absent',
            'Small caliber, free of disease',
            'Good size vessel, free of disease',
            'Mild disease',
            'Ostial 50% stenosis',
            'Ostial 70% stenosis',
            'Proximal 90% stenosis',
        ],
    },
    {
        id: 'lima',
        label: 'LIMA',
        category: 'vessel',
        placeholder: 'Select or type LIMA finding...',
        options: [
            'Free of disease',
            'Not assessed',
            'Not applicable',
            'Patent, good flow to LAD',
            'Patent with competitive flow',
            'Stenosed at anastomotic site',
            'Occluded',
        ],
    },
    {
        id: 'graft_vessel',
        label: 'Graft Vessel',
        category: 'vessel',
        placeholder: 'Select or type graft vessel finding...',
        options: [
            'Not applicable',
            'Not assessed',
            'SVG to LAD - Patent',
            'SVG to OM - Patent',
            'SVG to RCA/PDA - Patent',
            'SVG to LAD - Occluded',
            'SVG to OM - Occluded',
            'SVG to RCA/PDA - Occluded',
            'SVG - Significant stenosis at distal anastomosis',
            'SVG - Diffuse disease',
        ],
    },
    // Summary
    {
        id: 'comment',
        label: 'Comment',
        category: 'summary',
        placeholder: 'Type or select overall impression...',
        options: [
            'Normal epicardial coronary arteries',
            'Normal coronary arteries with right dominance',
            'Mild coronary artery disease, no significant stenosis',
            'Single vessel disease (SVD)',
            'Single vessel disease (SVD) - LAD territory',
            'Single vessel disease (SVD) - RCA territory',
            'Double vessel disease (DVD)',
            'Double vessel disease (DVD) - LAD + RCA',
            'Double vessel disease (DVD) - LAD + LCX',
            'Triple vessel disease (TVD)',
            'Triple vessel disease with left main involvement',
            'Left main disease',
            'Chronic total occlusion of LAD',
            'Chronic total occlusion of RCA',
            'Ectatic coronary arteries',
            'Slow flow phenomenon noted',
        ],
    },
    {
        id: 'recommendation',
        label: 'Recommendation',
        category: 'summary',
        placeholder: 'Select or type recommendation...',
        options: [
            'Medical Management',
            'Optimal Medical Therapy (OMT)',
            'PCI to LAD',
            'PCI to RCA',
            'PCI to LCX',
            'PCI to LMCA',
            'Staged PCI',
            'CABG (Coronary Artery Bypass Grafting)',
            'Heart Team discussion recommended',
            'Repeat angiogram after medical optimization',
            'FFR/iFR assessment recommended',
            'IVUS/OCT guided PCI recommended',
            'No further intervention needed',
        ],
    },
];

// ─── Preset Configurations ────────────────────────────────────────────────────

export interface CagPreset {
    name: string;
    color: string;
    values: Record<string, string>;
}

export const CAG_PRESETS: CagPreset[] = [
    {
        name: 'Normal',
        color: 'emerald',
        values: {
            drugs_used: 'Omnipaque 350',
            access_site: 'Right Radial',
            dominance: 'Right Dominant',
            lmca: 'Free of disease',
            lad: 'Type III artery, good size vessel free of disease',
            lcx: 'Good size vessel free of disease',
            rca: 'Dominant good size vessel free of disease',
            ri: 'Free of disease',
            lima: 'Not applicable',
            graft_vessel: 'Not applicable',
            comment: 'Normal epicardial coronary arteries',
            recommendation: 'Medical Management',
        },
    },
    {
        name: 'SVD-LAD',
        color: 'amber',
        values: {
            drugs_used: 'Omnipaque 350',
            access_site: 'Right Radial',
            dominance: 'Right Dominant',
            lmca: 'Free of disease',
            lad: 'Proximal 70% stenosis',
            lcx: 'Good size vessel free of disease',
            rca: 'Dominant good size vessel free of disease',
            ri: 'Free of disease',
            lima: 'Not applicable',
            graft_vessel: 'Not applicable',
            comment: 'Single vessel disease (SVD) - LAD territory',
            recommendation: 'PCI to LAD',
        },
    },
    {
        name: 'DVD',
        color: 'orange',
        values: {
            drugs_used: 'Omnipaque 350',
            access_site: 'Right Radial',
            dominance: 'Right Dominant',
            lmca: 'Free of disease',
            lad: 'Proximal 70% stenosis',
            lcx: 'Good size vessel free of disease',
            rca: 'Mid 70% stenosis',
            ri: 'Free of disease',
            lima: 'Not applicable',
            graft_vessel: 'Not applicable',
            comment: 'Double vessel disease (DVD) - LAD + RCA',
            recommendation: 'Heart Team discussion recommended',
        },
    },
    {
        name: 'TVD',
        color: 'red',
        values: {
            drugs_used: 'Omnipaque 350',
            access_site: 'Right Radial',
            dominance: 'Right Dominant',
            lmca: 'Mild disease, no significant stenosis',
            lad: 'Proximal 90% stenosis',
            lcx: 'Proximal 70% stenosis',
            rca: 'Mid 90% stenosis',
            ri: 'Ostial 50% stenosis',
            lima: 'Not applicable',
            graft_vessel: 'Not applicable',
            comment: 'Triple vessel disease (TVD)',
            recommendation: 'CABG (Coronary Artery Bypass Grafting)',
        },
    },
    {
        name: 'Left Main',
        color: 'rose',
        values: {
            drugs_used: 'Omnipaque 350',
            access_site: 'Right Femoral',
            dominance: 'Right Dominant',
            lmca: 'Significant 70% stenosis',
            lad: 'Diffuse disease proximal to mid 60-70% stenosis',
            lcx: 'Proximal 70% stenosis',
            rca: 'Dominant vessel, mild diffuse disease',
            ri: 'Absent',
            lima: 'Not applicable',
            graft_vessel: 'Not applicable',
            comment: 'Triple vessel disease with left main involvement',
            recommendation: 'CABG (Coronary Artery Bypass Grafting)',
        },
    },
];

// ─── Combobox Component ───────────────────────────────────────────────────────

interface ComboboxProps {
    value: string;
    onChange: (val: string) => void;
    options: string[];
    placeholder: string;
    className?: string;
}

function Combobox({ value, onChange, options, placeholder, className }: ComboboxProps) {
    const [open, setOpen] = useState(false);
    const [filter, setFilter] = useState('');
    const ref = useRef<HTMLDivElement>(null);
    const inputRef = useRef<HTMLInputElement>(null);

    useEffect(() => {
        const handler = (e: MouseEvent) => {
            if (ref.current && !ref.current.contains(e.target as Node)) setOpen(false);
        };
        document.addEventListener('mousedown', handler);
        return () => document.removeEventListener('mousedown', handler);
    }, []);

    const filtered = options.filter(o => o.toLowerCase().includes((filter || value).toLowerCase()));
    const hasValue = value.trim().length > 0;

    return (
        <div ref={ref} className={cn("relative", className)}>
            <div className="flex items-center gap-1">
                {/* Editable input — always free-text */}
                <input
                    ref={inputRef}
                    type="text"
                    value={open ? (filter !== '' ? filter : value) : value}
                    onChange={e => { setFilter(e.target.value); onChange(e.target.value); if (!open) setOpen(true); }}
                    onFocus={() => { setOpen(true); setFilter(''); }}
                    placeholder={placeholder}
                    autoComplete="off"
                    className="flex-1 min-w-0 rounded-md border border-border bg-white px-3 py-1.5 text-xs text-text-primary focus:border-primary focus:ring-1 focus:ring-primary/20 outline-none transition-all"
                />

                {/* Clear (X) button — only when there's a value */}
                {hasValue && (
                    <button
                        type="button"
                        tabIndex={-1}
                        onMouseDown={e => {
                            e.preventDefault();
                            onChange('');
                            setFilter('');
                            inputRef.current?.focus();
                        }}
                        className="shrink-0 h-[30px] px-1.5 rounded-md border border-border bg-slate-50 hover:bg-red-50 text-slate-400 hover:text-red-500 transition-colors"
                        title="Clear"
                    >
                        <X className="w-3.5 h-3.5" />
                    </button>
                )}

                {/* Dropdown trigger — chevron */}
                <button
                    type="button"
                    tabIndex={-1}
                    onClick={() => { setOpen(!open); if (!open) inputRef.current?.focus(); }}
                    className="shrink-0 h-[30px] px-1.5 rounded-md border border-border bg-slate-50 hover:bg-slate-100 text-slate-400 hover:text-primary transition-colors"
                    title="Preset options"
                >
                    <ChevronDown className={cn("w-3.5 h-3.5 transition-transform duration-150", open && "rotate-180")} />
                </button>
            </div>

            {/* Dropdown list */}
            {open && filtered.length > 0 && (
                <div className="absolute top-full left-0 z-50 mt-1 w-full max-h-44 overflow-y-auto bg-white border border-border rounded-lg shadow-xl py-1">
                    <div className="px-3 py-1.5 bg-slate-50 border-b border-border sticky top-0">
                        <span className="text-[10px] font-bold text-slate-400 uppercase tracking-wide">Preset Findings</span>
                    </div>
                    {filtered.map((opt, i) => (
                        <button
                            key={i}
                            type="button"
                            onMouseDown={e => {
                                e.preventDefault();
                                onChange(opt);
                                setOpen(false);
                                setFilter('');
                            }}
                            className={cn(
                                "w-full text-left px-3 py-1.5 text-xs hover:bg-primary/5 transition-colors",
                                value === opt ? "bg-primary/10 text-primary font-semibold" : "text-text-primary"
                            )}
                        >
                            {opt}
                        </button>
                    ))}
                </div>
            )}
        </div>
    );
}

// ─── CAG Report Form ──────────────────────────────────────────────────────────

interface CagReportFormProps {
    values: Record<string, string>;
    onChange: (id: string, value: string) => void;
    activePreset: string | null;
    onApplyPreset: (preset: CagPreset) => void;
    onReset?: () => void;
}

const categoryLabels: Record<string, string> = {
    procedure: 'Procedure Details',
    vessel: 'Vessel Findings',
    summary: 'Conclusion',
};

const presetColorMap: Record<string, { bg: string; border: string; text: string; badge: string }> = {
    emerald: { bg: 'bg-emerald-50', border: 'border-emerald-300', text: 'text-emerald-700', badge: 'bg-emerald-100 text-emerald-700' },
    amber:   { bg: 'bg-amber-50',   border: 'border-amber-300',   text: 'text-amber-700',   badge: 'bg-amber-100 text-amber-700' },
    orange:  { bg: 'bg-orange-50',  border: 'border-orange-300',  text: 'text-orange-700',  badge: 'bg-orange-100 text-orange-700' },
    red:     { bg: 'bg-red-50',     border: 'border-red-300',     text: 'text-red-700',     badge: 'bg-red-100 text-red-700' },
    rose:    { bg: 'bg-rose-50',    border: 'border-rose-300',    text: 'text-rose-700',    badge: 'bg-rose-100 text-rose-700' },
};

export default function CagReportForm({ values, onChange, activePreset, onApplyPreset, onReset }: CagReportFormProps) {
    const categories = ['procedure', 'vessel', 'summary'] as const;

    const handleReset = () => {
        if (onReset) {
            onReset();
            return;
        }
        // Fallback: clear each field individually
        CAG_FIELDS.forEach(f => onChange(f.id, ''));
    };

    const hasAnyValue = Object.values(values).some(v => (v ?? '').trim().length > 0);

    return (
        <div className="space-y-0">
            {/* Presets strip */}
            <div className="flex items-center gap-1.5 px-4 py-1.5 bg-gradient-to-r from-slate-50 to-white border-b border-border">
                <span className="text-[10px] font-bold text-text-muted uppercase tracking-wider shrink-0">Template:</span>
                {CAG_PRESETS.map(p => {
                    const c = presetColorMap[p.color] || presetColorMap.emerald;
                    const active = activePreset === p.name;
                    return (
                        <button
                            key={p.name}
                            type="button"
                            onClick={() => onApplyPreset(p)}
                            className={cn(
                                "shrink-0 px-2 py-0.5 text-[10px] font-semibold rounded-md border transition-all",
                                active ? `${c.bg} ${c.border} ${c.text} ring-1 ring-offset-0 ${c.border}` : `bg-white border-border hover:${c.border} text-text-primary`
                            )}
                        >
                            {p.name}
                        </button>
                    );
                })}

                {/* Reset button — clears all fields */}
                <button
                    type="button"
                    onClick={handleReset}
                    disabled={!hasAnyValue}
                    className={cn(
                        "shrink-0 ml-auto flex items-center gap-1 px-2 py-0.5 text-[10px] font-semibold rounded-md border transition-all",
                        hasAnyValue
                            ? "bg-white border-red-200 text-red-600 hover:bg-red-50 hover:border-red-300"
                            : "bg-slate-50 border-border text-slate-300 cursor-not-allowed",
                    )}
                    title="Clear all fields"
                >
                    <RotateCcw className="w-3 h-3" />
                    Reset
                </button>

                {activePreset && (
                    <span className="text-[9px] font-bold bg-blue-100 text-blue-700 px-1.5 py-0.5 rounded-full">{activePreset}</span>
                )}
            </div>

            {/* Fields grouped by category */}
            {categories.map(cat => {
                const fields = CAG_FIELDS.filter(f => f.category === cat);
                return (
                    <div key={cat}>
                        <div className="px-4 py-1 bg-slate-50 border-b border-border">
                            <span className="text-[10px] font-bold text-text-muted uppercase tracking-wider">{categoryLabels[cat]}</span>
                        </div>
                        <div className="divide-y divide-border/50">
                            {fields.map((field, idx) => (
                                <div key={field.id} className="grid grid-cols-12 gap-2 px-4 py-1.5 items-center hover:bg-slate-50/30 transition-colors">
                                    <div className="col-span-1 text-[10px] text-text-muted font-medium text-right tabular-nums">
                                        {idx + 1}
                                    </div>
                                    <div className="col-span-3 text-xs font-semibold text-text-primary">
                                        {field.label}
                                    </div>
                                    <div className="col-span-8">
                                        <Combobox
                                            value={values[field.id] || ''}
                                            onChange={val => onChange(field.id, val)}
                                            options={field.options}
                                            placeholder={field.placeholder}
                                        />
                                    </div>
                                </div>
                            ))}
                        </div>
                    </div>
                );
            })}
        </div>
    );
}
