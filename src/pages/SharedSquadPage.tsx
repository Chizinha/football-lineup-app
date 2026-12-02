import { useMemo, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { useLiveQuery } from 'dexie-react-hooks';
import { AlertTriangle, CheckCircle2, GitMerge, Users } from 'lucide-react';
import { Button } from '@/components/ui/Button';
import { useToast } from '@/components/ui/Toast';
import { db } from '@/db/database';
import {
  applySquadMerge,
  buildSquadMergePreview,
  type SquadMergeAction,
  type SquadMergeItem,
} from '@/db/squadMerge';
import { cn } from '@/lib/utils';
import { decodeAndValidateSquadShare } from '@/sharing/squadShareLink';
import type { Player } from '@/types';

const STATUS_BADGE: Record<
  SquadMergeItem['status'],
  { label: string; className: string }
> = {
  new: {
    label: 'New player',
    className: 'bg-primary-subtle text-primary',
  },
  update: {
    label: 'Update',
    className: 'bg-warning-subtle text-warning',
  },
  conflict: {
    label: 'Conflict',
    className: 'bg-error-subtle text-error',
  },
  unchanged: {
    label: 'In sync',
    className: 'bg-surface-secondary text-text-secondary',
  },
};

export function SharedSquadPage() {
  const { '*': encodedSegment } = useParams();
  const navigate = useNavigate();
  const { showToast } = useToast();
  const [applying, setApplying] = useState(false);
  const [userChoices, setUserChoices] = useState<Record<string, SquadMergeAction>>({});

  const localPlayers = useLiveQuery(
    () => db.players.orderBy('shirtNumber').toArray(),
    [],
    [] as Player[]
  );

  const decoded = useMemo(() => {
    try {
      const payload = decodeAndValidateSquadShare(encodedSegment ?? '');
      return { payload, error: null as string | null };
    } catch (err) {
      return {
        payload: null,
        error:
          err instanceof Error
            ? err.message
            : 'This shared squad link could not be opened.',
      };
    }
  }, [encodedSegment]);

  const mergeItems = useMemo(() => {
    if (!decoded.payload) return [];
    return buildSquadMergePreview(localPlayers, decoded.payload.players);
  }, [decoded.payload, localPlayers]);

  if (decoded.error || !decoded.payload) {
    return (
      <section className="mx-auto max-w-lg rounded-[10px] border border-border bg-surface p-6 text-center space-y-4">
        <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-full bg-error-subtle text-error">
          <AlertTriangle className="h-6 w-6" aria-hidden="true" />
        </div>
        <h1 className="text-lg font-semibold text-text-primary">
          Unable to open shared squad
        </h1>
        <p className="text-sm text-text-secondary">{decoded.error}</p>
        <div className="pt-2">
          <Link to="/squad">
            <Button variant="primary">Go to My Squad</Button>
          </Link>
        </div>
      </section>
    );
  }

  const getAction = (item: SquadMergeItem): SquadMergeAction =>
    userChoices[item.key] ?? item.defaultAction;

  const newCount = mergeItems.filter((i) => i.status === 'new').length;
  const updateCount = mergeItems.filter((i) => i.status === 'update').length;
  const conflictCount = mergeItems.filter((i) => i.status === 'conflict').length;
  const unchangedCount = mergeItems.filter((i) => i.status === 'unchanged').length;
  const selectedApplyCount = mergeItems.filter((i) => getAction(i) !== 'skip').length;

  const handleSelectAllChanges = () => {
    const next: Record<string, SquadMergeAction> = {};
    for (const item of mergeItems) {
      if (item.status === 'new') next[item.key] = 'add';
      else if (item.status === 'update') next[item.key] = 'update';
      else if (item.status === 'conflict') next[item.key] = getAction(item);
      else next[item.key] = 'skip';
    }
    setUserChoices(next);
  };

  const handleSkipAll = () => {
    const next: Record<string, SquadMergeAction> = {};
    for (const item of mergeItems) {
      next[item.key] = 'skip';
    }
    setUserChoices(next);
  };

  const handleApplyMerge = async () => {
    setApplying(true);
    try {
      const result = await applySquadMerge(mergeItems, userChoices);
      showToast(
        `Merged squad: ${result.added} added, ${result.updated} updated, ${result.skipped} skipped.`,
        'success'
      );
      navigate('/squad');
    } catch {
      showToast('Could not merge squad changes.', 'error');
    } finally {
      setApplying(false);
    }
  };

  return (
    <section aria-labelledby="shared-squad-heading" className="space-y-5">
      <div className="flex flex-col gap-3 rounded-[10px] border border-border bg-surface p-4 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <div className="flex flex-wrap items-center gap-2">
            <span className="rounded-[6px] bg-primary-subtle px-2 py-0.5 text-xs font-medium text-primary">
              Shared squad
            </span>
            <span className="rounded-[6px] bg-surface-secondary px-2 py-0.5 text-xs font-medium text-text-secondary">
              {decoded.payload.players.length}{' '}
              {decoded.payload.players.length === 1 ? 'player' : 'players'}
            </span>
          </div>
          <h1
            id="shared-squad-heading"
            className="mt-1.5 text-xl font-semibold text-text-primary"
          >
            {decoded.payload.squadName || 'Incoming Squad'}
          </h1>
          <p className="mt-0.5 text-xs text-text-secondary">
            Review changes per player below. Players only in your local squad will be kept untouched.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <Button variant="secondary" size="sm" onClick={handleSkipAll}>
            Skip all
          </Button>
          <Button variant="secondary" size="sm" onClick={handleSelectAllChanges}>
            Select all updates
          </Button>
          <Button
            variant="primary"
            size="sm"
            onClick={handleApplyMerge}
            disabled={applying || selectedApplyCount === 0}
          >
            <GitMerge className="h-4 w-4" aria-hidden="true" />
            <span>
              {applying
                ? 'Merging...'
                : `Merge selected (${selectedApplyCount})`}
            </span>
          </Button>
        </div>
      </div>

      {/* Summary Bar */}
      <div className="grid grid-cols-2 gap-2.5 sm:grid-cols-4">
        <div className="rounded-[10px] border border-border bg-surface p-3">
          <p className="text-xs text-text-secondary">New players</p>
          <p className="mt-0.5 text-lg font-semibold text-primary">{newCount}</p>
        </div>
        <div className="rounded-[10px] border border-border bg-surface p-3">
          <p className="text-xs text-text-secondary">Updates</p>
          <p className="mt-0.5 text-lg font-semibold text-warning">{updateCount}</p>
        </div>
        <div className="rounded-[10px] border border-border bg-surface p-3">
          <p className="text-xs text-text-secondary">Conflicts</p>
          <p className="mt-0.5 text-lg font-semibold text-error">{conflictCount}</p>
        </div>
        <div className="rounded-[10px] border border-border bg-surface p-3">
          <p className="text-xs text-text-secondary">Already in sync</p>
          <p className="mt-0.5 text-lg font-semibold text-text-primary">{unchangedCount}</p>
        </div>
      </div>

      {/* Per-Player Merge List */}
      <ul className="divide-y divide-border rounded-[10px] border border-border bg-surface">
        {mergeItems.map((item) => {
          const badge = STATUS_BADGE[item.status];
          const action = getAction(item);

          return (
            <li
              key={item.key}
              className="flex flex-col gap-3 px-4 py-3 sm:flex-row sm:items-center sm:justify-between"
            >
              <div className="flex items-start gap-3 min-w-0">
                <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full border border-border bg-bg text-sm font-bold text-text-primary">
                  {item.incoming.shirtNumber}
                </span>
                <div className="min-w-0">
                  <div className="flex flex-wrap items-center gap-2">
                    <p className="truncate text-sm font-semibold text-text-primary">
                      {item.incoming.name}
                    </p>
                    <span
                      className={cn(
                        'rounded-[4px] px-1.5 py-0.5 text-[11px] font-medium',
                        badge.className
                      )}
                    >
                      {badge.label}
                    </span>
                  </div>
                  <p className="mt-0.5 text-xs text-text-secondary">{item.diffSummary}</p>
                  {item.incoming.preferredPositions.length > 0 && (
                    <div className="mt-1 flex flex-wrap gap-1">
                      {item.incoming.preferredPositions.map((pos, idx) => (
                        <span
                          key={pos}
                          className={cn(
                            'inline-block rounded-[4px] px-1.5 py-0.5 text-[11px] font-medium',
                            idx === 0
                              ? 'bg-primary-subtle text-primary'
                              : 'bg-surface-secondary text-text-secondary'
                          )}
                        >
                          {pos}
                        </span>
                      ))}
                    </div>
                  )}
                </div>
              </div>

              <div className="flex items-center gap-2 shrink-0">
                {item.status === 'unchanged' ? (
                  <span className="inline-flex items-center gap-1 text-xs text-text-secondary">
                    <CheckCircle2 className="h-4 w-4 text-success" aria-hidden="true" />
                    <span>No change</span>
                  </span>
                ) : item.status === 'new' ? (
                  <Button
                    variant={action === 'add' ? 'primary' : 'secondary'}
                    size="sm"
                    onClick={() =>
                      setUserChoices((prev) => ({
                        ...prev,
                        [item.key]: action === 'add' ? 'skip' : 'add',
                      }))
                    }
                  >
                    {action === 'add' ? 'Add player' : 'Skip'}
                  </Button>
                ) : item.status === 'update' ? (
                  <Button
                    variant={action === 'update' ? 'primary' : 'secondary'}
                    size="sm"
                    onClick={() =>
                      setUserChoices((prev) => ({
                        ...prev,
                        [item.key]: action === 'update' ? 'skip' : 'update',
                      }))
                    }
                  >
                    {action === 'update' ? 'Apply update' : 'Keep local'}
                  </Button>
                ) : (
                  <select
                    aria-label={`Merge action for ${item.incoming.name}`}
                    value={action}
                    onChange={(e) =>
                      setUserChoices((prev) => ({
                        ...prev,
                        [item.key]: e.target.value as SquadMergeAction,
                      }))
                    }
                    className="min-h-[44px] rounded-[8px] border border-border bg-surface px-3 text-xs font-medium text-text-primary focus:border-primary"
                  >
                    <option value="skip">Keep local (skip)</option>
                    {item.localMatch && (
                      <option value="update">Overwrite {item.localMatch.name}</option>
                    )}
                    <option value="add-as-new">Add as separate player</option>
                  </select>
                )}
              </div>
            </li>
          );
        })}
      </ul>

      <div className="flex items-center justify-between text-xs text-text-secondary">
        <Link to="/squad" className="inline-flex items-center gap-1.5 hover:text-text-primary">
          <Users className="h-4 w-4" aria-hidden="true" />
          <span>Back to My Squad</span>
        </Link>
      </div>
    </section>
  );
}
