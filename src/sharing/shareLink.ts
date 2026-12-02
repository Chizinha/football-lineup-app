import { deflateSync, inflateSync, strFromU8 } from 'fflate';
import { FORMATIONS } from '@/formations/presets';
import {
  isPositionCode,
  migrateLegacyPosition,
  normalizeRoleCode,
} from '@/formations/roles';
import {
  clampCoord,
  coordToGridCell,
  gridCellToCoord,
  PITCH_GRID_COLS,
  PITCH_GRID_ROWS,
} from '@/lib/coordinates';
import { createId } from '@/lib/utils';
import type {
  FormationId,
  Lineup,
  PitchOrientation,
  PositionCode,
  SharePayloadV1,
} from '@/types';
import {
  BinaryReader,
  BinaryWriter,
  fromBase64Url,
  indexToPositionCode,
  positionCodeToIndex,
  toBase64Url,
} from './binaryCodec';

export const MAX_SHARE_ENCODED_LENGTH = 8000;
export const MAX_DECOMPRESSED_BYTES = 32768;

const MAGIC_V2_0 = 0x56; // 'V'
const MAGIC_V2_1 = 0x32; // '2'
const MODE_RAW = 0x00;
const MODE_DEFLATE = 0x01;

const VALID_FORMATIONS = new Set<string>(FORMATIONS.map((f) => f.id));
const FORMATION_TO_INDEX = new Map<FormationId, number>(
  FORMATIONS.map((f, idx) => [f.id, idx])
);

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
    formation: VALID_FORMATIONS.has(lineup.formation) ? lineup.formation : 'custom',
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

function serializePayloadV2Binary(payload: SharePayloadV1): Uint8Array {
  const writer = new BinaryWriter();
  const formationIndex = FORMATION_TO_INDEX.get(payload.formation) ?? 0;
  const hasOpponent = Boolean(payload.opponent?.trim());
  const hasMatchDate = Boolean(payload.matchDate?.trim());
  const hasNotes = Boolean(payload.notes?.trim());

  const flags =
    (payload.pitchOrientation === 'horizontal' ? 1 : 0) |
    ((formationIndex & 0x07) << 1) |
    (hasOpponent ? 0x10 : 0) |
    (hasMatchDate ? 0x20 : 0) |
    (hasNotes ? 0x40 : 0);

  writer.writeByte(flags);
  writer.writeString(payload.name, 80);
  if (hasOpponent) writer.writeString(payload.opponent!.trim(), 80);
  if (hasMatchDate) writer.writeString(payload.matchDate!.trim(), 20);
  if (hasNotes) writer.writeString(payload.notes!.trim(), 500);

  const starters = payload.startingPlayers.slice(0, 11);
  writer.writeByte(starters.length);
  for (const p of starters) {
    const isEmpty = p.isEmpty === true;
    const cell = coordToGridCell(p.x, p.y);
    const onGrid = cell !== null;
    const roleIdx = positionCodeToIndex(p.role) & 0x0f;
    const slotByte = (isEmpty ? 0x80 : 0) | (onGrid ? 0x40 : 0) | roleIdx;
    writer.writeByte(slotByte);

    if (onGrid) {
      writer.writeByte(cell.col);
      writer.writeByte(cell.row);
    } else {
      writer.writeUint16(Math.round(clampCoord(p.x) * 10));
      writer.writeUint16(Math.round(clampCoord(p.y) * 10));
    }

    if (!isEmpty) {
      writer.writeByte(Math.min(99, Math.max(1, p.shirtNumber ?? 1)));
      writer.writeString(p.name, 40);
    }
  }

  const subs = payload.substitutes.slice(0, 255);
  writer.writeByte(subs.length);
  for (const sub of subs) {
    writer.writeByte(Math.min(99, Math.max(1, sub.shirtNumber)));
    writer.writeString(sub.name, 40);
    writer.writePositions(sub.preferredPositions);
  }

  return writer.toUint8Array();
}

