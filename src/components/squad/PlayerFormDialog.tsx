import { useState, type FormEvent } from 'react';
import { Button } from '@/components/ui/Button';
import { Dialog } from '@/components/ui/Dialog';
import { Input } from '@/components/ui/Input';
import type { Player, PreferredPosition } from '@/types';

interface PlayerFormDialogProps {
  open: boolean;
  onClose: () => void;
  onSubmit: (values: {
    name: string;
    shirtNumber: number;
    preferredPosition?: PreferredPosition;
  }) => Promise<void> | void;
  initialPlayer?: Player | null;
  existingPlayers: Player[];
}

const POSITIONS: Array<{ value: PreferredPosition | ''; label: string }> = [
  { value: '', label: 'Any / No preference' },
  { value: 'GK', label: 'Goalkeeper (GK)' },
  { value: 'DEF', label: 'Defender (DEF)' },
  { value: 'MID', label: 'Midfielder (MID)' },
  { value: 'FWD', label: 'Forward (FWD)' },
];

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
  const [preferredPosition, setPreferredPosition] = useState<PreferredPosition | ''>(
    initialPlayer?.preferredPosition ?? ''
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
        preferredPosition: preferredPosition || undefined,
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

        <div className="flex flex-col gap-1.5">
          <label
            htmlFor="player-position"
            className="text-[13px] font-medium text-text-primary"
          >
            Preferred position (optional)
          </label>
          <select
            id="player-position"
            value={preferredPosition}
            onChange={(e) =>
              setPreferredPosition(e.target.value as PreferredPosition | '')
            }
            className="min-h-[44px] w-full rounded-[8px] border border-border bg-surface px-3 py-2 text-sm text-text-primary focus:border-primary"
          >
            {POSITIONS.map((pos) => (
              <option key={pos.value} value={pos.value}>
                {pos.label}
              </option>
            ))}
          </select>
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
