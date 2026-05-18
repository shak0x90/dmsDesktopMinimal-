import { useState, useEffect, useCallback, useRef } from 'react';
import { useNavigate } from 'react-router-dom';
import { labTestBookingService, type BookingApiResponse } from '@/services/labTestBookingService';
import { labTestService, type LabTestApiResponse } from '@/services/labTestService';
import { labResultService } from '@/services/labResultService';
import { findingsService, type FindingApiResponse } from '@/services/findingsService';
import { Save, AlertTriangle, CheckCircle2, TestTube2, FlaskConical, Loader2, Search, Printer, ClipboardList, RefreshCw, ChevronDown } from 'lucide-react';
import { cn } from '@/lib/utils';
import { useForm, type UseFormRegister, type UseFormSetValue } from 'react-hook-form';
import { useReactToPrint } from 'react-to-print';
import { useToast } from '@/components/ui/ToastProvider';
import CagReportForm, { CAG_FIELDS, type CagPreset } from './CagReportForm';
import LabReportPrint, { type ReportData } from '@/components/print/LabReportPrint';
import SampleBarcode from '@/components/print/SampleBarcode';

// ─── Conclusion Combo Textarea ────────────────────────────────────────────────
// Multi-line textarea + preset findings dropdown for Comment / Recommendation.

interface ConclusionComboTextareaProps {
    label: string;
    value: string;
    onChange: (v: string) => void;
    findings: FindingApiResponse[];
    placeholder?: string;
}

function ConclusionComboTextarea({ label, value, onChange, findings, placeholder }: ConclusionComboTextareaProps) {
    const [open, setOpen] = useState(false);
    const wrapRef = useRef<HTMLDivElement>(null);

    useEffect(() => {
        const handler = (e: MouseEvent) => {
            if (wrapRef.current && !wrapRef.current.contains(e.target as Node)) setOpen(false);
        };
        document.addEventListener('mousedown', handler);
        return () => document.removeEventListener('mousedown', handler);
    }, []);

    return (
        <div ref={wrapRef} className="relative">
            <div className="flex items-center justify-between mb-1">
                <label className="text-xs font-semibold text-text-primary">{label}</label>
                {findings.length > 0 && (
                    <button
                        type="button"
                        onClick={() => setOpen(o => !o)}
                        className="flex items-center gap-1 text-[10px] font-semibold text-primary bg-primary/10 hover:bg-primary/20 px-2 py-0.5 rounded-full transition-colors"
                    >
                        Presets ({findings.length})
                        <ChevronDown className={cn('w-3 h-3 transition-transform duration-150', open && 'rotate-180')} />
                    </button>
                )}
            </div>

            {/* Preset dropdown */}
            {open && findings.length > 0 && (
                <div className="absolute top-6 right-0 z-50 w-full bg-white border border-border rounded-lg shadow-xl overflow-hidden mb-1">
                    <div className="px-3 py-1.5 bg-slate-50 border-b border-border">
                        <span className="text-[10px] font-bold text-slate-400 uppercase tracking-wide">Click to fill</span>
                    </div>
                    <div className="max-h-44 overflow-y-auto divide-y divide-border">
                        {findings.map((f, i) => {
                            const sev = (f.severity || 'normal').toLowerCase();
                            return (
                                <button
                                    key={f.xrow ?? f.xline ?? i}
                                    type="button"
                                    onMouseDown={e => {
                                        e.preventDefault();
                                        onChange(f.result_value);
                                        setOpen(false);
                                    }}
                                    className="w-full text-left px-3 py-2 hover:bg-slate-50 transition-colors flex items-start gap-2 group"
                                >
                                    <span className={cn('text-[9px] font-bold px-1.5 py-0.5 rounded-full capitalize shrink-0 mt-0.5', SEVERITY_COLORS[sev] || SEVERITY_COLORS.normal)}>
                                        {sev}
                                    </span>
                                    <span className="text-xs text-text-primary group-hover:text-primary transition-colors leading-snug">
                                        {f.result_value}
                                    </span>
                                </button>
                            );
                        })}
                    </div>
                </div>
            )}

            <textarea
                value={value}
                onChange={e => onChange(e.target.value)}
                placeholder={placeholder}
                rows={2}
                className="w-full rounded-md border border-border bg-white px-3 py-2 text-xs text-text-primary focus:border-primary focus:ring-1 focus:ring-primary/20 outline-none transition-all resize-none"
            />
        </div>
    );
}

