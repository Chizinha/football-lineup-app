import { useMemo, useState } from 'react';
import { useLiveQuery } from 'dexie-react-hooks';
import { Pencil, Plus, Search, Trash2, Users } from 'lucide-react';
import { PlayerFormDialog } from '@/components/squad/PlayerFormDialog';
import { Button } from '@/components/ui/Button';
import { ConfirmDialog } from '@/components/ui/ConfirmDialog';
import { useToast } from '@/components/ui/Toast';
import {
  addPlayer,
  db,
  deletePlayer,
  isIndexedDBSupported,
  updatePlayer,
} from '@/db/database';
import type { Player, PreferredPosition } from '@/types';

type SortKey = 'number' | 'name' | 'position';

export function MySquadPage() {
  const { showToast } = useToast();
  const [search, setSearch] = useState('');
  const [sortBy, setSortBy] = useState<SortKey>('number');
  const [formOpen, setFormOpen] = useState(false);
  const [editingPlayer, setEditingPlayer] = useState<Player | null>(null);
  const [deletingPlayer, setDeletingPlayer] = useState<Player | null>(null);

  const players = useLiveQuery(
    () => db.players.toArray(),
    [],
    [] as Player[]
  );

  const filteredAndSorted = useMemo(() => {
    const q = search.trim().toLowerCase();
    const filtered = q
      ? players.filter(
          (p) =>
            p.name.toLowerCase().includes(q) ||
            String(p.shirtNumber).includes(q) ||
            (p.preferredPosition?.toLowerCase().includes(q) ?? false)
        )
      : players;

    return [...filtered].sort((a, b) => {
      if (sortBy === 'name') return a.name.localeCompare(b.name);
      if (sortBy === 'position') {
        const posOrder: Record<string, number> = { GK: 1, DEF: 2, MID: 3, FWD: 4 };
        const diff =
          (posOrder[a.preferredPosition ?? ''] ?? 99) -
          (posOrder[b.preferredPosition ?? ''] ?? 99);
        return diff !== 0 ? diff : a.shirtNumber - b.shirtNumber;
      }
      return a.shirtNumber - b.shirtNumber;
    });
  }, [players, search, sortBy]);

  const handleSavePlayer = async (values: {
    name: string;
    shirtNumber: number;
    preferredPosition?: PreferredPosition;
  }) => {
    if (editingPlayer) {
      await updatePlayer(editingPlayer.id, values);
      showToast('Player updated.', 'success');
    } else {
      await addPlayer(values);
      showToast('Player added to squad.', 'success');
    }
  };

  const handleConfirmDelete = async () => {
    if (!deletingPlayer) return;
    try {
      await deletePlayer(deletingPlayer.id);
      showToast('Player removed from squad.', 'success');
    } catch {
      showToast('Could not delete player.', 'error');
    }
  };

  if (!isIndexedDBSupported()) {
    return (
      <div className="rounded-[10px] border border-error/40 bg-error-subtle p-6 text-sm text-error">
        Local storage (IndexedDB) is unavailable in this browser. Squad data cannot be saved.
      </div>
    );
  }

  return (
    <section aria-labelledby="squad-heading" className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 id="squad-heading" className="text-2xl font-semibold tracking-tight text-text-primary">
            My Squad
          </h1>
          <p className="mt-1 text-sm text-text-secondary">
            {players.length} {players.length === 1 ? 'player' : 'players'} saved locally on this device.
          </p>
        </div>
        <Button
          variant="primary"
          onClick={() => {
            setEditingPlayer(null);
            setFormOpen(true);
          }}
        >
          <Plus className="h-4 w-4" aria-hidden="true" />
          <span>Add player</span>
        </Button>
      </div>

      {players.length > 0 && (
        <div className="flex flex-col gap-2.5 sm:flex-row sm:items-center sm:justify-between">
          <div className="relative flex-1 sm:max-w-xs">
            <Search
              className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-text-muted"
              aria-hidden="true"
            />
            <input
              type="search"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search by name, number, position..."
              aria-label="Search squad players"
              className="min-h-[44px] w-full rounded-[8px] border border-border bg-surface pl-9 pr-3 text-sm text-text-primary placeholder:text-text-muted focus:border-primary"
            />
          </div>

          <div className="flex items-center gap-2">
            <label htmlFor="squad-sort" className="text-xs font-medium text-text-secondary">
              Sort by
            </label>
            <select
              id="squad-sort"
              value={sortBy}
              onChange={(e) => setSortBy(e.target.value as SortKey)}
              className="min-h-[44px] rounded-[8px] border border-border bg-surface px-3 text-sm text-text-primary focus:border-primary"
            >
              <option value="number">Shirt number</option>
              <option value="name">Name</option>
              <option value="position">Position</option>
            </select>
          </div>
        </div>
      )}

      {players.length === 0 ? (
        <div className="rounded-[10px] border border-border bg-surface p-8 text-center">
          <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-full bg-primary-subtle text-primary">
            <Users className="h-6 w-6" aria-hidden="true" />
          </div>
          <h2 className="mt-4 text-base font-semibold text-text-primary">
            Your squad is empty
          </h2>
          <p className="mx-auto mt-1 max-w-sm text-sm text-text-secondary">
            Add your players once so you can quickly place them into any 11-a-side lineup.
          </p>
          <div className="mt-5">
            <Button
              variant="primary"
              onClick={() => {
                setEditingPlayer(null);
                setFormOpen(true);
              }}
            >
              <Plus className="h-4 w-4" aria-hidden="true" />
              <span>Add first player</span>
            </Button>
          </div>
        </div>
      ) : filteredAndSorted.length === 0 ? (
        <div className="rounded-[10px] border border-border bg-surface p-6 text-center text-sm text-text-secondary">
          No players match "{search}".
        </div>
      ) : (
        <ul className="divide-y divide-border rounded-[10px] border border-border bg-surface">
          {filteredAndSorted.map((player) => (
            <li
              key={player.id}
              className="flex min-h-[60px] items-center justify-between gap-3 px-4 py-2.5"
            >
              <div className="flex items-center gap-3 min-w-0">
                <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full border border-border bg-bg text-sm font-bold text-text-primary">
                  {player.shirtNumber}
                </span>
                <div className="min-w-0">
                  <p className="truncate text-sm font-semibold text-text-primary">
                    {player.name}
                  </p>
                  {player.preferredPosition && (
                    <span className="inline-block rounded-[4px] bg-surface-secondary px-1.5 py-0.5 text-[11px] font-medium text-text-secondary">
                      {player.preferredPosition}
                    </span>
                  )}
                </div>
              </div>

              <div className="flex items-center gap-1 shrink-0">
                <Button
                  variant="ghost"
                  size="icon"
                  onClick={() => {
                    setEditingPlayer(player);
                    setFormOpen(true);
                  }}
                  aria-label={`Edit ${player.name}`}
                >
                  <Pencil className="h-4 w-4" aria-hidden="true" />
                </Button>
                <Button
                  variant="ghost"
                  size="icon"
                  onClick={() => setDeletingPlayer(player)}
                  aria-label={`Delete ${player.name}`}
                  className="text-text-secondary hover:text-error"
                >
                  <Trash2 className="h-4 w-4" aria-hidden="true" />
                </Button>
              </div>
            </li>
          ))}
        </ul>
      )}

      <PlayerFormDialog
        open={formOpen}
        onClose={() => setFormOpen(false)}
        onSubmit={handleSavePlayer}
        initialPlayer={editingPlayer}
        existingPlayers={players}
      />

      <ConfirmDialog
        open={Boolean(deletingPlayer)}
        onClose={() => setDeletingPlayer(null)}
        onConfirm={handleConfirmDelete}
        title="Delete player"
        description={
          deletingPlayer
            ? `Remove #${deletingPlayer.shirtNumber} ${deletingPlayer.name} from your squad? Existing saved lineups will keep their own snapshot.`
            : ''
        }
        confirmLabel="Delete player"
        destructive
      />
    </section>
  );
}
