import { useState, useEffect, useCallback } from 'react';
import { Link } from 'react-router-dom';
import { masterDataService, type MasterDataItem } from '@/services/masterDataService';
import { useToast } from '@/components/ui/ToastProvider';
import { useConfirm } from '@/components/ui/ConfirmDialog';
import {
    Plus, Edit, Trash2, Loader2, AlertCircle, Search,
    ToggleLeft, ToggleRight, X,
    ChevronRight, Database, ArrowLeft,
} from 'lucide-react';
import { cn } from '@/lib/utils';
import type { DashboardTile } from './MasterDataGrid';

// ─── Config type ──────────────────────────────────────────────────────────────

export interface MasterListConfig {
    xtype: string;
    singular: string;
    label: string;
    exampleName: string;
}

// ─── Empty form ────────────────────────────────────────────────────────────────
const EMPTY = { xcode: '', description: '' };

// ─── Component ────────────────────────────────────────────────────────────────

interface Props {
    config: MasterListConfig;
    tile: DashboardTile;
}

export default function MasterDataList({ config, tile }: Props) {
    const { showToast } = useToast();
    const confirm = useConfirm();

    const [items, setItems] = useState<MasterDataItem[]>([]);
    const [isLoading, setIsLoading] = useState(false);
    const [error, setError] = useState('');
    const [search, setSearch] = useState('');
    const [modalOpen, setModalOpen] = useState(false);
    const [editTarget, setEditTarget] = useState<MasterDataItem | null>(null);
    const [form, setForm] = useState(EMPTY);
    const [isSubmitting, setIsSubmitting] = useState(false);

    const Icon = tile.icon;
    const inputCls =
        'w-full px-3 py-2 text-sm border border-slate-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-primary/30 focus:border-primary bg-slate-50';

    const load = useCallback(async () => {
        setIsLoading(true);
        setError('');
        try {
            const data = await masterDataService.getList(config.xtype);
            setItems(data);
        } catch (err: any) {
            setError(err.message || 'Failed to load data');
        } finally {
            setIsLoading(false);
        }
    }, [config.xtype]);

    useEffect(() => { load(); }, [load]);

    const filtered = items.filter(item =>
        item.xcode?.toLowerCase().includes(search.toLowerCase()) ||
        item.description?.toLowerCase().includes(search.toLowerCase())
    );

    const openAdd = () => { setEditTarget(null); setForm(EMPTY); setModalOpen(true); };
    const openEdit = (item: MasterDataItem) => {
        setEditTarget(item);
        setForm({ xcode: item.xcode, description: item.description ?? '' });
        setModalOpen(true);
    };
    const closeModal = () => { setModalOpen(false); setEditTarget(null); };

    const handleSubmit = async (e: React.FormEvent) => {
        e.preventDefault();
        if (!form.xcode.trim()) return;
        setIsSubmitting(true);
        try {
            if (editTarget) {
                const updated = await masterDataService.update(editTarget.xcode, {
                    xtype: config.xtype,
                    xcode: form.xcode,
                    description: form.description,
                });
                setItems(prev => prev.map(i => i.xcode === editTarget.xcode ? updated : i));
                showToast(`${config.singular} updated successfully!`, 'success');
            } else {
                const created = await masterDataService.add({
                    xtype: config.xtype,
                    xcode: form.xcode,
                    description: form.description,
                });
                setItems(prev => [created, ...prev]);
                showToast(`${config.singular} added successfully!`, 'success');
            }
            closeModal();
        } catch (err: any) {
            showToast(err.message || 'Operation failed.', 'error');
        } finally {
            setIsSubmitting(false);
        }
    };

    const handleDelete = async (item: MasterDataItem) => {
        const ok = await confirm({
            title: `Delete ${config.singular}`,
            message: (
                <span>
                    Are you sure you want to delete <strong>{item.xcode}</strong>?
                    This may affect related records.
                </span>
            ),
            confirmLabel: 'Yes, Delete',
            variant: 'danger',
        });
        if (!ok) return;
        try {
            await masterDataService.delete(item.xcode);
            setItems(prev => prev.filter(i => i.xcode !== item.xcode));
            showToast(`${item.xcode} deleted.`, 'success');
        } catch (err: any) {
            showToast(err.message || 'Failed to delete.', 'error');
        }
    };

    const handleToggle = async (item: MasterDataItem) => {
        try {
            const updated = await masterDataService.toggleActive(item.xcode, !item.is_active);
            setItems(prev =>
                prev.map(i =>
                    i.xcode === item.xcode
                        ? { ...i, is_active: updated.is_active ?? !item.is_active }
                        : i
                )
            );
            showToast(
                `${item.xcode} ${updated.is_active ? 'activated' : 'deactivated'}.`,
                'info'
            );
        } catch (err: any) {
            showToast(err.message || 'Failed to update status.', 'error');
        }
    };

    return (
        <div className="max-w-5xl mx-auto space-y-6 pb-12">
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
                <span className="text-slate-800 font-semibold">{tile.label}</span>
            </div>

            {/* Header */}
            <div className="flex items-center justify-between gap-4">
                <div className="flex items-center gap-4">
                    <Link
                        to="/admin/master-data"
                        className="w-9 h-9 flex items-center justify-center rounded-xl border border-slate-200 bg-white hover:bg-slate-50 text-slate-500 hover:text-slate-800 shadow-sm transition-colors"
                        title="Back to Master Data"
                    >
                        <ArrowLeft className="w-4 h-4" />
                    </Link>
                    <div className={cn('p-2.5 rounded-xl', tile.iconBg)}>
                        <Icon className={cn('w-5 h-5', tile.iconColor)} />
                    </div>
                    <div>
                        <h1 className="text-xl font-bold text-slate-900">{tile.label}</h1>
                        <p className="text-xs text-slate-500 mt-0.5">{tile.description}</p>
                    </div>
                </div>
                <div className="flex items-center gap-3 shrink-0">
                    <div className="relative">
                        <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-3.5 h-3.5 text-slate-400" />
                        <input
                            type="text"
                            placeholder="Search..."
                            value={search}
                            onChange={e => setSearch(e.target.value)}
                            className="pl-8 pr-3 py-2 text-sm border border-slate-200 rounded-lg bg-white focus:outline-none focus:ring-2 focus:ring-primary/20 w-44 shadow-sm"
                        />
                    </div>
                    <button
                        onClick={openAdd}
                        className="flex items-center gap-2 bg-primary hover:bg-primary-dark text-white px-4 py-2 rounded-lg text-sm font-semibold shadow-sm transition-colors whitespace-nowrap"
                    >
                        <Plus className="w-4 h-4" /> Add {config.singular}
                    </button>
                </div>
            </div>

            {/* List */}
            <div className="bg-white rounded-xl border border-slate-200 shadow-sm overflow-hidden">
                {isLoading ? (
                    <div className="flex items-center justify-center py-20 gap-3 text-slate-500">
                        <Loader2 className="w-5 h-5 animate-spin text-primary" />
                        <span className="text-sm">Loading {config.label.toLowerCase()}...</span>
                    </div>
                ) : error ? (
                    <div className="flex items-center justify-center py-20 gap-3 text-rose-500">
                        <AlertCircle className="w-5 h-5" />
                        <span className="text-sm">{error}</span>
                    </div>
                ) : (
                    <>
                        {/* Table header */}
                        <div className="grid grid-cols-12 gap-4 px-5 py-3 bg-slate-50 border-b border-slate-200 text-[11px] font-semibold text-slate-500 uppercase tracking-wider">
                            <div className="col-span-1">#</div>
                            <div className="col-span-4">{config.singular} Name</div>
                            <div className="col-span-5">Description</div>
                            <div className="col-span-1 text-center">Status</div>
                            <div className="col-span-1 text-right">Actions</div>
                        </div>

                        {filtered.length === 0 ? (
                            <div className="py-16 text-center text-slate-400">
                                <Icon className="w-10 h-10 text-slate-200 mx-auto mb-3" />
                                <p className="font-medium text-sm">
                                    {search ? 'No results found' : `No ${config.label.toLowerCase()} yet`}
                                </p>
                                <p className="text-xs mt-1">
                                    {search
                                        ? 'Try a different search term'
                                        : `Click "Add ${config.singular}" to create the first one`}
                                </p>
                            </div>
                        ) : (
                            <div className="divide-y divide-slate-100">
                                {filtered.map((item, idx) => (
                                    <div
                                        key={item.id || item.xcode}
                                        className="grid grid-cols-12 gap-4 px-5 py-4 items-center hover:bg-slate-50/50 transition-colors group"
                                    >
                                        <div className="col-span-1">
                                            <span className="text-xs font-mono font-medium text-slate-400">
                                                {String(idx + 1).padStart(2, '0')}
                                            </span>
                                        </div>
                                        <div className="col-span-4">
                                            <div className="flex items-center gap-2.5">
                                                <div className={cn('w-7 h-7 rounded-lg flex items-center justify-center shrink-0', tile.iconBg)}>
                                                    <Icon className={cn('w-3.5 h-3.5', tile.iconColor)} />
                                                </div>
                                                <span className="text-sm font-semibold text-slate-800">{item.xcode}</span>
                                            </div>
                                        </div>
                                        <div className="col-span-5">
                                            <span className="text-sm text-slate-500 line-clamp-1">
                                                {item.description || <span className="italic text-slate-300">No description</span>}
                                            </span>
                                        </div>
                                        <div className="col-span-1 flex justify-center">
                                            <button
                                                onClick={() => handleToggle(item)}
                                                title={item.is_active ? 'Click to deactivate' : 'Click to activate'}
                                                className="transition-transform hover:scale-110"
                                            >
                                                {item.is_active
                                                    ? <ToggleRight className="w-6 h-6 text-emerald-500" />
                                                    : <ToggleLeft className="w-6 h-6 text-slate-300" />}
                                            </button>
                                        </div>
                                        <div className="col-span-1 flex items-center justify-end gap-1 opacity-40 group-hover:opacity-100 transition-opacity">
                                            <button
                                                onClick={() => openEdit(item)}
                                                className="w-7 h-7 flex items-center justify-center text-slate-400 hover:text-blue-600 hover:bg-blue-50 rounded transition-colors"
                                                title="Edit"
                                            >
                                                <Edit className="w-3.5 h-3.5" />
                                            </button>
                                            <button
                                                onClick={() => handleDelete(item)}
                                                className="w-7 h-7 flex items-center justify-center text-slate-400 hover:text-rose-600 hover:bg-rose-50 rounded transition-colors"
                                                title="Delete"
                                            >
                                                <Trash2 className="w-3.5 h-3.5" />
                                            </button>
                                        </div>
                                    </div>
                                ))}
                            </div>
                        )}

                        {filtered.length > 0 && (
                            <div className="px-5 py-3 border-t border-slate-100 bg-slate-50/50">
                                <p className="text-xs text-slate-400">
                                    Showing{' '}
                                    <span className="font-semibold text-slate-600">{filtered.length}</span> of{' '}
                                    <span className="font-semibold text-slate-600">{items.length}</span>{' '}
                                    {config.label.toLowerCase()}
                                    {' · '}
                                    <span className="text-emerald-600 font-medium">
                                        {items.filter(i => i.is_active).length} active
                                    </span>
                                    {' · '}
                                    <span className="text-slate-400">
                                        {items.filter(i => !i.is_active).length} inactive
                                    </span>
                                </p>
                            </div>
                        )}
                    </>
                )}
            </div>

            {/* Add / Edit Modal */}
            {modalOpen && (
                <div className="fixed inset-0 z-50 bg-black/60 backdrop-blur-sm flex items-center justify-center p-4">
                    <div className="bg-white rounded-2xl shadow-2xl w-full max-w-md overflow-hidden">
                        <div className="px-6 py-5 border-b border-slate-100 bg-gradient-to-r from-primary/5 to-transparent flex items-center justify-between">
                            <div>
                                <h2 className="text-base font-bold text-slate-900">
                                    {editTarget ? `Edit ${config.singular}` : `Add ${config.singular}`}
                                </h2>
                                <p className="text-xs text-slate-500 mt-0.5">
                                    {editTarget
                                        ? `Editing: ${editTarget.xcode}`
                                        : `Create a new ${config.label.toLowerCase()} entry`}
                                </p>
                            </div>
                            <button
                                onClick={closeModal}
                                className="w-7 h-7 flex items-center justify-center rounded-full text-slate-400 hover:bg-slate-100 hover:text-slate-700 transition-colors"
                            >
                                <X className="w-4 h-4" />
                            </button>
                        </div>

                        <form id="master-form" onSubmit={handleSubmit} className="p-6 space-y-4">
                            <div>
                                <label className="block text-xs font-semibold text-slate-600 mb-1.5">
                                    {config.singular} Name <span className="text-rose-500">*</span>
                                </label>
                                <input
                                    required
                                    autoFocus
                                    type="text"
                                    value={form.xcode}
                                    onChange={e => setForm({ ...form, xcode: e.target.value })}
                                    placeholder={`e.g. ${config.exampleName}`}
                                    className={inputCls}
                                />
                            </div>
                            <div>
                                <label className="block text-xs font-semibold text-slate-600 mb-1.5">
                                    Description <span className="text-slate-400">(optional)</span>
                                </label>
                                <textarea
                                    rows={3}
                                    value={form.description}
                                    onChange={e => setForm({ ...form, description: e.target.value })}
                                    placeholder="Brief description..."
                                    className={`${inputCls} resize-none`}
                                />
                            </div>
                            <div className="flex items-center gap-2 bg-slate-50 rounded-lg px-3 py-2 border border-slate-200">
                                <span className="text-[10px] font-semibold text-slate-400 uppercase">Type</span>
                                <span className="text-xs font-mono font-bold text-primary bg-primary/10 px-2 py-0.5 rounded">
                                    {config.xtype}
                                </span>
                            </div>
                        </form>

                        <div className="px-6 py-4 bg-slate-50 border-t border-slate-100 flex justify-end gap-2">
                            <button
                                type="button"
                                onClick={closeModal}
                                className="px-4 py-2 text-sm font-medium text-slate-600 hover:bg-slate-200 rounded-lg transition-colors"
                            >
                                Cancel
                            </button>
                            <button
                                type="submit"
                                form="master-form"
                                disabled={isSubmitting}
                                className="px-5 py-2 text-sm font-semibold bg-primary hover:bg-primary-dark text-white rounded-lg shadow-sm flex items-center gap-2 disabled:opacity-70 disabled:cursor-not-allowed transition-colors"
                            >
                                {isSubmitting
                                    ? <><Loader2 className="w-4 h-4 animate-spin" />{editTarget ? 'Saving...' : 'Adding...'}</>
                                    : editTarget ? 'Save Changes' : `Add ${config.singular}`}
                            </button>
                        </div>
                    </div>
                </div>
            )}
        </div>
    );
}
