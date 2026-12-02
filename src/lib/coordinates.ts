import type { LineupPlayer, PitchOrientation } from '@/types';

export const PITCH_MIN_COORD = 5;
export const PITCH_MAX_COORD = 95;

/**
 * Proportional 11-a-side grid matching the 68m x 105m pitch aspect ratio
 * (26 / 40 = 0.65 vs 68 / 105 = 0.6476 -> near-square cells).
 * Even counts ensure exact center lines at x=50% (col 13) and y=50% (row 20).
 */
export const PITCH_GRID_COLS = 26;
export const PITCH_GRID_ROWS = 40;

const MIN_GRID_COL = Math.ceil((PITCH_MIN_COORD / 100) * PITCH_GRID_COLS);
const MAX_GRID_COL = Math.floor((PITCH_MAX_COORD / 100) * PITCH_GRID_COLS);
const MIN_GRID_ROW = Math.ceil((PITCH_MIN_COORD / 100) * PITCH_GRID_ROWS);
const MAX_GRID_ROW = Math.floor((PITCH_MAX_COORD / 100) * PITCH_GRID_ROWS);

export interface Point2D {
  x: number;
  y: number;
}

function roundTo1Decimal(value: number): number {
  return Math.round(value * 10) / 10;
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
 * Converts a grid cell (col, row) to canonical 0-100 coordinates.
 */
export function gridCellToCoord(col: number, row: number): Point2D {
  const safeCol = Math.min(MAX_GRID_COL, Math.max(MIN_GRID_COL, Math.round(col)));
  const safeRow = Math.min(MAX_GRID_ROW, Math.max(MIN_GRID_ROW, Math.round(row)));
  return {
    x: roundTo1Decimal((safeCol / PITCH_GRID_COLS) * 100),
    y: roundTo1Decimal((safeRow / PITCH_GRID_ROWS) * 100),
  };
}

/**
 * Snaps canonical vertical coordinates (0-100) to the nearest proportional
 * 26x40 pitch grid intersection within safe pitch boundaries.
 */
export function snapToPitchGrid(canonicalX: number, canonicalY: number): Point2D {
  const safeX = clampCoord(canonicalX);
  const safeY = clampCoord(canonicalY);

  const rawCol = Math.round((safeX / 100) * PITCH_GRID_COLS);
  const rawRow = Math.round((safeY / 100) * PITCH_GRID_ROWS);

  return gridCellToCoord(rawCol, rawRow);
}

/**
 * Returns the exact grid cell (col, row) if canonical coordinates match a grid intersection,
 * or null if they are off-grid.
 */
export function coordToGridCell(
  canonicalX: number,
  canonicalY: number
): { col: number; row: number } | null {
  const col = Math.round((canonicalX / 100) * PITCH_GRID_COLS);
  const row = Math.round((canonicalY / 100) * PITCH_GRID_ROWS);
  if (
    col < MIN_GRID_COL ||
    col > MAX_GRID_COL ||
    row < MIN_GRID_ROW ||
    row > MAX_GRID_ROW
  ) {
    return null;
  }
  const snapped = gridCellToCoord(col, row);
  if (
    Math.abs(snapped.x - roundTo1Decimal(canonicalX)) < 0.05 &&
    Math.abs(snapped.y - roundTo1Decimal(canonicalY)) < 0.05
  ) {
    return { col, row };
  }
  return null;
}

/**
 * Steps a canonical coordinate by a number of grid cells in display space
 * (for accessible keyboard nudging on the proportional grid).
 */
export function stepOnPitchGrid(
  canonicalX: number,
  canonicalY: number,
  deltaDisplayCols: number,
  deltaDisplayRows: number,
  orientation: PitchOrientation
): Point2D {
  const stepX =
    orientation === 'vertical'
      ? (deltaDisplayCols / PITCH_GRID_COLS) * 100
      : (-deltaDisplayRows / PITCH_GRID_COLS) * 100;
  const stepY =
    orientation === 'vertical'
      ? (deltaDisplayRows / PITCH_GRID_ROWS) * 100
      : (deltaDisplayCols / PITCH_GRID_ROWS) * 100;

  return snapToPitchGrid(canonicalX + stepX, canonicalY + stepY);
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
