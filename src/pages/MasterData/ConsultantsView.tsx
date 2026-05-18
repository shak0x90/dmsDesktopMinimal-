import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { ArrowLeft, Plus, Trash2, Edit3, Save, X, Loader2, UserRound } from 'lucide-react';
import { consultantRepo, type NewConsultant } from '@/db/consultantRepo';
import type { Consultant } from '@/db/schema';
import { useToast } from '@/components/ui/ToastProvider';
import { useConfirm } from '@/components/ui/ConfirmDialog';
import { cn } from '@/lib/utils';

const blank: NewConsultant = {
  name: '',
  credentials: '',
  designation: '',
  institution: '',
  is_active: true,
};

export default function ConsultantsView() {
  const { showToast } = useToast();
  const confirm = useConfirm();
  const [items, setItems] = useState<Consultant[]>([]);
  const [loading, setLoading] = useState(true);
  const [editing, setEditing] = useState<Consultant | null>(null);
  const [showForm, setShowForm] = useState(false);
  const [draft, setDraft] = useState<NewConsultant>(blank);
  const [saving, setSaving] = useState(false);

  const load = async () => {
    setLoading(true);
    try {
      setItems(await consultantRepo.list());
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    void load();
  }, []);

  const openNew = () => {
    setEditing(null);
    setDraft(blank);
    setShowForm(true);
  };

  const openEdit = (c: Consultant) => {
    setEditing(c);
    setDraft({
      name: c.name,
      credentials: c.credentials,
      designation: c.designation || '',
      institution: c.institution || '',
      is_active: c.is_active,
    });
    setShowForm(true);
  };

  const onSave = async () => {
    if (!draft.name.trim()) {
      showToast('Name is required', 'error');
      return;
    }
    setSaving(true);
    try {
      if (editing) {
        await consultantRepo.update(editing.consultant_id, draft);
        showToast('Consultant updated', 'success');
      } else {
        await consultantRepo.create(draft);
        showToast('Consultant added', 'success');
      }
      setShowForm(false);
      await load();
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Failed', 'error');
    } finally {
      setSaving(false);
    }
  };

  const onDelete = async (c: Consultant) => {
    const ok = await confirm({
      title: `Delete ${c.name}?`,
      message: 'Reports already signed with this consultant keep their signature; future reports will need a new selection.',
      confirmLabel: 'Delete',
      variant: 'danger',
    });
    if (!ok) return;
    await consultantRepo.delete(c.consultant_id);
    showToast('Deleted', 'success');
    await load();
  };

  return (
    <div className="max-w-4xl">
      <Link to="/master-data" className="inline-flex items-center gap-1 text-xs text-text-muted hover:text-text-primary mb-3">
        <ArrowLeft className="w-3 h-3" /> Back to Master Data
      </Link>

      <div className="flex items-center justify-between mb-4">
        <div className="flex items-center gap-3">
          <UserRound className="w-6 h-6 text-primary" />
          <div>
            <h1 className="text-xl font-bold text-text-primary">Consultants</h1>
            <p className="text-sm text-text-muted">
              Performing consultants whose name &amp; credentials appear on the report signature block.
            </p>
          </div>
        </div>
        <button
          onClick={openNew}
          className="px-4 py-2 bg-primary text-white text-xs font-bold rounded-md hover:bg-primary-dark flex items-center gap-1.5"
        >
          <Plus className="w-3.5 h-3.5" /> New Consultant
        </button>
      </div>

      {showForm && (
        <div className="bg-white border border-border rounded-xl p-5 mb-4 space-y-3">
          <div className="flex items-center justify-between">
            <h2 className="text-sm font-bold text-text-primary">
              {editing ? `Edit ${editing.name}` : 'New Consultant'}
            </h2>
            <button onClick={() => setShowForm(false)} className="text-text-muted hover:text-text-primary p-1">
              <X className="w-4 h-4" />
            </button>
          </div>
          <Field label="Full Name *">
            <input
              value={draft.name}
              onChange={(e) => setDraft({ ...draft, name: e.target.value })}
              placeholder="DR. A.Y.M.N Jahangir Selim"
              className={inputCls}
            />
          </Field>
          <Field
            label="Credentials"
            hint="One line per credential. Each line prints under the signature."
          >
            <textarea
              value={draft.credentials}
              onChange={(e) => setDraft({ ...draft, credentials: e.target.value })}
              rows={4}
              placeholder={'MBBS, BCS (Health)\nMD (Cardiology)'}
              className={`${inputCls} resize-y font-mono`}
            />
          </Field>
          <div className="grid grid-cols-2 gap-3">
            <Field label="Designation">
              <input
                value={draft.designation || ''}
                onChange={(e) => setDraft({ ...draft, designation: e.target.value })}
                placeholder="Assistant Professor, Cardiology"
                className={inputCls}
              />
            </Field>
            <Field label="Institution">
              <input
                value={draft.institution || ''}
                onChange={(e) => setDraft({ ...draft, institution: e.target.value })}
                placeholder="Chattogram Medical College & Hospital"
                className={inputCls}
              />
            </Field>
          </div>
          <label className="flex items-center gap-2 text-xs">
            <input
              type="checkbox"
              checked={draft.is_active}
              onChange={(e) => setDraft({ ...draft, is_active: e.target.checked })}
            />
            Active (appears in result-entry consultant picker)
          </label>
          <div className="flex justify-end gap-2 pt-2">
            <button
              onClick={() => setShowForm(false)}
              className="px-3 py-1.5 text-xs font-medium text-text-muted hover:bg-slate-100 rounded-md"
            >
              Cancel
            </button>
            <button
              onClick={onSave}
              disabled={saving}
              className="px-4 py-1.5 bg-primary text-white text-xs font-bold rounded-md hover:bg-primary-dark disabled:bg-slate-300 flex items-center gap-1.5"
            >
              {saving ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <Save className="w-3.5 h-3.5" />}
              Save
            </button>
          </div>
        </div>
      )}

      <div className="bg-white border border-border rounded-xl overflow-hidden">
        {loading ? (
          <div className="p-10 flex justify-center text-text-muted">
            <Loader2 className="w-5 h-5 animate-spin" />
          </div>
        ) : items.length === 0 ? (
          <div className="p-10 text-center text-sm text-text-muted">
            No consultants yet. Click "New Consultant" above.
          </div>
        ) : (
          <table className="w-full text-sm">
            <thead className="bg-slate-50 text-[11px] uppercase tracking-wide text-text-muted">
              <tr>
                <th className="text-left px-4 py-2 font-medium">Name</th>
                <th className="text-left px-4 py-2 font-medium">Designation</th>
                <th className="text-left px-4 py-2 font-medium">Institution</th>
                <th className="text-left px-4 py-2 font-medium">Status</th>
                <th className="px-4 py-2 w-24"></th>
              </tr>
            </thead>
            <tbody className="divide-y divide-border">
              {items.map((c) => (
                <tr key={c.consultant_id} className="hover:bg-slate-50">
                  <td className="px-4 py-2">
                    <div className="font-semibold text-text-primary">{c.name}</div>
                    {c.credentials && (
                      <div className="text-[10px] text-text-muted whitespace-pre-line mt-0.5">
                        {c.credentials}
                      </div>
                    )}
                  </td>
                  <td className="px-4 py-2 text-text-muted">{c.designation || '—'}</td>
                  <td className="px-4 py-2 text-text-muted">{c.institution || '—'}</td>
                  <td className="px-4 py-2">
                    <span
                      className={cn(
                        'text-[10px] font-bold px-2 py-0.5 rounded-full',
                        c.is_active ? 'bg-emerald-100 text-emerald-700' : 'bg-slate-100 text-slate-500',
                      )}
                    >
                      {c.is_active ? 'Active' : 'Inactive'}
                    </span>
                  </td>
                  <td className="px-4 py-2 text-right">
                    <div className="flex justify-end gap-1">
                      <button onClick={() => openEdit(c)} className="text-text-muted hover:text-text-primary hover:bg-slate-100 p-1.5 rounded">
                        <Edit3 className="w-3.5 h-3.5" />
                      </button>
                      <button onClick={() => onDelete(c)} className="text-destructive hover:bg-red-50 p-1.5 rounded">
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </div>
    </div>
  );
}

const inputCls =
  'w-full rounded-md border border-border px-3 py-2 text-sm focus:border-primary focus:ring-1 focus:ring-primary/20 outline-none';

function Field({ label, hint, children }: { label: string; hint?: string; children: React.ReactNode }) {
  return (
    <label className="block">
      <span className="block text-xs font-semibold text-text-primary mb-1">{label}</span>
      {children}
      {hint && <span className="block mt-1 text-[11px] text-text-muted">{hint}</span>}
    </label>
  );
}
