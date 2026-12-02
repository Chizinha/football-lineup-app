import { FORMATIONS } from '@/formations/presets';
import {
  isPositionCode,
  migrateLegacyPosition,
  normalizeRoleCode,
} from '@/formations/roles';
import type {
  BackupFileV2,
  CustomFormation,
  FormationId,
  FormationSlot,
  Lineup,
  LineupPlayer,
  LineupSubstitute,
  PitchOrientation,
  Player,
  PositionCode,
} from '@/types';
import { db } from './database';

const VALID_FORMATIONS = new Set<string>(FORMATIONS.map((f) => f.id));

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value);
}

function isValidShirtNumber(value: unknown): value is number {
  return (
    typeof value === 'number' &&
    Number.isInteger(value) &&
    value >= 1 &&
    value <= 99
  );
}

function parsePositionsList(value: unknown): PositionCode[] | null {
  if (!Array.isArray(value)) return null;
  const result: PositionCode[] = [];
  for (const item of value) {
    if (!isPositionCode(item)) return null;
    if (!result.includes(item)) result.push(item);
  }
  return result;
}

function parseAndUpgradePlayer(value: unknown): Player | null {
  if (!isRecord(value)) return null;
  if (typeof value.id !== 'string' || !value.id) return null;
  if (typeof value.name !== 'string' || !value.name.trim()) return null;
  if (!isValidShirtNumber(value.shirtNumber)) return null;
  if (typeof value.createdAt !== 'string' || typeof value.updatedAt !== 'string') {
    return null;
  }

  let preferredPositions: PositionCode[] = [];
  if (value.preferredPositions !== undefined) {
    const parsed = parsePositionsList(value.preferredPositions);
    if (!parsed) return null;
    preferredPositions = parsed;
  } else if (value.preferredPosition !== undefined) {
    if (typeof value.preferredPosition !== 'string') return null;
    preferredPositions = migrateLegacyPosition(value.preferredPosition);
  }

  return {
    id: value.id,
    name: value.name.trim(),
    shirtNumber: value.shirtNumber,
    preferredPositions,
    createdAt: value.createdAt,
    updatedAt: value.updatedAt,
  };
}

function parseLineupPlayer(value: unknown): LineupPlayer | null {
  if (!isRecord(value)) return null;
  if (typeof value.slotId !== 'string' || !value.slotId) return null;
  if (typeof value.name !== 'string') return null;

  const isEmpty = value.isEmpty === true;
  if (!isEmpty && !isValidShirtNumber(value.shirtNumber)) {
    return null;
  }
  if (isEmpty && value.shirtNumber !== undefined && !isValidShirtNumber(value.shirtNumber)) {
    return null;
  }
  if (
    typeof value.x !== 'number' ||
    !Number.isFinite(value.x) ||
    value.x < 0 ||
    value.x > 100
  ) {
    return null;
  }
  if (
    typeof value.y !== 'number' ||
    !Number.isFinite(value.y) ||
    value.y < 0 ||
    value.y > 100
  ) {
    return null;
  }

  const normalizedRole =
    typeof value.role === 'string' ? normalizeRoleCode(value.role) : undefined;

  return {
    slotId: value.slotId,
    ...(typeof value.playerId === 'string' ? { playerId: value.playerId } : {}),
    ...(isEmpty ? { isEmpty: true } : { isEmpty: false }),
    name: value.name,
    ...(typeof value.shirtNumber === 'number' ? { shirtNumber: value.shirtNumber } : {}),
    x: value.x,
    y: value.y,
    ...(normalizedRole ? { role: normalizedRole } : {}),
  };
}

function parseSubstitute(value: unknown): LineupSubstitute | null {
  if (!isRecord(value)) return null;
  if (typeof value.id !== 'string' || !value.id) return null;
  if (typeof value.name !== 'string') return null;
  if (!isValidShirtNumber(value.shirtNumber)) return null;

  let preferredPositions: PositionCode[] | undefined;
  if (value.preferredPositions !== undefined) {
    const parsed = parsePositionsList(value.preferredPositions);
    if (!parsed) return null;
    preferredPositions = parsed;
  } else if (typeof value.preferredPosition === 'string') {
    preferredPositions = migrateLegacyPosition(value.preferredPosition);
  }

  return {
    id: value.id,
    ...(typeof value.playerId === 'string' ? { playerId: value.playerId } : {}),
    name: value.name,
    shirtNumber: value.shirtNumber,
    ...(preferredPositions ? { preferredPositions } : {}),
  };
}

function parseLineup(value: unknown): Lineup | null {
  if (!isRecord(value)) return null;
  if (typeof value.id !== 'string' || !value.id) return null;
  if (typeof value.name !== 'string' || !value.name.trim()) return null;
  if (
    typeof value.formation !== 'string' ||
    (!VALID_FORMATIONS.has(value.formation) && !value.formation.startsWith('custom-'))
  ) {
    return null;
  }
  if (
    value.pitchOrientation !== 'vertical' &&
    value.pitchOrientation !== 'horizontal'
  ) {
    return null;
  }
  if (!Array.isArray(value.startingPlayers) || value.startingPlayers.length > 11) {
    return null;
  }
  const startingPlayers: LineupPlayer[] = [];
  for (const item of value.startingPlayers) {
    const parsed = parseLineupPlayer(item);
    if (!parsed) return null;
    startingPlayers.push(parsed);
  }

  if (!Array.isArray(value.substitutes)) return null;
  const substitutes: LineupSubstitute[] = [];
  for (const sub of value.substitutes) {
    const parsed = parseSubstitute(sub);
    if (!parsed) return null;
    substitutes.push(parsed);
  }

  if (typeof value.createdAt !== 'string' || typeof value.updatedAt !== 'string') {
    return null;
  }

  return {
    id: value.id,
    name: value.name.trim(),
    ...(typeof value.opponent === 'string' ? { opponent: value.opponent } : {}),
    ...(typeof value.matchDate === 'string' ? { matchDate: value.matchDate } : {}),
    formation: value.formation as FormationId,
    pitchOrientation: value.pitchOrientation as PitchOrientation,
    startingPlayers,
    substitutes,
    ...(typeof value.notes === 'string' ? { notes: value.notes } : {}),
    createdAt: value.createdAt,
    updatedAt: value.updatedAt,
  };
}

