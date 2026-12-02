import type {
  LineupPlayer,
  LineupSubstitute,
  Player,
  PositionCode,
} from '@/types';
import { COMPATIBLE_ROLES, resolveRoleFromCoords } from './roles';

export interface AutoPlacementResult {
  slotId: string;
  slotRole: PositionCode;
  matchType: 'primary' | 'secondary' | 'compatible' | 'fallback';
}

function getSlotRole(slot: LineupPlayer): PositionCode {
  return slot.role ?? resolveRoleFromCoords(slot.x, slot.y);
}

/**
 * Scores how well a player fits a tactical slot (higher = better, 0 = unsuitable).
 * Non-goalkeepers receive 0 for GK slots unless `allowOutfieldInGk` is enabled.
 */
export function scorePlayerForSlot(
  player: Player,
  slotRole: PositionCode,
  allowOutfieldInGk = false
): number {
  const prefs = player.preferredPositions ?? [];
  const prefIndex = prefs.indexOf(slotRole);
  if (prefIndex === 0) return 1000;
  if (prefIndex > 0) return Math.max(500, 850 - prefIndex * 100);

  if (slotRole === 'GK' && !allowOutfieldInGk) {
    return 0;
  }

  // Compatible adjacent position
  for (let i = 0; i < prefs.length; i++) {
    const pref = prefs[i]!;
    if (COMPATIBLE_ROLES[pref]?.includes(slotRole)) {
      return Math.max(150, 300 - i * 40);
    }
  }

  // Generic outfield fallback
  return slotRole === 'GK' ? 1 : 20;
}

/**
 * Finds the best free (empty) starting XI slot for a single squad player
 * when no slot is currently highlighted.
 */
export function findBestFreeSlotForPlayer(
  player: Player,
  startingPlayers: LineupPlayer[]
): AutoPlacementResult | null {
  const emptySlots = startingPlayers.filter((s) => s.isEmpty);
  if (emptySlots.length === 0) return null;

  const prefs = player.preferredPositions ?? [];

  // 1. Check preferred positions in priority order (index 0 first, then 1, 2, ...)
  for (let i = 0; i < prefs.length; i++) {
    const pref = prefs[i]!;
    const match = emptySlots.find((s) => getSlotRole(s) === pref);
    if (match) {
      return {
        slotId: match.slotId,
        slotRole: getSlotRole(match),
        matchType: i === 0 ? 'primary' : 'secondary',
      };
    }
  }

  // 2. Check compatible adjacent positions in priority order
  for (const pref of prefs) {
    const compatibles = COMPATIBLE_ROLES[pref] ?? [];
    for (const compat of compatibles) {
      const match = emptySlots.find((s) => getSlotRole(s) === compat);
      if (match) {
        return {
          slotId: match.slotId,
          slotRole: getSlotRole(match),
          matchType: 'compatible',
        };
      }
    }
  }

  // 3. Fallback to first free outfield slot (only pick GK if no outfield slots are free)
  const outfieldFree = emptySlots.find((s) => getSlotRole(s) !== 'GK');
  const chosen = outfieldFree ?? emptySlots[0]!;
  return {
    slotId: chosen.slotId,
    slotRole: getSlotRole(chosen),
    matchType: 'fallback',
  };
}

export interface SuggestedSlotPlayer {
  player: Player;
  fit: 'natural' | 'accomplished' | 'compatible';
  score: number;
}

/**
 * Returns available (unassigned) squad players ranked by how well their
 * preferred positions fit `slotRole` (natural > secondary > compatible).
 */
export function getSuggestedPlayersForSlot(
  squad: Player[],
  startingPlayers: LineupPlayer[],
  substitutes: LineupSubstitute[],
  slotRole: PositionCode | undefined,
  limit = 5
): SuggestedSlotPlayer[] {
  if (!slotRole || squad.length === 0) return [];

  const assignedIds = new Set<string>();
  for (const s of startingPlayers) {
    if (!s.isEmpty && s.playerId) assignedIds.add(s.playerId);
  }
  for (const sub of substitutes) {
    if (sub.playerId) assignedIds.add(sub.playerId);
  }

  const suggestions: SuggestedSlotPlayer[] = [];
  for (const player of squad) {
    if (assignedIds.has(player.id)) continue;
    const score = scorePlayerForSlot(player, slotRole, false);
    if (score < 150) continue;
    const fit: SuggestedSlotPlayer['fit'] =
      score >= 1000 ? 'natural' : score >= 500 ? 'accomplished' : 'compatible';
    suggestions.push({ player, fit, score });
  }

  suggestions.sort((a, b) => {
    if (b.score !== a.score) return b.score - a.score;
    return a.player.shirtNumber - b.player.shirtNumber;
  });

  return suggestions.slice(0, limit);
}

export interface FillAllResult {
  updatedPlayers: LineupPlayer[];
  filledCount: number;
  remainingEmptyCount: number;
}

/**
 * Fills all empty starting XI slots using unselected squad players,
 * maximizing overall preferred-position fit across the 11 positions.
 * Leaves already-assigned starters and substitutes untouched.
 */
