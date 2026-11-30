import { useMemo, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { AlertTriangle, BookmarkPlus, Copy, RotateCw } from 'lucide-react';
import { BenchPanel } from '@/components/pitch/BenchPanel';
import { TacticalPitch } from '@/components/pitch/TacticalPitch';
import { Button } from '@/components/ui/Button';
import { useToast } from '@/components/ui/Toast';
import { saveLineup } from '@/db/database';
import { getFormationDefinition } from '@/formations/presets';
import {
  decodeAndValidateShareData,
  reconstructLineupFromShare,
} from '@/sharing/shareLink';
import type { PitchOrientation } from '@/types';

export function SharedLineupPage() {
  const { '*': encodedSegment } = useParams();
  const navigate = useNavigate();
  const { showToast } = useToast();
  const [saving, setSaving] = useState(false);

  const decoded = useMemo(() => {
    try {
      const payload = decodeAndValidateShareData(encodedSegment ?? '');
      return {
        lineup: reconstructLineupFromShare(payload),
        error: null as string | null,
      };
    } catch (err) {
      return {
        lineup: null,
        error:
          err instanceof Error
            ? err.message
            : 'This shared lineup link could not be opened.',
      };
    }
  }, [encodedSegment]);

  const [orientationOverride, setOrientationOverride] =
    useState<PitchOrientation | null>(null);

  if (decoded.error || !decoded.lineup) {
    return (
      <section className="mx-auto max-w-lg rounded-[10px] border border-border bg-surface p-6 text-center space-y-4">
        <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-full bg-error-subtle text-error">
          <AlertTriangle className="h-6 w-6" aria-hidden="true" />
        </div>
        <h1 className="text-lg font-semibold text-text-primary">
          Unable to open shared lineup
        </h1>
        <p className="text-sm text-text-secondary">{decoded.error}</p>
        <div className="pt-2">
          <Link to="/">
            <Button variant="primary">Go to My Lineups</Button>
          </Link>
        </div>
      </section>
    );
  }

  const lineup = decoded.lineup;
  const activeOrientation = orientationOverride ?? lineup.pitchOrientation;
  const formationLabel = getFormationDefinition(lineup.formation).label;

  const handleSaveCopy = async (openInEditor: boolean) => {
    setSaving(true);
    try {
      const saved = await saveLineup({
        ...lineup,
        name: openInEditor ? `${lineup.name} (Copy)` : lineup.name,
        pitchOrientation: activeOrientation,
      });
      showToast('Saved a copy to My Lineups.', 'success');
      navigate(`/lineup/${saved.id}`);
    } catch {
      showToast('Could not save lineup to local storage.', 'error');
    } finally {
      setSaving(false);
    }
  };

  return (
    <section aria-labelledby="shared-heading" className="space-y-4">
      <div className="flex flex-col gap-3 rounded-[10px] border border-border bg-surface p-4 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <div className="flex flex-wrap items-center gap-2">
            <span className="rounded-[6px] bg-primary-subtle px-2 py-0.5 text-xs font-medium text-primary">
              Shared lineup
            </span>
            <span className="rounded-[6px] bg-surface-secondary px-2 py-0.5 text-xs font-medium text-text-secondary">
              {formationLabel}
            </span>
          </div>
          <h1 id="shared-heading" className="mt-1.5 text-xl font-semibold text-text-primary">
            {lineup.name}
          </h1>
          <div className="mt-0.5 flex flex-wrap gap-3 text-xs text-text-secondary">
            {lineup.opponent && <span>vs {lineup.opponent}</span>}
            {lineup.matchDate && <span>Match: {lineup.matchDate}</span>}
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <Button
            variant="secondary"
            size="sm"
            onClick={() =>
              setOrientationOverride(
                activeOrientation === 'vertical' ? 'horizontal' : 'vertical'
              )
            }
          >
            <RotateCw className="h-4 w-4" aria-hidden="true" />
            <span>{activeOrientation === 'vertical' ? 'Vertical' : 'Horizontal'}</span>
          </Button>
          <Button
            variant="secondary"
            size="sm"
            onClick={() => handleSaveCopy(true)}
            disabled={saving}
          >
            <Copy className="h-4 w-4" aria-hidden="true" />
            <span>Duplicate & edit</span>
          </Button>
          <Button
            variant="primary"
            size="sm"
            onClick={() => handleSaveCopy(false)}
            disabled={saving}
          >
            <BookmarkPlus className="h-4 w-4" aria-hidden="true" />
            <span>Save local copy</span>
          </Button>
        </div>
      </div>

      <div className="grid grid-cols-1 gap-4 lg:grid-cols-[minmax(0,7fr)_minmax(300px,3fr)] lg:items-start">
        <div className="rounded-[10px] border border-border bg-surface p-3 sm:p-4">
          <TacticalPitch
            players={lineup.startingPlayers}
            orientation={activeOrientation}
            selectedSlotId={null}
            onSelectPlayer={() => {}}
            onMovePlayer={() => {}}
            readOnly
          />
        </div>

        <div className="space-y-4">
          {lineup.notes && (
            <div className="rounded-[10px] border border-border bg-surface p-4">
              <h2 className="text-[15px] font-semibold text-text-primary">
                Tactical notes
              </h2>
              <p className="mt-1.5 whitespace-pre-wrap text-sm text-text-secondary">
                {lineup.notes}
              </p>
            </div>
          )}

          <BenchPanel
            substitutes={lineup.substitutes}
            selectedPitchSlotId={null}
            readOnly
          />
        </div>
      </div>
    </section>
  );
}