function parseCustomFormation(value: unknown): CustomFormation | null {
  if (!isRecord(value)) return null;
  if (typeof value.id !== 'string' || !value.id.startsWith('custom-')) return null;
  if (typeof value.label !== 'string' || !value.label.trim()) return null;
  if (!Array.isArray(value.slots) || value.slots.length !== 11) return null;
  if (typeof value.createdAt !== 'string' || typeof value.updatedAt !== 'string') {
    return null;
  }

  const slots: FormationSlot[] = [];
  for (const rawSlot of value.slots) {
    if (!isRecord(rawSlot)) return null;
    if (
      typeof rawSlot.x !== 'number' ||
      !Number.isFinite(rawSlot.x) ||
      rawSlot.x < 0 ||
      rawSlot.x > 100 ||
      typeof rawSlot.y !== 'number' ||
      !Number.isFinite(rawSlot.y) ||
      rawSlot.y < 0 ||
      rawSlot.y > 100
    ) {
      return null;
    }
    const role = typeof rawSlot.role === 'string' ? normalizeRoleCode(rawSlot.role) : undefined;
    if (!role) return null;
    slots.push({
      role,
      isGoalkeeper: rawSlot.isGoalkeeper === true || role === 'GK',
      x: rawSlot.x,
      y: rawSlot.y,
    });
  }

  return {
    id: value.id as `custom-${string}`,
    label: value.label.trim().slice(0, 32),
    slots,
    createdAt: value.createdAt,
    updatedAt: value.updatedAt,
  };
}

export async function exportBackup(): Promise<BackupFileV2> {
  const [players, lineups, customFormations] = await Promise.all([
    db.players.toArray(),
    db.lineups.toArray(),
    db.customFormations.toArray(),
  ]);
  return {
    version: 2,
    exportedAt: new Date().toISOString(),
    players,
    lineups,
    ...(customFormations.length > 0 ? { customFormations } : {}),
  };
}

export function parseAndValidateBackup(rawJson: string): BackupFileV2 {
  let parsed: unknown;
  try {
    parsed = JSON.parse(rawJson);
  } catch {
    throw new Error('The selected file is not valid JSON.');
  }

  if (!isRecord(parsed)) {
    throw new Error('Invalid backup file format.');
  }

  if (parsed.version !== 1 && parsed.version !== 2) {
    throw new Error(
      `Unsupported backup version (${String(parsed.version ?? 'unknown')}).`
    );
  }

  if (!Array.isArray(parsed.players)) {
    throw new Error('Backup contains invalid player records.');
  }
  const players: Player[] = [];
  for (const rawPlayer of parsed.players) {
    const valid = parseAndUpgradePlayer(rawPlayer);
    if (!valid) {
      throw new Error('Backup contains invalid player records.');
    }
    players.push(valid);
  }

  if (!Array.isArray(parsed.lineups)) {
    throw new Error('Backup contains invalid lineup records.');
  }
  const lineups: Lineup[] = [];
  for (const rawLineup of parsed.lineups) {
    const valid = parseLineup(rawLineup);
    if (!valid) {
      throw new Error('Backup contains invalid lineup records.');
    }
    lineups.push(valid);
  }

  let customFormations: CustomFormation[] | undefined;
  if (parsed.customFormations !== undefined) {
    if (!Array.isArray(parsed.customFormations)) {
      throw new Error('Backup contains invalid custom formation records.');
    }
    customFormations = [];
    for (const rawFormation of parsed.customFormations) {
      const valid = parseCustomFormation(rawFormation);
      if (!valid) {
        throw new Error('Backup contains invalid custom formation records.');
      }
      customFormations.push(valid);
    }
  }

  return {
    version: 2,
    exportedAt:
      typeof parsed.exportedAt === 'string'
        ? parsed.exportedAt
        : new Date().toISOString(),
    players,
    lineups,
    ...(customFormations && customFormations.length > 0 ? { customFormations } : {}),
  };
}

export async function restoreBackup(backup: BackupFileV2): Promise<void> {
  await db.transaction('rw', db.players, db.lineups, db.customFormations, async () => {
    await db.players.clear();
    await db.lineups.clear();
    await db.customFormations.clear();
    if (backup.players.length > 0) {
      await db.players.bulkAdd(backup.players);
    }
    if (backup.lineups.length > 0) {
      await db.lineups.bulkAdd(backup.lineups);
    }
    if (backup.customFormations && backup.customFormations.length > 0) {
      await db.customFormations.bulkAdd(backup.customFormations);
    }
  });
}
