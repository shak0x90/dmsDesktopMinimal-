import { HashRouter, Routes, Route, Navigate } from 'react-router-dom';
import { ToastProvider } from '@/components/ui/ToastProvider';
import { ConfirmDialogProvider } from '@/components/ui/ConfirmDialog';
import AppLayout from '@/components/layout/AppLayout';

import MasterDataHome from '@/pages/MasterData/MasterDataHome';
import MasterDataList from '@/pages/MasterData/MasterDataList';
import LabTestsView from '@/pages/MasterData/LabTestsView';
import ConsultantsView from '@/pages/MasterData/ConsultantsView';
import ResultTemplateBuilder from '@/pages/MasterData/ResultTemplateBuilder';
import PatientList from '@/pages/Patients/PatientList';
import PatientForm from '@/pages/Patients/PatientForm';
import ResultEntry from '@/pages/Results/ResultEntry';
import BackupRestore from '@/pages/Backup/BackupRestore';
import Settings from '@/pages/Settings/Settings';

export default function App() {
  return (
    <ToastProvider>
      <ConfirmDialogProvider>
        <HashRouter>
          <Routes>
            <Route element={<AppLayout />}>
              <Route index element={<Navigate to="/master-data" replace />} />
              <Route path="/master-data" element={<MasterDataHome />} />
              <Route path="/master-data/lab-tests" element={<LabTestsView />} />
              <Route
                path="/master-data/lab-tests/:test_code/template"
                element={<ResultTemplateBuilder />}
              />
              <Route path="/master-data/consultants" element={<ConsultantsView />} />
              <Route path="/master-data/:slug" element={<MasterDataList />} />
              <Route path="/patients" element={<PatientList />} />
              <Route path="/patients/new" element={<PatientForm />} />
              <Route path="/patients/:patient_id/edit" element={<PatientForm />} />
              <Route path="/results" element={<ResultEntry />} />
              <Route path="/backup" element={<BackupRestore />} />
              <Route path="/settings" element={<Settings />} />
              <Route path="*" element={<Navigate to="/master-data" replace />} />
            </Route>
          </Routes>
        </HashRouter>
      </ConfirmDialogProvider>
    </ToastProvider>
  );
}
