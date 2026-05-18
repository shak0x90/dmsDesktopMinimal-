import { useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { Users, Plus, Search, Trash2, Edit3, ClipboardEdit, Loader2 } from 'lucide-react';
import { patientRepo } from '@/db/patientRepo';
import type { Patient } from '@/db/schema';
import { useToast } from '@/components/ui/ToastProvider';
import { useConfirm } from '@/components/ui/ConfirmDialog';

export default function PatientList() {
  const navigate = useNavigate();
  const { showToast } = useToast();
  const confirm = useConfirm();
  const [patients, setPatients] = useState<Patient[]>([]);
  const [loading, setLoading] = useState(true);
  const [query, setQuery] = useState('');

  const load = async (q = '') => {
    setLoading(true);
    try {
      setPatients(await patientRepo.search(q));
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    const t = setTimeout(() => void load(query), 150);
    return () => clearTimeout(t);
  }, [query]);

  const onDelete = async (p: Patient) => {
    const ok = await confirm({
      title: `Delete ${p.name}?`,
      message: 'Their saved results will remain, but the patient record will be removed.',
      confirmLabel: 'Delete',
      variant: 'danger',
    });
    if (!ok) return;
    await patientRepo.delete(p.patient_id);
    showToast('Deleted', 'success');
    await load(query);
  };

  return (
    <div className="max-w-5xl">
      <div className="flex items-center justify-between mb-4">
        <div className="flex items-center gap-3">
          <Users className="w-6 h-6 text-primary" />
          <div>
            <h1 className="text-xl font-bold text-text-primary">Patients</h1>
            <p className="text-sm text-text-muted">Register patients and start result entry.</p>
          </div>
        </div>
        <Link
          to="/patients/new"
          className="px-4 py-2 bg-primary text-white text-xs font-bold rounded-md hover:bg-primary-dark transition-colors flex items-center gap-1.5"
        >
          <Plus className="w-3.5 h-3.5" /> New Patient
        </Link>
      </div>

      <div className="bg-white border border-border rounded-xl p-3 mb-2 flex items-center gap-2">
        <Search className="w-4 h-4 text-text-muted" />
        <input
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          placeholder="Search by name, mobile, or patient ID…"
          className="flex-1 text-sm outline-none bg-transparent"
        />
      </div>

      <div className="bg-white border border-border rounded-xl overflow-hidden">
        {loading ? (
          <div className="p-10 flex justify-center text-text-muted">
            <Loader2 className="w-5 h-5 animate-spin" />
          </div>
        ) : patients.length === 0 ? (
          <div className="p-10 text-center text-sm text-text-muted">
            {query ? 'No matches.' : 'No patients yet. Click "New Patient".'}
          </div>
        ) : (
          <table className="w-full text-sm">
            <thead className="bg-slate-50 text-[11px] uppercase tracking-wide text-text-muted">
              <tr>
                <th className="text-left px-4 py-2 font-medium">Patient ID</th>
                <th className="text-left px-4 py-2 font-medium">Name</th>
                <th className="text-left px-4 py-2 font-medium">Age / Gender</th>
                <th className="text-left px-4 py-2 font-medium">Mobile</th>
                <th className="text-left px-4 py-2 font-medium">Referred By</th>
                <th className="px-4 py-2 w-40"></th>
              </tr>
            </thead>
            <tbody className="divide-y divide-border">
              {patients.map((p) => (
                <tr key={p.patient_id} className="hover:bg-slate-50">
                  <td className="px-4 py-2 font-mono text-[11px] text-primary font-semibold">{p.patient_id}</td>
                  <td className="px-4 py-2 font-medium text-text-primary">{p.name}</td>
                  <td className="px-4 py-2 text-text-muted">
                    {p.age_year}y · {p.gender}
                  </td>
                  <td className="px-4 py-2 text-text-muted">{p.mobile || '—'}</td>
                  <td className="px-4 py-2 text-text-muted">{p.referred_by || '—'}</td>
                  <td className="px-4 py-2 text-right">
                    <div className="flex justify-end gap-1">
                      <button
                        onClick={() => navigate(`/results?patient_id=${p.patient_id}`)}
                        className="text-primary hover:bg-primary/10 p-1.5 rounded inline-flex items-center gap-1 text-xs font-semibold"
                        title="Enter results"
                      >
                        <ClipboardEdit className="w-3.5 h-3.5" /> Results
                      </button>
                      <Link
                        to={`/patients/${p.patient_id}/edit`}
                        className="text-text-muted hover:text-text-primary hover:bg-slate-100 p-1.5 rounded"
                        title="Edit"
                      >
                        <Edit3 className="w-3.5 h-3.5" />
                      </Link>
                      <button
                        onClick={() => onDelete(p)}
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
