import { useEffect, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { useForm } from 'react-hook-form';
import { ArrowLeft, Save, Loader2 } from 'lucide-react';
import { patientRepo, type NewPatient } from '@/db/patientRepo';
import { useToast } from '@/components/ui/ToastProvider';

type FormValues = NewPatient;

export default function PatientForm() {
  const { patient_id } = useParams<{ patient_id?: string }>();
  const isEdit = !!patient_id;
  const navigate = useNavigate();
  const { showToast } = useToast();
  const [loading, setLoading] = useState(isEdit);

  const { register, handleSubmit, reset, formState: { errors, isSubmitting } } = useForm<FormValues>({
    defaultValues: {
      name: '',
      age_year: 0,
      gender: 'Male',
      mobile: '',
      address: '',
      referred_by: '',
      notes: '',
    },
  });

  useEffect(() => {
    if (!patient_id) return;
    void (async () => {
      const p = await patientRepo.get(patient_id);
      if (!p) {
        showToast('Patient not found', 'error');
        navigate('/patients');
        return;
      }
      reset({
        name: p.name,
        age_year: p.age_year,
        gender: p.gender,
        mobile: p.mobile,
        address: p.address,
        referred_by: p.referred_by,
        notes: p.notes,
      });
      setLoading(false);
    })();
  }, [patient_id, navigate, reset, showToast]);

  const onSubmit = async (data: FormValues) => {
    try {
      const payload: NewPatient = {
        ...data,
        age_year: Number(data.age_year) || 0,
      };
      if (isEdit && patient_id) {
        await patientRepo.update(patient_id, payload);
        showToast('Patient updated', 'success');
      } else {
        const created = await patientRepo.create(payload);
        showToast(`Patient ${created.patient_id} created`, 'success');
      }
      navigate('/patients');
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Failed', 'error');
    }
  };

  if (loading) {
    return (
      <div className="p-10 flex justify-center text-text-muted">
        <Loader2 className="w-5 h-5 animate-spin" />
      </div>
    );
  }

  return (
    <div className="max-w-2xl">
      <Link to="/patients" className="inline-flex items-center gap-1 text-xs text-text-muted hover:text-text-primary mb-3">
        <ArrowLeft className="w-3 h-3" /> Back to Patients
      </Link>
      <h1 className="text-xl font-bold text-text-primary mb-1">
        {isEdit ? 'Edit Patient' : 'New Patient'}
      </h1>
      <p className="text-sm text-text-muted mb-6">
        {isEdit ? 'Update patient details.' : 'Register a patient to enter results for.'}
      </p>

      <form onSubmit={handleSubmit(onSubmit)} className="bg-white border border-border rounded-xl p-5 space-y-4">
        <Field label="Full Name *" error={errors.name?.message}>
          <input
            {...register('name', { required: 'Name is required' })}
            className={inputCls}
            placeholder="John Doe"
          />
        </Field>

        <div className="grid grid-cols-2 gap-3">
          <Field label="Age (years) *" error={errors.age_year?.message}>
            <input
              type="number"
              {...register('age_year', {
                required: 'Age is required',
                valueAsNumber: true,
                min: { value: 0, message: 'Invalid age' },
              })}
              className={inputCls}
            />
          </Field>
          <Field label="Gender *" error={errors.gender?.message}>
            <select {...register('gender', { required: true })} className={inputCls}>
              <option value="Male">Male</option>
              <option value="Female">Female</option>
              <option value="Other">Other</option>
            </select>
          </Field>
        </div>

        <Field label="Mobile">
          <input {...register('mobile')} className={inputCls} placeholder="01700-000000" />
        </Field>
        <Field label="Address">
          <input {...register('address')} className={inputCls} />
        </Field>
        <Field label="Referred By">
          <input {...register('referred_by')} className={inputCls} placeholder="Dr. ..." />
        </Field>
        <Field label="Notes">
          <textarea {...register('notes')} rows={3} className={`${inputCls} resize-y`} />
        </Field>

        <div className="flex justify-end gap-2 pt-2">
          <Link to="/patients" className="px-4 py-2 text-xs font-medium text-text-muted hover:bg-slate-100 rounded-md">
            Cancel
          </Link>
          <button
            type="submit"
            disabled={isSubmitting}
            className="px-5 py-2 bg-primary text-white text-xs font-bold rounded-md hover:bg-primary-dark disabled:bg-slate-300 flex items-center gap-1.5"
          >
            {isSubmitting ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <Save className="w-3.5 h-3.5" />}
            {isEdit ? 'Save Changes' : 'Create Patient'}
          </button>
        </div>
      </form>
    </div>
  );
}

const inputCls =
  'w-full rounded-md border border-border px-3 py-2 text-sm focus:border-primary focus:ring-1 focus:ring-primary/20 outline-none';

function Field({
  label,
  error,
  children,
}: {
  label: string;
  error?: string;
  children: React.ReactNode;
}) {
  return (
    <label className="block">
      <span className="block text-xs font-semibold text-text-primary mb-1">{label}</span>
      {children}
      {error && <span className="block mt-1 text-[11px] text-destructive">{error}</span>}
    </label>
  );
}
