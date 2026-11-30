import { deflateSync, inflateSync, strFromU8, strToU8 } from 'fflate';
import { FORMATIONS } from '@/formations/presets';
import {
  isPositionCode,
  migrateLegacyPosition,
  normalizeRoleCode,
} from '@/formations/roles';
import { clampCoord } from '@/lib/coordinates';
import { createId } from '@/lib/utils';
import type {
  FormationId,
  Lineup,
  PitchOrientation,
  PositionCode,
  SharePayloadV1,
} from '@/types';

export const MAX_SHARE_ENCODED_LENGTH = 8000;
export const MAX_DECOMPRESSED_BYTES = 32768;

const VALID_FORMATIONS = new Set<string>(FORMATIONS.map((f) => f.id));

function toBase64Url(bytes: Uint8Array): string {
  let binary = '';
  for (let i = 0; i < bytes.length; i++) {
    binary += String.fromCharCode(bytes[i]!);
  }
  return btoa(binary).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
}

function fromBase64Url(encoded: string): Uint8Array {
  if (!/^[A-Za-z0-9_-]+$/.test(encoded)) {
    throw new Error('The share link contains invalid characters.');
  }
  const padded = encoded.replace(/-/g, '+').replace(/_/g, '/');
  const padLength = (4 - (padded.length % 4)) % 4;
  const base64 = padded + '='.repeat(padLength);
  const binary = atob(base64);
  const bytes = new Uint8Array(binary.length);
  for (let i = 0; i < binary.length; i++) {
    bytes[i] = binary.charCodeAt(i);
  }
  return bytes;
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value);
}

/**
 * Builds a minimal, self-contained SharePayloadV1 snapshot from a lineup.
 * Supports incomplete lineups containing unassigned/empty pitch slots.
 * Never includes local squad data or internal database IDs.
 */
export function buildSharePayload(
  lineup: Pick<
    Lineup,
    | 'name'
    | 'opponent'
    | 'matchDate'
    | 'formation'
    | 'pitchOrientation'
    | 'startingPlayers'
    | 'substitutes'
    | 'notes'
  >
): SharePayloadV1 {
  return {
    v: 1,
    name: lineup.name.trim() || 'Shared Lineup',
    ...(lineup.opponent?.trim() ? { opponent: lineup.opponent.trim() } : {}),
    ...(lineup.matchDate?.trim() ? { matchDate: lineup.matchDate.trim() } : {}),
    formation: lineup.formation,
    pitchOrientation: lineup.pitchOrientation,
    startingPlayers: lineup.startingPlayers.slice(0, 11).map((p) => {
      if (p.isEmpty) {
        return {
          isEmpty: true,
          name: '',
          x: clampCoord(p.x),
          y: clampCoord(p.y),
          ...(p.role ? { role: p.role } : {}),
        };
      }
      return {
        name: p.name.trim() || 'Player',
        shirtNumber: p.shirtNumber ?? 1,
        x: clampCoord(p.x),
        y: clampCoord(p.y),
        ...(p.role ? { role: p.role } : {}),
      };
    }),
    substitutes: lineup.substitutes.map((s) => ({
      name: s.name.trim() || 'Sub',
      shirtNumber: s.shirtNumber,
      ...(s.preferredPositions && s.preferredPositions.length > 0
        ? { preferredPositions: s.preferredPositions }
        : {}),
    })),
    ...(lineup.notes?.trim() ? { notes: lineup.notes.trim() } : {}),
  };
}

export function encodeSharePayload(payload: SharePayloadV1): string {
  const json = JSON.stringify(payload);
  const compressed = deflateSync(strToU8(json), { level: 9 });
  const encoded = toBase64Url(compressed);
  if (encoded.length > MAX_SHARE_ENCODED_LENGTH) {
    throw new Error(
      'This lineup is too large to fit in a shareable URL. Try shortening notes or reducing substitutes.'
    );
  }
  return encoded;
}

export function buildShareUrl(
  lineup: Parameters<typeof buildSharePayload>[0],
  baseHref?: string
): string {
  const payload = buildSharePayload(lineup);
  const encoded = encodeSharePayload(payload);
  const originAndPath =
    baseHref ?? `${window.location.origin}${window.location.pathname}`;
  return `${originAndPath}#/shared/${encoded}`;
}

