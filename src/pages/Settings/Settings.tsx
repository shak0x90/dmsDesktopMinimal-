import { useState } from 'react';
import { Settings as SettingsIcon, Save, Loader2 } from 'lucide-react';
import { useSettingsStore } from '@/store/settingsStore';
import { useToast } from '@/components/ui/ToastProvider';

export default function Settings() {
  const { centerInfo, updateCenterInfo } = useSettingsStore();
  const { showToast } = useToast();
  const [draft, setDraft] = useState(centerInfo);
  const [saving, setSaving] = useState(false);

  const update = <K extends keyof typeof draft>(key: K, value: (typeof draft)[K]) => {
    setDraft({ ...draft, [key]: value });
  };

  const onSave = () => {
    setSaving(true);
    try {
      updateCenterInfo(draft);
      showToast('Settings saved', 'success');
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="max-w-2xl">
      <div className="flex items-center gap-3 mb-2">
        <SettingsIcon className="w-6 h-6 text-primary" />
        <h1 className="text-xl font-bold text-text-primary">Settings</h1>
      </div>
      <p className="text-sm text-text-muted mb-6">Clinic information shown on printed reports.</p>

      <div className="bg-white border border-border rounded-xl p-5 space-y-4">
        <Field label="Clinic Name (English)">
          <input value={draft.nameEn} onChange={(e) => update('nameEn', e.target.value)} className={inputCls} />
        </Field>
        <Field label="Clinic Name (Bangla)">
          <input value={draft.nameBn} onChange={(e) => update('nameBn', e.target.value)} className={inputCls} />
        </Field>
        <Field label="Address">
          <input value={draft.address} onChange={(e) => update('address', e.target.value)} className={inputCls} />
        </Field>
        <div className="grid grid-cols-2 gap-3">
          <Field label="Phone">
            <input value={draft.phone} onChange={(e) => update('phone', e.target.value)} className={inputCls} />
          </Field>
          <Field label="BMDC Reg / License">
            <input value={draft.bmdcReg} onChange={(e) => update('bmdcReg', e.target.value)} className={inputCls} />
          </Field>
        </div>
        <Field label="Lab Accreditation">
          <input value={draft.labAccreditation} onChange={(e) => update('labAccreditation', e.target.value)} className={inputCls} />
        </Field>
        <Field label="Report Disclaimer">
          <textarea
            value={draft.disclaimerText}
            onChange={(e) => update('disclaimerText', e.target.value)}
            rows={3}
            className={`${inputCls} resize-y`}
          />
        </Field>

        <div className="flex justify-end pt-2">
          <button
            onClick={onSave}
            disabled={saving}
            className="px-5 py-2 bg-primary text-white text-xs font-bold rounded-md hover:bg-primary-dark disabled:bg-slate-300 flex items-center gap-1.5"
          >
            {saving ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <Save className="w-3.5 h-3.5" />}
            Save Settings
          </button>
        </div>
      </div>
    </div>
  );
}

const inputCls =
  'w-full rounded-md border border-border px-3 py-2 text-sm focus:border-primary focus:ring-1 focus:ring-primary/20 outline-none';

function Field({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <label className="block">
      <span className="block text-xs font-semibold text-text-primary mb-1">{label}</span>
      {children}
    </label>
  );
}
