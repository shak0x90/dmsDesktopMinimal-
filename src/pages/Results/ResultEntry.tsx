import { useEffect, useMemo, useRef, useState } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import { useReactToPrint } from 'react-to-print';
import {
  Search,
  Loader2,
  ClipboardEdit,
  FlaskConical,
  CheckCircle2,
  Printer,
  Wand2,
  ChevronDown,
} from 'lucide-react';
import { patientRepo } from '@/db/patientRepo';
import { labTestRepo } from '@/db/labTestRepo';
import { findingsRepo } from '@/db/findingsRepo';
import { resultRepo } from '@/db/resultRepo';
import { consultantRepo } from '@/db/consultantRepo';
import type {
  Consultant,
  Finding,
  LabTest,
  Patient,
  ResultTemplate,
  TemplateField,
} from '@/db/schema';
import { useToast } from '@/components/ui/ToastProvider';
import { useSettingsStore } from '@/store/settingsStore';
import { cn } from '@/lib/utils';
import LabReportPrint, { type ReportData } from '@/components/print/LabReportPrint';
import ProcedureReportPrint, {
  type ProcedureReportData,
} from '@/components/print/ProcedureReportPrint';
import { hospitalNumberFor, nextReportNo, rpCodeFor } from '@/lib/id';
import { SEVERITY_COLORS } from '../MasterData/ResultTemplateBuilder';

