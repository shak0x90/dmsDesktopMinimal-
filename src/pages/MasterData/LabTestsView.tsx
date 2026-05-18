import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { ArrowLeft, Plus, Trash2, Loader2, FlaskConical, Settings2, Search } from 'lucide-react';
import { labTestRepo, emptyTemplate } from '@/db/labTestRepo';
import type { LabTest } from '@/db/schema';
import { useToast } from '@/components/ui/ToastProvider';
import { useConfirm } from '@/components/ui/ConfirmDialog';
import { cn } from '@/lib/utils';

export default function LabTestsView() {
  const { showToast } = useToast();
  const confirm = useConfirm();

  const [tests, setTests] = useState<LabTest[]>([]);
  const [loading, setLoading] = useState(true);
  const [showForm, setShowForm] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [search, setSearch] = useState('');

  const [code, setCode] = useState('');
  const [name, setName] = useState('');
  const [shortName, setShortName] = useState('');
  const [category, setCategory] = useState('');
  const [sampleType, setSampleType] = useState('');
  const [price, setPrice] = useState('0');

  const load = async () => {
    setLoading(true);
    try {
      setTests(await labTestRepo.list());
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    void load();
  }, []);

  const resetForm = () => {
    setCode('');
    setName('');
    setShortName('');
    setCategory('');
    setSampleType('');
    setPrice('0');
  };

  const onAdd = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!code.trim() || !name.trim()) return;
    setSubmitting(true);
    try {
      const now = new Date().toISOString();
      await labTestRepo.create({
        test_code: code.trim().toUpperCase(),
        test_name: name.trim(),
        short_name: shortName.trim() || code.trim().toUpperCase(),
        test_category: category.trim() || 'Uncategorized',
        sample_type: sampleType.trim() || '—',
        price: Number(price) || 0,
        instructions: '',
        is_active: true,
        template: emptyTemplate(),
        created_at: now,
        updated_at: now,
      });
      showToast(`${name} added`, 'success');
      resetForm();
      setShowForm(false);
      await load();
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Failed', 'error');
    } finally {
      setSubmitting(false);
    }
  };

  const onDelete = async (test: LabTest) => {
    const ok = await confirm({
      title: `Delete ${test.test_name}?`,
      message: 'All saved results will keep their snapshot, but this test will no longer appear in result entry.',
      confirmLabel: 'Delete',
      variant: 'danger',
    });
    if (!ok) return;
    await labTestRepo.delete(test.test_code);
    showToast('Deleted', 'success');
    await load();
  };

  const onToggle = async (test: LabTest) => {
    await labTestRepo.toggleActive(test.test_code, !test.is_active);
    await load();
  };

  const filtered = tests.filter(
    (t) =>
      t.test_name.toLowerCase().includes(search.toLowerCase()) ||
      t.test_code.toLowerCase().includes(search.toLowerCase()),
  );

  return (
    <div className="max-w-5xl">
      <Link
        to="/master-data"
        className="inline-flex items-center gap-1 text-xs text-text-muted hover:text-text-primary mb-3"
      >
        <ArrowLeft className="w-3 h-3" /> Back to Master Data
      </Link>

      <div className="flex items-center justify-between mb-4">
        <div className="flex items-center gap-3">
          <FlaskConical className="w-6 h-6 text-primary" />
          <div>
            <h1 className="text-xl font-bold text-text-primary">Lab Tests</h1>
            <p className="text-sm text-text-muted">Define tests and their result templates.</p>
          </div>
        </div>
        <button
          onClick={() => setShowForm((s) => !s)}
          className="px-4 py-2 bg-primary text-white text-xs font-bold rounded-md hover:bg-primary-dark transition-colors flex items-center gap-1.5"
        >
          <Plus className="w-3.5 h-3.5" /> New Test
        </button>
      </div>

      {showForm && (
        <form onSubmit={onAdd} className="bg-white border border-border rounded-xl p-4 mb-4 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
          <Field label="Test Code *">
            <input value={code} onChange={(e) => setCode(e.target.value)} className="w-full rounded-md border border-border px-3 py-2 text-sm focus:border-primary focus:ring-1 focus:ring-primary/20 outline-none" placeholder="ECHO" />
          </Field>
          <Field label="Test Name *">
            <input value={name} onChange={(e) => setName(e.target.value)} className="w-full rounded-md border border-border px-3 py-2 text-sm focus:border-primary focus:ring-1 focus:ring-primary/20 outline-none" placeholder="Echocardiogram" />
          </Field>
          <Field label="Short Name">
            <input value={shortName} onChange={(e) => setShortName(e.target.value)} className="w-full rounded-md border border-border px-3 py-2 text-sm focus:border-primary focus:ring-1 focus:ring-primary/20 outline-none" />
          </Field>
          <Field label="Category">
            <input value={category} onChange={(e) => setCategory(e.target.value)} className="w-full rounded-md border border-border px-3 py-2 text-sm focus:border-primary focus:ring-1 focus:ring-primary/20 outline-none" placeholder="Cardiology" />
          </Field>
          <Field label="Sample Type">
            <input value={sampleType} onChange={(e) => setSampleType(e.target.value)} className="w-full rounded-md border border-border px-3 py-2 text-sm focus:border-primary focus:ring-1 focus:ring-primary/20 outline-none" placeholder="In-vivo" />
          </Field>
          <Field label="Price">
            <input type="number" value={price} onChange={(e) => setPrice(e.target.value)} className="w-full rounded-md border border-border px-3 py-2 text-sm focus:border-primary focus:ring-1 focus:ring-primary/20 outline-none" />
          </Field>
          <div className="col-span-full flex justify-end gap-2 pt-2">
            <button type="button" onClick={() => setShowForm(false)} className="px-3 py-1.5 text-xs font-medium text-text-muted hover:bg-slate-100 rounded-md">
              Cancel
            </button>
            <button
              type="submit"
              disabled={submitting}
              className="px-4 py-1.5 bg-primary text-white text-xs font-bold rounded-md hover:bg-primary-dark disabled:bg-slate-300 flex items-center gap-1.5"
            >
              {submitting ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <Plus className="w-3.5 h-3.5" />}
              Add Test
            </button>
          </div>
        </form>
      )}

      <div className="bg-white border border-border rounded-xl p-3 mb-2 flex items-center gap-2">
        <Search className="w-4 h-4 text-text-muted" />
        <input
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          placeholder="Search by name or code…"
          className="flex-1 text-sm outline-none bg-transparent"
        />
      </div>

      <div className="bg-white border border-border rounded-xl overflow-hidden">
        {loading ? (
          <div className="p-10 flex justify-center text-text-muted">
            <Loader2 className="w-5 h-5 animate-spin" />
          </div>
        ) : filtered.length === 0 ? (
          <div className="p-10 text-center text-sm text-text-muted">No tests yet. Click "New Test" above.</div>
        ) : (
          <table className="w-full text-sm">
            <thead className="bg-slate-50 text-[11px] uppercase tracking-wide text-text-muted">
              <tr>
                <th className="text-left px-4 py-2 font-medium">Code</th>
                <th className="text-left px-4 py-2 font-medium">Name</th>
                <th className="text-left px-4 py-2 font-medium">Category</th>
                <th className="text-left px-4 py-2 font-medium">Sample</th>
                <th className="text-left px-4 py-2 font-medium">Layout</th>
                <th className="text-left px-4 py-2 font-medium">Status</th>
                <th className="px-4 py-2 w-32"></th>
              </tr>
            </thead>
            <tbody className="divide-y divide-border">
              {filtered.map((t) => (
                <tr key={t.test_code} className="hover:bg-slate-50">
                  <td className="px-4 py-2 font-mono text-[11px] text-primary font-semibold">{t.test_code}</td>
                  <td className="px-4 py-2 font-medium text-text-primary">{t.test_name}</td>
                  <td className="px-4 py-2 text-text-muted">{t.test_category}</td>
                  <td className="px-4 py-2 text-text-muted">{t.sample_type}</td>
                  <td className="px-4 py-2">
                    <span className="text-[10px] font-bold uppercase tracking-wide text-slate-500">
                      {t.template?.layout || 'parameters'}
                    </span>
                  </td>
                  <td className="px-4 py-2">
                    <button
                      onClick={() => onToggle(t)}
                      className={cn(
                        'text-[10px] font-bold px-2 py-0.5 rounded-full',
                        t.is_active ? 'bg-emerald-100 text-emerald-700' : 'bg-slate-100 text-slate-500',
                      )}
                    >
                      {t.is_active ? 'Active' : 'Inactive'}
                    </button>
                  </td>
                  <td className="px-4 py-2 text-right">
                    <div className="flex justify-end gap-1">
                      <Link
                        to={`/master-data/lab-tests/${t.test_code}/template`}
                        className="text-primary hover:bg-primary/10 p-1.5 rounded inline-flex items-center gap-1 text-xs font-semibold"
                        title="Edit template"
                      >
                        <Settings2 className="w-3.5 h-3.5" /> Template
                      </Link>
                      <button
                        onClick={() => onDelete(t)}
                        className="text-destructive hover:bg-red-50 p-1.5 rounded"
                        title="Delete"
                      >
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

function Field({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <label className="block">
      <span className="block text-xs font-semibold text-text-primary mb-1">{label}</span>
      {children}
    </label>
  );
}