function decodePayloadV2Binary(binary: Uint8Array): SharePayloadV1 {
  const reader = new BinaryReader(binary);
  const flags = reader.readByte();
  const pitchOrientation: PitchOrientation = (flags & 1) === 1 ? 'horizontal' : 'vertical';
  const formationIndex = (flags >> 1) & 0x07;
  const formationDef = FORMATIONS[formationIndex];
  if (!formationDef) {
    throw new Error('Shared lineup has an invalid formation.');
  }

  const hasOpponent = (flags & 0x10) !== 0;
  const hasMatchDate = (flags & 0x20) !== 0;
  const hasNotes = (flags & 0x40) !== 0;

  const name = reader.readString(160).trim();
  if (!name) {
    throw new Error('Shared lineup is missing a valid name.');
  }

  const opponent = hasOpponent ? reader.readString(160) : undefined;
  const matchDate = hasMatchDate ? reader.readString(40) : undefined;
  const notes = hasNotes ? reader.readString(1200) : undefined;

  const starterCount = reader.readByte();
  if (starterCount === 0 || starterCount > 11) {
    throw new Error('Shared lineup must contain between 1 and 11 starting positions.');
  }

  const startingPlayers: SharePayloadV1['startingPlayers'] = [];
  for (let i = 0; i < starterCount; i++) {
    const slotByte = reader.readByte();
    const isEmpty = (slotByte & 0x80) !== 0;
    const onGrid = (slotByte & 0x40) !== 0;
    const roleIdx = slotByte & 0x0f;
    const role = roleIdx < 15 ? indexToPositionCode(roleIdx) : undefined;

    let x: number;
    let y: number;
    if (onGrid) {
      const col = reader.readByte();
      const row = reader.readByte();
      if (col > PITCH_GRID_COLS || row > PITCH_GRID_ROWS) {
        throw new Error('Shared lineup contains invalid player coordinates or data.');
      }
      const pt = gridCellToCoord(col, row);
      x = pt.x;
      y = pt.y;
    } else {
      const x10 = reader.readUint16();
      const y10 = reader.readUint16();
      if (x10 > 1000 || y10 > 1000) {
        throw new Error('Shared lineup contains invalid player coordinates or data.');
      }
      x = x10 / 10;
      y = y10 / 10;
    }

    if (isEmpty) {
      startingPlayers.push({
        isEmpty: true,
        name: '',
        x,
        y,
        ...(role ? { role } : {}),
      });
    } else {
      const shirtNumber = reader.readByte();
      if (shirtNumber < 1 || shirtNumber > 99) {
        throw new Error('Shared lineup contains invalid player coordinates or data.');
      }
      const playerName = reader.readString(100);
      startingPlayers.push({
        name: playerName.slice(0, 40),
        shirtNumber,
        x,
        y,
        ...(role ? { role } : {}),
      });
    }
  }

  const subCount = reader.readByte();
  const substitutes: SharePayloadV1['substitutes'] = [];
  for (let i = 0; i < subCount; i++) {
    const shirtNumber = reader.readByte();
    if (shirtNumber < 1 || shirtNumber > 99) {
      throw new Error('Shared lineup contains invalid substitute data.');
    }
    const subName = reader.readString(100).slice(0, 40);
    const preferredPositions = reader.readPositions();
    substitutes.push({
      name: subName,
      shirtNumber,
      ...(preferredPositions.length > 0 ? { preferredPositions } : {}),
    });
  }

  return {
    v: 1,
    name: name.slice(0, 80),
    opponent: opponent?.slice(0, 80),
    matchDate: matchDate?.slice(0, 20),
    formation: formationDef.id,
    pitchOrientation,
    startingPlayers,
    substitutes,
    notes: notes?.slice(0, 500),
  };
}

export function encodeSharePayload(payload: SharePayloadV1): string {
  const rawBinary = serializePayloadV2Binary(payload);
  const deflated = deflateSync(rawBinary, { level: 9 });

  const useDeflate = deflated.length < rawBinary.length;
  const body = useDeflate ? deflated : rawBinary;
  const envelope = new Uint8Array(3 + body.length);
  envelope[0] = MAGIC_V2_0;
  envelope[1] = MAGIC_V2_1;
  envelope[2] = useDeflate ? MODE_DEFLATE : MODE_RAW;
  envelope.set(body, 3);

  const encoded = toBase64Url(envelope);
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

  let rawBytes: Uint8Array;
  try {
    rawBytes = fromBase64Url(trimmed);
  } catch {
    throw new Error('This share link is corrupted or incomplete.');
  }

  if (rawBytes.length < 2) {
    throw new Error('This share link is corrupted or incomplete.');
  }

  // V2 compact binary format
  if (
    rawBytes.length >= 4 &&
    rawBytes[0] === MAGIC_V2_0 &&
    rawBytes[1] === MAGIC_V2_1 &&
    (rawBytes[2] === MODE_RAW || rawBytes[2] === MODE_DEFLATE)
  ) {
    let binaryPayload: Uint8Array;
    if (rawBytes[2] === MODE_DEFLATE) {
      try {
        binaryPayload = inflateSync(rawBytes.subarray(3));
      } catch {
        throw new Error('This share link is corrupted or incomplete.');
      }
    } else {
      binaryPayload = rawBytes.subarray(3);
    }
    if (binaryPayload.byteLength > MAX_DECOMPRESSED_BYTES) {
      throw new Error('Decoded lineup data exceeds the maximum allowed size.');
    }
    return decodePayloadV2Binary(binaryPayload);
  }

  // Legacy V1 (deflated JSON)
  let decompressed: Uint8Array;
  try {
    decompressed = inflateSync(rawBytes);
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
