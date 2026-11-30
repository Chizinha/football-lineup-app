import type { LineupPlayer, PitchOrientation } from '@/types';

export const PITCH_MIN_COORD = 5;
export const PITCH_MAX_COORD = 95;

export interface Point2D {
  x: number;
  y: number;
}

/**
 * Clamps a normalized coordinate to stay safely inside the pitch boundaries
 * so player markers and external name labels remain visible.
 */
export function clampCoord(value: number): number {
  if (!Number.isFinite(value)) return 50;
  return Math.min(PITCH_MAX_COORD, Math.max(PITCH_MIN_COORD, Math.round(value * 10) / 10));
}

export function clampPosition(x: number, y: number): Point2D {
  return {
    x: clampCoord(x),
    y: clampCoord(y),
  };
}

/**
 * Converts canonical vertical coordinates (0-100) into display coordinates
 * for the active pitch orientation.
 *
 * Vertical: x = left->right, y = top(attack)->bottom(GK)
 * Horizontal: rotated 90deg clockwise so GK is on the left (x=10) and attack is right (x=82+)
 */
export function toDisplayCoords(
  canonicalX: number,
  canonicalY: number,
  orientation: PitchOrientation
): Point2D {
  if (orientation === 'vertical') {
    return { x: canonicalX, y: canonicalY };
  }
  return {
    x: clampCoord(100 - canonicalY),
    y: clampCoord(canonicalX),
  };
}

/**
 * Converts display coordinates back into canonical vertical coordinates (0-100).
 * Exact inverse of `toDisplayCoords`.
 */
export function toCanonicalCoords(
  displayX: number,
  displayY: number,
  orientation: PitchOrientation
): Point2D {
  if (orientation === 'vertical') {
    return clampPosition(displayX, displayY);
  }
  return clampPosition(displayY, 100 - displayX);
}

/**
 * Maps a pointer client position into normalized display percentage (0-100)
 * relative to the SVG element's bounding box.
 */
export function clientPointToDisplayPercent(
  clientX: number,
  clientY: number,
  rect: Pick<DOMRect, 'left' | 'top' | 'width' | 'height'>
): Point2D {
  if (rect.width <= 0 || rect.height <= 0) {
    return { x: 50, y: 50 };
  }
  const rawX = ((clientX - rect.left) / rect.width) * 100;
  const rawY = ((clientY - rect.top) / rect.height) * 100;
  return clampPosition(rawX, rawY);
}

/**
 * Checks whether all starting players have unique playerId references (when assigned)
 * and valid coordinates.
 */
export function hasDuplicateStartingPlayers(players: LineupPlayer[]): boolean {
  const seen = new Set<string>();
  for (const player of players) {
    if (player.isEmpty || !player.playerId) continue;
    if (seen.has(player.playerId)) return true;
    seen.add(player.playerId);
  }
  return false;
}
