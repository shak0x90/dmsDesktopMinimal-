import { useEffect, useState } from 'react';
import { Link, useParams, useNavigate } from 'react-router-dom';
import {
  ArrowLeft,
  Plus,
  Trash2,
  Save,
  Loader2,
  Settings2,
  ChevronUp,
  ChevronDown,
  Wand2,
} from 'lucide-react';
import { labTestRepo } from '@/db/labTestRepo';
import { findingsRepo } from '@/db/findingsRepo';
import { consultantRepo } from '@/db/consultantRepo';
import { normalizeTemplate } from '@/db/schema';
import type {
  Consultant,
  Finding,
  LabTest,
  PresetPack,
  PrintStyle,
  ResultTemplate,
  Severity,
  TemplateField,
  TemplateSection,
} from '@/db/schema';
import { slugify, uuid } from '@/lib/id';
import { useToast } from '@/components/ui/ToastProvider';
import { useConfirm } from '@/components/ui/ConfirmDialog';
import { cn } from '@/lib/utils';

const FIELD_TYPES: TemplateField['type'][] = ['text', 'number', 'textarea', 'select', 'multiselect'];
const SEVERITIES: Severity[] = ['normal', 'mild', 'moderate', 'severe', 'critical'];

export default function ResultTemplateBuilder() {
  const { test_code } = useParams<{ test_code: string }>();
  const navigate = useNavigate();
  const { showToast } = useToast();
  const confirm = useConfirm();

  const [test, setTest] = useState<LabTest | null>(null);
  const [template, setTemplate] = useState<ResultTemplate | null>(null);
  const [consultants, setConsultants] = useState<Consultant[]>([]);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [findingsDrawer, setFindingsDrawer] = useState<{ section: TemplateSection; field: TemplateField } | null>(null);

  useEffect(() => {
    if (!test_code) return;
    void (async () => {
      setLoading(true);
      const [t, cs] = await Promise.all([labTestRepo.get(test_code), consultantRepo.list()]);
      if (!t) {
        showToast(`Test ${test_code} not found`, 'error');
        navigate('/master-data/lab-tests');
        return;
      }
      setTest(t);
      setTemplate(normalizeTemplate(t.template));
      setConsultants(cs);
      setLoading(false);
    })();
  }, [test_code, navigate, showToast]);

  if (loading || !template || !test) {
    return (
      <div className="p-10 flex justify-center text-text-muted">
        <Loader2 className="w-5 h-5 animate-spin" />
      </div>
    );
  }

  const setLayout = (layout: ResultTemplate['layout']) => {
    setTemplate({ ...template, layout });
  };

  const addSection = () => {
    setTemplate({
      ...template,
      sections: [
        ...template.sections,
        { id: `s_${uuid().slice(0, 6)}`, title: 'New Section', fields: [] },
      ],
    });
  };

  const updateSection = (sectionId: string, patch: Partial<TemplateSection>) => {
    setTemplate({
      ...template,
      sections: template.sections.map((s) => (s.id === sectionId ? { ...s, ...patch } : s)),
    });
  };

  const removeSection = (sectionId: string) => {
    setTemplate({
      ...template,
      sections: template.sections.filter((s) => s.id !== sectionId),
    });
  };

  const moveSection = (sectionId: string, dir: -1 | 1) => {
    const idx = template.sections.findIndex((s) => s.id === sectionId);
    const next = idx + dir;
    if (next < 0 || next >= template.sections.length) return;
    const copy = [...template.sections];
    [copy[idx], copy[next]] = [copy[next], copy[idx]];
    setTemplate({ ...template, sections: copy });
  };

  const addField = (sectionId: string) => {
    updateSection(sectionId, {
      fields: [
        ...(template.sections.find((s) => s.id === sectionId)?.fields ?? []),
        { id: `f_${uuid().slice(0, 6)}`, label: 'New Field', type: 'text' },
      ],
    });
  };

  const updateField = (sectionId: string, fieldId: string, patch: Partial<TemplateField>) => {
    const section = template.sections.find((s) => s.id === sectionId);
    if (!section) return;
    updateSection(sectionId, {
      fields: section.fields.map((f) => (f.id === fieldId ? { ...f, ...patch } : f)),
    });
  };

  const onLabelBlur = (sectionId: string, field: TemplateField) => {
    // First time we get a real label, lock in a slug as the field id (but keep id stable after that)
    if (field.id.startsWith('f_') && field.label && field.label !== 'New Field') {
      const candidate = slugify(field.label);
      const all = template.sections.flatMap((s) => s.fields.map((f) => f.id));
      if (candidate && !all.includes(candidate)) {
        updateField(sectionId, field.id, { id: candidate });
      }
    }
  };

  const removeField = (sectionId: string, fieldId: string) => {
    const section = template.sections.find((s) => s.id === sectionId);
    if (!section) return;
    updateSection(sectionId, { fields: section.fields.filter((f) => f.id !== fieldId) });
  };

  // ── Header fields (only used when printStyle === 'procedure') ─────────────
  const addHeaderField = () => {
    setTemplate({
      ...template,
      headerFields: [
        ...template.headerFields,
        { id: `h_${uuid().slice(0, 6)}`, label: 'New Field', type: 'text' },
      ],
    });
  };
  const updateHeaderField = (fieldId: string, patch: Partial<TemplateField>) => {
    setTemplate({
      ...template,
      headerFields: template.headerFields.map((f) => (f.id === fieldId ? { ...f, ...patch } : f)),
    });
  };
  const removeHeaderField = (fieldId: string) => {
    setTemplate({
      ...template,
      headerFields: template.headerFields.filter((f) => f.id !== fieldId),
    });
  };
  const onHeaderLabelBlur = (field: TemplateField) => {
    if (field.id.startsWith('h_') && field.label && field.label !== 'New Field') {
      const candidate = slugify(field.label);
      const all = template.headerFields.map((f) => f.id);
      if (candidate && !all.includes(candidate)) {
        updateHeaderField(field.id, { id: candidate });
      }
    }
  };

  const setPrintStyle = (printStyle: PrintStyle) => {
    setTemplate({ ...template, printStyle });
  };

  const setSignature = (patch: Partial<ResultTemplate['signature']>) => {
    setTemplate({ ...template, signature: { ...template.signature, ...patch } });
  };

  const addPreset = () => {
    setTemplate({
      ...template,
      presets: [
        ...template.presets,
        { id: `p_${uuid().slice(0, 6)}`, name: 'New preset', values: {} },
      ],
    });
  };

  const updatePreset = (presetId: string, patch: Partial<PresetPack>) => {
    setTemplate({
      ...template,
      presets: template.presets.map((p) => (p.id === presetId ? { ...p, ...patch } : p)),
    });
  };

  const removePreset = (presetId: string) => {
    setTemplate({ ...template, presets: template.presets.filter((p) => p.id !== presetId) });
  };

  const onSave = async () => {
    if (!test_code) return;
    setSaving(true);
    try {
      await labTestRepo.saveTemplate(test_code, template);
      showToast('Template saved', 'success');
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Failed', 'error');
    } finally {
      setSaving(false);
    }
  };

  const allFields = template.sections.flatMap((s) =>
    s.fields.map((f) => ({ section: s, field: f })),
  );

  return (
    <div className="max-w-5xl">
      <Link
        to="/master-data/lab-tests"
        className="inline-flex items-center gap-1 text-xs text-text-muted hover:text-text-primary mb-3"
      >
        <ArrowLeft className="w-3 h-3" /> Back to Lab Tests
      </Link>

      <div className="flex items-center justify-between mb-4">
        <div>
          <h1 className="text-xl font-bold text-text-primary">{test.test_name}</h1>
          <p className="text-sm text-text-muted">
            <span className="font-mono">{test.test_code}</span> · Result Template Builder
          </p>
        </div>
        <button
          onClick={onSave}
          disabled={saving}
          className="px-4 py-2 bg-primary text-white text-xs font-bold rounded-md hover:bg-primary-dark disabled:bg-slate-300 flex items-center gap-1.5"
        >
          {saving ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <Save className="w-3.5 h-3.5" />}
          Save Template
        </button>
      </div>

      <div className="bg-white border border-border rounded-xl p-4 mb-4 flex flex-wrap items-center gap-4">
        <span className="text-xs font-semibold text-text-primary">Layout:</span>
        <div className="flex rounded-md overflow-hidden border border-border">
          {(['parameters', 'sections'] as const).map((l) => (
            <button
              key={l}
              onClick={() => setLayout(l)}
              className={cn(
                'px-3 py-1.5 text-xs font-semibold transition-colors capitalize',
                template.layout === l ? 'bg-primary text-white' : 'bg-white text-text-primary hover:bg-slate-50',
              )}
            >
              {l}
            </button>
          ))}
        </div>

        <span className="text-xs font-semibold text-text-primary ml-2">Print Style:</span>
        <div className="flex rounded-md overflow-hidden border border-border">
          {(['lab-table', 'procedure'] as const).map((p) => (
            <button
              key={p}
              onClick={() => setPrintStyle(p)}
              className={cn(
                'px-3 py-1.5 text-xs font-semibold transition-colors',
                template.printStyle === p ? 'bg-primary text-white' : 'bg-white text-text-primary hover:bg-slate-50',
              )}
            >
              {p === 'lab-table' ? 'Lab Table' : 'Procedure'}
            </button>
          ))}
        </div>

        <div className="flex-1" />
        <label className="flex items-center gap-2 text-xs">
          <input
            type="checkbox"
            checked={template.conclusion.comment}
            onChange={(e) =>
              setTemplate({
                ...template,
                conclusion: { ...template.conclusion, comment: e.target.checked },
              })
            }
          />
          Include Comment
        </label>
        <label className="flex items-center gap-2 text-xs">
          <input
            type="checkbox"
            checked={template.conclusion.recommendation}
            onChange={(e) =>
              setTemplate({
                ...template,
                conclusion: { ...template.conclusion, recommendation: e.target.checked },
              })
            }
          />
          Include Recommendation
        </label>
      </div>

      {/* Header Fields (procedure-style only) */}
      {template.printStyle === 'procedure' && (
        <HeaderFieldsCard
          fields={template.headerFields}
          onAdd={addHeaderField}
          onUpdate={updateHeaderField}
          onLabelBlur={onHeaderLabelBlur}
          onRemove={removeHeaderField}
        />
      )}

      <div className="space-y-4">
        {template.sections.map((section, sIdx) => (
          <SectionCard
            key={section.id}
            section={section}
            showSectionTitle={template.layout === 'sections'}
            canMoveUp={sIdx > 0}
            canMoveDown={sIdx < template.sections.length - 1}
            onMove={(dir) => moveSection(section.id, dir)}
            onUpdate={(patch) => updateSection(section.id, patch)}
            onRemove={() => removeSection(section.id)}
            onAddField={() => addField(section.id)}
            onUpdateField={(fid, patch) => updateField(section.id, fid, patch)}
            onLabelBlur={(field) => onLabelBlur(section.id, field)}
            onRemoveField={(fid) => removeField(section.id, fid)}
            onManageFindings={(field) => setFindingsDrawer({ section, field })}
          />
        ))}
        {template.layout === 'sections' && (
          <button
            onClick={addSection}
            className="w-full py-3 border-2 border-dashed border-border rounded-xl text-sm text-text-muted hover:border-primary hover:text-primary transition-colors flex items-center justify-center gap-2"
          >
            <Plus className="w-4 h-4" /> Add Section
          </button>
        )}
      </div>

      {/* Preset Packs */}
      <div className="mt-8">
        <div className="flex items-center justify-between mb-3">
          <h2 className="text-sm font-bold text-text-primary flex items-center gap-2">
            <Wand2 className="w-4 h-4 text-primary" /> Preset Packs
          </h2>
          <button
            onClick={addPreset}
            className="px-3 py-1.5 text-xs font-semibold text-primary border border-primary/30 rounded-md hover:bg-primary/10 flex items-center gap-1.5"
          >
            <Plus className="w-3 h-3" /> Add Preset
          </button>
        </div>
        <p className="text-xs text-text-muted mb-3">
          A preset fills several fields at once during result entry (e.g. "Triple vessel disease").
        </p>
        <div className="space-y-3">
          {template.presets.length === 0 ? (
            <div className="bg-white border border-border rounded-xl p-6 text-center text-sm text-text-muted">
              No presets defined.
            </div>
          ) : (
            template.presets.map((preset) => (
              <PresetCard
                key={preset.id}
                preset={preset}
                fields={allFields}
                onUpdate={(patch) => updatePreset(preset.id, patch)}
                onRemove={async () => {
                  const ok = await confirm({
                    title: `Delete preset "${preset.name}"?`,
                    message: 'This cannot be undone.',
                    confirmLabel: 'Delete',
                    variant: 'danger',
                  });
                  if (ok) removePreset(preset.id);
                }}
              />
            ))
          )}
        </div>
      </div>

      {/* Signature (procedure-style only) */}
      {template.printStyle === 'procedure' && (
        <div className="mt-8">
          <h2 className="text-sm font-bold text-text-primary mb-3">Signature Block</h2>
          <div className="bg-white border border-border rounded-xl p-4 space-y-3">
            <label className="block">
              <span className="block text-xs font-semibold text-text-primary mb-1">
                Default Performing Consultant
              </span>
              <select
                value={template.signature.defaultConsultantId || ''}
                onChange={(e) => setSignature({ defaultConsultantId: e.target.value || undefined })}
                className="w-full rounded-md border border-border px-3 py-2 text-sm focus:border-primary focus:ring-1 focus:ring-primary/20 outline-none"
              >
                <option value="">— None (must pick at result entry) —</option>
                {consultants.map((c) => (
                  <option key={c.consultant_id} value={c.consultant_id}>
                    {c.name}
                    {c.designation ? ` — ${c.designation}` : ''}
                  </option>
                ))}
              </select>
              {consultants.length === 0 && (
                <span className="block text-[11px] text-text-muted mt-1">
                  No consultants yet. Add them in{' '}
                  <Link to="/master-data/consultants" className="text-primary hover:underline">
                    Master Data → Consultants
                  </Link>
                  .
                </span>
              )}
            </label>
            <label className="flex items-center gap-2 text-xs">
              <input
                type="checkbox"
                checked={template.signature.showRefDoctor}
                onChange={(e) => setSignature({ showRefDoctor: e.target.checked })}
              />
              Ask for "Ref. Doctor" at result entry (printed in the patient-info block)
            </label>
          </div>
        </div>
      )}

      {findingsDrawer && (
        <FindingsDrawer
          testCode={test.test_code}
          field={findingsDrawer.field}
          onClose={() => setFindingsDrawer(null)}
        />
      )}
    </div>
  );
}

