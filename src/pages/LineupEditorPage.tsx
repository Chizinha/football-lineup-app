import { useEffect, useMemo, useState } from 'react';
import { useNavigate, useParams, useSearchParams } from 'react-router-dom';
import { useLiveQuery } from 'dexie-react-hooks';
import {
  AlertTriangle,
  ArrowDownToLine,
  ArrowLeftRight,
  ChevronDown,
  ChevronUp,
  RotateCw,
  Save,
  Share2,
  Sparkles,
  UserMinus,
  Users,
} from 'lucide-react';
import { BenchPanel } from '@/components/pitch/BenchPanel';
import { FormationSelector } from '@/components/pitch/FormationSelector';
import { TacticalPitch } from '@/components/pitch/TacticalPitch';
import { ShareDialog } from '@/components/share/ShareDialog';
import { PlayerFormDialog } from '@/components/squad/PlayerFormDialog';
import { SquadPicker } from '@/components/squad/SquadPicker';
import { Button } from '@/components/ui/Button';
import { ConfirmDialog } from '@/components/ui/ConfirmDialog';
import { Dialog } from '@/components/ui/Dialog';
import { Input } from '@/components/ui/Input';
import { useToast } from '@/components/ui/Toast';
import {
  addPlayer,
  db,
  deleteCustomFormation,
  getLineup,
  saveCustomFormation,
  saveLineup,
} from '@/db/database';
import {
  fillAllEmptyPositions,
  findBestFreeSlotForPlayer,
  getSuggestedPlayersForSlot,
} from '@/formations/autoAssign';
import {
  applyFormationToPlayers,
  clearPitchSlot,
  createPlayersForFormation,
} from '@/formations/presets';
import {
  getPositionFamiliarity,
  getPositionLabel,
  resolveRoleFromCoords,
} from '@/formations/roles';
import { snapToPitchGrid } from '@/lib/coordinates';
import { cn, createId } from '@/lib/utils';
import type {
  CustomFormation,
  FormationId,
  LineupPlayer,
  LineupSubstitute,
  PitchOrientation,
  Player,
  PositionCode,
} from '@/types';

export function LineupEditorPage() {
  const { id } = useParams<{ id: string }>();
  return <LineupEditorInner key={id ?? 'new'} id={id} />;
}

