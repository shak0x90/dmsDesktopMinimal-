import { create } from 'zustand';
import { persist } from 'zustand/middleware';

interface CenterInfo {
  nameEn: string;
  nameBn: string;
  bmdcReg: string;
  labAccreditation: string;
  address: string;
  phone: string;
  disclaimerText: string;
}

interface SettingsState {
  centerInfo: CenterInfo;
  updateCenterInfo: (info: Partial<CenterInfo>) => void;
}

export const useSettingsStore = create<SettingsState>()(
  persist(
    (set) => ({
      centerInfo: {
        nameEn: "Sheli's Diagnostic Center",
        nameBn: '',
        bmdcReg: '',
        labAccreditation: '',
        address: '',
        phone: '',
        disclaimerText:
          'This report is confidential and intended solely for the registered patient and their treating physician. Results should be interpreted in clinical context.',
      },
      updateCenterInfo: (info) =>
        set((state) => ({ centerInfo: { ...state.centerInfo, ...info } })),
    }),
    { name: 'dms-settings-storage' },
  ),
);