// ─── Section Card ────────────────────────────────────────────────────────────

interface SectionCardProps {
  section: TemplateSection;
  showSectionTitle: boolean;
  canMoveUp: boolean;
  canMoveDown: boolean;
  onMove: (dir: -1 | 1) => void;
  onUpdate: (patch: Partial<TemplateSection>) => void;
  onRemove: () => void;
  onAddField: () => void;
  onUpdateField: (fieldId: string, patch: Partial<TemplateField>) => void;
  onLabelBlur: (field: TemplateField) => void;
  onRemoveField: (fieldId: string) => void;
  onManageFindings: (field: TemplateField) => void;
}

function SectionCard(props: SectionCardProps) {
  const {
    section,
    showSectionTitle,
    canMoveUp,
    canMoveDown,
    onMove,
    onUpdate,
    onRemove,
    onAddField,
    onUpdateField,
    onLabelBlur,
    onRemoveField,
    onManageFindings,
  } = props;

  return (
    <div className="bg-white border border-border rounded-xl">
      {showSectionTitle && (
        <div className="px-4 py-2.5 border-b border-border flex items-center gap-2 bg-slate-50/50">
          <input
            value={section.title}
            onChange={(e) => onUpdate({ title: e.target.value })}
            className="flex-1 bg-transparent text-sm font-semibold text-text-primary outline-none focus:bg-white focus:border focus:border-primary px-2 py-1 rounded"
          />
          <button
            disabled={!canMoveUp}
            onClick={() => onMove(-1)}
            className="p-1 text-text-muted hover:text-text-primary disabled:opacity-30"
            title="Move up"
          >
            <ChevronUp className="w-4 h-4" />
          </button>
          <button
            disabled={!canMoveDown}
            onClick={() => onMove(1)}
            className="p-1 text-text-muted hover:text-text-primary disabled:opacity-30"
            title="Move down"
          >
            <ChevronDown className="w-4 h-4" />
          </button>
          <button
            onClick={onRemove}
            className="p-1 text-destructive hover:bg-red-50 rounded"
            title="Remove section"
          >
            <Trash2 className="w-4 h-4" />
          </button>
        </div>
      )}
      <div className="divide-y divide-border">
        <div className="grid grid-cols-12 gap-2 px-4 py-2 bg-slate-50 text-[10px] uppercase tracking-wider text-text-muted font-medium">
          <div className="col-span-3">Label</div>
          <div className="col-span-2">Type</div>
          <div className="col-span-1">Unit</div>
          <div className="col-span-2">Ref Range</div>
          <div className="col-span-3">Options (1 per line)</div>
          <div className="col-span-1 text-right">Actions</div>
        </div>
        {section.fields.length === 0 ? (
          <div className="px-4 py-6 text-center text-xs text-text-muted">No fields. Click "Add Field" below.</div>
        ) : (
          section.fields.map((f) => (
            <div key={f.id} className="grid grid-cols-12 gap-2 px-4 py-2 items-start">
              <div className="col-span-3">
                <input
                  value={f.label}
                  onChange={(e) => onUpdateField(f.id, { label: e.target.value })}
                  onBlur={() => onLabelBlur(f)}
                  className="w-full text-xs px-2 py-1.5 border border-border rounded outline-none focus:border-primary"
                />
                <div className="text-[10px] text-text-muted mt-0.5 font-mono">{f.id}</div>
              </div>
              <div className="col-span-2">
                <select
                  value={f.type}
                  onChange={(e) => onUpdateField(f.id, { type: e.target.value as TemplateField['type'] })}
                  className="w-full text-xs px-2 py-1.5 border border-border rounded outline-none focus:border-primary capitalize"
                >
                  {FIELD_TYPES.map((t) => (
                    <option key={t} value={t}>{t}</option>
                  ))}
                </select>
              </div>
              <div className="col-span-1">
                <input
                  value={f.unit || ''}
                  onChange={(e) => onUpdateField(f.id, { unit: e.target.value || undefined })}
                  className="w-full text-xs px-2 py-1.5 border border-border rounded outline-none focus:border-primary"
                />
              </div>
              <div className="col-span-2">
                <input
                  value={f.refRange || ''}
                  onChange={(e) => onUpdateField(f.id, { refRange: e.target.value || undefined })}
                  placeholder="e.g. 13-17"
                  className="w-full text-xs px-2 py-1.5 border border-border rounded outline-none focus:border-primary"
                />
              </div>
              <div className="col-span-3">
                <textarea
                  value={(f.options || []).join('\n')}
                  onChange={(e) =>
                    onUpdateField(f.id, {
                      options: e.target.value.split('\n').map((s) => s.trim()).filter(Boolean),
                    })
                  }
                  rows={2}
                  className="w-full text-xs px-2 py-1.5 border border-border rounded outline-none focus:border-primary resize-y font-mono"
                />
              </div>
              <div className="col-span-1 flex justify-end gap-1">
                <button
                  onClick={() => onManageFindings(f)}
                  className="p-1.5 text-primary hover:bg-primary/10 rounded"
                  title="Manage preset findings"
                >
                  <Settings2 className="w-3.5 h-3.5" />
                </button>
                <button
                  onClick={() => onRemoveField(f.id)}
                  className="p-1.5 text-destructive hover:bg-red-50 rounded"
                  title="Remove field"
                >
                  <Trash2 className="w-3.5 h-3.5" />
                </button>
              </div>
            </div>
          ))
        )}
      </div>
      <div className="px-4 py-2 border-t border-border">
        <button
          onClick={onAddField}
          className="text-xs font-semibold text-primary hover:underline flex items-center gap-1"
        >
          <Plus className="w-3 h-3" /> Add Field
        </button>
      </div>
    </div>
  );
}