export default function ResultEntry() {
  const [searchParams, setSearchParams] = useSearchParams();
  const navigate = useNavigate();
  void navigate;
  const { showToast } = useToast();

  const queryPatientId = searchParams.get('patient_id');

  const { centerInfo } = useSettingsStore();
  const [patients, setPatients] = useState<Patient[]>([]);
  const [tests, setTests] = useState<LabTest[]>([]);
  const [consultants, setConsultants] = useState<Consultant[]>([]);
  const [patientQuery, setPatientQuery] = useState('');
  const [selectedPatientId, setSelectedPatientId] = useState<string | null>(queryPatientId);
  const [selectedTestCode, setSelectedTestCode] = useState<string>('');
  const [values, setValues] = useState<Record<string, string>>({});
  const [headerValues, setHeaderValues] = useState<Record<string, string>>({});
  const [comment, setComment] = useState('');
  const [recommendation, setRecommendation] = useState('');
  const [refDoctor, setRefDoctor] = useState('');
  const [consultantId, setConsultantId] = useState<string>('');
  const [findings, setFindings] = useState<Finding[]>([]);
  const [submitting, setSubmitting] = useState(false);
  const [labReportData, setLabReportData] = useState<ReportData | null>(null);
  const [procReportData, setProcReportData] = useState<ProcedureReportData | null>(null);
  const [showPrintPreview, setShowPrintPreview] = useState(false);

  const reportRef = useRef<HTMLDivElement>(null);
  const handlePrint = useReactToPrint({
    contentRef: reportRef,
    documentTitle: `Report-${selectedPatientId || 'patient'}`,
  });

  // Load patients (initial + on query change)
  useEffect(() => {
    const t = setTimeout(async () => {
      setPatients(await patientRepo.search(patientQuery));
    }, 150);
    return () => clearTimeout(t);
  }, [patientQuery]);

  // Load tests + consultants once
  useEffect(() => {
    void (async () => {
      setTests((await labTestRepo.list()).filter((t) => t.is_active));
      setConsultants(await consultantRepo.listActive());
    })();
  }, []);

  // Reset entry state on test change + load findings + apply template defaults
  useEffect(() => {
    setValues({});
    setHeaderValues({});
    setComment('');
    setRecommendation('');
    setRefDoctor('');
    setFindings([]);
    if (!selectedTestCode) {
      setConsultantId('');
      return;
    }
    void (async () => {
      setFindings(await findingsRepo.listFor(selectedTestCode));
      const t = tests.find((x) => x.test_code === selectedTestCode);
      setConsultantId(t?.template.signature.defaultConsultantId || '');
    })();
  }, [selectedTestCode, tests]);

  // Auto-clear test selection when patient changes
  useEffect(() => {
    setSelectedTestCode('');
  }, [selectedPatientId]);

  // Sync URL with selected patient
  useEffect(() => {
    if (selectedPatientId) {
      setSearchParams({ patient_id: selectedPatientId }, { replace: true });
    } else {
      setSearchParams({}, { replace: true });
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [selectedPatientId]);

  const selectedPatient = useMemo(
    () => patients.find((p) => p.patient_id === selectedPatientId) || null,
    [patients, selectedPatientId],
  );

  const selectedTest = useMemo(
    () => tests.find((t) => t.test_code === selectedTestCode) || null,
    [tests, selectedTestCode],
  );

  const template = selectedTest?.template ?? null;

  // If we got a ?patient_id but they aren't in the visible patient list, fetch them directly
  useEffect(() => {
    if (!queryPatientId) return;
    if (patients.some((p) => p.patient_id === queryPatientId)) return;
    void (async () => {
      const p = await patientRepo.get(queryPatientId);
      if (p) setPatients((prev) => [p, ...prev]);
    })();
  }, [queryPatientId, patients]);

  // ── Save ──────────────────────────────────────────────────────────────────
  const onSubmit = async () => {
    if (!selectedPatient || !selectedTest || !template) return;
    setSubmitting(true);
    try {
      const reportNo = await nextReportNo();
      const created = await resultRepo.create({
        patient_id: selectedPatient.patient_id,
        test_code: selectedTest.test_code,
        template_snapshot: template,
        values,
        header_values: headerValues,
        consultant_id: consultantId || undefined,
        ref_doctor: template.signature.showRefDoctor ? refDoctor || undefined : undefined,
        report_no: reportNo,
        comment: template.conclusion.comment ? comment : undefined,
        recommendation: template.conclusion.recommendation ? recommendation : undefined,
      });
      showToast('Result saved', 'success');

      if (template.printStyle === 'procedure') {
        const chosen = consultants.find((c) => c.consultant_id === consultantId) || null;
        setLabReportData(null);
        setProcReportData({
          testName: selectedTest.test_name,
          hnCode: hospitalNumberFor(selectedPatient.patient_id, selectedPatient.created_at),
          anCode: reportNo,
          rpCode: rpCodeFor(created.result_id, created.created_at),
          patientName: selectedPatient.name,
          patientAge: `${selectedPatient.age_year}Y`,
          patientGender: shortGender(selectedPatient.gender),
          headerEntries: template.headerFields.map((f) => ({
            label: f.label,
            value: headerValues[f.id] || '',
          })),
          refDoctor: template.signature.showRefDoctor ? refDoctor : undefined,
          template,
          values,
          comment: template.conclusion.comment ? comment : undefined,
          recommendation: template.conclusion.recommendation ? recommendation : undefined,
          consultant: chosen,
          centerHeader: {
            name: centerInfo.nameEn,
            address: centerInfo.address,
            phone: centerInfo.phone,
          },
        });
      } else {
        setProcReportData(null);
        setLabReportData(
          buildLabReport(selectedPatient, selectedTest, template, values, comment, recommendation),
        );
      }
      setShowPrintPreview(true);
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Failed to save', 'error');
    } finally {
      setSubmitting(false);
    }
  };

  const onApplyPreset = (presetId: string) => {
    if (!template) return;
    const preset = template.presets.find((p) => p.id === presetId);
    if (!preset) return;
    setValues({ ...values, ...preset.values });
    showToast(`Applied preset: ${preset.name}`, 'success');
  };

  return (
    <div className="flex flex-col md:flex-row gap-4 h-[calc(100vh-4rem)]">
      {/* ── Left: patient picker ── */}
      <div className="w-full md:w-72 bg-white border border-border rounded-xl shadow-sm flex flex-col overflow-hidden shrink-0">
        <div className="px-4 py-3 border-b border-border bg-slate-50/50">
          <h2 className="font-bold text-text-primary text-sm">Patients</h2>
        </div>
        <div className="p-2 border-b border-border">
          <div className="relative">
            <Search className="absolute left-2 top-1/2 -translate-y-1/2 w-3.5 h-3.5 text-text-muted" />
            <input
              value={patientQuery}
              onChange={(e) => setPatientQuery(e.target.value)}
              placeholder="Search..."
              className="w-full pl-7 pr-2 py-1.5 text-xs border border-border rounded-md outline-none focus:border-primary"
            />
          </div>
        </div>
        <div className="flex-1 overflow-y-auto">
          {patients.length === 0 ? (
            <div className="p-6 text-center text-xs text-text-muted">No patients yet.</div>
          ) : (
            <div className="divide-y divide-border">
              {patients.map((p) => (
                <button
                  key={p.patient_id}
                  onClick={() => setSelectedPatientId(p.patient_id)}
                  className={cn(
                    'w-full text-left px-4 py-2.5 hover:bg-slate-50 transition-colors',
                    selectedPatientId === p.patient_id && 'bg-slate-50 border-l-[3px] border-l-primary',
                  )}
                >
                  <div className="text-[10px] font-mono text-primary font-semibold">{p.patient_id}</div>
                  <div className="font-semibold text-text-primary text-sm">{p.name}</div>
                  <div className="text-[11px] text-text-muted mt-0.5">
                    {p.age_year}y · {p.gender} · {p.mobile || '—'}
                  </div>
                </button>
              ))}
            </div>
          )}
        </div>
      </div>

      {/* ── Right: entry form ── */}
      <div className="flex-1 bg-white border border-border rounded-xl shadow-sm flex flex-col overflow-hidden">
        {!selectedPatient ? (
          <EmptyState icon={ClipboardEdit} title="Select a patient" hint="Pick a patient from the left to start." />
        ) : (
          <>
            <div className="px-4 py-2.5 border-b border-border bg-slate-50/50 flex items-center justify-between shrink-0">
              <div className="flex items-center gap-3">
                <h2 className="text-sm font-semibold text-text-primary">{selectedPatient.name}</h2>
                <span className="text-[10px] text-text-muted bg-slate-100 px-2 py-0.5 rounded-full font-mono">
                  {selectedPatient.patient_id}
                </span>
                <span className="text-[10px] text-text-muted">
                  {selectedPatient.age_year}y · {selectedPatient.gender}
                </span>
              </div>
            </div>

            <div className="px-4 py-2 border-b border-border flex items-center gap-2 shrink-0 flex-wrap">
              <FlaskConical className="w-4 h-4 text-primary shrink-0" />
              <select
                value={selectedTestCode}
                onChange={(e) => setSelectedTestCode(e.target.value)}
                className="text-xs px-2 py-1.5 border border-border rounded-md outline-none focus:border-primary"
              >
                <option value="">— Select a test —</option>
                {tests.map((t) => (
                  <option key={t.test_code} value={t.test_code}>
                    {t.test_name} ({t.test_code})
                  </option>
                ))}
              </select>
              {template && template.printStyle === 'procedure' && (
                <select
                  value={consultantId}
                  onChange={(e) => setConsultantId(e.target.value)}
                  className="text-xs px-2 py-1.5 border border-border rounded-md outline-none focus:border-primary"
                  title="Performing consultant"
                >
                  <option value="">— Consultant —</option>
                  {consultants.map((c) => (
                    <option key={c.consultant_id} value={c.consultant_id}>
                      {c.name}
                    </option>
                  ))}
                </select>
              )}
              {template && template.presets.length > 0 && (
                <PresetMenu presets={template.presets} onApply={onApplyPreset} />
              )}
            </div>

            <div className="flex-1 overflow-y-auto">
              {!template ? (
                <EmptyState icon={FlaskConical} title="Pick a test above" hint="The result template will appear here." />
              ) : (
                <>
                  {template.printStyle === 'procedure' && template.headerFields.length > 0 && (
                    <HeaderFieldsForm
                      fields={template.headerFields}
                      values={headerValues}
                      onChange={(id, v) => setHeaderValues({ ...headerValues, [id]: v })}
                    />
                  )}
                  {template.printStyle === 'procedure' && template.signature.showRefDoctor && (
                    <div className="px-4 py-3 border-b border-border">
                      <label className="block">
                        <span className="block text-xs font-semibold text-text-primary mb-1">Ref. Doctor</span>
                        <input
                          value={refDoctor}
                          onChange={(e) => setRefDoctor(e.target.value)}
                          placeholder="Referring physician name"
                          className="w-full rounded-md border border-border px-3 py-1.5 text-xs focus:border-primary focus:ring-1 focus:ring-primary/20 outline-none"
                        />
                      </label>
                    </div>
                  )}
                  <TemplateRenderer
                    template={template}
                    values={values}
                    setValues={setValues}
                    findings={findings}
                    comment={comment}
                    setComment={setComment}
                    recommendation={recommendation}
                    setRecommendation={setRecommendation}
                  />
                </>
              )}
            </div>

            <div className="px-4 py-2 border-t border-border bg-slate-50 flex justify-end gap-2 shrink-0">
              <button
                onClick={onSubmit}
                disabled={!selectedTest || submitting}
                className="px-5 py-2 text-xs font-bold rounded-lg flex items-center gap-1.5 bg-primary text-white hover:bg-primary-dark disabled:bg-slate-200 disabled:text-slate-400 disabled:cursor-not-allowed"
              >
                {submitting ? (
                  <>
                    <Loader2 className="w-3.5 h-3.5 animate-spin" /> Saving...
                  </>
                ) : (
                  <>
                    <CheckCircle2 className="w-3.5 h-3.5" /> Save & Print
                  </>
                )}
              </button>
            </div>
          </>
        )}
      </div>

      {/* Print Preview Modal */}
      {showPrintPreview && (labReportData || procReportData) && (
        <div className="fixed inset-0 z-50 bg-black/60 flex items-start justify-center p-4 overflow-y-auto">
          <div className="bg-white rounded-xl shadow-2xl flex flex-col max-w-[240mm] w-full my-8">
            <div className="px-6 py-3 border-b border-border flex justify-between items-center bg-slate-50 rounded-t-xl shrink-0">
              <h2 className="text-sm font-semibold text-text-primary flex items-center gap-2">
                <Printer className="w-4 h-4 text-primary" />{' '}
                {labReportData?.testName || procReportData?.testName}
              </h2>
              <div className="flex items-center gap-2">
                <button
                  onClick={() => handlePrint()}
                  className="px-4 py-1.5 text-xs font-bold text-white bg-primary hover:bg-primary-dark rounded-md flex items-center gap-1.5"
                >
                  <Printer className="w-3.5 h-3.5" /> Print
                </button>
                <button
                  onClick={() => {
                    setShowPrintPreview(false);
                    setSelectedTestCode('');
                    setValues({});
                    setHeaderValues({});
                    setComment('');
                    setRecommendation('');
                    setRefDoctor('');
                    setLabReportData(null);
                    setProcReportData(null);
                  }}
                  className="px-3 py-1.5 text-xs font-medium text-text-muted bg-white border border-border rounded-md hover:bg-slate-50"
                >
                  Close
                </button>
              </div>
            </div>
            <div className="overflow-y-auto bg-slate-200 p-4 flex justify-center">
              <div className="shadow-lg">
                {procReportData ? (
                  <ProcedureReportPrint ref={reportRef} data={procReportData} />
                ) : (
                  <LabReportPrint ref={reportRef} data={labReportData} />
                )}
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

// ─── Template Renderer ──────────────────────────────────────────────────────

interface RendererProps {
  template: ResultTemplate;
  values: Record<string, string>;
  setValues: (v: Record<string, string>) => void;
  findings: Finding[];
  comment: string;
  setComment: (s: string) => void;
  recommendation: string;
  setRecommendation: (s: string) => void;
}

function TemplateRenderer(props: RendererProps) {
  const { template, values, setValues, findings, comment, setComment, recommendation, setRecommendation } = props;

  const setField = (id: string, v: string) => setValues({ ...values, [id]: v });

  return (
    <div>
      {template.sections.map((section) => (
        <div key={section.id}>
          {template.layout === 'sections' && (
            <div className="px-4 py-1.5 bg-slate-50 border-y border-border">
              <span className="text-[10px] font-bold uppercase tracking-wider text-text-muted">
                {section.title}
              </span>
            </div>
          )}
          <div className="divide-y divide-border">
            {section.fields.length === 0 ? (
              <div className="px-4 py-6 text-center text-xs text-text-muted">
                No fields. Configure them in the template builder.
              </div>
            ) : (
              section.fields.map((field) => (
                <FieldRow
                  key={field.id}
                  field={field}
                  value={values[field.id] || ''}
                  onChange={(v) => setField(field.id, v)}
                  findings={findings.filter(
                    (f) => f.field_id === field.id && f.is_active !== false,
                  )}
                />
              ))
            )}
          </div>
        </div>
      ))}

      {(template.conclusion.comment || template.conclusion.recommendation) && (
        <div>
          <div className="px-4 py-1.5 bg-slate-50 border-y border-border">
            <span className="text-[10px] font-bold uppercase tracking-wider text-text-muted">Conclusion</span>
          </div>
          <div className="px-4 py-3 space-y-3">
            {template.conclusion.comment && (
              <ConclusionField label="Comment" value={comment} onChange={setComment} />
            )}
            {template.conclusion.recommendation && (
              <ConclusionField
                label="Recommendation"
                value={recommendation}
                onChange={setRecommendation}
              />
            )}
          </div>
        </div>
      )}
    </div>
  );
}

// ─── Field Row ──────────────────────────────────────────────────────────────

function FieldRow({
  field,
  value,
  onChange,
  findings,
}: {
  field: TemplateField;
  value: string;
  onChange: (v: string) => void;
  findings: Finding[];
}) {
  const [presetOpen, setPresetOpen] = useState(false);
  const presetRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const h = (e: MouseEvent) => {
      if (presetRef.current && !presetRef.current.contains(e.target as Node)) setPresetOpen(false);
    };
    document.addEventListener('mousedown', h);
    return () => document.removeEventListener('mousedown', h);
  }, []);

  // Combined option pool: field.options + findings (deduped)
  const opts = useMemo(() => {
    const fromField = (field.options || []).map((o) => ({ value: o, severity: undefined as undefined }));
    const fromFindings = findings.map((f) => ({ value: f.value, severity: f.severity }));
    const seen = new Set<string>();
    const merged: { value: string; severity?: Finding['severity'] }[] = [];
    for (const o of [...fromFindings, ...fromField]) {
      if (!seen.has(o.value)) {
        seen.add(o.value);
        merged.push(o);
      }
    }
    return merged;
  }, [field.options, findings]);

  return (
    <div className="grid grid-cols-12 gap-2 px-4 py-2 items-start hover:bg-slate-50/40">
      <div className="col-span-4 text-xs font-medium text-text-primary pt-2">
        {field.label}
        {field.unit && <span className="text-text-muted font-normal"> ({field.unit})</span>}
      </div>
      <div className="col-span-5">
        <div ref={presetRef} className="relative flex items-center gap-1">
          {field.type === 'textarea' || field.type === 'multiselect' ? (
            <textarea
              value={value}
              onChange={(e) => onChange(e.target.value)}
              rows={2}
              placeholder="Enter..."
              className="flex-1 text-xs px-2 py-1.5 border border-border rounded outline-none focus:border-primary resize-y"
            />
          ) : (
            <input
              type={field.type === 'number' ? 'number' : 'text'}
              step={field.type === 'number' ? 'any' : undefined}
              value={value}
              onChange={(e) => onChange(e.target.value)}
              placeholder={field.type === 'number' ? '0.0' : 'Enter...'}
              className="flex-1 text-xs px-2 py-1.5 border border-border rounded outline-none focus:border-primary"
            />
          )}
          {opts.length > 0 && (
            <button
              type="button"
              onClick={() => setPresetOpen((o) => !o)}
              className="shrink-0 h-[30px] px-1.5 rounded-md border border-border bg-slate-50 hover:bg-slate-100 text-text-muted hover:text-primary"
              title="Preset options"
            >
              <ChevronDown className={cn('w-3.5 h-3.5 transition-transform', presetOpen && 'rotate-180')} />
            </button>
          )}
          {presetOpen && opts.length > 0 && (
            <div className="absolute top-full left-0 z-30 mt-1 w-full min-w-[260px] bg-white border border-border rounded-lg shadow-xl overflow-hidden">
              <div className="px-3 py-1.5 bg-slate-50 border-b border-border">
                <span className="text-[10px] font-bold text-text-muted uppercase tracking-wide">
                  Pick a preset
                </span>
              </div>
              <ul className="max-h-56 overflow-y-auto divide-y divide-border">
                {opts.map((o, i) => (
                  <li key={`${o.value}-${i}`}>
                    <button
                      type="button"
                      onMouseDown={(e) => {
                        e.preventDefault();
                        onChange(o.value);
                        setPresetOpen(false);
                      }}
                      className="w-full text-left px-3 py-2 hover:bg-slate-50 flex items-start gap-2"
                    >
                      {o.severity && (
                        <span
                          className={cn(
                            'text-[9px] font-bold px-1.5 py-0.5 rounded-full capitalize shrink-0 mt-0.5',
                            SEVERITY_COLORS[o.severity],
                          )}
                        >
                          {o.severity}
                        </span>
                      )}
                      <span className="text-xs text-text-primary leading-snug">{o.value}</span>
                    </button>
                  </li>
                ))}
              </ul>
            </div>
          )}
        </div>
      </div>
      <div className="col-span-3 text-[10px] text-text-muted pt-2 text-right">
        {field.refRange && (
          <span className="font-medium text-slate-600 bg-slate-100 px-1.5 py-0.5 rounded border border-slate-200">
            {field.refRange}
          </span>
        )}
      </div>
    </div>
  );
}

// ─── Conclusion textarea ────────────────────────────────────────────────────

function ConclusionField({
  label,
  value,
  onChange,
}: {
  label: string;
  value: string;
  onChange: (v: string) => void;
}) {
  return (
    <label className="block">
      <span className="block text-xs font-semibold text-text-primary mb-1">{label}</span>
      <textarea
        value={value}
        onChange={(e) => onChange(e.target.value)}
        rows={3}
        className="w-full text-xs px-3 py-2 border border-border rounded-md outline-none focus:border-primary resize-y"
      />
    </label>
  );
}

// ─── Preset Pack dropdown ───────────────────────────────────────────────────

function PresetMenu({
  presets,
  onApply,
}: {
  presets: ResultTemplate['presets'];
  onApply: (id: string) => void;
}) {
  const [open, setOpen] = useState(false);
  const ref = useRef<HTMLDivElement>(null);
  useEffect(() => {
    const h = (e: MouseEvent) => {
      if (ref.current && !ref.current.contains(e.target as Node)) setOpen(false);
    };
    document.addEventListener('mousedown', h);
    return () => document.removeEventListener('mousedown', h);
  }, []);
  return (
    <div ref={ref} className="relative">
      <button
        type="button"
        onClick={() => setOpen((o) => !o)}
        className="ml-2 px-2.5 py-1.5 text-[11px] font-semibold text-primary bg-primary/10 hover:bg-primary/20 rounded-md flex items-center gap-1"
      >
        <Wand2 className="w-3 h-3" /> Apply Preset
      </button>
      {open && (
        <ul className="absolute right-0 top-full mt-1 z-30 w-56 bg-white border border-border rounded-lg shadow-xl overflow-hidden">
          {presets.map((p) => (
            <li key={p.id}>
              <button
                type="button"
                onClick={() => {
                  onApply(p.id);
                  setOpen(false);
                }}
                className="w-full text-left px-3 py-2 text-xs hover:bg-slate-50"
              >
                {p.name}
              </button>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}

// ─── Empty state ────────────────────────────────────────────────────────────

function EmptyState({
  icon: Icon,
  title,
  hint,
}: {
  icon: React.ElementType;
  title: string;
  hint: string;
}) {
  return (
    <div className="flex-1 flex flex-col items-center justify-center text-center text-text-muted p-8 h-full">
      <div className="w-16 h-16 bg-slate-100 rounded-full flex items-center justify-center mb-4 text-slate-400">
        <Icon className="w-8 h-8" />
      </div>
      <h3 className="text-base font-semibold text-text-primary mb-1">{title}</h3>
      <p className="text-sm text-slate-400">{hint}</p>
    </div>
  );
}

// ─── Header Fields form (procedure-style) ───────────────────────────────────

function HeaderFieldsForm({
  fields,
  values,
  onChange,
}: {
  fields: TemplateField[];
  values: Record<string, string>;
  onChange: (id: string, v: string) => void;
}) {
  return (
    <div className="px-4 py-3 border-b border-border bg-slate-50/30">
      <div className="text-[10px] font-bold uppercase tracking-wider text-text-muted mb-2">
        Report Header
      </div>
      <div className="grid grid-cols-2 gap-x-4 gap-y-2">
        {fields.map((f) => (
          <label key={f.id} className="block">
            <span className="block text-[11px] font-semibold text-text-primary mb-1">
              {f.label}
            </span>
            {f.type === 'select' && f.options?.length ? (
              <select
                value={values[f.id] || ''}
                onChange={(e) => onChange(f.id, e.target.value)}
                className="w-full rounded-md border border-border px-2 py-1.5 text-xs focus:border-primary focus:ring-1 focus:ring-primary/20 outline-none"
              >
                <option value="">—</option>
                {f.options.map((o) => (
                  <option key={o} value={o}>{o}</option>
                ))}
              </select>
            ) : (
              <input
                type={f.type === 'number' ? 'number' : 'text'}
                value={values[f.id] || ''}
                onChange={(e) => onChange(f.id, e.target.value)}
                className="w-full rounded-md border border-border px-2 py-1.5 text-xs focus:border-primary focus:ring-1 focus:ring-primary/20 outline-none"
              />
            )}
          </label>
        ))}
      </div>
    </div>
  );
}

// ─── Build report data ──────────────────────────────────────────────────────

function shortGender(g: Patient['gender']): string {
  return g === 'Male' ? 'M' : g === 'Female' ? 'F' : 'O';
}

function buildLabReport(
  patient: Patient,
  test: LabTest,
  template: ResultTemplate,
  values: Record<string, string>,
  comment: string,
  recommendation: string,
): ReportData {
  const flat = template.sections.flatMap((s) => s.fields);
  return {
    patientName: patient.name,
    patientId: patient.patient_id,
    patientAge: `${patient.age_year}y`,
    patientGender: patient.gender,
    referredBy: patient.referred_by,
    sampleId: `SMP-${patient.patient_id}-${Date.now().toString().slice(-5)}`,
    testName: test.test_name,
    testCode: test.test_code,
    category: test.test_category,
    sampleType: test.sample_type,
    reportDate: new Date().toLocaleDateString('en-GB'),
    comment,
    recommendation,
    parameters: flat.map((f) => ({
      name: f.label,
      result: values[f.id] || '-',
      unit: f.unit || '-',
      referenceRange: f.refRange || 'N/A',
      status: 'normal' as const,
    })),
  };
}
