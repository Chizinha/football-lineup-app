import Dexie, { type Table } from 'dexie';
import {
  migrateLegacyPosition,
  normalizeRoleCode,
  resolveRoleFromCoords,
} from '@/formations/roles';
import { snapToPitchGrid } from '@/lib/coordinates';
import { createId } from '@/lib/utils';
import type {
  CustomFormation,
  Lineup,
  LineupPlayer,
  Player,
  PositionCode,
} from '@/types';

export class FootballLineupDatabase extends Dexie {
  players!: Table<Player, string>;
  lineups!: Table<Lineup, string>;
  customFormations!: Table<CustomFormation, string>;

  constructor(name = 'football-lineup-planner') {
    super(name);
    this.version(1).stores({
      players: 'id, name, shirtNumber, preferredPosition, updatedAt',
      lineups: 'id, name, formation, updatedAt',
    });

    this.version(2)
      .stores({
        players: 'id, name, shirtNumber, updatedAt',
        lineups: 'id, name, formation, updatedAt',
      })
      .upgrade(async (tx) => {
        await tx
          .table('players')
          .toCollection()
          .modify((player: Record<string, unknown>) => {
            if (!Array.isArray(player.preferredPositions)) {
              player.preferredPositions = migrateLegacyPosition(
                typeof player.preferredPosition === 'string'
                  ? player.preferredPosition
                  : undefined
              );
            }
            delete player.preferredPosition;
          });

        await tx
          .table('lineups')
          .toCollection()
          .modify((lineup: Record<string, unknown>) => {
            if (Array.isArray(lineup.startingPlayers)) {
              lineup.startingPlayers = lineup.startingPlayers.map((slot) => {
                if (typeof slot !== 'object' || slot === null) return slot;
                const record = slot as Record<string, unknown>;
                const normalizedRole =
                  typeof record.role === 'string'
                    ? normalizeRoleCode(record.role)
                    : undefined;
                return {
                  ...record,
                  ...(normalizedRole ? { role: normalizedRole } : {}),
                };
              });
            }
          });
      });

    this.version(3).stores({
      players: 'id, name, shirtNumber, updatedAt',
      lineups: 'id, name, formation, updatedAt',
      customFormations: 'id, label, updatedAt',
    });
  }
}

export const db = new FootballLineupDatabase();

export function isIndexedDBSupported(): boolean {
  return typeof indexedDB !== 'undefined';
}

export interface PlayerInput {
  name: string;
  shirtNumber: number;
  preferredPositions?: PositionCode[];
}

export async function listPlayers(): Promise<Player[]> {
  return db.players.orderBy('shirtNumber').toArray();
}

export async function addPlayer(input: PlayerInput): Promise<Player> {
  const now = new Date().toISOString();
  const player: Player = {
    id: createId(),
    name: input.name.trim(),
    shirtNumber: input.shirtNumber,
    preferredPositions: input.preferredPositions ?? [],
    createdAt: now,
    updatedAt: now,
  };
  await db.players.add(player);
  return player;
}

export async function updatePlayer(id: string, input: PlayerInput): Promise<Player> {
  const existing = await db.players.get(id);
  if (!existing) {
    throw new Error('Player not found.');
  }
  const updated: Player = {
    ...existing,
    name: input.name.trim(),
    shirtNumber: input.shirtNumber,
    preferredPositions: input.preferredPositions ?? [],
    createdAt: existing.createdAt,
    updatedAt: new Date().toISOString(),
  };
  delete updated.preferredPosition;
  await db.players.put(updated);
  return updated;
}

export async function deletePlayer(id: string): Promise<void> {
  await db.players.delete(id);
}

export async function listLineups(): Promise<Lineup[]> {
  return db.lineups.orderBy('updatedAt').reverse().toArray();
}

export async function getLineup(id: string): Promise<Lineup | undefined> {
  return db.lineups.get(id);
}

export async function saveLineup(
  lineup: Omit<Lineup, 'id' | 'createdAt' | 'updatedAt'> & {
    id?: string;
    createdAt?: string;
  }
): Promise<Lineup> {
  const now = new Date().toISOString();
  const existing = lineup.id ? await db.lineups.get(lineup.id) : undefined;
  const record: Lineup = {
    ...lineup,
    id: lineup.id ?? createId(),
    name: lineup.name.trim() || 'Untitled Lineup',
    opponent: lineup.opponent?.trim() || undefined,
    matchDate: lineup.matchDate?.trim() || undefined,
    notes: lineup.notes?.trim() || undefined,
    createdAt: existing?.createdAt ?? lineup.createdAt ?? now,
    updatedAt: now,
  };
  await db.lineups.put(record);
  return record;
}

export async function duplicateLineup(id: string): Promise<Lineup> {
  const existing = await db.lineups.get(id);
  if (!existing) {
    throw new Error('Lineup not found.');
  }
  const now = new Date().toISOString();
  const copy: Lineup = {
    ...existing,
    id: createId(),
    name: `${existing.name} (Copy)`,
    startingPlayers: existing.startingPlayers.map((p) => ({
      ...p,
      slotId: createId(),
    })),
    substitutes: existing.substitutes.map((s) => ({
      ...s,
      id: createId(),
    })),
    createdAt: now,
    updatedAt: now,
  };
  await db.lineups.add(copy);
  return copy;
}

export async function renameLineup(id: string, name: string): Promise<void> {
  const trimmed = name.trim();
  if (!trimmed) {
    throw new Error('Lineup name cannot be empty.');
  }
  await db.lineups.update(id, {
    name: trimmed,
    updatedAt: new Date().toISOString(),
  });
}

export async function deleteLineup(id: string): Promise<void> {
  await db.lineups.delete(id);
}

export async function listCustomFormations(): Promise<CustomFormation[]> {
  return db.customFormations.orderBy('updatedAt').toArray();
}

export async function saveCustomFormation(
  label: string,
  startingPlayers: LineupPlayer[]
): Promise<CustomFormation> {
  const trimmed = label.trim().slice(0, 32);
  if (!trimmed) {
    throw new Error('Formation name cannot be empty.');
  }
  if (startingPlayers.length !== 11) {
    throw new Error('Custom formations require exactly 11 pitch positions.');
  }

  const now = new Date().toISOString();
  const slots = startingPlayers.map((player) => {
    const snapped = snapToPitchGrid(player.x, player.y);
    const role = player.role ?? resolveRoleFromCoords(snapped.x, snapped.y);
    return {
      role,
      isGoalkeeper: role === 'GK',
      x: snapped.x,
      y: snapped.y,
    };
  });

  const record: CustomFormation = {
    id: `custom-${createId()}`,
    label: trimmed,
    slots,
    createdAt: now,
    updatedAt: now,
  };
  await db.customFormations.add(record);
  return record;
}

export async function deleteCustomFormation(id: string): Promise<void> {
  await db.customFormations.delete(id);
}
