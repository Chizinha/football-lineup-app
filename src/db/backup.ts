import { FORMATIONS } from '@/formations/presets';
import type {
  BackupFileV1,
  FormationId,
  Lineup,
  LineupPlayer,
  LineupSubstitute,
  PitchOrientation,
  Player,
  PreferredPosition,
} from '@/types';
import { db } from './database';

const VALID_FORMATIONS = new Set<string>(FORMATIONS.map((f) => f.id));
const VALID_POSITIONS = new Set<string>(['GK', 'DEF', 'MID', 'FWD']);

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value);
}

function isValidPlayer(value: unknown): value is Player {
  if (!isRecord(value)) return false;
  if (typeof value.id !== 'string' || !value.id) return false;
  if (typeof value.name !== 'string' || !value.name.trim()) return false;
  if (
    typeof value.shirtNumber !== 'number' ||
    !Number.isInteger(value.shirtNumber) ||
    value.shirtNumber < 1 ||
    value.shirtNumber > 99
  ) {
    return false;
  }
  if (
    value.preferredPosition !== undefined &&
    (typeof value.preferredPosition !== 'string' ||
      !VALID_POSITIONS.has(value.preferredPosition))
  ) {
    return false;
  }
  return typeof value.createdAt === 'string' && typeof value.updatedAt === 'string';
}

function isValidLineupPlayer(value: unknown): value is LineupPlayer {
  if (!isRecord(value)) return false;
  if (typeof value.slotId !== 'string' || !value.slotId) return false;
  if (typeof value.name !== 'string') return false;
  if (
    typeof value.shirtNumber !== 'number' ||
    !Number.isInteger(value.shirtNumber) ||
    value.shirtNumber < 1 ||
    value.shirtNumber > 99
  ) {
    return false;
  }
  if (
    typeof value.x !== 'number' ||
    !Number.isFinite(value.x) ||
    value.x < 0 ||
    value.x > 100
  ) {
    return false;
  }
  if (
    typeof value.y !== 'number' ||
    !Number.isFinite(value.y) ||
    value.y < 0 ||
    value.y > 100
  ) {
    return false;
  }
  return true;
}

function isValidSubstitute(value: unknown): value is LineupSubstitute {
  if (!isRecord(value)) return false;
  if (typeof value.id !== 'string' || !value.id) return false;
  if (typeof value.name !== 'string') return false;
  if (
    typeof value.shirtNumber !== 'number' ||
    !Number.isInteger(value.shirtNumber) ||
    value.shirtNumber < 1 ||
    value.shirtNumber > 99
  ) {
    return false;
  }
  if (
    value.preferredPosition !== undefined &&
    (typeof value.preferredPosition !== 'string' ||
      !VALID_POSITIONS.has(value.preferredPosition as PreferredPosition))
  ) {
    return false;
  }
  return true;
}

function isValidLineup(value: unknown): value is Lineup {
  if (!isRecord(value)) return false;
  if (typeof value.id !== 'string' || !value.id) return false;
  if (typeof value.name !== 'string' || !value.name.trim()) return false;
  if (
    typeof value.formation !== 'string' ||
    !VALID_FORMATIONS.has(value.formation as FormationId)
  ) {
    return false;
  }
  if (
    value.pitchOrientation !== 'vertical' &&
    value.pitchOrientation !== 'horizontal'
  ) {
    return false;
  }
  if (
    !Array.isArray(value.startingPlayers) ||
    value.startingPlayers.length > 11 ||
    !value.startingPlayers.every(isValidLineupPlayer)
  ) {
    return false;
  }
  if (
    !Array.isArray(value.substitutes) ||
    !value.substitutes.every(isValidSubstitute)
  ) {
    return false;
  }
  return typeof value.createdAt === 'string' && typeof value.updatedAt === 'string';
}

export async function exportBackup(): Promise<BackupFileV1> {
  const [players, lineups] = await Promise.all([
    db.players.toArray(),
    db.lineups.toArray(),
  ]);
  return {
    version: 1,
    exportedAt: new Date().toISOString(),
    players,
    lineups,
  };
}

export function parseAndValidateBackup(rawJson: string): BackupFileV1 {
  let parsed: unknown;
  try {
    parsed = JSON.parse(rawJson);
  } catch {
    throw new Error('The selected file is not valid JSON.');
  }

  if (!isRecord(parsed)) {
    throw new Error('Invalid backup file format.');
  }

  if (parsed.version !== 1) {
    throw new Error(
      `Unsupported backup version (${String(parsed.version ?? 'unknown')}).`
    );
  }

  if (!Array.isArray(parsed.players) || !parsed.players.every(isValidPlayer)) {
    throw new Error('Backup contains invalid player records.');
  }

  if (!Array.isArray(parsed.lineups) || !parsed.lineups.every(isValidLineup)) {
    throw new Error('Backup contains invalid lineup records.');
  }

  return {
    version: 1,
    exportedAt:
      typeof parsed.exportedAt === 'string'
        ? parsed.exportedAt
        : new Date().toISOString(),
    players: parsed.players,
    lineups: parsed.lineups.map((l) => ({
      ...l,
      pitchOrientation: l.pitchOrientation as PitchOrientation,
    })),
  };
}

export async function restoreBackup(backup: BackupFileV1): Promise<void> {
  await db.transaction('rw', db.players, db.lineups, async () => {
    await db.players.clear();
    await db.lineups.clear();
    if (backup.players.length > 0) {
      await db.players.bulkAdd(backup.players);
    }
    if (backup.lineups.length > 0) {
      await db.lineups.bulkAdd(backup.lineups);
    }
  });
}
