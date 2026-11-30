import { useRef, useState, type ChangeEvent } from 'react';
import { Download, Upload } from 'lucide-react';
import { Button } from '@/components/ui/Button';
import { Dialog } from '@/components/ui/Dialog';
import { useToast } from '@/components/ui/Toast';
import { exportBackup, parseAndValidateBackup, restoreBackup } from '@/db/backup';
import type { BackupFileV1 } from '@/types';

interface BackupDialogProps {
  open: boolean;
  onClose: () => void;
}

export function BackupDialog({ open, onClose }: BackupDialogProps) {
  const { showToast } = useToast();
  const fileInputRef = useRef<HTMLInputElement>(null);
  const [pendingBackup, setPendingBackup] = useState<BackupFileV1 | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  const handleExport = async () => {
    setBusy(true);
    setError(null);
    try {
      const backup = await exportBackup();
      const json = JSON.stringify(backup, null, 2);
      const blob = new Blob([json], { type: 'application/json' });
      const url = URL.createObjectURL(blob);
      const anchor = document.createElement('a');
      anchor.href = url;
      anchor.download = `lineup-planner-backup-${new Date().toISOString().slice(0, 10)}.json`;
      document.body.appendChild(anchor);
      anchor.click();
      anchor.remove();
      URL.revokeObjectURL(url);
      showToast('Backup exported.', 'success');
    } catch {
      setError('Could not export local data.');
    } finally {
      setBusy(false);
    }
  };

  const handleFileChange = async (e: ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;
    setError(null);

    try {
      const text = await file.text();
      const validated = parseAndValidateBackup(text);
      setPendingBackup(validated);
    } catch (err) {
      setPendingBackup(null);
      setError(err instanceof Error ? err.message : 'Invalid backup file.');
    }
  };

  const handleConfirmRestore = async () => {
    if (!pendingBackup) return;
    setBusy(true);
    setError(null);
    try {
      await restoreBackup(pendingBackup);
      setPendingBackup(null);
      showToast('Backup restored successfully.', 'success');
      onClose();
    } catch {
      setError('Failed to restore backup into local storage.');
    } finally {
      setBusy(false);
    }
  };

  return (
    <Dialog
      open={open}
      onClose={() => {
        setPendingBackup(null);
        setError(null);
        onClose();
      }}
      title="Backup & Restore"
      description="All your squad players and saved lineups are stored locally in this browser. Export a JSON backup to move data between devices."
    >
      <div className="space-y-4">
        <div className="rounded-[10px] border border-border bg-bg p-4 space-y-3">
          <h3 className="text-sm font-semibold text-text-primary">Export local data</h3>
          <p className="text-xs text-text-secondary">
            Download a JSON file containing your entire squad and all saved lineups.
          </p>
          <Button variant="primary" onClick={handleExport} disabled={busy}>
            <Download className="h-4 w-4" aria-hidden="true" />
            <span>Export backup (.json)</span>
          </Button>
        </div>

        <div className="rounded-[10px] border border-border bg-bg p-4 space-y-3">
          <h3 className="text-sm font-semibold text-text-primary">Restore from backup</h3>
          <p className="text-xs text-text-secondary">
            Importing a backup replaces your current local squad and lineups.
          </p>
          <input
            ref={fileInputRef}
            type="file"
            accept="application/json,.json"
            onChange={handleFileChange}
            className="hidden"
          />
          <Button
            variant="secondary"
            onClick={() => fileInputRef.current?.click()}
            disabled={busy}
          >
            <Upload className="h-4 w-4" aria-hidden="true" />
            <span>Choose backup file</span>
          </Button>

          {pendingBackup && (
            <div className="rounded-[8px] border border-warning/40 bg-warning-subtle p-3 space-y-2">
              <p className="text-xs font-medium text-text-primary">
                Ready to restore {pendingBackup.players.length} players and{' '}
                {pendingBackup.lineups.length} lineups. This will overwrite your current local data.
              </p>
              <div className="flex flex-wrap gap-2">
                <Button
                  variant="destructive"
                  size="sm"
                  onClick={handleConfirmRestore}
                  disabled={busy}
                >
                  Overwrite & restore
                </Button>
                <Button
                  variant="ghost"
                  size="sm"
                  onClick={() => setPendingBackup(null)}
                >
                  Cancel
                </Button>
              </div>
            </div>
          )}
        </div>

        {error && (
          <p className="rounded-[8px] border border-error/40 bg-error-subtle px-3 py-2 text-xs text-error" role="alert">
            {error}
          </p>
        )}
      </div>
    </Dialog>
  );
}