// ─── Preset Card ─────────────────────────────────────────────────────────────

interface PresetCardProps {
  preset: PresetPack;
  fields: { section: TemplateSection; field: TemplateField }[];
  onUpdate: (patch: Partial<PresetPack>) => void;
  onRemove: () => void;
}

function PresetCard({ preset, fields, onUpdate, onRemove }: PresetCardProps) {
  const [open, setOpen] = useState(false);
  return (
    <div className="bg-white border border-border rounded-xl">
      <div className="px-4 py-2.5 flex items-center gap-2">
        <input
          value={preset.name}
          onChange={(e) => onUpdate({ name: e.target.value })}
          className="flex-1 bg-transparent text-sm font-semibold text-text-primary outline-none focus:bg-white focus:border focus:border-primary px-2 py-1 rounded"
        />
        <button
          onClick={() => setOpen((o) => !o)}
          className="text-xs font-semibold text-primary px-2 py-1 hover:bg-primary/10 rounded"
        >
          {open ? 'Collapse' : `Edit values (${Object.keys(preset.values).filter((k) => preset.values[k]).length})`}
        </button>
        <button onClick={onRemove} className="p-1 text-destructive hover:bg-red-50 rounded">
          <Trash2 className="w-4 h-4" />
        </button>
      </div>
      {open && (
        <div className="border-t border-border divide-y divide-border">
          {fields.length === 0 ? (
            <div className="px-4 py-6 text-center text-xs text-text-muted">Add fields above first.</div>
          ) : (
            fields.map(({ section, field }) => (
              <div key={field.id} className="grid grid-cols-12 gap-2 px-4 py-2 items-center">
                <div className="col-span-4">
                  <div className="text-xs font-medium text-text-primary">{field.label}</div>
                  <div className="text-[10px] text-text-muted">{section.title}</div>
                </div>
                <div className="col-span-8">
                  {(field.type === 'select' || field.type === 'multiselect') && field.options?.length ? (
                    <select
                      value={preset.values[field.id] || ''}
                      onChange={(e) =>
                        onUpdate({ values: { ...preset.values, [field.id]: e.target.value } })
                      }
                      className="w-full text-xs px-2 py-1.5 border border-border rounded outline-none focus:border-primary"
                    >
                      <option value="">— none —</option>
                      {field.options.map((o) => (
                        <option key={o} value={o}>{o}</option>
                      ))}
                    </select>
                  ) : (
                    <input
                      value={preset.values[field.id] || ''}
                      onChange={(e) =>
                        onUpdate({ values: { ...preset.values, [field.id]: e.target.value } })
                      }
                      className="w-full text-xs px-2 py-1.5 border border-border rounded outline-none focus:border-primary"
                    />
                  )}
                </div>
              </div>
            ))
          )}
        </div>
      )}
    </div>
  );
}

