import { useState, type FormEvent } from 'react';
import { Star, X } from 'lucide-react';
import { Button } from '@/components/ui/Button';
import { Dialog } from '@/components/ui/Dialog';
import { Input } from '@/components/ui/Input';
import { POSITION_METADATA } from '@/formations/roles';
import { cn } from '@/lib/utils';
import type { Player, PositionCode } from '@/types';

interface PlayerFormDialogProps {
  open: boolean;
  onClose: () => void;
  onSubmit: (values: {
    name: string;
    shirtNumber: number;
    preferredPositions: PositionCode[];
  }) => Promise<void> | void;
  initialPlayer?: Player | null;
  existingPlayers: Player[];
}

function PlayerFormBody({
  onClose,
  onSubmit,
  initialPlayer,
  existingPlayers,
}: Omit<PlayerFormDialogProps, 'open'>) {
  const [name, setName] = useState(initialPlayer?.name ?? '');
  const [shirtNumber, setShirtNumber] = useState(
    initialPlayer ? String(initialPlayer.shirtNumber) : ''
  );
  const [preferredPositions, setPreferredPositions] = useState<PositionCode[]>(
    initialPlayer?.preferredPositions ?? []
  );
  const [error, setError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

  const parsedNumber = Number.parseInt(shirtNumber, 10);
  const duplicateWarning = existingPlayers.find((p) => {
    if (initialPlayer && p.id === initialPlayer.id) return false;
    const sameNumber = !Number.isNaN(parsedNumber) && p.shirtNumber === parsedNumber;
    const sameName = name.trim().length > 0 && p.name.toLowerCase() === name.trim().toLowerCase();
    return sameNumber || sameName;
  });

  const togglePosition = (code: PositionCode) => {
    setPreferredPositions((prev) =>
      prev.includes(code) ? prev.filter((c) => c !== code) : [...prev, code]
    );
  };

  const makePrimary = (code: PositionCode) => {
    setPreferredPositions((prev) => [code, ...prev.filter((c) => c !== code)]);
  };

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    const trimmedName = name.trim();
    if (!trimmedName) {
      setError('Please enter a player name.');
      return;
    }
    if (Number.isNaN(parsedNumber) || parsedNumber < 1 || parsedNumber > 99) {
      setError('Shirt number must be between 1 and 99.');
      return;
    }

    setSubmitting(true);
    setError(null);
    try {
      await onSubmit({
        name: trimmedName,
        shirtNumber: parsedNumber,
        preferredPositions,
      });
      onClose();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to save player.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <form onSubmit={handleSubmit} className="space-y-4">
      <Input
        id="player-name"
        label="Name"
        value={name}
        onChange={(e) => setName(e.target.value)}
        placeholder="e.g. Maya"
        maxLength={40}
        required
        autoFocus
      />

      <Input
        id="player-shirt-number"
        label="Shirt number"
        type="number"
        min={1}
        max={99}
        value={shirtNumber}
        onChange={(e) => setShirtNumber(e.target.value)}
        placeholder="1–99"
        required
      />

      <div className="space-y-2">
        <div className="flex items-center justify-between">
          <span className="text-[13px] font-medium text-text-primary">
            Preferred positions (select one or more)
          </span>
          {preferredPositions.length > 0 && (
            <button
              type="button"
              onClick={() => setPreferredPositions([])}
              className="text-xs text-text-secondary hover:text-text-primary cursor-pointer"
            >
              Clear
            </button>
          )}
        </div>

        <div
          role="group"
          aria-label="Preferred positions"
          className="grid grid-cols-5 gap-1.5 sm:grid-cols-7"
        >
          {POSITION_METADATA.map((pos) => {
            const index = preferredPositions.indexOf(pos.code);
            const isSelected = index !== -1;
            const isPrimary = index === 0;
            return (
              <button
                key={pos.code}
                type="button"
                onClick={() => togglePosition(pos.code)}
                aria-pressed={isSelected}
                title={pos.label}
                className={cn(
                  'min-h-[40px] rounded-[6px] border px-1.5 py-1 text-xs font-semibold transition-colors cursor-pointer',
                  isPrimary
                    ? 'border-primary bg-primary text-white'
                    : isSelected
                      ? 'border-primary/50 bg-primary-subtle text-primary'
                      : 'border-border bg-bg text-text-primary hover:bg-surface-secondary'
                )}
              >
                {pos.code}
              </button>
            );
          })}
        </div>

        {preferredPositions.length > 0 ? (
          <div className="space-y-1">
            <p className="text-[11px] text-text-secondary">
              Priority order (first is most preferred; tap a secondary chip to make it primary):
            </p>
            <div className="flex flex-wrap gap-1.5">
              {preferredPositions.map((code, idx) => (
                <span
                  key={code}
                  className={cn(
                    'inline-flex items-center gap-1 rounded-[6px] border px-2 py-0.5 text-xs font-medium',
                    idx === 0
                      ? 'border-primary bg-primary-subtle text-primary'
                      : 'border-border bg-surface text-text-secondary'
                  )}
                >
                  {idx === 0 ? (
                    <Star className="h-3 w-3 fill-current" aria-hidden="true" />
                  ) : (
                    <button
                      type="button"
                      onClick={() => makePrimary(code)}
                      title={`Make ${code} primary position`}
                      className="hover:text-primary cursor-pointer"
                    >
                      #{idx + 1}
                    </button>
                  )}
                  <button
                    type="button"
                    onClick={() => makePrimary(code)}
                    className="cursor-pointer"
                    title={idx === 0 ? 'Primary position' : `Make ${code} primary`}
                  >
                    {code}
                  </button>
                  <button
                    type="button"
                    onClick={() => togglePosition(code)}
                    aria-label={`Remove ${code}`}
                    className="ml-0.5 rounded hover:text-error cursor-pointer"
                  >
                    <X className="h-3 w-3" aria-hidden="true" />
                  </button>
                </span>
              ))}
            </div>
          </div>
        ) : (
          <p className="text-[11px] text-text-muted">
            Optional: select positions like RW, CM, or CB in order of preference.
          </p>
        )}
      </div>

      {duplicateWarning && (
        <p className="rounded-[8px] border border-warning/40 bg-warning-subtle px-3 py-2 text-xs text-warning">
          Heads up: #{duplicateWarning.shirtNumber} {duplicateWarning.name} is already in your squad.
        </p>
      )}

      {error && (
        <p className="text-xs text-error" role="alert">
          {error}
        </p>
      )}

      <div className="flex flex-col-reverse gap-2 pt-2 sm:flex-row sm:justify-end">
        <Button variant="ghost" onClick={onClose}>
          Cancel
        </Button>
        <Button type="submit" variant="primary" disabled={submitting}>
          {initialPlayer ? 'Save changes' : 'Add player'}
        </Button>
      </div>
    </form>
  );
}

export function PlayerFormDialog({
  open,
  onClose,
  onSubmit,
  initialPlayer,
  existingPlayers,
}: PlayerFormDialogProps) {
  return (
    <Dialog
      open={open}
      onClose={onClose}
      title={initialPlayer ? 'Edit player' : 'Add player'}
      description="Players are saved locally on this device."
    >
      <PlayerFormBody
        key={`${open}-${initialPlayer?.id ?? 'new'}`}
        onClose={onClose}
        onSubmit={onSubmit}
        initialPlayer={initialPlayer}
        existingPlayers={existingPlayers}
      />
    </Dialog>
  );
}
