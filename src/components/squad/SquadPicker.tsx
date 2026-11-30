import { useMemo, useState } from 'react';
import { Check, Plus, Search, UserPlus } from 'lucide-react';
import { Button } from '@/components/ui/Button';
import { cn } from '@/lib/utils';
import type { LineupPlayer, LineupSubstitute, Player } from '@/types';

interface SquadPickerProps {
  squad: Player[];
  startingPlayers: LineupPlayer[];
  substitutes: LineupSubstitute[];
  selectedPitchSlotId: string | null;
  hasEmptyPitchSlot: boolean;
  onAssignToPitchSlot: (player: Player) => void;
  onAutoAssignToPitch: (player: Player) => void;
  onAddToBench: (player: Player) => void;
  onQuickAddSquadPlayer?: () => void;
}

export function SquadPicker({
  squad,
  startingPlayers,
  substitutes,
  selectedPitchSlotId,
  hasEmptyPitchSlot,
  onAssignToPitchSlot,
  onAutoAssignToPitch,
  onAddToBench,
  onQuickAddSquadPlayer,
}: SquadPickerProps) {
  const [query, setQuery] = useState('');

  const starterIds = useMemo(
    () =>
      new Set(
        startingPlayers
          .filter((p) => !p.isEmpty && p.playerId)
          .map((p) => p.playerId!)
      ),
    [startingPlayers]
  );
  const subIds = useMemo(
    () => new Set(substitutes.map((s) => s.playerId).filter(Boolean)),
    [substitutes]
  );

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return squad;
    return squad.filter(
      (p) =>
        p.name.toLowerCase().includes(q) ||
        String(p.shirtNumber).includes(q) ||
        (p.preferredPositions ?? []).some((pos) =>
          pos.toLowerCase().includes(q)
        )
    );
  }, [squad, query]);

  return (
    <div className="rounded-[10px] border border-border bg-surface p-4 space-y-3">
      <div className="flex items-center justify-between gap-2">
        <div>
          <h2 className="text-[15px] font-semibold text-text-primary">
            Squad ({squad.length})
          </h2>
          <p className="text-xs text-text-secondary">
            {selectedPitchSlotId
              ? 'Tap Start to place a player in the highlighted slot.'
              : hasEmptyPitchSlot
                ? 'Tap Start to auto-place in their best free position.'
                : 'Starting XI is full. Add players to the bench or select a slot to replace.'}
          </p>
        </div>
        {onQuickAddSquadPlayer && (
          <Button variant="ghost" size="sm" onClick={onQuickAddSquadPlayer}>
            <UserPlus className="h-4 w-4" aria-hidden="true" />
            <span>New</span>
          </Button>
        )}
      </div>

      {squad.length > 0 && (
        <div className="relative">
          <Search
            className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-text-muted"
            aria-hidden="true"
          />
          <input
            type="search"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Search name, #, or position..."
            aria-label="Search squad"
            className="min-h-[40px] w-full rounded-[8px] border border-border bg-bg pl-9 pr-3 text-sm text-text-primary placeholder:text-text-muted focus:border-primary focus:bg-surface"
          />
        </div>
      )}

      {squad.length === 0 ? (
        <div className="rounded-[8px] border border-dashed border-border bg-bg p-4 text-center space-y-2">
          <p className="text-xs text-text-muted">
            No squad players saved yet. Add players to your squad for fast lineup building.
          </p>
          {onQuickAddSquadPlayer && (
            <Button variant="secondary" size="sm" onClick={onQuickAddSquadPlayer}>
              <UserPlus className="h-4 w-4" aria-hidden="true" />
              <span>Add squad player</span>
            </Button>
          )}
        </div>
      ) : filtered.length === 0 ? (
        <p className="py-4 text-center text-xs text-text-muted">
          No players match "{query}".
        </p>
      ) : (
        <ul className="max-h-72 space-y-1.5 overflow-y-auto pr-0.5">
          {filtered.map((player) => {
            const isStarter = starterIds.has(player.id);
            const isSub = subIds.has(player.id);
            const isAssigned = isStarter || isSub;
            const positions = player.preferredPositions ?? [];

            return (
              <li
                key={player.id}
                className={cn(
                  'flex min-h-[44px] items-center justify-between gap-2 rounded-[8px] border px-2.5 py-1.5',
                  isAssigned
                    ? 'border-border/70 bg-surface-secondary/60'
                    : 'border-border bg-bg'
                )}
              >
                <div className="flex items-center gap-2 min-w-0">
                  <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full border border-border bg-surface text-xs font-bold text-text-primary">
                    {player.shirtNumber}
                  </span>
                  <div className="min-w-0">
                    <p className="truncate text-sm font-medium text-text-primary">
                      {player.name}
                    </p>
                    <div className="flex flex-wrap items-center gap-1 text-[11px] text-text-secondary">
                      {positions.length > 0 ? (
                        positions.map((pos, idx) => (
                          <span
                            key={pos}
                            className={cn(
                              'rounded-[4px] px-1 py-0.2 font-medium',
                              idx === 0
                                ? 'bg-primary-subtle text-primary'
                                : 'bg-surface-secondary text-text-secondary'
                            )}
                          >
                            {pos}
                          </span>
                        ))
                      ) : (
                        <span>Any position</span>
                      )}
                      {isStarter && <span>· XI</span>}
                      {isSub && <span>· Bench</span>}
                    </div>
                  </div>
                </div>

                {isAssigned ? (
                  <span className="inline-flex items-center gap-1 rounded-[6px] bg-primary-subtle px-2 py-1 text-[11px] font-medium text-primary shrink-0">
                    <Check className="h-3 w-3" aria-hidden="true" />
                    <span>{isStarter ? 'XI' : 'Sub'}</span>
                  </span>
                ) : (
                  <div className="flex items-center gap-1 shrink-0">
                    {selectedPitchSlotId ? (
                      <Button
                        variant="primary"
                        size="sm"
                        onClick={() => onAssignToPitchSlot(player)}
                      >
                        Start
                      </Button>
                    ) : (
                      hasEmptyPitchSlot && (
                        <Button
                          variant="primary"
                          size="sm"
                          onClick={() => onAutoAssignToPitch(player)}
                        >
                          Start
                        </Button>
                      )
                    )}
                    <Button
                      variant="secondary"
                      size="sm"
                      onClick={() => onAddToBench(player)}
                      aria-label={`Add ${player.name} to bench`}
                    >
                      <Plus className="h-3.5 w-3.5" aria-hidden="true" />
                      <span>Sub</span>
                    </Button>
                  </div>
                )}
              </li>
            );
          })}
        </ul>
      )}
    </div>
  );
}