// ─── Findings Drawer ─────────────────────────────────────────────────────────

interface FindingsDrawerProps {
  testCode: string;
  field: TemplateField;
  onClose: () => void;
}

function FindingsDrawer({ testCode, field, onClose }: FindingsDrawerProps) {
  const { showToast } = useToast();
  const [items, setItems] = useState<Finding[]>([]);
  const [loading, setLoading] = useState(true);
  const [value, setValue] = useState('');
  const [severity, setSeverity] = useState<Severity>('normal');

  const load = async () => {
    setLoading(true);
    setItems(await findingsRepo.listFor(testCode, field.id));
    setLoading(false);
  };

  useEffect(() => {
    void load();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [testCode, field.id]);

  const onAdd = async () => {
    if (!value.trim()) return;
    await findingsRepo.create({
      test_code: testCode,
      field_id: field.id,
      value: value.trim(),
      severity,
      is_active: true,
    });
    setValue('');
    showToast('Finding added', 'success');
    await load();
  };

  return (
    <div className="fixed inset-0 z-50 bg-black/40 flex justify-end" onClick={onClose}>
      <div className="w-full max-w-md bg-white shadow-2xl flex flex-col" onClick={(e) => e.stopPropagation()}>
        <div className="px-5 py-3 border-b border-border flex items-center justify-between">
          <div>
            <div className="text-sm font-bold text-text-primary">Preset Findings</div>
            <div className="text-xs text-text-muted">{field.label} · <span className="font-mono">{field.id}</span></div>
          </div>
          <button onClick={onClose} className="text-text-muted hover:text-text-primary text-xs">Close</button>
        </div>

        <div className="p-4 border-b border-border space-y-2">
          <textarea
            value={value}
            onChange={(e) => setValue(e.target.value)}
            placeholder="Type a finding (e.g. 'Mid 70% stenosis')"
            rows={2}
            className="w-full text-sm px-3 py-2 border border-border rounded-md outline-none focus:border-primary resize-none"
          />
          <div className="flex items-center gap-2">
            <select
              value={severity}
              onChange={(e) => setSeverity(e.target.value as Severity)}
              className="text-xs px-2 py-1.5 border border-border rounded outline-none focus:border-primary capitalize"
            >
              {SEVERITIES.map((s) => (
                <option key={s} value={s}>{s}</option>
              ))}
            </select>
            <div className="flex-1" />
            <button
              onClick={onAdd}
              disabled={!value.trim()}
              className="px-3 py-1.5 bg-primary text-white text-xs font-bold rounded-md hover:bg-primary-dark disabled:bg-slate-300"
            >
              Add Finding
            </button>
          </div>
        </div>

        <div className="flex-1 overflow-y-auto">
          {loading ? (
            <div className="p-10 flex justify-center text-text-muted">
              <Loader2 className="w-5 h-5 animate-spin" />
            </div>
          ) : items.length === 0 ? (
            <div className="p-10 text-center text-sm text-text-muted">No preset findings yet.</div>
          ) : (
            <ul className="divide-y divide-border">
              {items.map((f) => (
                <li key={f.id} className="px-5 py-3 flex items-start gap-2 group">
                  <span className={cn('text-[9px] font-bold px-1.5 py-0.5 rounded-full capitalize shrink-0 mt-0.5', SEVERITY_COLORS[f.severity])}>
                    {f.severity}
                  </span>
                  <span className="flex-1 text-xs text-text-primary leading-snug">{f.value}</span>
                  <button
                    onClick={async () => {
                      if (f.id == null) return;
                      await findingsRepo.delete(f.id);
                      await load();
                    }}
                    className="opacity-0 group-hover:opacity-100 text-destructive hover:bg-red-50 p-1 rounded transition-opacity"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                  </button>
                </li>
              ))}
            </ul>
          )}
        </div>
      </div>
    </div>
  );
}

export const SEVERITY_COLORS: Record<Severity, string> = {
  normal: 'bg-emerald-100 text-emerald-700',
  mild: 'bg-yellow-100 text-yellow-700',
  moderate: 'bg-amber-100 text-amber-700',
  severe: 'bg-orange-100 text-orange-700',
  critical: 'bg-red-100 text-red-700',
};

// ─── Header Fields Card (procedure-style only) ───────────────────────────────

interface HeaderFieldsCardProps {
  fields: TemplateField[];
  onAdd: () => void;
  onUpdate: (fieldId: string, patch: Partial<TemplateField>) => void;
  onLabelBlur: (field: TemplateField) => void;
  onRemove: (fieldId: string) => void;
}

function HeaderFieldsCard({ fields, onAdd, onUpdate, onLabelBlur, onRemove }: HeaderFieldsCardProps) {
  return (
    <div className="bg-white border border-border rounded-xl mb-4">
      <div className="px-4 py-2.5 border-b border-border bg-slate-50/50 flex items-center justify-between">
        <div>
          <h2 className="text-sm font-semibold text-text-primary">Report Header Fields</h2>
          <p className="text-[11px] text-text-muted">
            Shown in the patient info block at the top of the printed report (e.g. DOA, Date,
            Consultant, Route, Contrast Media). Filled in during result entry.
          </p>
        </div>
      </div>
      <div className="divide-y divide-border">
        {fields.length === 0 ? (
          <div className="px-4 py-6 text-center text-xs text-text-muted">
            No header fields. Click "Add Field" to add one.
          </div>
        ) : (
          fields.map((f) => (
            <div key={f.id} className="grid grid-cols-12 gap-2 px-4 py-2 items-start">
              <div className="col-span-4">
                <input
                  value={f.label}
                  onChange={(e) => onUpdate(f.id, { label: e.target.value })}
                  onBlur={() => onLabelBlur(f)}
                  className="w-full text-xs px-2 py-1.5 border border-border rounded outline-none focus:border-primary"
                />
                <div className="text-[10px] text-text-muted mt-0.5 font-mono">{f.id}</div>
              </div>
              <div className="col-span-3">
                <select
                  value={f.type}
                  onChange={(e) => onUpdate(f.id, { type: e.target.value as TemplateField['type'] })}
                  className="w-full text-xs px-2 py-1.5 border border-border rounded outline-none focus:border-primary capitalize"
                >
                  {FIELD_TYPES.filter((t) => t !== 'textarea' && t !== 'multiselect').map((t) => (
                    <option key={t} value={t}>{t}</option>
                  ))}
                </select>
              </div>
              <div className="col-span-4">
                <input
                  value={(f.options || []).join(', ')}
                  onChange={(e) =>
                    onUpdate(f.id, {
                      options: e.target.value.split(',').map((s) => s.trim()).filter(Boolean),
                    })
                  }
                  placeholder="Options (comma-separated, for select)"
                  className="w-full text-xs px-2 py-1.5 border border-border rounded outline-none focus:border-primary"
                />
              </div>
              <div className="col-span-1 flex justify-end">
                <button
                  onClick={() => onRemove(f.id)}
                  className="p-1.5 text-destructive hover:bg-red-50 rounded"
                  title="Remove header field"
                >
                  <Trash2 className="w-3.5 h-3.5" />
                </button>
              </div>
            </div>
          ))
        )}
      </div>
      <div className="px-4 py-2 border-t border-border">
        <button onClick={onAdd} className="text-xs font-semibold text-primary hover:underline flex items-center gap-1">
          <Plus className="w-3 h-3" /> Add Header Field
        </button>
      </div>
    </div>
  );
}
