import { useRef, useState, type KeyboardEvent, type PointerEvent } from 'react';
import { AlertTriangle, Plus } from 'lucide-react';
import { getPositionFamiliarity, resolveRoleFromCoords } from '@/formations/roles';
import {
  clientPointToDisplayPercent,
  snapToPitchGrid,
  stepOnPitchGrid,
  toCanonicalCoords,
  toDisplayCoords,
} from '@/lib/coordinates';
import { cn } from '@/lib/utils';
import type { LineupPlayer, PitchOrientation, PositionCode } from '@/types';
import { PitchMarkings } from './PitchMarkings';

interface TacticalPitchProps {
  players: LineupPlayer[];
  orientation: PitchOrientation;
  selectedSlotId: string | null;
  swapSourceSlotId?: string | null;
  playerPositionsById?: Map<string, PositionCode[]>;
  onSelectPlayer: (slotId: string | null) => void;
  onSwapSlot?: (targetSlotId: string) => void;
  onMovePlayer: (slotId: string, x: number, y: number) => void;
  readOnly?: boolean;
}

interface DragState {
  slotId: string;
  pointerId: number;
  startClientX: number;
  startClientY: number;
  hasMoved: boolean;
}

const DRAG_THRESHOLD_PX = 4;

export function TacticalPitch({
  players,
  orientation,
  selectedSlotId,
  swapSourceSlotId = null,
  playerPositionsById,
  onSelectPlayer,
  onSwapSlot,
  onMovePlayer,
  readOnly = false,
}: TacticalPitchProps) {
  const containerRef = useRef<HTMLDivElement>(null);
  const [dragState, setDragState] = useState<DragState | null>(null);
  const suppressNextClickRef = useRef(false);

  const isSwapMode = Boolean(swapSourceSlotId) && !readOnly;

  const handleMarkerClickSelection = (slotId: string) => {
    if (isSwapMode && onSwapSlot && swapSourceSlotId !== slotId) {
      onSwapSlot(slotId);
      return;
    }
    onSelectPlayer(selectedSlotId === slotId ? null : slotId);
  };

  const handleMarkerPointerDown = (
    event: PointerEvent<HTMLButtonElement>,
    slotId: string
  ) => {
    if (readOnly || isSwapMode) return;
    if (event.button !== 0 && event.pointerType === 'mouse') return;

    event.stopPropagation();
    event.currentTarget.setPointerCapture(event.pointerId);

    setDragState({
      slotId,
      pointerId: event.pointerId,
      startClientX: event.clientX,
      startClientY: event.clientY,
      hasMoved: false,
    });
  };

  const handleMarkerPointerMove = (event: PointerEvent<HTMLButtonElement>) => {
    if (readOnly || !dragState || dragState.pointerId !== event.pointerId) return;
    const container = containerRef.current;
    if (!container) return;

    const dx = event.clientX - dragState.startClientX;
    const dy = event.clientY - dragState.startClientY;

    if (!dragState.hasMoved && Math.hypot(dx, dy) < DRAG_THRESHOLD_PX) {
      return;
    }

    if (!dragState.hasMoved) {
      setDragState((prev) => (prev ? { ...prev, hasMoved: true } : null));
      onSelectPlayer(dragState.slotId);
    }

    const display = clientPointToDisplayPercent(
      event.clientX,
      event.clientY,
      container.getBoundingClientRect()
    );
    const canonical = toCanonicalCoords(display.x, display.y, orientation);
    const snapped = snapToPitchGrid(canonical.x, canonical.y);
    onMovePlayer(dragState.slotId, snapped.x, snapped.y);
  };

  const handleMarkerPointerUp = (
    event: PointerEvent<HTMLButtonElement>
  ) => {
    if (!dragState || dragState.pointerId !== event.pointerId) return;

    if (event.currentTarget.hasPointerCapture(event.pointerId)) {
      event.currentTarget.releasePointerCapture(event.pointerId);
    }

    if (dragState.hasMoved) {
      suppressNextClickRef.current = true;
    }

    setDragState(null);
  };

  const handleMarkerPointerCancel = (event: PointerEvent<HTMLButtonElement>) => {
    if (dragState && dragState.pointerId === event.pointerId) {
      setDragState(null);
    }
  };

  const handlePitchClick = (event: React.MouseEvent<HTMLDivElement>) => {
    if (readOnly || isSwapMode) return;
    if (suppressNextClickRef.current) {
      suppressNextClickRef.current = false;
      return;
    }
    if (!selectedSlotId) return;

    const container = containerRef.current;
    if (!container) return;

    const display = clientPointToDisplayPercent(
      event.clientX,
      event.clientY,
      container.getBoundingClientRect()
    );
    const canonical = toCanonicalCoords(display.x, display.y, orientation);
    const snapped = snapToPitchGrid(canonical.x, canonical.y);
    onMovePlayer(selectedSlotId, snapped.x, snapped.y);
  };

  const handleMarkerKeyDown = (
    event: KeyboardEvent<HTMLButtonElement>,
    player: LineupPlayer
  ) => {
    if (readOnly) return;
    const cellStep = event.shiftKey ? 3 : 1;

    let deltaCols = 0;
    let deltaRows = 0;
    let handled = true;

    switch (event.key) {
      case 'ArrowLeft':
        deltaCols = -cellStep;
        break;
      case 'ArrowRight':
        deltaCols = cellStep;
        break;
      case 'ArrowUp':
        deltaRows = -cellStep;
        break;
      case 'ArrowDown':
        deltaRows = cellStep;
        break;
      case 'Escape':
        onSelectPlayer(null);
        return;
      default:
        handled = false;
    }

    if (!handled) return;
    event.preventDefault();
    const nextPos = stepOnPitchGrid(
      player.x,
      player.y,
      deltaCols,
      deltaRows,
      orientation
    );
    onMovePlayer(player.slotId, nextPos.x, nextPos.y);
  };

  return (
    <div className="flex w-full justify-center">
      <div
        ref={containerRef}
        onClick={handlePitchClick}
        role="region"
        aria-label="Tactical 11-a-side football pitch"
        className={cn(
          'relative w-full select-none',
          orientation === 'vertical'
            ? 'aspect-[68/105] max-w-[520px]'
            : 'aspect-[105/68] max-w-[820px]',
          selectedSlotId && !readOnly && !isSwapMode && 'cursor-crosshair'
        )}
      >
        <PitchMarkings
          orientation={orientation}
          showGrid={!readOnly && (Boolean(selectedSlotId) || Boolean(dragState?.hasMoved))}
        />

        {players.map((player) => {
          const display = toDisplayCoords(player.x, player.y, orientation);
          const role = player.role ?? resolveRoleFromCoords(player.x, player.y);
          const isSelected = selectedSlotId === player.slotId;
          const isSwapSource = swapSourceSlotId === player.slotId;
          const isSwapTarget = isSwapMode && !isSwapSource;
          const isDragging = dragState?.slotId === player.slotId && dragState.hasMoved;
          const isGoalkeeper = role === 'GK';

          const preferredPositions = player.playerId
            ? playerPositionsById?.get(player.playerId)
            : undefined;
          const familiarity = player.isEmpty
            ? 'unknown'
            : getPositionFamiliarity(preferredPositions, role);
          const isOutOfPosition = familiarity === 'out-of-position';

          const ariaLabel = player.isEmpty
            ? `Empty ${role} position${isSelected ? ', selected' : ''}${
                isSwapTarget ? ', tap to swap here' : ''
              }`
            : `${player.name}, shirt number ${player.shirtNumber ?? ''}, ${role}${
                isOutOfPosition ? ', out of preferred position' : ''
              }${isSelected ? ', selected' : ''}`;

          return (
            <button
              key={player.slotId}
              type="button"
              onPointerDown={(e) => handleMarkerPointerDown(e, player.slotId)}
              onPointerMove={handleMarkerPointerMove}
              onPointerUp={handleMarkerPointerUp}
              onPointerCancel={handleMarkerPointerCancel}
              onKeyDown={(e) => handleMarkerKeyDown(e, player)}
              onClick={(e) => {
                e.stopPropagation();
                if (suppressNextClickRef.current) {
                  suppressNextClickRef.current = false;
                  return;
                }
                handleMarkerClickSelection(player.slotId);
              }}
              style={{
                left: `${display.x}%`,
                top: `${display.y}%`,
                touchAction: readOnly ? 'auto' : 'none',
              }}
              aria-label={ariaLabel}
              aria-pressed={isSelected}
              className={cn(
                'group absolute -translate-x-1/2 -translate-y-1/2 flex flex-col items-center',
                'min-h-[44px] min-w-[44px] justify-center focus-visible:outline-none',
                !readOnly && !isSwapMode && 'cursor-grab active:cursor-grabbing',
                isSwapTarget && 'cursor-pointer',
                isDragging && 'z-20 scale-105',
                (isSelected || isSwapSource) && !isDragging && 'z-10'
              )}
            >
              {player.isEmpty ? (
                <>
                  <span
                    className={cn(
                      'flex h-9 w-9 sm:h-10 sm:w-10 items-center justify-center rounded-full border-2 border-dashed text-white transition-all duration-150',
                      isGoalkeeper
                        ? 'border-primary-subtle bg-primary/40'
                        : 'border-white/85 bg-pitch-outline/55',
                      isSelected && 'ring-3 ring-white bg-primary/65',
                      isSwapTarget && 'ring-2 ring-white/90 scale-105'
                    )}
                  >
                    <Plus className="h-4 w-4" aria-hidden="true" />
                  </span>
                  <span className="mt-0.5 rounded-[4px] bg-text-primary/75 px-1.5 py-0.5 text-[11px] font-semibold leading-tight text-white">
                    {role}
                  </span>
                </>
              ) : (
                <>
                  <span
                    className={cn(
                      'relative flex h-9 w-9 sm:h-10 sm:w-10 items-center justify-center rounded-full border text-sm sm:text-[15px] font-bold transition-shadow duration-150',
                      isGoalkeeper
                        ? 'bg-primary-subtle text-primary border-primary'
                        : 'bg-surface text-text-primary border-border',
                      (isSelected || isSwapSource) && 'ring-3 ring-white shadow-md',
                      isSwapTarget && 'ring-2 ring-primary-subtle shadow-md',
                      isDragging && 'shadow-lg ring-3 ring-white',
                      !isSelected && !isDragging && 'shadow-sm group-hover:shadow-md'
                    )}
                  >
                    {player.shirtNumber ?? '?'}
                    {isOutOfPosition && (
                      <span
                        title={`${player.name} is out of preferred position (${role})`}
                        className="absolute -right-1 -top-1 flex h-4 w-4 items-center justify-center rounded-full bg-warning text-white shadow-xs"
                      >
                        <AlertTriangle className="h-2.5 w-2.5" aria-hidden="true" />
                      </span>
                    )}
                  </span>

                  <span
                    className={cn(
                      'mt-0.5 flex max-w-[96px] items-center gap-1 rounded-[4px] px-1.5 py-0.5 text-[11px] sm:text-xs font-semibold leading-tight shadow-xs',
                      'bg-text-primary/85 text-white'
                    )}
                  >
                    <span className="truncate">{player.name}</span>
                    <span className="shrink-0 text-[10px] font-medium text-white/75">
                      {role}
                    </span>
                  </span>
                </>
              )}
            </button>
          );
        })}
      </div>
    </div>
  );
}
