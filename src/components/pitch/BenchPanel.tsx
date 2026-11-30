import { useState, type FormEvent } from 'react';
import { ArrowLeftRight, Trash2, UserPlus } from 'lucide-react';
import { Button } from '@/components/ui/Button';
import type { LineupSubstitute } from '@/types';

interface BenchPanelProps {
  substitutes: LineupSubstitute[];
  selectedPitchSlotId: string | null;
  selectedSlotIsEmpty?: boolean;
  onAddSubstitute?: (name: string, shirtNumber: number) => void;
  onSwapWithSelected?: (subId: string) => void;
  onRemoveSubstitute?: (subId: string) => void;
  readOnly?: boolean;
}

export function BenchPanel({
  substitutes,
  selectedPitchSlotId,
  selectedSlotIsEmpty = false,
  onAddSubstitute,
  onSwapWithSelected,
  onRemoveSubstitute,
  readOnly = false,
}: BenchPanelProps) {
  const [adding, setAdding] = useState(false);
  const [subName, setSubName] = useState('');
  const [subNumber, setSubNumber] = useState('');

  const handleQuickAdd = (e: FormEvent) => {
    e.preventDefault();
    if (!onAddSubstitute) return;
    const trimmed = subName.trim();
    const num = Number.parseInt(subNumber, 10);
    if (!trimmed || Number.isNaN(num) || num < 1 || num > 99) return;
    onAddSubstitute(trimmed, num);
    setSubName('');
    setSubNumber('');
    setAdding(false);
  };

  return (
    <div className="rounded-[10px] border border-border bg-surface p-4">
      <div className="flex items-center justify-between gap-2 mb-3">
        <div>
          <h2 className="text-[15px] font-semibold text-text-primary">
            Substitutes ({substitutes.length})
          </h2>
          <p className="text-xs text-text-secondary">
            {selectedPitchSlotId
              ? selectedSlotIsEmpty
                ? 'Place a substitute into the selected open slot.'
                : 'Select a substitute to swap with the selected starter.'
              : 'Unlimited bench players.'}
          </p>
        </div>
        {!readOnly && onAddSubstitute && (
          <Button
            variant="secondary"
            size="sm"
            onClick={() => setAdding((v) => !v)}
            aria-expanded={adding}
          >
            <UserPlus className="h-4 w-4" aria-hidden="true" />
            <span>{adding ? 'Cancel' : 'Add sub'}</span>
          </Button>
        )}
      </div>

      {!readOnly && adding && onAddSubstitute && (
        <form
          onSubmit={handleQuickAdd}
          className="mb-3 grid grid-cols-[72px_1fr_auto] items-center gap-2 rounded-[8px] border border-border bg-bg p-2"
        >
          <input
            type="number"
            min={1}
            max={99}
            required
            value={subNumber}
            onChange={(e) => setSubNumber(e.target.value)}
            placeholder="#"
            aria-label="Substitute shirt number"
            className="min-h-[40px] w-full rounded-[6px] border border-border bg-surface px-2 text-sm text-text-primary focus:border-primary"
          />
          <input
            type="text"
            required
            maxLength={32}
            value={subName}
            onChange={(e) => setSubName(e.target.value)}
            placeholder="Player name"
            aria-label="Substitute player name"
            className="min-h-[40px] w-full rounded-[6px] border border-border bg-surface px-2.5 text-sm text-text-primary focus:border-primary"
          />
          <Button type="submit" variant="primary" size="sm">
            Add
          </Button>
        </form>
      )}

      {substitutes.length === 0 ? (
        <p className="rounded-[8px] border border-dashed border-border bg-bg px-3 py-4 text-center text-xs text-text-muted">
          No substitutes added yet.
        </p>
      ) : (
        <ul className="space-y-1.5">
          {substitutes.map((sub) => (
            <li
              key={sub.id}
              className="flex min-h-[44px] items-center justify-between gap-2 rounded-[8px] border border-border bg-bg px-3 py-1.5"
            >
              <div className="flex items-center gap-2.5 min-w-0">
                <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full border border-border bg-surface text-xs font-bold text-text-primary">
                  {sub.shirtNumber}
                </span>
                <div className="min-w-0">
                  <span className="block truncate text-sm font-medium text-text-primary">
                    {sub.name}
                  </span>
                  {sub.preferredPositions && sub.preferredPositions.length > 0 && (
                    <span className="text-[11px] text-text-secondary">
                      {sub.preferredPositions.join(' · ')}
                    </span>
                  )}
                </div>
              </div>

              {!readOnly && (
                <div className="flex items-center gap-1 shrink-0">
                  {selectedPitchSlotId && onSwapWithSelected && (
                    <Button
                      variant="ghost"
                      size="sm"
                      onClick={() => onSwapWithSelected(sub.id)}
                      aria-label={
                        selectedSlotIsEmpty
                          ? `Move ${sub.name} into open starting slot`
                          : `Swap ${sub.name} into starting lineup`
                      }
                    >
                      <ArrowLeftRight className="h-4 w-4" aria-hidden="true" />
                      <span>{selectedSlotIsEmpty ? 'Start' : 'Swap'}</span>
                    </Button>
                  )}
                  {onRemoveSubstitute && (
                    <Button
                      variant="ghost"
                      size="icon"
                      onClick={() => onRemoveSubstitute(sub.id)}
                      aria-label={`Remove ${sub.name} from bench`}
                      className="text-text-secondary hover:text-error"
                    >
                      <Trash2 className="h-4 w-4" aria-hidden="true" />
                    </Button>
                  )}
                </div>
              )}
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
