import { useRef, useState } from 'react';
import { Save, Upload, Download, Loader2 } from 'lucide-react';
import { exportAll, importAll } from '@/db/backup';
import { useToast } from '@/components/ui/ToastProvider';
import { useConfirm } from '@/components/ui/ConfirmDialog';

export default function BackupRestore() {
  const { showToast } = useToast();
  const confirm = useConfirm();
  const fileInput = useRef<HTMLInputElement>(null);
  const [busy, setBusy] = useState<'export' | 'import' | null>(null);

  const onExport = async () => {
    setBusy('export');
    try {
      const blob = await exportAll();
      const ts = new Date().toISOString().slice(0, 16).replace(/[T:]/g, '-');
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = `dms-backup-${ts}.json`;
      a.click();
      URL.revokeObjectURL(url);
      showToast('Backup downloaded', 'success');
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Export failed', 'error');
    } finally {
      setBusy(null);
    }
  };

  const onPickFile = () => fileInput.current?.click();

  const onFile = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;

    const ok = await confirm({
      title: 'Restore from backup?',
      message:
        'Choose Replace to wipe current data first, or Merge to add to it. Cancel to abort.',
      confirmLabel: 'Replace existing data',
      cancelLabel: 'Cancel',
      variant: 'warning',
    });
    if (!ok) {
      const merge = await confirm({
        title: 'Merge instead?',
        message: 'Merge keeps current data and adds rows from the backup file.',
        confirmLabel: 'Merge',
        variant: 'info',
      });
      if (!merge) return;
      await doImport(file, 'merge');
      return;
    }
    await doImport(file, 'replace');
  };

  const doImport = async (file: File, mode: 'replace' | 'merge') => {
    setBusy('import');
    try {
      const res = await importAll(file, mode);
      showToast(
        `Imported (${mode}). Added ${res.added}, replaced ${res.replaced}, skipped ${res.skipped}.`,
        'success',
      );
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Import failed', 'error');
    } finally {
      setBusy(null);
    }
  };

  return (
    <div className="max-w-2xl">
      <div className="flex items-center gap-3 mb-2">
        <Save className="w-6 h-6 text-primary" />
        <h1 className="text-xl font-bold text-text-primary">Backup & Restore</h1>
      </div>
      <p className="text-sm text-text-muted mb-6">
        All data is stored locally on this computer. Export to a JSON file so you can move it to
        another machine or recover from accidental loss.
      </p>

      <div className="space-y-3">
        <div className="bg-white border border-border rounded-xl p-5 flex items-center justify-between">
          <div>
            <h2 className="font-semibold text-text-primary">Export to JSON</h2>
            <p className="text-xs text-text-muted mt-0.5">
              Downloads a single .json file with everything: tests, templates, patients, results.
            </p>
          </div>
          <button
            onClick={onExport}
            disabled={busy !== null}
            className="px-4 py-2 bg-primary text-white text-xs font-bold rounded-md hover:bg-primary-dark disabled:bg-slate-300 flex items-center gap-1.5"
          >
            {busy === 'export' ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <Download className="w-3.5 h-3.5" />}
            Export
          </button>
        </div>

        <div className="bg-white border border-border rounded-xl p-5 flex items-center justify-between">
          <div>
            <h2 className="font-semibold text-text-primary">Import from JSON</h2>
            <p className="text-xs text-text-muted mt-0.5">
              Restore from an exported backup file. You'll be asked whether to replace or merge.
            </p>
          </div>
          <button
            onClick={onPickFile}
            disabled={busy !== null}
            className="px-4 py-2 border border-primary/40 text-primary text-xs font-bold rounded-md hover:bg-primary/10 disabled:opacity-50 flex items-center gap-1.5"
          >
            {busy === 'import' ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <Upload className="w-3.5 h-3.5" />}
            Import
          </button>
          <input ref={fileInput} type="file" accept="application/json" onChange={onFile} className="hidden" />
        </div>
      </div>
    </div>
  );
}
