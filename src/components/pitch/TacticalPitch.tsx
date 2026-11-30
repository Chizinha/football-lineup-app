import { useRef, useState, type KeyboardEvent, type PointerEvent } from 'react';
import {
  clampPosition,
  clientPointToDisplayPercent,
  toCanonicalCoords,
  toDisplayCoords,
} from '@/lib/coordinates';
import { cn } from '@/lib/utils';
import type { LineupPlayer, PitchOrientation } from '@/types';
import { PitchMarkings } from './PitchMarkings';

interface TacticalPitchProps {
  players: LineupPlayer[];
  orientation: PitchOrientation;
  selectedSlotId: string | null;
  onSelectPlayer: (slotId: string | null) => void;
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
  onSelectPlayer,
  onMovePlayer,
  readOnly = false,
}: TacticalPitchProps) {
  const containerRef = useRef<HTMLDivElement>(null);
  const [dragState, setDragState] = useState<DragState | null>(null);
  const suppressNextClickRef = useRef(false);

  const handleMarkerPointerDown = (
    event: PointerEvent<HTMLButtonElement>,
    slotId: string
  ) => {
    if (readOnly) return;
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
    onMovePlayer(dragState.slotId, canonical.x, canonical.y);
  };

  const handleMarkerPointerUp = (
    event: PointerEvent<HTMLButtonElement>,
    slotId: string
  ) => {
    if (!dragState || dragState.pointerId !== event.pointerId) return;

    if (event.currentTarget.hasPointerCapture(event.pointerId)) {
      event.currentTarget.releasePointerCapture(event.pointerId);
    }

    if (dragState.hasMoved) {
      suppressNextClickRef.current = true;
    } else {
      onSelectPlayer(selectedSlotId === slotId ? null : slotId);
    }

    setDragState(null);
  };

  const handleMarkerPointerCancel = (event: PointerEvent<HTMLButtonElement>) => {
    if (dragState && dragState.pointerId === event.pointerId) {
      setDragState(null);
    }
  };

  const handlePitchClick = (event: React.MouseEvent<HTMLDivElement>) => {
    if (readOnly) return;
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
    onMovePlayer(selectedSlotId, canonical.x, canonical.y);
  };

  const handleMarkerKeyDown = (
    event: KeyboardEvent<HTMLButtonElement>,
    player: LineupPlayer
  ) => {
    if (readOnly) return;
    const step = event.shiftKey ? 5 : 2;
    const display = toDisplayCoords(player.x, player.y, orientation);

    let nextDisplayX = display.x;
    let nextDisplayY = display.y;
    let handled = true;

    switch (event.key) {
      case 'ArrowLeft':
        nextDisplayX -= step;
        break;
      case 'ArrowRight':
        nextDisplayX += step;
        break;
      case 'ArrowUp':
        nextDisplayY -= step;
        break;
      case 'ArrowDown':
        nextDisplayY += step;
        break;
      case 'Escape':
        onSelectPlayer(null);
        return;
      default:
        handled = false;
    }

    if (!handled) return;
    event.preventDefault();
    const clampedDisplay = clampPosition(nextDisplayX, nextDisplayY);
    const canonical = toCanonicalCoords(clampedDisplay.x, clampedDisplay.y, orientation);
    onMovePlayer(player.slotId, canonical.x, canonical.y);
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
          selectedSlotId && !readOnly && 'cursor-crosshair'
        )}
      >
        <PitchMarkings orientation={orientation} />

        {players.map((player) => {
          const display = toDisplayCoords(player.x, player.y, orientation);
          const isSelected = selectedSlotId === player.slotId;
          const isDragging = dragState?.slotId === player.slotId && dragState.hasMoved;
          const isGoalkeeper = player.role === 'GK';

          return (
            <button
              key={player.slotId}
              type="button"
              onPointerDown={(e) => handleMarkerPointerDown(e, player.slotId)}
              onPointerMove={handleMarkerPointerMove}
              onPointerUp={(e) => handleMarkerPointerUp(e, player.slotId)}
              onPointerCancel={handleMarkerPointerCancel}
              onKeyDown={(e) => handleMarkerKeyDown(e, player)}
              onClick={(e) => {
                e.stopPropagation();
                if (suppressNextClickRef.current) {
                  suppressNextClickRef.current = false;
                }
              }}
              style={{
                left: `${display.x}%`,
                top: `${display.y}%`,
                touchAction: readOnly ? 'auto' : 'none',
              }}
              aria-label={`${player.name}, shirt number ${player.shirtNumber}${
                player.role ? `, ${player.role}` : ''
              }${isSelected ? ', selected' : ''}`}
              aria-pressed={isSelected}
              className={cn(
                'group absolute -translate-x-1/2 -translate-y-1/2 flex flex-col items-center',
                'min-h-[44px] min-w-[44px] justify-center focus-visible:outline-none',
                !readOnly && 'cursor-grab active:cursor-grabbing',
                isDragging && 'z-20 scale-105',
                isSelected && !isDragging && 'z-10'
              )}
            >
              {/* Circular player badge */}
              <span
                className={cn(
                  'flex h-9 w-9 sm:h-10 sm:w-10 items-center justify-center rounded-full border text-sm sm:text-[15px] font-bold transition-shadow duration-150',
                  isGoalkeeper
                    ? 'bg-primary-subtle text-primary border-primary'
                    : 'bg-surface text-text-primary border-border',
                  isSelected && 'ring-3 ring-white shadow-md',
                  isDragging && 'shadow-lg ring-3 ring-white',
                  !isSelected && !isDragging && 'shadow-sm group-hover:shadow-md'
                )}
              >
                {player.shirtNumber}
              </span>

              {/* External readable player name */}
              <span
                className={cn(
                  'mt-0.5 max-w-[84px] truncate rounded-[4px] px-1.5 py-0.5 text-[11px] sm:text-xs font-semibold leading-tight',
                  'bg-text-primary/85 text-white shadow-xs'
                )}
              >
                {player.name}
              </span>
            </button>
          );
        })}
      </div>
    </div>
  );
}