export function fillAllEmptyPositions(
  squad: Player[],
  startingPlayers: LineupPlayer[],
  substitutes: LineupSubstitute[]
): FillAllResult {
  const assignedIds = new Set<string>();
  for (const s of startingPlayers) {
    if (!s.isEmpty && s.playerId) assignedIds.add(s.playerId);
  }
  for (const sub of substitutes) {
    if (sub.playerId) assignedIds.add(sub.playerId);
  }

  const availablePlayers = squad.filter((p) => !assignedIds.has(p.id));
  const emptyIndices = startingPlayers
    .map((slot, idx) => (slot.isEmpty ? idx : -1))
    .filter((idx) => idx !== -1);

  if (emptyIndices.length === 0 || availablePlayers.length === 0) {
    return {
      updatedPlayers: startingPlayers,
      filledCount: 0,
      remainingEmptyCount: emptyIndices.length,
    };
  }

  // Build candidate assignments sorted by highest fit score, preferring exact matches
  // and protecting scarce specialists (players with fewer preferred positions).
  const slotRoles = emptyIndices.map((idx) => getSlotRole(startingPlayers[idx]!));

  // If squad <= 18 and emptyIndices <= 11, solve maximum-weight matching cleanly:
  // Order empty slots so GK and scarce roles are matched cleanly via Hungarian / optimal backtracking.
  const nSlots = emptyIndices.length;
  const nPlayers = availablePlayers.length;

  // Precompute scores matrix [slotIdx][playerIdx]
  const scores: number[][] = slotRoles.map((role) =>
    availablePlayers.map((player) => {
      const base = scorePlayerForSlot(player, role, false);
      if (base === 0) return 0;
      // Slight tie-breaker bonus for specialists (fewer preferred positions)
      const prefCount = player.preferredPositions?.length || 14;
      return base + Math.max(0, 15 - prefCount);
    })
  );

  // Use Jonker-Volgenant / Hungarian-style row-by-row augmenting path (O(nSlots^2 * nPlayers)),
  // exact maximum-weight bipartite matching for up to 11 slots and any squad size.
  const bestAssignment = solveMaxWeightMatching(scores, nSlots, nPlayers);

  let filledCount = 0;
  const updatedPlayers = [...startingPlayers];

  for (let sIdx = 0; sIdx < nSlots; sIdx++) {
    const pIdx = bestAssignment[sIdx];
    if (pIdx === undefined || pIdx === -1) continue;
    const score = scores[sIdx]?.[pIdx] ?? 0;
    if (score <= 0) continue;

    const targetIndex = emptyIndices[sIdx]!;
    const slot = updatedPlayers[targetIndex]!;
    const player = availablePlayers[pIdx]!;

    updatedPlayers[targetIndex] = {
      ...slot,
      isEmpty: false,
      playerId: player.id,
      name: player.name,
      shirtNumber: player.shirtNumber,
    };
    filledCount++;
  }

  return {
    updatedPlayers,
    filledCount,
    remainingEmptyCount: emptyIndices.length - filledCount,
  };
}

/**
 * Exact maximum-weight matching (Hungarian algorithm on rectangular matrix nRows <= nCols or padded).
 * Returns for each row (slot) the matched column (player index) or -1 if unmatched.
 */
function solveMaxWeightMatching(
  weights: number[][],
  nRows: number,
  nCols: number
): number[] {
  const dim = Math.max(nRows, nCols);
  const maxWeight = 2000;
  // Convert to minimization cost matrix of size dim x dim
  const cost: number[][] = Array.from({ length: dim }, (_, r) =>
    Array.from({ length: dim }, (__, c) => {
      const w = r < nRows && c < nCols ? (weights[r]?.[c] ?? 0) : 0;
      return maxWeight - w;
    })
  );

  const u = new Array<number>(dim + 1).fill(0);
  const v = new Array<number>(dim + 1).fill(0);
  const p = new Array<number>(dim + 1).fill(0);
  const way = new Array<number>(dim + 1).fill(0);

  for (let i = 1; i <= dim; i++) {
    p[0] = i;
    let j0 = 0;
    const minv = new Array<number>(dim + 1).fill(Infinity);
    const used = new Array<boolean>(dim + 1).fill(false);

    do {
      used[j0] = true;
      const i0 = p[j0]!;
      let delta = Infinity;
      let j1 = 0;

      for (let j = 1; j <= dim; j++) {
        if (used[j]) continue;
        const cur = cost[i0 - 1]![j - 1]! - u[i0]! - v[j]!;
        if (cur < minv[j]!) {
          minv[j] = cur;
          way[j] = j0;
        }
        if (minv[j]! < delta) {
          delta = minv[j]!;
          j1 = j;
        }
      }

      for (let j = 0; j <= dim; j++) {
        if (used[j]) {
          u[p[j]!] = u[p[j]!]! + delta;
          v[j] = v[j]! - delta;
        } else {
          minv[j] = minv[j]! - delta;
        }
      }
      j0 = j1;
    } while (p[j0] !== 0);

    do {
      const j1 = way[j0]!;
      p[j0] = p[j1]!;
      j0 = j1;
    } while (j0 !== 0);
  }

  const rowToCol = new Array<number>(nRows).fill(-1);
  for (let j = 1; j <= dim; j++) {
    const r = p[j]! - 1;
    const c = j - 1;
    if (r >= 0 && r < nRows && c >= 0 && c < nCols) {
      rowToCol[r] = c;
    }
  }
  return rowToCol;
}
