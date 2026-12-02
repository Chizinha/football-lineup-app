import { createId } from '@/lib/utils';
import type { Player, PositionCode, SharedSquadPlayer } from '@/types';
import { db } from './database';

export type SquadMergeStatus = 'new' | 'update' | 'conflict' | 'unchanged';

export type SquadMergeAction =
  | 'add'
  | 'update'
  | 'add-as-new'
  | 'skip';

export interface SquadMergeItem {
  /** Stable key for UI state tracking. */
  key: string;
  status: SquadMergeStatus;
  incoming: SharedSquadPlayer;
  localMatch?: Player;
  /** Human-readable summary of what differs or conflicts. */
  diffSummary: string;
  defaultAction: SquadMergeAction;
}

export interface SquadMergeResult {
  added: number;
  updated: number;
  skipped: number;
}

function normalizeName(name: string): string {
  return name.trim().toLowerCase();
}

function positionsEqual(a: PositionCode[] | undefined, b: PositionCode[] | undefined): boolean {
  const listA = a ?? [];
  const listB = b ?? [];
  if (listA.length !== listB.length) return false;
  return listA.every((pos, idx) => pos === listB[idx]);
}

function formatPositions(positions: PositionCode[] | undefined): string {
  return positions && positions.length > 0 ? positions.join(', ') : 'None';
}

/**
 * Compares incoming shared squad players against the local squad and produces
 * a per-player merge preview without modifying local data.
 */
export function buildSquadMergePreview(
  localPlayers: Player[],
  incomingPlayers: SharedSquadPlayer[]
): SquadMergeItem[] {
  const byNumber = new Map<number, Player>();
  const byName = new Map<string, Player>();

  for (const player of localPlayers) {
    if (!byNumber.has(player.shirtNumber)) {
      byNumber.set(player.shirtNumber, player);
    }
    const norm = normalizeName(player.name);
    if (norm && !byName.has(norm)) {
      byName.set(norm, player);
    }
  }

  return incomingPlayers.map((incoming, index) => {
    const key = `${index}-${incoming.shirtNumber}-${normalizeName(incoming.name)}`;
    const normName = normalizeName(incoming.name);
    const numberMatch = byNumber.get(incoming.shirtNumber);
    const nameMatch = byName.get(normName);

    // Exact match on both shirt number and name
    if (numberMatch && nameMatch && numberMatch.id === nameMatch.id) {
      const sameName = numberMatch.name.trim() === incoming.name.trim();
      const samePositions = positionsEqual(
        numberMatch.preferredPositions,
        incoming.preferredPositions
      );

      if (sameName && samePositions) {
        return {
          key,
          status: 'unchanged',
          incoming,
          localMatch: numberMatch,
          diffSummary: 'Matches your local squad',
          defaultAction: 'skip',
        };
      }

      const changes: string[] = [];
      if (!sameName) {
        changes.push(`Name: ${numberMatch.name} → ${incoming.name}`);
      }
      if (!samePositions) {
        changes.push(
          `Positions: ${formatPositions(numberMatch.preferredPositions)} → ${formatPositions(incoming.preferredPositions)}`
        );
      }

      return {
        key,
        status: 'update',
        incoming,
        localMatch: numberMatch,
        diffSummary: changes.join(' · '),
        defaultAction: 'update',
      };
    }

    // Same name, different shirt number
    if (nameMatch) {
      if (numberMatch && numberMatch.id !== nameMatch.id) {
        return {
          key,
          status: 'conflict',
          incoming,
          localMatch: nameMatch,
          diffSummary: `Wants #${incoming.shirtNumber} (currently used by ${numberMatch.name})`,
          defaultAction: 'skip',
        };
      }

      const changes: string[] = [
        `Number: #${nameMatch.shirtNumber} → #${incoming.shirtNumber}`,
      ];
      if (!positionsEqual(nameMatch.preferredPositions, incoming.preferredPositions)) {
        changes.push(
          `Positions: ${formatPositions(nameMatch.preferredPositions)} → ${formatPositions(incoming.preferredPositions)}`
        );
      }

      return {
        key,
        status: 'update',
        incoming,
        localMatch: nameMatch,
        diffSummary: changes.join(' · '),
        defaultAction: 'update',
      };
    }

    // Different name, same shirt number -> conflict
    if (numberMatch) {
      return {
        key,
        status: 'conflict',
        incoming,
        localMatch: numberMatch,
        diffSummary: `Shirt #${incoming.shirtNumber} is already used by ${numberMatch.name}`,
        defaultAction: 'skip',
      };
    }

    // Brand new player
    return {
      key,
      status: 'new',
      incoming,
      diffSummary:
        incoming.preferredPositions.length > 0
          ? `New player (${incoming.preferredPositions.join(', ')})`
          : 'New player',
      defaultAction: 'add',
    };
  });
}

/**
 * Applies selected per-player merge actions atomically to IndexedDB.
 * Local players not present in the shared squad are always preserved.
 */
export async function applySquadMerge(
  items: SquadMergeItem[],
  actions: Record<string, SquadMergeAction>
): Promise<SquadMergeResult> {
  let added = 0;
  let updated = 0;
  let skipped = 0;
  const now = new Date().toISOString();

  await db.transaction('rw', db.players, async () => {
    for (const item of items) {
      const action = actions[item.key] ?? item.defaultAction;
      if (action === 'skip') {
        skipped += 1;
        continue;
      }

      if (action === 'update' && item.localMatch) {
        const nextPlayer: Player = {
          ...item.localMatch,
          name: item.incoming.name.trim(),
          shirtNumber: item.incoming.shirtNumber,
          preferredPositions: [...item.incoming.preferredPositions],
          updatedAt: now,
        };
        delete nextPlayer.preferredPosition;
        await db.players.put(nextPlayer);
        updated += 1;
        continue;
      }

      if (action === 'add' || action === 'add-as-new') {
        const created: Player = {
          id: createId(),
          name: item.incoming.name.trim(),
          shirtNumber: item.incoming.shirtNumber,
          preferredPositions: [...item.incoming.preferredPositions],
          createdAt: now,
          updatedAt: now,
        };
        await db.players.add(created);
        added += 1;
        continue;
      }

      skipped += 1;
    }
  });

  return { added, updated, skipped };
}
