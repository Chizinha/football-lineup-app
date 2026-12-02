import { useState } from 'react';
import { HashRouter, Navigate, Route, Routes } from 'react-router-dom';
import { AppShell } from '@/components/layout/AppShell';
import { BackupDialog } from '@/components/squad/BackupDialog';
import { ToastProvider } from '@/components/ui/Toast';
import { LineupEditorPage } from '@/pages/LineupEditorPage';
import { MyLineupsPage } from '@/pages/MyLineupsPage';
import { MySquadPage } from '@/pages/MySquadPage';
import { SharedLineupPage } from '@/pages/SharedLineupPage';
import { SharedSquadPage } from '@/pages/SharedSquadPage';

export function App() {
  const [backupOpen, setBackupOpen] = useState(false);

  return (
    <ToastProvider>
      <HashRouter>
        <Routes>
          <Route
            path="/"
            element={
              <AppShell onOpenBackup={() => setBackupOpen(true)}>
                <MyLineupsPage />
              </AppShell>
            }
          />
          <Route
            path="/squad"
            element={
              <AppShell onOpenBackup={() => setBackupOpen(true)}>
                <MySquadPage />
              </AppShell>
            }
          />
          <Route
            path="/lineup/new"
            element={
              <AppShell fullWidth onOpenBackup={() => setBackupOpen(true)}>
                <LineupEditorPage />
              </AppShell>
            }
          />
          <Route
            path="/lineup/:id"
            element={
              <AppShell fullWidth onOpenBackup={() => setBackupOpen(true)}>
                <LineupEditorPage />
              </AppShell>
            }
          />
          <Route
            path="/shared/*"
            element={
              <AppShell fullWidth onOpenBackup={() => setBackupOpen(true)}>
                <SharedLineupPage />
              </AppShell>
            }
          />
          <Route
            path="/shared-squad/*"
            element={
              <AppShell onOpenBackup={() => setBackupOpen(true)}>
                <SharedSquadPage />
              </AppShell>
            }
          />
          <Route path="*" element={<Navigate to="/" replace />} />
        </Routes>
        <BackupDialog open={backupOpen} onClose={() => setBackupOpen(false)} />
      </HashRouter>
    </ToastProvider>
  );
}

export default App;
