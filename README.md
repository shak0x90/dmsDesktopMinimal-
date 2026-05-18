# Sheli's DMS (Desktop, Offline)

A fully offline diagnostic management system. All data lives in IndexedDB on the
user's machine. No backend, no API, no login.

## Scope

Three workflows + a backup tool:

- **Master Data** — set up departments, designations, sample types, test categories,
  patient types, and lab tests.
- **Patients** — register, search, edit.
- **Result Entry** — pick a patient, pick a test, enter values using a template
  (parameters or sections), apply preset packs and preset findings, save & print.
- **Result Template Builder** — for any test, define sections, fields (text /
  number / textarea / select / multiselect), reference ranges/units, and preset
  packs that fill many fields at once. Replaces the hardcoded CAG form with a
  data-driven one.
- **Backup & Restore** — JSON export/import of everything.
- **Settings** — clinic name, address, BMDC reg, disclaimer (shown on printed
  reports).

The seed creates two example tests:
- **CAG (Coronary Angiogram)** — `layout: sections` with vessel sections and
  two preset packs ("Normal study", "Triple vessel disease").
- **CBC (Complete Blood Count)** — `layout: parameters` with reference ranges.

## Quick start (web preview)

```powershell
cd F:\react-dms\dms-desktop
npm install
npm run dev
```

Open http://localhost:5173.

## Desktop build (.msi installer via Tauri)

Tauri wraps the web app in a tiny Windows shell using WebView2.

### One-time dev machine setup

1. Install Rust: https://rustup.rs/ (run `rustup-init.exe`, accept defaults).
2. Install **Microsoft Visual Studio C++ Build Tools** (the "Desktop development
   with C++" workload). Cargo needs `link.exe`.
3. WebView2 — already preinstalled on Windows 11. On Windows 10 the Tauri
   bundler will install it automatically.

Verify with `cargo --version` and `rustc --version`.

### Build

```powershell
cd F:\react-dms\dms-desktop
npm run tauri:dev      # opens a desktop window with hot-reload
npm run tauri:build    # produces an installer
```

The installer lands in:

```
src-tauri\target\release\bundle\msi\Shelis DMS_0.1.0_x64_en-US.msi
src-tauri\target\release\bundle\nsis\Shelis DMS_0.1.0_x64-setup.exe
```

Distribute either file. The end user does **not** need Rust.

## Where data lives

When run as the desktop app, IndexedDB is stored under:

```
%LOCALAPPDATA%\com.sheli.dms\EBWebView\Default\IndexedDB\
```

Uninstalling the app or clearing site data wipes everything — **export a backup
from the Backup page regularly**.

## Layout

```
src/
├── App.tsx                       # HashRouter, 4 routes
├── main.tsx                      # seeds DB on first run
├── db/                           # IndexedDB layer (idb)
│   ├── schema.ts                 # types + store names
│   ├── client.ts                 # openDB + getMeta/setMeta
│   ├── seed.ts                   # CAG + CBC seed
│   ├── backup.ts                 # export/import JSON
│   ├── masterDataRepo.ts
│   ├── labTestRepo.ts
│   ├── findingsRepo.ts
│   ├── patientRepo.ts
│   └── resultRepo.ts
├── pages/
│   ├── MasterData/
│   │   ├── MasterDataHome.tsx       # tile dashboard
│   │   ├── MasterDataList.tsx       # generic list editor
│   │   ├── LabTestsView.tsx         # tests CRUD + Template button
│   │   └── ResultTemplateBuilder.tsx
│   ├── Patients/
│   │   ├── PatientList.tsx
│   │   └── PatientForm.tsx
│   ├── Results/
│   │   └── ResultEntry.tsx          # template-driven, prints via LabReportPrint
│   ├── Backup/BackupRestore.tsx
│   └── Settings/Settings.tsx
├── components/
│   ├── layout/{AppLayout,Sidebar}.tsx
│   ├── ui/         # buttons, inputs, toast, confirm — from old project
│   └── print/      # LabReportPrint, SampleBarcode — from old project
├── lib/{utils,id}.ts
├── store/settingsStore.ts        # zustand, persisted
└── _reference/                   # read-only refs from old project (excluded from build)
```

## Routes (HashRouter)

```
#/master-data
#/master-data/lab-tests
#/master-data/lab-tests/:test_code/template
#/master-data/:slug                  # departments, designations, etc.
#/patients
#/patients/new
#/patients/:patient_id/edit
#/results?patient_id=P-000123
#/backup
#/settings
```

HashRouter is used so Tauri can load `index.html` without a dev server.

## Notes

- Saved results store a **template snapshot** — changing the template later
  doesn't corrupt past reports.
- Patient IDs come from a `meta.lastPatientNum` counter, not IndexedDB
  auto-increment, so clearing stores cannot collide IDs.
- Print works in WebView2 via `react-to-print` → system print dialog.
- No network calls are made anywhere.