// ─── Findings Combobox ────────────────────────────────────────────────────────
// Editable input + dropdown of preset findings for a parameter.

const SEVERITY_COLORS: Record<string, string> = {
    normal:   'bg-emerald-100 text-emerald-700',
    mild:     'bg-yellow-100 text-yellow-700',
    moderate: 'bg-amber-100 text-amber-700',
    severe:   'bg-orange-100 text-orange-700',
    critical: 'bg-red-100 text-red-700',
};

interface FindingComboInputProps {
    fieldName: string;
    findings: FindingApiResponse[];
    register: UseFormRegister<any>;
    setValue: UseFormSetValue<any>;
    isNum: boolean;
    statusClass: string;
}

function FindingComboInput({ fieldName, findings, register, setValue, isNum, statusClass }: FindingComboInputProps) {
    const [open, setOpen] = useState(false);
    const wrapRef = useRef<HTMLDivElement>(null);

    // Close dropdown on outside click
    useEffect(() => {
        const handler = (e: MouseEvent) => {
            if (wrapRef.current && !wrapRef.current.contains(e.target as Node)) setOpen(false);
        };
        document.addEventListener('mousedown', handler);
        return () => document.removeEventListener('mousedown', handler);
    }, []);

    const hasFindings = findings.length > 0;

    return (
        <div ref={wrapRef} className="relative flex items-center gap-1">
            {/* Editable input — always free-text */}
            <input
                {...register(fieldName)}
                type={isNum ? 'number' : 'text'}
                step={isNum ? 'any' : undefined}
                placeholder={isNum ? '0.0' : 'Enter...'}
                autoComplete="off"
                className={cn(
                    'flex-1 min-w-0 rounded-md border px-3 py-1.5 text-xs focus:ring-1 outline-none transition-all',
                    statusClass,
                )}
            />

            {/* Dropdown trigger — only when findings exist */}
            {hasFindings && (
                <button
                    type="button"
                    tabIndex={-1}
                    onClick={() => setOpen(o => !o)}
                    className="shrink-0 h-[30px] px-1.5 rounded-md border border-border bg-slate-50 hover:bg-slate-100 text-slate-400 hover:text-primary transition-colors"
                    title="Preset findings"
                >
                    <ChevronDown className={cn('w-3.5 h-3.5 transition-transform duration-150', open && 'rotate-180')} />
                </button>
            )}

            {/* Dropdown list */}
            {open && hasFindings && (
                <div className="absolute top-full left-0 z-50 mt-1 w-full min-w-[220px] bg-white border border-border rounded-lg shadow-xl overflow-hidden">
                    <div className="px-3 py-1.5 bg-slate-50 border-b border-border">
                        <span className="text-[10px] font-bold text-slate-400 uppercase tracking-wide">Preset Findings</span>
                    </div>
                    <div className="max-h-48 overflow-y-auto divide-y divide-border">
                        {findings.map((f, i) => {
                            const sev = (f.severity || 'normal').toLowerCase();
                            return (
                                <button
                                    key={f.xrow ?? f.xline ?? i}
                                    type="button"
                                    onMouseDown={e => {
                                        e.preventDefault(); // keep input focus so blur doesn't close before click registers
                                        setValue(fieldName, f.result_value, { shouldDirty: true, shouldTouch: true });
                                        setOpen(false);
                                    }}
                                    className="w-full text-left px-3 py-2 hover:bg-slate-50 transition-colors flex items-center gap-2 group"
                                >
                                    <span className={cn('text-[9px] font-bold px-1.5 py-0.5 rounded-full capitalize shrink-0', SEVERITY_COLORS[sev] || SEVERITY_COLORS.normal)}>
                                        {sev}
                                    </span>
                                    <span className="text-xs text-text-primary group-hover:text-primary transition-colors leading-snug">
                                        {f.result_value}
                                    </span>
                                </button>
                            );
                        })}
                    </div>
                </div>
            )}
        </div>
    );
}