export function decodeAndValidateShareData(encoded: string): SharePayloadV1 {
  const trimmed = encoded.trim();
  if (!trimmed) {
    throw new Error('This share link is empty.');
  }
  if (trimmed.length > MAX_SHARE_ENCODED_LENGTH) {
    throw new Error('This share link exceeds the maximum supported size.');
  }

  let decompressed: Uint8Array;
  try {
    const compressed = fromBase64Url(trimmed);
    decompressed = inflateSync(compressed);
  } catch {
    throw new Error('This share link is corrupted or incomplete.');
  }

  if (decompressed.byteLength > MAX_DECOMPRESSED_BYTES) {
    throw new Error('Decoded lineup data exceeds the maximum allowed size.');
  }

  let parsed: unknown;
  try {
    parsed = JSON.parse(strFromU8(decompressed));
  } catch {
    throw new Error('This share link does not contain valid lineup data.');
  }

  if (!isRecord(parsed)) {
    throw new Error('Invalid shared lineup structure.');
  }

  if (parsed.v !== 1) {
    throw new Error(
      `Unsupported share link version (${String(parsed.v ?? 'unknown')}).`
    );
  }

  if (typeof parsed.name !== 'string' || !parsed.name.trim()) {
    throw new Error('Shared lineup is missing a valid name.');
  }

  if (
    typeof parsed.formation !== 'string' ||
    !VALID_FORMATIONS.has(parsed.formation)
  ) {
    throw new Error('Shared lineup has an invalid formation.');
  }

  if (
    parsed.pitchOrientation !== 'vertical' &&
    parsed.pitchOrientation !== 'horizontal'
  ) {
    throw new Error('Shared lineup has an invalid pitch orientation.');
  }

  if (
    !Array.isArray(parsed.startingPlayers) ||
    parsed.startingPlayers.length === 0 ||
    parsed.startingPlayers.length > 11
  ) {
    throw new Error('Shared lineup must contain between 1 and 11 starting positions.');
  }

  const startingPlayers: SharePayloadV1['startingPlayers'] = [];
  for (const item of parsed.startingPlayers) {
    if (
      !isRecord(item) ||
      typeof item.name !== 'string' ||
      typeof item.x !== 'number' ||
      !Number.isFinite(item.x) ||
      item.x < 0 ||
      item.x > 100 ||
      typeof item.y !== 'number' ||
      !Number.isFinite(item.y) ||
      item.y < 0 ||
      item.y > 100
    ) {
      throw new Error('Shared lineup contains invalid player coordinates or data.');
    }

    const isEmpty = item.isEmpty === true;
    if (!isEmpty) {
      if (
        typeof item.shirtNumber !== 'number' ||
        !Number.isInteger(item.shirtNumber) ||
        item.shirtNumber < 1 ||
        item.shirtNumber > 99
      ) {
        throw new Error('Shared lineup contains invalid player coordinates or data.');
      }
    }

    startingPlayers.push({
      ...(isEmpty ? { isEmpty: true } : {}),
      name: item.name.slice(0, 40),
      ...(typeof item.shirtNumber === 'number'
        ? { shirtNumber: item.shirtNumber }
        : {}),
      x: item.x,
      y: item.y,
      ...(typeof item.role === 'string' ? { role: item.role.slice(0, 12) } : {}),
    });
  }

  if (!Array.isArray(parsed.substitutes)) {
    throw new Error('Shared lineup has an invalid substitutes list.');
  }

  const substitutes: SharePayloadV1['substitutes'] = [];
  for (const sub of parsed.substitutes) {
    if (
      !isRecord(sub) ||
      typeof sub.name !== 'string' ||
      typeof sub.shirtNumber !== 'number' ||
      !Number.isInteger(sub.shirtNumber) ||
      sub.shirtNumber < 1 ||
      sub.shirtNumber > 99
    ) {
      throw new Error('Shared lineup contains invalid substitute data.');
    }

    let preferredPositions: PositionCode[] | undefined;
    if (Array.isArray(sub.preferredPositions)) {
      preferredPositions = sub.preferredPositions.filter(isPositionCode);
    } else if (typeof sub.preferredPosition === 'string') {
      preferredPositions = migrateLegacyPosition(sub.preferredPosition);
    }

    substitutes.push({
      name: sub.name.slice(0, 40),
      shirtNumber: sub.shirtNumber,
      ...(preferredPositions && preferredPositions.length > 0
        ? { preferredPositions }
        : {}),
    });
  }

  return {
    v: 1,
    name: parsed.name.trim().slice(0, 80),
    opponent:
      typeof parsed.opponent === 'string' ? parsed.opponent.slice(0, 80) : undefined,
    matchDate:
      typeof parsed.matchDate === 'string' ? parsed.matchDate.slice(0, 20) : undefined,
    formation: parsed.formation as FormationId,
    pitchOrientation: parsed.pitchOrientation as PitchOrientation,
    startingPlayers,
    substitutes,
    notes: typeof parsed.notes === 'string' ? parsed.notes.slice(0, 500) : undefined,
  };
}

/**
 * Reconstructs a local Lineup input object from a validated SharePayloadV1.
 */
export function reconstructLineupFromShare(
  payload: SharePayloadV1
): Omit<Lineup, 'id' | 'createdAt' | 'updatedAt'> {
  return {
    name: payload.name,
    opponent: payload.opponent,
    matchDate: payload.matchDate,
    formation: payload.formation,
    pitchOrientation: payload.pitchOrientation,
    startingPlayers: payload.startingPlayers.map((p) => ({
      slotId: createId(),
      isEmpty: p.isEmpty === true,
      name: p.isEmpty ? '' : p.name,
      shirtNumber: p.isEmpty ? undefined : p.shirtNumber,
      x: p.x,
      y: p.y,
      role: normalizeRoleCode(p.role),
    })),
    substitutes: payload.substitutes.map((s) => ({
      id: createId(),
      name: s.name,
      shirtNumber: s.shirtNumber,
      preferredPositions: s.preferredPositions,
    })),
    notes: payload.notes,
  };
}
