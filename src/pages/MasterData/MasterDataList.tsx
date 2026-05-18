import { useEffect, useState } from 'react';
import { useParams, Link } from 'react-router-dom';
import { ArrowLeft, Plus, Trash2, Loader2 } from 'lucide-react';
import { TILES } from './MasterDataHome';
import { masterDataRepo } from '@/db/masterDataRepo';
import type { MasterDataItem } from '@/db/schema';
import { useToast } from '@/components/ui/ToastProvider';
import { useConfirm } from '@/components/ui/ConfirmDialog';
import { cn } from '@/lib/utils';

export default function MasterDataList() {
  const { slug } = useParams<{ slug: string }>();
  const tile = TILES.find((t) => t.slug === slug);
  const xtype = tile?.xtype;
  const { showToast } = useToast();
  const confirm = useConfirm();

  const [items, setItems] = useState<MasterDataItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [code, setCode] = useState('');
  const [description, setDescription] = useState('');
  const [submitting, setSubmitting] = useState(false);

  const load = async () => {
    if (!xtype) return;
    setLoading(true);
    try {
      setItems(await masterDataRepo.list(xtype));
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    void load();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [xtype]);

  if (!tile || !xtype) {
    return (
      <div className="text-center py-20 text-text-muted">
        <p className="font-medium">Unknown master data section.</p>
        <Link to="/master-data" className="text-primary hover:underline text-sm mt-2 inline-block">
          ← Back to Master Data
        </Link>
      </div>
    );
  }

  const onAdd = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!code.trim()) return;
    setSubmitting(true);
    try {
      await masterDataRepo.add({
        xtype,
        xcode: code.trim(),
        description: description.trim() || undefined,
        is_active: true,
      });
      setCode('');
      setDescription('');
      showToast(`${tile.label.replace(/s$/, '')} added`, 'success');
      await load();
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Failed', 'error');
    } finally {
      setSubmitting(false);
    }
  };

  const onToggle = async (item: MasterDataItem) => {
    if (item.id == null) return;
    await masterDataRepo.toggleActive(item.id, !item.is_active);
    await load();
  };

  const onDelete = async (item: MasterDataItem) => {
    if (item.id == null) return;
    const ok = await confirm({
      title: `Delete ${item.xcode}?`,
      message: 'This cannot be undone.',
      confirmLabel: 'Delete',
      variant: 'danger',
    });
    if (!ok) return;
    await masterDataRepo.delete(item.id);
    showToast('Deleted', 'success');
    await load();
  };

  return (
    <div className="max-w-3xl">
      <Link
        to="/master-data"
        className="inline-flex items-center gap-1 text-xs text-text-muted hover:text-text-primary mb-3"
      >
        <ArrowLeft className="w-3 h-3" /> Back to Master Data
      </Link>
      <h1 className="text-xl font-bold text-text-primary mb-1">{tile.label}</h1>
      <p className="text-sm text-text-muted mb-6">{tile.description}</p>

      <form onSubmit={onAdd} className="bg-white border border-border rounded-xl p-4 mb-6 flex gap-2 items-end">
        <div className="flex-1">
          <label className="block text-xs font-semibold text-text-primary mb-1">
            {tile.label.replace(/s$/, '')} name
          </label>
          <input
            value={code}
            onChange={(e) => setCode(e.target.value)}
            placeholder="e.g. Cardiology"
            className="w-full rounded-md border border-border px-3 py-2 text-sm focus:border-primary focus:ring-1 focus:ring-primary/20 outline-none"
          />
        </div>
        <div className="flex-1">
          <label className="block text-xs font-semibold text-text-primary mb-1">
            Description (optional)
          </label>
          <input
            value={description}
            onChange={(e) => setDescription(e.target.value)}
            className="w-full rounded-md border border-border px-3 py-2 text-sm focus:border-primary focus:ring-1 focus:ring-primary/20 outline-none"
          />
        </div>
        <button
          type="submit"
          disabled={!code.trim() || submitting}
          className="px-4 py-2 bg-primary text-white text-xs font-bold rounded-md hover:bg-primary-dark disabled:bg-slate-200 disabled:text-slate-400 transition-colors flex items-center gap-1.5"
        >
          {submitting ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <Plus className="w-3.5 h-3.5" />}
          Add
        </button>
      </form>

      <div className="bg-white border border-border rounded-xl overflow-hidden">
        {loading ? (
          <div className="p-10 flex justify-center text-text-muted">
            <Loader2 className="w-5 h-5 animate-spin" />
          </div>
        ) : items.length === 0 ? (
          <div className="p-10 text-center text-sm text-text-muted">No entries yet.</div>
        ) : (
          <table className="w-full text-sm">
            <thead className="bg-slate-50 text-[11px] uppercase tracking-wide text-text-muted">
              <tr>
                <th className="text-left px-4 py-2 font-medium">Name</th>
                <th className="text-left px-4 py-2 font-medium">Description</th>
                <th className="text-left px-4 py-2 font-medium">Status</th>
                <th className="px-4 py-2 w-12"></th>
              </tr>
            </thead>
            <tbody className="divide-y divide-border">
              {items.map((item) => (
                <tr key={item.id} className="hover:bg-slate-50">
                  <td className="px-4 py-2 font-medium text-text-primary">{item.xcode}</td>
                  <td className="px-4 py-2 text-text-muted">{item.description || '—'}</td>
                  <td className="px-4 py-2">
                    <button
                      onClick={() => onToggle(item)}
                      className={cn(
                        'text-[10px] font-bold px-2 py-0.5 rounded-full',
                        item.is_active
                          ? 'bg-emerald-100 text-emerald-700'
                          : 'bg-slate-100 text-slate-500',
                      )}
                    >
                      {item.is_active ? 'Active' : 'Inactive'}
                    </button>
                  </td>
                  <td className="px-4 py-2 text-right">
                    <button
                      onClick={() => onDelete(item)}
                      className="text-destructive hover:bg-red-50 p-1.5 rounded"
                      title="Delete"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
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
