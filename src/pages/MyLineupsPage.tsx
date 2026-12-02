import { useState, type FormEvent } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useLiveQuery } from 'dexie-react-hooks';
import {
  ClipboardList,
  Copy,
  Pencil,
  Plus,
  Share2,
  Trash2,
} from 'lucide-react';
import { Button } from '@/components/ui/Button';
import { ConfirmDialog } from '@/components/ui/ConfirmDialog';
import { Dialog } from '@/components/ui/Dialog';
import { Input } from '@/components/ui/Input';
import { useToast } from '@/components/ui/Toast';
import {
  db,
  deleteLineup,
  duplicateLineup,
  isIndexedDBSupported,
  renameLineup,
} from '@/db/database';
import { getFormationDefinition } from '@/formations/presets';
import type { CustomFormation, Lineup } from '@/types';

function formatDate(iso: string): string {
  try {
    return new Intl.DateTimeFormat(undefined, {
      dateStyle: 'medium',
    }).format(new Date(iso));
  } catch {
    return iso.slice(0, 10);
  }
}

export function MyLineupsPage() {
  const navigate = useNavigate();
  const { showToast } = useToast();
  const [deletingLineup, setDeletingLineup] = useState<Lineup | null>(null);
  const [renamingLineup, setRenamingLineup] = useState<Lineup | null>(null);
  const [renameValue, setRenameValue] = useState('');

  const lineups = useLiveQuery(
    () => db.lineups.orderBy('updatedAt').reverse().toArray(),
    [],
    [] as Lineup[]
  );

  const customFormations = useLiveQuery(
    () => db.customFormations.toArray(),
    [],
    [] as CustomFormation[]
  );

  const handleDuplicate = async (id: string) => {
    try {
      await duplicateLineup(id);
      showToast('Lineup duplicated.', 'success');
    } catch {
      showToast('Could not duplicate lineup.', 'error');
    }
  };

  const handleConfirmDelete = async () => {
    if (!deletingLineup) return;
    try {
      await deleteLineup(deletingLineup.id);
      showToast('Lineup deleted.', 'success');
    } catch {
      showToast('Could not delete lineup.', 'error');
    }
  };

  const handleConfirmRename = async (e: FormEvent) => {
    e.preventDefault();
    if (!renamingLineup || !renameValue.trim()) return;
    try {
      await renameLineup(renamingLineup.id, renameValue);
      setRenamingLineup(null);
      showToast('Lineup renamed.', 'success');
    } catch {
      showToast('Could not rename lineup.', 'error');
    }
  };

  if (!isIndexedDBSupported()) {
    return (
      <div className="rounded-[10px] border border-error/40 bg-error-subtle p-6 text-sm text-error">
        Local storage (IndexedDB) is unavailable in this browser. Saved lineups cannot be loaded.
      </div>
    );
  }

  return (
    <section aria-labelledby="lineups-heading" className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 id="lineups-heading" className="text-2xl font-semibold tracking-tight text-text-primary">
            My Lineups
          </h1>
          <p className="mt-1 text-sm text-text-secondary">
            Create, organize, and share 11-a-side tactical setups.
          </p>
        </div>
        <Link to="/lineup/new">
          <Button variant="primary">
            <Plus className="h-4 w-4" aria-hidden="true" />
            <span>Create lineup</span>
          </Button>
        </Link>
      </div>

      {lineups.length === 0 ? (
        <div className="rounded-[10px] border border-border bg-surface p-8 text-center">
          <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-full bg-primary-subtle text-primary">
            <ClipboardList className="h-6 w-6" aria-hidden="true" />
          </div>
          <h2 className="mt-4 text-base font-semibold text-text-primary">
            No saved lineups yet
          </h2>
          <p className="mx-auto mt-1 max-w-sm text-sm text-text-secondary">
            Start with a formation preset, position your starting eleven on the pitch, and save it locally on this device.
          </p>
          <div className="mt-5">
            <Link to="/lineup/new">
              <Button variant="primary">
                <Plus className="h-4 w-4" aria-hidden="true" />
                <span>Create your first lineup</span>
              </Button>
            </Link>
          </div>
        </div>
      ) : (
        <ul className="space-y-2.5">
          {lineups.map((lineup) => {
            const formationLabel = getFormationDefinition(
              lineup.formation,
              customFormations
            ).label;
            return (
              <li
                key={lineup.id}
                className="flex flex-col gap-3 rounded-[10px] border border-border bg-surface p-4 sm:flex-row sm:items-center sm:justify-between"
              >
                <Link
                  to={`/lineup/${lineup.id}`}
                  className="min-w-0 flex-1 group"
                >
                  <div className="flex flex-wrap items-center gap-2">
                    <h2 className="truncate text-base font-semibold text-text-primary group-hover:text-primary">
                      {lineup.name}
                    </h2>
                    <span className="rounded-[6px] bg-primary-subtle px-2 py-0.5 text-xs font-medium text-primary">
                      {formationLabel}
                    </span>
                  </div>
                  <div className="mt-1 flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-text-secondary">
                    {lineup.opponent && <span>vs {lineup.opponent}</span>}
                    {lineup.matchDate && <span>Match: {lineup.matchDate}</span>}
                    <span>Updated {formatDate(lineup.updatedAt)}</span>
                  </div>
                </Link>

                <div className="flex flex-wrap items-center gap-1 shrink-0">
                  <Button
                    variant="secondary"
                    size="sm"
                    onClick={() => navigate(`/lineup/${lineup.id}`)}
                  >
                    Open
                  </Button>
                  <Button
                    variant="ghost"
                    size="icon"
                    onClick={() => navigate(`/lineup/${lineup.id}?share=1`)}
                    aria-label={`Share ${lineup.name}`}
                  >
                    <Share2 className="h-4 w-4" aria-hidden="true" />
                  </Button>
                  <Button
                    variant="ghost"
                    size="icon"
                    onClick={() => handleDuplicate(lineup.id)}
                    aria-label={`Duplicate ${lineup.name}`}
                  >
                    <Copy className="h-4 w-4" aria-hidden="true" />
                  </Button>
                  <Button
                    variant="ghost"
                    size="icon"
                    onClick={() => {
                      setRenamingLineup(lineup);
                      setRenameValue(lineup.name);
                    }}
                    aria-label={`Rename ${lineup.name}`}
                  >
                    <Pencil className="h-4 w-4" aria-hidden="true" />
                  </Button>
                  <Button
                    variant="ghost"
                    size="icon"
                    onClick={() => setDeletingLineup(lineup)}
                    aria-label={`Delete ${lineup.name}`}
                    className="text-text-secondary hover:text-error"
                  >
                    <Trash2 className="h-4 w-4" aria-hidden="true" />
                  </Button>
                </div>
              </li>
            );
          })}
        </ul>
      )}

      <ConfirmDialog
        open={Boolean(deletingLineup)}
        onClose={() => setDeletingLineup(null)}
        onConfirm={handleConfirmDelete}
        title="Delete lineup"
        description={
          deletingLineup
            ? `Permanently delete "${deletingLineup.name}" from this device?`
            : ''
        }
        confirmLabel="Delete lineup"
        destructive
      />

      <Dialog
        open={Boolean(renamingLineup)}
        onClose={() => setRenamingLineup(null)}
        title="Rename lineup"
      >
        <form onSubmit={handleConfirmRename} className="space-y-4">
          <Input
            id="rename-lineup-input"
            label="Lineup name"
            value={renameValue}
            onChange={(e) => setRenameValue(e.target.value)}
            required
            autoFocus
          />
          <div className="flex flex-col-reverse gap-2 sm:flex-row sm:justify-end">
            <Button variant="ghost" onClick={() => setRenamingLineup(null)}>
              Cancel
            </Button>
            <Button type="submit" variant="primary">
              Save name
            </Button>
          </div>
        </form>
      </Dialog>
    </section>
  );
}