function LineupEditorInner({ id }: { id: string | undefined }) {
  const navigate = useNavigate();
  const [searchParams, setSearchParams] = useSearchParams();
  const { showToast } = useToast();

  const squad = useLiveQuery(
    () => db.players.orderBy('shirtNumber').toArray(),
    [],
    [] as Player[]
  );

  const customFormations = useLiveQuery(
    () => db.customFormations.orderBy('updatedAt').toArray(),
    [],
    [] as CustomFormation[]
  );

  const playerPositionsById = useMemo(() => {
    const map = new Map<string, PositionCode[]>();
    for (const player of squad) {
      map.set(player.id, player.preferredPositions ?? []);
    }
    return map;
  }, [squad]);

  const [lineupId, setLineupId] = useState<string | undefined>(id);
  const [lineupName, setLineupName] = useState('Matchday Lineup');
  const [opponent, setOpponent] = useState('');
  const [matchDate, setMatchDate] = useState('');
  const [notes, setNotes] = useState('');
  const [formation, setFormation] = useState<FormationId>('4-3-3');
  const [orientation, setOrientation] = useState<PitchOrientation>('vertical');
  const [startingPlayers, setStartingPlayers] = useState<LineupPlayer[]>(() =>
    createPlayersForFormation('4-3-3')
  );
  const [substitutes, setSubstitutes] = useState<LineupSubstitute[]>([]);
  const [selectedSlotId, setSelectedSlotId] = useState<string | null>(null);
  const [swapSourceSlotId, setSwapSourceSlotId] = useState<string | null>(null);
  const [isDirty, setIsDirty] = useState(false);
  const [saving, setSaving] = useState(false);
  const [detailsOpen, setDetailsOpen] = useState(false);
  const [shareOpen, setShareOpen] = useState(() => searchParams.get('share') === '1');
  const [mobileSquadOpen, setMobileSquadOpen] = useState(false);
  const [quickAddOpen, setQuickAddOpen] = useState(false);
  const [saveFormationOpen, setSaveFormationOpen] = useState(false);
  const [newFormationName, setNewFormationName] = useState('');
  const [deletingFormation, setDeletingFormation] = useState<CustomFormation | null>(
    null
  );
  const [loadError, setLoadError] = useState<string | null>(null);

  useEffect(() => {
    if (!id) return;
    let active = true;

    getLineup(id)
      .then((found) => {
        if (!active) return;
        if (!found) {
          setLoadError('Lineup not found on this device.');
          return;
        }
        setLineupId(found.id);
        setLineupName(found.name);
        setOpponent(found.opponent ?? '');
        setMatchDate(found.matchDate ?? '');
        setNotes(found.notes ?? '');
        setFormation(found.formation);
        setOrientation(found.pitchOrientation);
        setStartingPlayers(found.startingPlayers);
        setSubstitutes(found.substitutes);
        setIsDirty(false);
        setLoadError(null);
      })
      .catch(() => {
        if (active) setLoadError('Could not load lineup from local storage.');
      });

    return () => {
      active = false;
    };
  }, [id]);

  useEffect(() => {
    if (!isDirty) return;
    const handleBeforeUnload = (e: BeforeUnloadEvent) => {
      e.preventDefault();
    };
    window.addEventListener('beforeunload', handleBeforeUnload);
    return () => window.removeEventListener('beforeunload', handleBeforeUnload);
  }, [isDirty]);

  const selectedSlot =
    startingPlayers.find((p) => p.slotId === selectedSlotId) ?? null;
  const assignedCount = startingPlayers.filter((p) => !p.isEmpty).length;
  const hasEmptyPitchSlot = assignedCount < 11;

  const selectedRole = selectedSlot
    ? (selectedSlot.role ?? resolveRoleFromCoords(selectedSlot.x, selectedSlot.y))
    : undefined;
  const selectedFamiliarity =
    selectedSlot && !selectedSlot.isEmpty && selectedSlot.playerId
      ? getPositionFamiliarity(
          playerPositionsById.get(selectedSlot.playerId),
          selectedRole
        )
      : 'unknown';

  const suggestedPlayers = useMemo(() => {
    if (!selectedSlot) return [];
    return getSuggestedPlayersForSlot(
      squad,
      startingPlayers,
      substitutes,
      selectedRole
    );
  }, [selectedSlot, squad, startingPlayers, substitutes, selectedRole]);

  const handleFormationChange = (nextFormation: FormationId) => {
    setFormation(nextFormation);
    setStartingPlayers((prev) =>
      applyFormationToPlayers(nextFormation, prev, customFormations)
    );
    setSwapSourceSlotId(null);
    setIsDirty(true);
  };

  const handleSaveCustomFormation = async (e: React.FormEvent) => {
    e.preventDefault();
    const trimmed = newFormationName.trim();
    if (!trimmed) {
      showToast('Enter a name for the formation.', 'warning');
      return;
    }
    try {
      const saved = await saveCustomFormation(trimmed, startingPlayers);
      setFormation(saved.id);
      setIsDirty(true);
      setSaveFormationOpen(false);
      setNewFormationName('');
      showToast(`Saved formation "${saved.label}".`, 'success');
    } catch (err) {
      showToast(
        err instanceof Error ? err.message : 'Could not save custom formation.',
        'error'
      );
    }
  };

  const handleConfirmDeleteFormation = async () => {
    if (!deletingFormation) return;
    try {
      await deleteCustomFormation(deletingFormation.id);
      if (formation === deletingFormation.id) {
        setFormation('custom');
        setIsDirty(true);
      }
      showToast(`Removed formation "${deletingFormation.label}".`, 'info');
    } catch {
      showToast('Could not delete custom formation.', 'error');
    }
  };

  const handleMovePlayer = (slotId: string, x: number, y: number) => {
    const snapped = snapToPitchGrid(x, y);
    const nextRole = resolveRoleFromCoords(snapped.x, snapped.y);
    setStartingPlayers((prev) =>
      prev.map((player) =>
        player.slotId === slotId
          ? { ...player, x: snapped.x, y: snapped.y, role: nextRole }
          : player
      )
    );
    setIsDirty(true);
  };

  const handleSwapPitchSlots = (targetSlotId: string) => {
    if (!swapSourceSlotId || swapSourceSlotId === targetSlotId) {
      setSwapSourceSlotId(null);
      return;
    }

    setStartingPlayers((prev) => {
      const source = prev.find((s) => s.slotId === swapSourceSlotId);
      const target = prev.find((s) => s.slotId === targetSlotId);
      if (!source || !target) return prev;

      return prev.map((slot) => {
        if (slot.slotId === source.slotId) {
          return {
            ...slot,
            isEmpty: target.isEmpty,
            playerId: target.playerId,
            name: target.name,
            shirtNumber: target.shirtNumber,
          };
        }
        if (slot.slotId === target.slotId) {
          return {
            ...slot,
            isEmpty: source.isEmpty,
            playerId: source.playerId,
            name: source.name,
            shirtNumber: source.shirtNumber,
          };
        }
        return slot;
      });
    });

    setSwapSourceSlotId(null);
    setSelectedSlotId(targetSlotId);
    setIsDirty(true);
    showToast('Swapped positions.', 'success');
  };

  const handleRemoveFromSlot = (slotId: string) => {
    setStartingPlayers((prev) =>
      prev.map((slot) => (slot.slotId === slotId ? clearPitchSlot(slot) : slot))
    );
    setSwapSourceSlotId(null);
    setIsDirty(true);
    showToast('Player removed from position.', 'info');
  };

  const handleMoveStarterToBench = (slotId: string) => {
    const slot = startingPlayers.find((s) => s.slotId === slotId);
    if (!slot || slot.isEmpty) return;

    const positions = slot.playerId ? playerPositionsById.get(slot.playerId) : undefined;
    setSubstitutes((prev) => [
      ...prev,
      {
        id: createId(),
        playerId: slot.playerId,
        name: slot.name || 'Player',
        shirtNumber: slot.shirtNumber ?? 12,
        preferredPositions: positions,
      },
    ]);
    setStartingPlayers((prev) =>
      prev.map((s) => (s.slotId === slotId ? clearPitchSlot(s) : s))
    );
    setSwapSourceSlotId(null);
    setIsDirty(true);
    showToast(`Moved ${slot.name} to bench.`, 'info');
  };

  const handleUpdateSelectedSlot = (
    patch: Partial<Pick<LineupPlayer, 'name' | 'shirtNumber'>>
  ) => {
    if (!selectedSlotId) return;
    setStartingPlayers((prev) =>
      prev.map((player) => {
        if (player.slotId !== selectedSlotId) return player;
        const nextName = patch.name !== undefined ? patch.name : player.name;
        const nextNum =
          patch.shirtNumber !== undefined ? patch.shirtNumber : player.shirtNumber;
        const shouldFill = Boolean(nextName.trim()) || nextNum !== undefined;
        return {
          ...player,
          ...patch,
          isEmpty: shouldFill ? false : player.isEmpty,
        };
      })
    );
    setIsDirty(true);
  };

  const handleAssignSquadPlayer = (player: Player) => {
    if (!selectedSlotId) return;
    setStartingPlayers((prev) =>
      prev.map((slot) =>
        slot.slotId === selectedSlotId
          ? {
              ...slot,
              isEmpty: false,
              playerId: player.id,
              name: player.name,
              shirtNumber: player.shirtNumber,
            }
          : slot
      )
    );
    setIsDirty(true);
  };

  const handleAutoAssignPlayer = (player: Player) => {
    const match = findBestFreeSlotForPlayer(player, startingPlayers);
    if (!match) {
      showToast('All 11 starting positions are already filled.', 'warning');
      return;
    }

    setStartingPlayers((prev) =>
      prev.map((slot) =>
        slot.slotId === match.slotId
          ? {
              ...slot,
              isEmpty: false,
              playerId: player.id,
              name: player.name,
              shirtNumber: player.shirtNumber,
            }
          : slot
      )
    );
    setIsDirty(true);

    if (match.matchType === 'primary') {
      showToast(`Placed ${player.name} at ${match.slotRole}.`, 'success');
    } else if (match.matchType === 'secondary') {
      showToast(
        `Placed ${player.name} at ${match.slotRole} (secondary position).`,
        'success'
      );
    } else {
      showToast(
        `Preferred positions taken — placed ${player.name} at ${match.slotRole}.`,
        'info'
      );
    }
  };

  const handleFillAllPositions = () => {
    if (squad.length === 0) {
      showToast('Add players to your squad before using Fill XI.', 'warning');
      return;
    }
    const result = fillAllEmptyPositions(squad, startingPlayers, substitutes);
    if (result.filledCount === 0) {
      showToast(
        hasEmptyPitchSlot
          ? 'No available matching squad players left to fill remaining positions.'
          : 'All 11 starting positions are already filled.',
        'info'
      );
      return;
    }
    setStartingPlayers(result.updatedPlayers);
    setIsDirty(true);
    if (result.remainingEmptyCount === 0) {
      showToast(`Filled ${result.filledCount} positions (11/11 ready).`, 'success');
    } else {
      showToast(
        `Filled ${result.filledCount} positions (${result.remainingEmptyCount} open).`,
        'info'
      );
    }
  };

  const handleAddToBench = (player: Player) => {
    setSubstitutes((prev) => [
      ...prev,
      {
        id: createId(),
        playerId: player.id,
        name: player.name,
        shirtNumber: player.shirtNumber,
        preferredPositions: player.preferredPositions,
      },
    ]);
    setIsDirty(true);
  };

  const handleSwapWithSelected = (subId: string) => {
    if (!selectedSlotId) return;
    const slot = startingPlayers.find((p) => p.slotId === selectedSlotId);
    const sub = substitutes.find((s) => s.id === subId);
    if (!slot || !sub) return;

    setStartingPlayers((prev) =>
      prev.map((p) =>
        p.slotId === selectedSlotId
          ? {
              ...p,
              isEmpty: false,
              playerId: sub.playerId,
              name: sub.name,
              shirtNumber: sub.shirtNumber,
            }
          : p
      )
    );

    if (slot.isEmpty) {
      setSubstitutes((prev) => prev.filter((s) => s.id !== subId));
    } else {
      const slotPositions = slot.playerId
        ? playerPositionsById.get(slot.playerId)
        : undefined;
      setSubstitutes((prev) =>
        prev.map((s) =>
          s.id === subId
            ? {
                ...s,
                playerId: slot.playerId,
                name: slot.name || 'Player',
                shirtNumber: slot.shirtNumber ?? 12,
                preferredPositions: slotPositions,
              }
            : s
        )
      );
    }
    setIsDirty(true);
  };

  const handleSave = async () => {
    setSaving(true);
    try {
      const saved = await saveLineup({
        id: lineupId,
        name: lineupName,
        opponent,
        matchDate,
        notes,
        formation,
        pitchOrientation: orientation,
        startingPlayers,
        substitutes,
      });
      setLineupId(saved.id);
      setIsDirty(false);
      showToast('Lineup saved.', 'success');
      if (!id) {
        navigate(`/lineup/${saved.id}`, { replace: true });
      }
    } catch {
      showToast('Could not save lineup to local storage.', 'error');
    } finally {
      setSaving(false);
    }
  };

  const handleQuickAddPlayer = async (values: {
    name: string;
    shirtNumber: number;
    preferredPositions: PositionCode[];
  }) => {
    await addPlayer(values);
    showToast('Player added to squad.', 'success');
  };

  if (loadError) {
    return (
      <div className="rounded-[10px] border border-error/40 bg-error-subtle p-6 text-sm text-error space-y-3">
        <p>{loadError}</p>
        <Button variant="secondary" onClick={() => navigate('/')}>
          Back to My Lineups
        </Button>
      </div>
    );
  }

  return (
    <section aria-labelledby="editor-heading" className="space-y-4">
      {/* Header & Formation Bar */}
      <div className="flex flex-col gap-3 rounded-[10px] border border-border bg-surface p-4">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="min-w-[180px] flex-1">
            <label htmlFor="lineup-name-input" className="sr-only">
              Lineup name
            </label>
            <input
              id="lineup-name-input"
              type="text"
              value={lineupName}
              onChange={(e) => {
                setLineupName(e.target.value);
                setIsDirty(true);
              }}
              className="w-full rounded-[8px] border border-transparent bg-transparent px-1 py-0.5 text-xl font-semibold text-text-primary hover:border-border focus:border-primary focus:bg-surface focus:outline-none"
            />
            <div className="mt-0.5 flex flex-wrap items-center gap-2 px-1 text-xs text-text-secondary">
              {opponent && <span>vs {opponent}</span>}
              {matchDate && <span>{matchDate}</span>}
              {isDirty && (
                <span className="rounded-[4px] bg-warning-subtle px-1.5 py-0.5 font-medium text-warning">
                  Unsaved changes
                </span>
              )}
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            {hasEmptyPitchSlot && (
              <Button
                variant="secondary"
                size="sm"
                onClick={handleFillAllPositions}
              >
                <Sparkles className="h-4 w-4" aria-hidden="true" />
                <span>Fill XI</span>
              </Button>
            )}
            <Button
              variant="secondary"
              size="sm"
              onClick={() => setDetailsOpen(true)}
            >
              Details
            </Button>
            <Button
              variant="secondary"
              size="sm"
              onClick={() => {
                setOrientation((prev) =>
                  prev === 'vertical' ? 'horizontal' : 'vertical'
                );
                setIsDirty(true);
              }}
              aria-label={`Switch pitch orientation to ${
                orientation === 'vertical' ? 'horizontal' : 'vertical'
              }`}
            >
              <RotateCw className="h-4 w-4" aria-hidden="true" />
              <span>{orientation === 'vertical' ? 'Vertical' : 'Horizontal'}</span>
            </Button>
            <Button
              variant="secondary"
              size="sm"
              onClick={() => setShareOpen(true)}
            >
              <Share2 className="h-4 w-4" aria-hidden="true" />
              <span>Share</span>
            </Button>
            <Button
              variant="primary"
              size="sm"
              onClick={handleSave}
              disabled={saving}
            >
              <Save className="h-4 w-4" aria-hidden="true" />
              <span>{saving ? 'Saving...' : 'Save'}</span>
            </Button>
          </div>
        </div>

        <div className="flex flex-col gap-1.5">
          <span id="editor-heading" className="text-xs font-medium text-text-secondary">
            Formation
          </span>
          <FormationSelector
            value={formation}
            onChange={handleFormationChange}
            customFormations={customFormations}
            onSaveCustomFormation={() => {
              setNewFormationName('');
              setSaveFormationOpen(true);
            }}
            onDeleteCustomFormation={(f) => setDeletingFormation(f)}
          />
        </div>
      </div>

      {/* Desktop 70/30 layout, Mobile single column */}
      <div className="grid grid-cols-1 gap-4 lg:grid-cols-[minmax(0,7fr)_minmax(300px,3fr)] lg:items-start">
        {/* Main Tactical Pitch */}
        <div className="rounded-[10px] border border-border bg-surface p-3 sm:p-4">
          <div className="mb-2 flex flex-wrap items-center justify-between gap-2 text-xs text-text-secondary">
            <span>
              Starting XI: <strong className="text-text-primary">{assignedCount}/11</strong>
            </span>
            <span>
              {swapSourceSlotId ? (
                <span className="flex items-center gap-2 font-medium text-primary">
                  Tap another position on the pitch to swap
                  <button
                    type="button"
                    onClick={() => setSwapSourceSlotId(null)}
                    className="underline cursor-pointer"
                  >
                    Cancel
                  </button>
                </span>
              ) : selectedSlot ? (
                selectedSlot.isEmpty ? (
                  `Open ${selectedRole} slot — pick a player or drag to reposition`
                ) : (
                  `Selected: #${selectedSlot.shirtNumber ?? '?'} ${selectedSlot.name} (${selectedRole})`
                )
              ) : (
                'Drag players or tap any position to select'
              )}
            </span>
          </div>

          <TacticalPitch
            players={startingPlayers}
            orientation={orientation}
            selectedSlotId={selectedSlotId}
            swapSourceSlotId={swapSourceSlotId}
            playerPositionsById={playerPositionsById}
            onSelectPlayer={(slotId) => {
              setSelectedSlotId(slotId);
              setSwapSourceSlotId(null);
            }}
            onSwapSlot={handleSwapPitchSlots}
            onMovePlayer={handleMovePlayer}
          />
        </div>

        {/* Secondary Sidebar: Selected Slot, Squad Picker, Bench */}
        <div className="space-y-4">
          {selectedSlot && (
            <div className="rounded-[10px] border border-border bg-surface p-4 space-y-3">
              <div className="flex items-center justify-between gap-2">
                <div>
                  <h2 className="text-[15px] font-semibold text-text-primary">
                    {selectedRole} · {selectedRole ? getPositionLabel(selectedRole) : 'Slot'}
                  </h2>
                  {!selectedSlot.isEmpty && selectedFamiliarity !== 'unknown' && (
                    <p
                      className={cn(
                        'mt-0.5 inline-flex items-center gap-1 text-xs font-medium',
                        selectedFamiliarity === 'natural' && 'text-success',
                        selectedFamiliarity === 'accomplished' && 'text-text-secondary',
                        selectedFamiliarity === 'out-of-position' && 'text-warning'
                      )}
                    >
                      {selectedFamiliarity === 'out-of-position' && (
                        <AlertTriangle className="h-3.5 w-3.5" aria-hidden="true" />
                      )}
                      <span>
                        {selectedFamiliarity === 'natural' && 'Natural position'}
                        {selectedFamiliarity === 'accomplished' && 'Accomplished position'}
                        {selectedFamiliarity === 'out-of-position' && 'Out of preferred position'}
                      </span>
                    </p>
                  )}
                </div>
                <Button
                  variant="ghost"
                  size="sm"
                  onClick={() => {
                    setSelectedSlotId(null);
                    setSwapSourceSlotId(null);
                  }}
                >
                  Done
                </Button>
              </div>

              <div className="grid grid-cols-[80px_1fr] gap-2.5">
                <Input
                  id="selected-player-number"
                  label="Number"
                  type="number"
                  min={1}
                  max={99}
                  value={selectedSlot.shirtNumber ?? ''}
                  placeholder="#"
                  onChange={(e) => {
                    if (e.target.value === '') {
                      handleUpdateSelectedSlot({ shirtNumber: undefined });
                      return;
                    }
                    const num = Number.parseInt(e.target.value, 10);
                    if (!Number.isNaN(num) && num >= 1 && num <= 99) {
                      handleUpdateSelectedSlot({ shirtNumber: num });
                    }
                  }}
                />
                <Input
                  id="selected-player-name"
                  label={selectedSlot.isEmpty ? 'Quick name (or pick from squad)' : 'Name'}
                  value={selectedSlot.name}
                  placeholder="Player name..."
                  maxLength={32}
                  onChange={(e) =>
                    handleUpdateSelectedSlot({ name: e.target.value })
                  }
                />
              </div>

              {suggestedPlayers.length > 0 && (
                <div className="space-y-1.5 pt-1">
                  <p className="text-xs font-medium text-text-secondary">
                    Suggested from squad for {selectedRole}
                  </p>
                  <div className="flex flex-wrap gap-1.5">
                    {suggestedPlayers.map(({ player, fit }) => (
                      <button
                        key={player.id}
                        type="button"
                        onClick={() => handleAssignSquadPlayer(player)}
                        aria-label={`Assign #${player.shirtNumber} ${player.name} to ${selectedRole}`}
                        className={cn(
                          'inline-flex min-h-[36px] items-center gap-1.5 rounded-[6px] border px-2.5 py-1 text-xs font-medium transition-colors cursor-pointer',
                          fit === 'natural'
                            ? 'border-primary/40 bg-primary-subtle text-primary hover:bg-primary/15'
                            : 'border-border bg-bg text-text-primary hover:bg-surface-secondary'
                        )}
                      >
                        <span className="font-bold">#{player.shirtNumber}</span>
                        <span>{player.name}</span>
                        <span className="text-[10px] opacity-80">
                          {fit === 'natural'
                            ? 'Natural'
                            : fit === 'accomplished'
                              ? '2nd'
                              : 'Fit'}
                        </span>
                      </button>
                    ))}
                  </div>
                </div>
              )}

              {!selectedSlot.isEmpty && (
                <div className="flex flex-wrap gap-2 pt-1">
                  <Button
                    variant={swapSourceSlotId === selectedSlot.slotId ? 'primary' : 'secondary'}
                    size="sm"
                    onClick={() =>
                      setSwapSourceSlotId((prev) =>
                        prev === selectedSlot.slotId ? null : selectedSlot.slotId
                      )
                    }
                  >
                    <ArrowLeftRight className="h-4 w-4" aria-hidden="true" />
                    <span>
                      {swapSourceSlotId === selectedSlot.slotId
                        ? 'Select target...'
                        : 'Swap position'}
                    </span>
                  </Button>
                  <Button
                    variant="secondary"
                    size="sm"
                    onClick={() => handleMoveStarterToBench(selectedSlot.slotId)}
                  >
                    <ArrowDownToLine className="h-4 w-4" aria-hidden="true" />
                    <span>To bench</span>
                  </Button>
                  <Button
                    variant="ghost"
                    size="sm"
                    onClick={() => handleRemoveFromSlot(selectedSlot.slotId)}
                    className="text-error hover:bg-error-subtle hover:text-error"
                  >
                    <UserMinus className="h-4 w-4" aria-hidden="true" />
                    <span>Remove</span>
                  </Button>
                </div>
              )}
            </div>
          )}

          {/* Mobile collapsible toggle for Squad Picker */}
          <div className="lg:hidden">
            <Button
              variant="secondary"
              className="w-full justify-between"
              onClick={() => setMobileSquadOpen((open) => !open)}
              aria-expanded={mobileSquadOpen}
            >
              <span className="flex items-center gap-2">
                <Users className="h-4 w-4" aria-hidden="true" />
                <span>Squad selection ({squad.length})</span>
              </span>
              {mobileSquadOpen ? (
                <ChevronUp className="h-4 w-4" aria-hidden="true" />
              ) : (
                <ChevronDown className="h-4 w-4" aria-hidden="true" />
              )}
            </Button>
          </div>

          <div className={mobileSquadOpen ? 'block' : 'hidden lg:block'}>
            <SquadPicker
              squad={squad}
              startingPlayers={startingPlayers}
              substitutes={substitutes}
              selectedPitchSlotId={selectedSlotId}
              hasEmptyPitchSlot={hasEmptyPitchSlot}
              onAssignToPitchSlot={handleAssignSquadPlayer}
              onAutoAssignToPitch={handleAutoAssignPlayer}
              onAddToBench={handleAddToBench}
              onQuickAddSquadPlayer={() => setQuickAddOpen(true)}
            />
          </div>

          <BenchPanel
            substitutes={substitutes}
            selectedPitchSlotId={selectedSlotId}
            selectedSlotIsEmpty={Boolean(selectedSlot?.isEmpty)}
            onAddSubstitute={(name, shirtNumber) => {
              setSubstitutes((prev) => [
                ...prev,
                { id: createId(), name, shirtNumber },
              ]);
              setIsDirty(true);
            }}
            onSwapWithSelected={handleSwapWithSelected}
            onRemoveSubstitute={(subId) => {
              setSubstitutes((prev) => prev.filter((s) => s.id !== subId));
              setIsDirty(true);
            }}
          />
        </div>
      </div>

      {/* Lineup Details Dialog */}
      <Dialog
        open={detailsOpen}
        onClose={() => setDetailsOpen(false)}
        title="Lineup details"
      >
        <div className="space-y-4">
          <Input
            id="details-opponent"
            label="Opponent (optional)"
            value={opponent}
            onChange={(e) => {
              setOpponent(e.target.value);
              setIsDirty(true);
            }}
            placeholder="e.g. Rovers U14"
          />
          <Input
            id="details-match-date"
            label="Match date (optional)"
            type="date"
            value={matchDate}
            onChange={(e) => {
              setMatchDate(e.target.value);
              setIsDirty(true);
            }}
          />
          <div className="flex flex-col gap-1.5">
            <label htmlFor="details-notes" className="text-[13px] font-medium text-text-primary">
              Tactical notes (optional)
            </label>
            <textarea
              id="details-notes"
              rows={3}
              value={notes}
              onChange={(e) => {
                setNotes(e.target.value);
                setIsDirty(true);
              }}
              placeholder="High press on goal kicks, set-piece reminders..."
              className="w-full rounded-[8px] border border-border bg-surface px-3 py-2 text-sm text-text-primary placeholder:text-text-muted focus:border-primary"
            />
          </div>
          <div className="flex justify-end">
            <Button variant="primary" onClick={() => setDetailsOpen(false)}>
              Done
            </Button>
          </div>
        </div>
      </Dialog>

      <PlayerFormDialog
        open={quickAddOpen}
        onClose={() => setQuickAddOpen(false)}
        onSubmit={handleQuickAddPlayer}
        existingPlayers={squad}
      />

      <Dialog
        open={saveFormationOpen}
        onClose={() => setSaveFormationOpen(false)}
        title="Save custom formation"
        description="Save the current 11 pitch positions as a reusable formation preset."
      >
        <form onSubmit={handleSaveCustomFormation} className="space-y-4">
          <Input
            id="custom-formation-name"
            label="Formation name"
            value={newFormationName}
            onChange={(e) => setNewFormationName(e.target.value)}
            placeholder="e.g. 4-2-2-2 or 3-2-4-1"
            maxLength={32}
            autoFocus
          />
          <div className="flex justify-end gap-2">
            <Button
              type="button"
              variant="secondary"
              onClick={() => setSaveFormationOpen(false)}
            >
              Cancel
            </Button>
            <Button type="submit" variant="primary">
              Save formation
            </Button>
          </div>
        </form>
      </Dialog>

      <ConfirmDialog
        open={Boolean(deletingFormation)}
        onClose={() => setDeletingFormation(null)}
        onConfirm={handleConfirmDeleteFormation}
        title="Delete custom formation"
        description={
          deletingFormation
            ? `Remove "${deletingFormation.label}" from your formation list? Existing lineups will keep their player positions.`
            : ''
        }
        confirmLabel="Delete formation"
        destructive
      />

      <ShareDialog
        open={shareOpen}
        onClose={() => {
          setShareOpen(false);
          if (searchParams.has('share')) {
            searchParams.delete('share');
            setSearchParams(searchParams, { replace: true });
          }
        }}
        lineup={{
          name: lineupName,
          opponent,
          matchDate,
          formation,
          pitchOrientation: orientation,
          startingPlayers,
          substitutes,
          notes,
        }}
      />
    </section>
  );
}
