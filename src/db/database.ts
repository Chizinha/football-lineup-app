import Dexie, { type Table } from 'dexie';
import { createId } from '@/lib/utils';
import type { Lineup, Player, PreferredPosition } from '@/types';

export class FootballLineupDatabase extends Dexie {
  players!: Table<Player, string>;
  lineups!: Table<Lineup, string>;

  constructor(name = 'football-lineup-planner') {
    super(name);
    this.version(1).stores({
      players: 'id, name, shirtNumber, preferredPosition, updatedAt',
      lineups: 'id, name, formation, updatedAt',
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
  preferredPosition?: PreferredPosition;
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
    preferredPosition: input.preferredPosition,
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
    preferredPosition: input.preferredPosition,
    updatedAt: new Date().toISOString(),
  };
  await db.players.put(updated);
  return updated;
}

export async function deletePlayer(id: string): Promise<void> {
  await db.players.delete(id);
}

export async function listLineups(): Promise<Lineup[]> {
  const items = await db.lineups.orderBy('updatedAt').reverse().toArray();
  return items;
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