export default function ResultEntry() {
    const navigate = useNavigate();
    const { showToast } = useToast();

    // ── Bookings (pending result entry) ─────────────────────────────────────
    const [bookings, setBookings] = useState<BookingApiResponse[]>([]);
    const [bookingsLoading, setBookingsLoading] = useState(true);
    const [bookingsError, setBookingsError] = useState('');
    const [selectedBookingNo, setSelectedBookingNo] = useState<string | null>(null);
    const selectedBooking = bookings.find(b => b.booking_no === selectedBookingNo) || null;

    // ── Lab tests (for parameter lookup) ────────────────────────────────────
    const [labTests, setLabTests] = useState<LabTestApiResponse[]>([]);
    const [testsLoading, setTestsLoading] = useState(false);
    const [testsError, setTestsError] = useState<string | null>(null);
    const [selectedTestCode, setSelectedTestCode] = useState<string>('');
    const selectedTest = labTests.find(t => t.test_code === selectedTestCode) || null;
    const [testSearch, setTestSearch] = useState('');

    // ── CAG form ─────────────────────────────────────────────────────────────
    const [cagValues, setCagValues] = useState<Record<string, string>>({});
    const [activePreset, setActivePreset] = useState<string | null>(null);

    // ── Generic result form ──────────────────────────────────────────────────
    const [isSubmitting, setIsSubmitting] = useState(false);
    const [lastSaved, setLastSaved] = useState<string | null>(null);
    const { register, watch, handleSubmit, getValues, reset, setValue } = useForm();
    const formValues = watch();

    // ── Conclusion ───────────────────────────────────────────────────────────
    const [conclusionComment, setConclusionComment] = useState('');
    const [conclusionRecommendation, setConclusionRecommendation] = useState('');

    // ── Findings (preset values per parameter) ────────────────────────────────
    const [findings, setFindings] = useState<FindingApiResponse[]>([]);

    // ── Print ────────────────────────────────────────────────────────────────
    const reportPrintRef = useRef<HTMLDivElement>(null);
    const [reportData, setReportData] = useState<ReportData | null>(null);
    const [showPrintPreview, setShowPrintPreview] = useState(false);
    const handlePrint = useReactToPrint({
        contentRef: reportPrintRef,
        documentTitle: `LabReport-${selectedBooking?.booking_no || 'report'}`,
    });

    const loadBookings = async () => {
        setBookingsLoading(true);
        setBookingsError('');
        try {
            const data = await labTestBookingService.getAll();
            setBookings(data);
        } catch (err: any) {
            setBookingsError(err?.message || 'Failed to load bookings');
        } finally {
            setBookingsLoading(false);
        }
    };

    const fetchLabTests = useCallback(async () => {
        setTestsLoading(true);
        setTestsError(null);
        try { setLabTests(await labTestService.getAll()); }
        catch (err: unknown) { setTestsError(err instanceof Error ? err.message : 'Failed to fetch'); }
        finally { setTestsLoading(false); }
    }, []);

    useEffect(() => { loadBookings(); fetchLabTests(); }, [fetchLabTests]);

    // Reset form when selection changes and reload findings for the new test
    useEffect(() => {
        reset();
        setCagValues({});
        setActivePreset(null);
        setLastSaved(null);
        setConclusionComment('');
        setConclusionRecommendation('');
        setFindings([]);
        if (selectedTestCode) {
            findingsService.list(selectedTestCode)
                .then(setFindings)
                .catch(() => setFindings([]));
        }
    }, [selectedTestCode, selectedBookingNo, reset]);

    // Auto-select the first booked test when a booking is chosen (or tests load)
    useEffect(() => {
        if (!selectedBooking || labTests.length === 0) return;
        const codes = (selectedBooking.parameters || []).map(p => p.test_code);
        const first = labTests.find(t => codes.includes(t.test_code));
        setSelectedTestCode(first?.test_code || '');
    }, [selectedBookingNo, labTests]);

    // Detect angiogram by code OR name so the hardcoded CAG template kicks in
    // for any test that's actually a coronary angiogram, regardless of how it's coded.
    const isAngiogram = (() => {
        if (!selectedTest) return false;
        const code = (selectedTest.test_code || '').toUpperCase();
        const name = (selectedTest.test_name || '').toLowerCase();
        if (['ANGIO', 'CAG', 'CORONARY-ANGIOGRAM'].includes(code)) return true;
        return name.includes('angiogra'); // matches "angiogram" and "angiography"
    })();

    // Only show the tests that are part of the selected booking
    const bookingTestCodes = new Set(
        (selectedBooking?.parameters || []).map(p => p.test_code)
    );
    const bookingTests = selectedBooking
        ? labTests.filter(t => bookingTestCodes.has(t.test_code))
        : labTests; // fallback: show all when no booking selected
    const filteredTests = bookingTests.filter(t =>
        t.test_name.toLowerCase().includes(testSearch.toLowerCase()) ||
        t.test_code.toLowerCase().includes(testSearch.toLowerCase())
    );

    const getResultStatus = (value: string, refRange: string): 'normal' | 'abnormal' | 'critical' => {
        const num = Number(value);
        if (!value || isNaN(num)) return 'normal';
        const m = refRange.match(/^([\d.]+)\s*-\s*([\d.]+)$/);
        if (!m) return 'normal';
        const [min, max] = [Number(m[1]), Number(m[2])];
        if (num < min * 0.5 || num > max * 1.5) return 'critical';
        if (num < min || num > max) return 'abnormal';
        return 'normal';
    };

    const handleApplyPreset = (preset: CagPreset) => {
        setActivePreset(preset.name);
        setCagValues({ ...preset.values });
    };

    const onSubmit = async () => {
        if (!selectedBooking || !selectedTest) return;
        setIsSubmitting(true);
        try {
            const vals = getValues();

            // For CAG: backend only has parameters defined for xrow 1–10 (procedure + vessel).
            // Comment (xrow 11) and Recommendation (xrow 12) are summary-only — exclude them
            // from details to avoid "Parameter not found" errors, and fold them into remarks.
            const cagComment = cagValues['comment'] || '';
            const cagRecommendation = cagValues['recommendation'] || '';
            const combinedRemarks = isAngiogram
                ? [cagComment && `Comment: ${cagComment}`, cagRecommendation && `Recommendation: ${cagRecommendation}`]
                    .filter(Boolean)
                    .join(' | ')
                : conclusionComment;

            const details = isAngiogram
                ? CAG_FIELDS
                    .filter(f => !['comment', 'recommendation'].includes(f.id))
                    .map((f, idx) => ({
                        test_code: selectedTest.test_code,
                        xrow: idx + 1,
                        result_value: cagValues[f.id] || '',
                        remarks: f.label,
                    }))
                : selectedTest.parameters.map(p => ({
                    test_code: selectedTest.test_code,
                    xrow: p.xrow,
                    result_value: vals[p.xparameter] || '',
                    remarks: conclusionComment,
                }));

            await labResultService.create({
                booking_no: selectedBooking.booking_no!,
                sample_type: selectedTest.sample_type,
                remarks: combinedRemarks,
                details,
            });

            // Build print report
            const sampleId = `SMP-${selectedBooking.booking_no}`;
            const builtReport: ReportData = {
                patientName: selectedBooking.patient_name,
                patientId: selectedBooking.patient_id,
                patientAge: `${selectedBooking.age_year}y`,
                patientGender: 'Other',
                referredBy: selectedBooking.referred_by,
                sampleId,
                testName: selectedTest.test_name,
                testCode: selectedTest.test_code,
                category: selectedTest.test_category,
                sampleType: selectedTest.sample_type,
                reportDate: new Date().toLocaleDateString('en-GB'),
                comment: isAngiogram ? (cagValues['comment'] || '') : conclusionComment,
                recommendation: isAngiogram ? (cagValues['recommendation'] || '') : conclusionRecommendation,
                parameters: isAngiogram
                    ? CAG_FIELDS
                        .filter(f => !['comment', 'recommendation'].includes(f.id))
                        .map(f => ({
                            name: f.label,
                            result: cagValues[f.id] || '-',
                            unit: '-',
                            referenceRange: f.options[0] || 'N/A',
                            status: 'normal' as const,
                        }))
                    : selectedTest.parameters.map(p => ({
                        name: p.xparameter,
                        result: vals[p.xparameter] || '',
                        unit: p.unit,
                        referenceRange: p.reference_range,
                        status: getResultStatus(vals[p.xparameter] || '', p.reference_range),
                    })),
            };
            setReportData(builtReport);
            showToast('Results submitted successfully!', 'success');
            setSelectedBookingNo(null);
            setSelectedTestCode('');
            navigate('../reports');
        } catch (err: any) {
            showToast(err?.response?.data?.message || err.message || 'Failed to submit results', 'error');
        } finally {
            setIsSubmitting(false);
        }
    };

    const handlePrintReport = () => {
        if (!selectedBooking || !selectedTest) return;
        const vals = getValues();
        const sampleId = `SMP-${selectedBooking.booking_no}`;
        const baseData: ReportData = {
            patientName: selectedBooking.patient_name,
            patientId: selectedBooking.patient_id,
            patientAge: `${selectedBooking.age_year}y`,
            patientGender: 'Other',
            sampleId,
            testName: selectedTest.test_name,
            testCode: selectedTest.test_code,
            category: selectedTest.test_category,
            sampleType: selectedTest.sample_type,
            reportDate: new Date().toLocaleDateString('en-GB'),
            comment: isAngiogram ? (cagValues['comment'] || '') : conclusionComment,
            recommendation: isAngiogram ? (cagValues['recommendation'] || '') : conclusionRecommendation,
            parameters: isAngiogram
                ? CAG_FIELDS
                    .filter(f => !['comment', 'recommendation'].includes(f.id))
                    .map(f => ({
                        name: f.label,
                        result: cagValues[f.id] || '-',
                        unit: '-',
                        referenceRange: f.options[0] || 'N/A',
                        status: 'normal' as const,
                    }))
                : selectedTest.parameters.map(p => ({
                    name: p.xparameter,
                    result: vals[p.xparameter] || '',
                    unit: p.unit,
                    referenceRange: p.reference_range,
                    status: getResultStatus(vals[p.xparameter] || '', p.reference_range),
                })),
        };
        setReportData(baseData);
        setShowPrintPreview(true);
    };

    const currentSampleId = selectedBooking ? `SMP-${selectedBooking.booking_no}` : '';

    return (
        <>
            <div className="flex flex-col md:flex-row gap-4 h-[calc(100vh-12rem)] animate-in fade-in slide-in-from-bottom-4 duration-500">
                {/* ──── Left Sidebar — Bookings ──── */}
                <div className="w-full md:w-80 bg-white border border-border rounded-xl shadow-sm flex flex-col overflow-hidden shrink-0">
                    <div className="px-4 py-3 border-b border-border bg-slate-50/50 flex justify-between items-center">
                        <h2 className="font-bold text-text-primary flex items-center gap-2 text-sm">
                            Pending Result Entry
                        </h2>
                        <div className="flex items-center gap-2">
                            <span className="bg-primary/10 text-primary font-bold text-xs px-2 py-0.5 rounded-full">{bookings.length}</span>
                            <button onClick={loadBookings} className="p-1 hover:bg-slate-100 rounded text-slate-400 hover:text-slate-600 transition-colors">
                                <RefreshCw className="w-3.5 h-3.5" />
                            </button>
                        </div>
                    </div>
                    <div className="flex-1 overflow-y-auto">
                        {bookingsLoading ? (
                            <div className="p-8 flex flex-col items-center justify-center gap-2 text-text-muted h-full">
                                <Loader2 className="w-6 h-6 text-slate-300 animate-spin" />
                                <p className="text-xs">Loading bookings...</p>
                            </div>
                        ) : bookingsError ? (
                            <div className="p-8 text-center">
                                <p className="text-xs text-red-500 mb-2">{bookingsError}</p>
                                <button onClick={loadBookings} className="text-xs text-primary hover:underline">Retry</button>
                            </div>
                        ) : bookings.length === 0 ? (
                            <div className="p-8 flex flex-col items-center justify-center text-center text-text-muted h-full">
                                <TestTube2 className="w-10 h-10 text-slate-300 mb-3" />
                                <p className="text-sm font-medium text-text-primary mb-1">No bookings found</p>
                                <p className="text-xs">Create a booking from Test Billing first.</p>
                            </div>
                        ) : (
                            <div className="divide-y divide-border">
                                {bookings.map(b => (
                                    <button
                                        key={b.booking_no}
                                        onClick={() => setSelectedBookingNo(b.booking_no!)}
                                        className={cn(
                                            "w-full text-left px-4 py-3.5 hover:bg-slate-50 transition-colors",
                                            selectedBookingNo === b.booking_no && "bg-slate-50 border-l-[3px] border-l-primary"
                                        )}>
                                        <div className="flex items-center gap-2 mb-1">
                                            <span className="text-[11px] font-mono text-primary font-semibold">{b.booking_no}</span>
                                            <span className={cn("text-[9px] font-bold px-1.5 py-0.5 rounded",
                                                b.payment_status === 'paid' || b.is_full_paid
                                                    ? "bg-emerald-100 text-emerald-700"
                                                    : "bg-amber-100 text-amber-700")}>
                                                {b.payment_status === 'paid' || b.is_full_paid ? 'Paid' : 'Unpaid'}
                                            </span>
                                        </div>
                                        <div className="font-semibold text-text-primary text-sm">{b.patient_name}</div>
                                        <div className="text-[11px] text-text-muted mt-0.5">{b.patient_mobile} · {b.age_year}y</div>
                                        <div className="text-[11px] text-text-muted mt-0.5">
                                            {(b.parameters || []).length} test(s)
                                        </div>
                                    </button>
                                ))}
                            </div>
                        )}
                    </div>

                    {/* Barcode at bottom */}
                    {selectedBooking && (
                        <div className="border-t border-border p-2 bg-slate-50/50 flex items-center justify-center shrink-0">
                            <SampleBarcode
                                sampleId={currentSampleId}
                                patientName={selectedBooking.patient_name}
                                patientAge={`${selectedBooking.age_year}y`}
                                patientGender="Other"
                                testNames={(selectedBooking.parameters || []).map(p => p.item_name || p.test_code)}
                                date={new Date().toLocaleDateString('en-GB')}
                            />
                        </div>
                    )}
                </div>

                {/* ──── Right Panel — Result Entry Form ──── */}
                <div className="flex-1 bg-white border border-border rounded-xl shadow-sm flex flex-col overflow-hidden">
                    {!selectedBooking ? (
                        <div className="flex-1 flex flex-col items-center justify-center text-center text-text-muted p-8">
                            <div className="w-16 h-16 bg-slate-100 rounded-full flex items-center justify-center mb-4 text-slate-400 shadow-inner">
                                <ClipboardList className="w-8 h-8" />
                            </div>
                            <h3 className="text-base font-semibold text-text-primary mb-1">Select a booking to enter results</h3>
                            <p className="max-w-md text-sm text-slate-400">Choose from the list on the left</p>
                        </div>
                    ) : (
                        <>
                            {/* Header */}
                            <div className="px-4 py-2 border-b border-border bg-slate-50/50 flex flex-col gap-1.5 shrink-0">
                                <div className="flex justify-between items-center">
                                    <div className="flex items-center gap-3">
                                        <h2 className="text-sm font-semibold text-text-primary">{selectedBooking.patient_name}</h2>
                                        <span className="text-[10px] text-text-muted bg-slate-100 px-2 py-0.5 rounded-full font-medium">{selectedBooking.booking_no}</span>
                                        {isAngiogram && <span className="text-[10px] font-bold bg-rose-100 text-rose-700 px-2 py-0.5 rounded-full">Coronary Angiogram</span>}
                                    </div>
                                    <span className="text-[10px] font-medium text-text-muted">
                                        {lastSaved ? `Saved ${lastSaved}` : 'Not saved'}
                                    </span>
                                </div>
                                {/* Test selector tabs */}
                                <div className="flex items-center gap-2">
                                    <FlaskConical className="w-3.5 h-3.5 text-primary shrink-0" />
                                    {testsLoading ? (
                                        <span className="flex items-center gap-1.5 text-xs text-text-muted"><Loader2 className="w-3 h-3 animate-spin" />Loading tests...</span>
                                    ) : testsError ? (
                                        <span className="text-xs text-red-600">{testsError} <button onClick={fetchLabTests} className="underline ml-1">Retry</button></span>
                                    ) : (
                                        <>
                                            <div className="relative shrink-0">
                                                <Search className="absolute left-2 top-1/2 -translate-y-1/2 w-3 h-3 text-slate-400" />
                                                <input type="text" value={testSearch} onChange={e => setTestSearch(e.target.value)} placeholder="Search test..."
                                                    className="w-28 pl-6 pr-2 py-1 text-xs border border-border rounded-md bg-white focus:outline-none focus:ring-1 focus:ring-primary/30 focus:border-primary transition-all" />
                                            </div>
                                            <div className="flex gap-1.5 overflow-x-auto flex-1">
                                                {filteredTests.map(test => (
                                                    <button key={test.test_code} type="button" onClick={() => setSelectedTestCode(test.test_code)}
                                                        className={cn("shrink-0 px-2.5 py-1 text-[11px] font-medium rounded-md border transition-all whitespace-nowrap",
                                                            selectedTestCode === test.test_code
                                                                ? "bg-primary text-white border-primary shadow-sm"
                                                                : "bg-white text-text-primary border-border hover:bg-slate-50")}>
                                                        {test.short_name || test.test_code}
                                                    </button>
                                                ))}
                                            </div>
                                        </>
                                    )}
                                </div>
                            </div>

                            {/* Form content */}
                            <div className="flex-1 overflow-y-auto">
                                {!selectedTest ? (
                                    <div className="flex flex-col items-center justify-center text-center text-text-muted p-10 h-full">
                                        <FlaskConical className="w-8 h-8 text-slate-300 mb-2" />
                                        <h3 className="text-sm font-medium text-text-primary mb-0.5">Select a Test Above</h3>
                                        <p className="text-xs">Choose a lab test to view and fill in its parameters.</p>
                                    </div>
                                ) : isAngiogram ? (
                                    <CagReportForm
                                        values={cagValues}
                                        onChange={(id, val) => setCagValues(prev => ({ ...prev, [id]: val }))}
                                        activePreset={activePreset}
                                        onApplyPreset={handleApplyPreset}
                                        onReset={() => { setCagValues({}); setActivePreset(null); }}
                                    />
                                ) : (
                                    <form id="resultsForm" onSubmit={handleSubmit(onSubmit)}>
                                        <div className="px-4 py-1.5 flex items-center gap-4 border-b border-border bg-white">
                                            <span className="text-[11px] font-bold text-text-primary">{selectedTest.test_name}</span>
                                            <span className="text-[10px] text-text-muted">{selectedTest.test_category} · {selectedTest.sample_type} · <span className="font-semibold">৳{selectedTest.price}</span></span>
                                        </div>
                                        <div className="divide-y divide-border">
                                            <div className="grid grid-cols-12 gap-2 px-4 py-2 bg-slate-50 text-[11px] font-medium text-text-muted uppercase tracking-wide sticky top-0 z-10 border-b border-border">
                                                <div className="col-span-4">Parameter</div><div className="col-span-4">Result</div><div className="col-span-2">Unit</div><div className="col-span-2 hidden md:block">Ref. Range</div>
                                            </div>
                                            {selectedTest.parameters.length === 0 ? (
                                                <div className="px-4 py-8 text-center text-xs text-text-muted">
                                                    No parameters defined for this test. Please configure them in Admin → Lab Management.
                                                </div>
                                            ) : selectedTest.parameters.filter(p =>
                                                !['comment', 'recommendation'].includes(p.xparameter?.toLowerCase())
                                            ).map(param => {
                                                const fld = param.xparameter;
                                                const val = formValues[fld] || '';
                                                const isNum = param.result_type === 'numeric';
                                                const st = isNum ? getResultStatus(val, param.reference_range) : 'normal';
                                                const paramFindings = findings.filter(
                                                    f => f.xparameter === param.xparameter && f.is_active !== false
                                                );
                                                const statusClass = cn(
                                                    st === 'critical' ? 'border-destructive bg-red-50 text-destructive font-bold' :
                                                    st === 'abnormal' ? 'border-status-warning bg-amber-50 text-amber-700 font-semibold' :
                                                    'border-border bg-white text-text-primary focus:border-primary focus:ring-primary/20'
                                                );
                                                return (
                                                    <div key={param.xrow} className="grid grid-cols-12 gap-2 px-4 py-2 items-center hover:bg-slate-50/50 transition-colors">
                                                        <div className="col-span-4 text-xs font-medium text-text-primary flex items-center gap-1">
                                                            {param.xparameter}
                                                            {st === 'critical' && <AlertTriangle className="w-3.5 h-3.5 text-destructive shrink-0" />}
                                                            {paramFindings.length > 0 && (
                                                                <span className="text-[9px] bg-primary/10 text-primary px-1 py-0.5 rounded font-semibold">
                                                                    {paramFindings.length}
                                                                </span>
                                                            )}
                                                        </div>
                                                        <div className="col-span-4">
                                                            <FindingComboInput
                                                                fieldName={fld}
                                                                findings={paramFindings}
                                                                register={register}
                                                                setValue={setValue}
                                                                isNum={isNum}
                                                                statusClass={statusClass}
                                                            />
                                                        </div>
                                                        <div className="col-span-2 text-[11px] text-text-muted font-medium">{param.unit || '-'}</div>
                                                        <div className="col-span-2 hidden md:block">
                                                            <span className="text-[10px] font-medium text-slate-600 bg-slate-100 px-1.5 py-0.5 rounded border border-slate-200">{param.reference_range || 'N/A'}</span>
                                                        </div>
                                                    </div>
                                                );
                                            })}
                                        </div>

                                        {/* Conclusion — only shown when the test has Comment / Recommendation parameters */}
                                        {(() => {
                                            const names = selectedTest.parameters.map(p => p.xparameter?.toLowerCase());
                                            const showComment        = names.includes('comment');
                                            const showRecommendation = names.includes('recommendation');
                                            if (!showComment && !showRecommendation) return null;
                                            return (
                                                <div className="border-t border-border">
                                                    <div className="px-4 py-1.5 bg-slate-50 border-b border-border">
                                                        <span className="text-[10px] font-bold text-text-muted uppercase tracking-wider">Conclusion</span>
                                                    </div>
                                                    <div className="px-4 py-3 space-y-3">
                                                        {showComment && (
                                                            <ConclusionComboTextarea
                                                                label="Comment"
                                                                value={conclusionComment}
                                                                onChange={setConclusionComment}
                                                                findings={findings.filter(f =>
                                                                    f.xparameter?.toLowerCase() === 'comment' && f.is_active !== false
                                                                )}
                                                                placeholder="Type overall impression or comment..."
                                                            />
                                                        )}
                                                        {showRecommendation && (
                                                            <ConclusionComboTextarea
                                                                label="Recommendation"
                                                                value={conclusionRecommendation}
                                                                onChange={setConclusionRecommendation}
                                                                findings={findings.filter(f =>
                                                                    f.xparameter?.toLowerCase() === 'recommendation' && f.is_active !== false
                                                                )}
                                                                placeholder="Type recommendation..."
                                                            />
                                                        )}
                                                    </div>
                                                </div>
                                            );
                                        })()}
                                    </form>
                                )}
                            </div>

                            {/* Footer */}
                            <div className="px-4 py-2 border-t border-border bg-slate-50 flex justify-between items-center shrink-0">
                                <div className="flex items-center gap-2">
                                    <button type="button" onClick={() => setLastSaved(new Date().toLocaleTimeString())}
                                        className="flex items-center gap-1.5 text-xs font-medium text-text-muted hover:text-text-primary px-2 py-1.5 rounded-md hover:bg-slate-200/50 transition-colors">
                                        <Save className="w-3.5 h-3.5" /> Save Draft
                                    </button>
                                    {selectedTest && (
                                        <button type="button" onClick={handlePrintReport}
                                            className="flex items-center gap-1.5 text-xs font-medium text-blue-600 hover:text-blue-800 px-2 py-1.5 rounded-md hover:bg-blue-50 transition-colors border border-blue-200">
                                            <Printer className="w-3.5 h-3.5" /> Print Report
                                        </button>
                                    )}
                                </div>
                                <button
                                    type={isAngiogram ? 'button' : 'submit'}
                                    form={isAngiogram ? undefined : 'resultsForm'}
                                    onClick={isAngiogram ? onSubmit : undefined}
                                    disabled={!selectedTest || isSubmitting}
                                    className={cn("px-5 py-2 text-xs font-bold rounded-lg transition-colors flex items-center gap-1.5 shadow-sm",
                                        selectedTest && !isSubmitting ? "bg-primary text-white hover:bg-primary-dark" : "bg-slate-200 text-slate-400 cursor-not-allowed")}>
                                    {isSubmitting ? <><Loader2 className="w-3.5 h-3.5 animate-spin" /> Submitting...</> : <><CheckCircle2 className="w-3.5 h-3.5" /> Submit Results</>}
                                </button>
                            </div>
                        </>
                    )}
                </div>
            </div>

            {/* Print Preview Modal */}
            {showPrintPreview && reportData && (
                <div className="fixed inset-0 z-50 bg-black/60 flex items-start justify-center p-4 overflow-y-auto print:hidden">
                    <div className="bg-white rounded-xl shadow-2xl flex flex-col max-w-[240mm] w-full my-8">
                        <div className="px-6 py-3 border-b border-border flex justify-between items-center bg-slate-50 rounded-t-xl shrink-0">
                            <h2 className="text-sm font-semibold text-text-primary flex items-center gap-2">
                                <Printer className="w-4 h-4 text-primary" /> Print Preview — {reportData.testName}
                            </h2>
                            <div className="flex items-center gap-2">
                                <button onClick={() => handlePrint()}
                                    className="px-4 py-1.5 text-xs font-bold text-white bg-primary hover:bg-primary-dark rounded-md transition-colors flex items-center gap-1.5">
                                    <Printer className="w-3.5 h-3.5" /> Print
                                </button>
                                <button onClick={() => setShowPrintPreview(false)}
                                    className="px-3 py-1.5 text-xs font-medium text-text-muted bg-white border border-border rounded-md hover:bg-slate-50 transition-colors">
                                    Close
                                </button>
                            </div>
                        </div>
                        <div className="overflow-y-auto bg-slate-200 p-4 flex justify-center">
                            <div className="shadow-lg">
                                <LabReportPrint ref={reportPrintRef} data={reportData} />
                            </div>
                        </div>
                    </div>
                </div>
            )}
            {!showPrintPreview && reportData && (
                <div className="hidden"><LabReportPrint ref={reportPrintRef} data={reportData} /></div>
            )}
        </>
    );
}
