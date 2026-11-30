import type {
  LegacyPreferredPosition,
  PositionCode,
  PositionFamiliarity,
} from '@/types';

export interface PositionMeta {
  code: PositionCode;
  label: string;
  line: 'GK' | 'DEF' | 'MID' | 'FWD';
}

export const POSITION_METADATA: readonly PositionMeta[] = [
  { code: 'GK', label: 'Goalkeeper', line: 'GK' },
  { code: 'LB', label: 'Left Back', line: 'DEF' },
  { code: 'CB', label: 'Centre Back', line: 'DEF' },
  { code: 'RB', label: 'Right Back', line: 'DEF' },
  { code: 'LWB', label: 'Left Wing-Back', line: 'DEF' },
  { code: 'RWB', label: 'Right Wing-Back', line: 'DEF' },
  { code: 'CDM', label: 'Defensive Midfielder', line: 'MID' },
  { code: 'LM', label: 'Left Midfielder', line: 'MID' },
  { code: 'CM', label: 'Central Midfielder', line: 'MID' },
  { code: 'RM', label: 'Right Midfielder', line: 'MID' },
  { code: 'CAM', label: 'Attacking Midfielder', line: 'MID' },
  { code: 'LW', label: 'Left Winger', line: 'FWD' },
  { code: 'RW', label: 'Right Winger', line: 'FWD' },
  { code: 'ST', label: 'Striker', line: 'FWD' },
] as const;

export const VALID_POSITION_CODES = new Set<PositionCode>(
  POSITION_METADATA.map((p) => p.code)
);

export function isPositionCode(value: unknown): value is PositionCode {
  return typeof value === 'string' && VALID_POSITION_CODES.has(value as PositionCode);
}

export function getPositionLabel(code: PositionCode): string {
  return POSITION_METADATA.find((p) => p.code === code)?.label ?? code;
}

/**
 * Converts a legacy single bucket position into an ordered PositionCode array.
 */
export function migrateLegacyPosition(
  legacy?: LegacyPreferredPosition | string
): PositionCode[] {
  switch (legacy) {
    case 'GK':
      return ['GK'];
    case 'DEF':
      return ['CB'];
    case 'MID':
      return ['CM'];
    case 'FWD':
      return ['ST'];
    default:
      return isPositionCode(legacy) ? [legacy] : [];
  }
}

/**
 * Resolves a Football Manager tactical role from canonical vertical pitch coordinates (0-100).
 * y=0 is top attacking goal, y=100 is bottom own goal.
 */
export function resolveRoleFromCoords(x: number, y: number): PositionCode {
  // Goalkeeper zone (deep central own penalty box)
  if (y >= 84 && x >= 30 && x <= 70) {
    return 'GK';
  }

  // Defensive line (including deep wide corners outside the GK box)
  if (y >= 68) {
    if (x < 27) return 'LB';
    if (x > 73) return 'RB';
    return 'CB';
  }

  // Wing-back / Defensive Midfield band
  if (y >= 56) {
    if (x < 27) return 'LWB';
    if (x > 73) return 'RWB';
    return 'CDM';
  }

  // Central / Wide Midfield band
  if (y >= 40) {
    if (x < 27) return 'LM';
    if (x > 73) return 'RM';
    return 'CM';
  }

  // Attacking Midfield / Winger band
  if (y >= 25) {
    if (x < 28) return 'LW';
    if (x > 72) return 'RW';
    return 'CAM';
  }

  // Forward / Striker line (wide touchline forwards stay wingers)
  if (x < 24) return 'LW';
  if (x > 76) return 'RW';
  return 'ST';
}

/**
 * Normalizes a preset/legacy role string (e.g. 'LCB', 'RCM', 'LST') into a canonical PositionCode.
 */
export function normalizeRoleCode(role?: string): PositionCode | undefined {
  if (!role) return undefined;
  if (isPositionCode(role)) return role;
  const upper = role.toUpperCase();
  if (upper.includes('GK')) return 'GK';
  if (upper.includes('LWB')) return 'LWB';
  if (upper.includes('RWB')) return 'RWB';
  if (upper === 'LB') return 'LB';
  if (upper === 'RB') return 'RB';
  if (upper.includes('CB')) return 'CB';
  if (upper.includes('DM')) return 'CDM';
  if (upper === 'LM') return 'LM';
  if (upper === 'RM') return 'RM';
  if (upper.includes('AM') && upper.startsWith('L')) return 'LW';
  if (upper.includes('AM') && upper.startsWith('R')) return 'RW';
  if (upper.includes('AM')) return 'CAM';
  if (upper.includes('CM')) return 'CM';
  if (upper === 'LW') return 'LW';
  if (upper === 'RW') return 'RW';
  if (upper.includes('ST') || upper.includes('FW')) return 'ST';
  return undefined;
}

/**
 * Evaluates Football Manager-style position familiarity for a player placed in `slotRole`.
 */
export function getPositionFamiliarity(
  preferredPositions: PositionCode[] | undefined,
  slotRole: PositionCode | undefined
): PositionFamiliarity {
  if (!slotRole || !preferredPositions || preferredPositions.length === 0) {
    return 'unknown';
  }
  const index = preferredPositions.indexOf(slotRole);
  if (index === 0) return 'natural';
  if (index > 0) return 'accomplished';
  return 'out-of-position';
}

/**
 * Compatible / adjacent tactical roles used as secondary fallback during auto-placement.
 */
export const COMPATIBLE_ROLES: Record<PositionCode, readonly PositionCode[]> = {
  GK: [],
  LB: ['LWB', 'LM', 'CB'],
  CB: ['CDM', 'LB', 'RB'],
  RB: ['RWB', 'RM', 'CB'],
  LWB: ['LB', 'LM', 'LW'],
  RWB: ['RB', 'RM', 'RW'],
  CDM: ['CM', 'CB'],
  LM: ['LW', 'LWB', 'LB', 'CM'],
  CM: ['CDM', 'CAM', 'LM', 'RM'],
  RM: ['RW', 'RWB', 'RB', 'CM'],
  CAM: ['CM', 'ST', 'LW', 'RW'],
  LW: ['LM', 'CAM', 'ST', 'RW'],
  RW: ['RM', 'CAM', 'ST', 'LW'],
  ST: ['CAM', 'LW', 'RW'],
};
