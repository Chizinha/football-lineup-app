import { deflateSync, inflateSync } from 'fflate';
import { isPositionCode } from '@/formations/roles';
import type { Player, SharedSquadPlayer, SquadSharePayloadV1 } from '@/types';
import {
  BinaryReader,
  BinaryWriter,
  fromBase64Url,
  toBase64Url,
} from './binaryCodec';

export const MAX_SQUAD_SHARE_ENCODED_LENGTH = 8000;
export const MAX_SQUAD_DECOMPRESSED_BYTES = 32768;
export const MAX_SHARED_SQUAD_PLAYERS = 200;

const MAGIC_SQUAD_0 = 0x53; // 'S'
const MAGIC_SQUAD_1 = 0x31; // '1'
const MODE_RAW = 0x00;
const MODE_DEFLATE = 0x01;

export function buildSquadSharePayload(
  players: Array<Pick<Player, 'name' | 'shirtNumber' | 'preferredPositions'>>,
  squadName?: string
): SquadSharePayloadV1 {
  const trimmedName = squadName?.trim();
  return {
    v: 1,
    ...(trimmedName ? { squadName: trimmedName.slice(0, 60) } : {}),
    players: players.slice(0, MAX_SHARED_SQUAD_PLAYERS).map((p) => ({
      name: p.name.trim().slice(0, 40) || 'Player',
      shirtNumber: Math.min(99, Math.max(1, Math.round(p.shirtNumber))),
      preferredPositions: (p.preferredPositions ?? []).filter(isPositionCode),
    })),
  };
}

function serializeSquadBinary(payload: SquadSharePayloadV1): Uint8Array {
  const writer = new BinaryWriter();
  const hasSquadName = Boolean(payload.squadName?.trim());
  writer.writeByte(hasSquadName ? 1 : 0);
  if (hasSquadName) {
    writer.writeString(payload.squadName!.trim(), 60);
  }

  const players = payload.players.slice(0, MAX_SHARED_SQUAD_PLAYERS);
  writer.writeVarUint(players.length);
  for (const player of players) {
    writer.writeByte(Math.min(99, Math.max(1, player.shirtNumber)));
    writer.writeString(player.name, 40);
    writer.writePositions(player.preferredPositions);
  }

  return writer.toUint8Array();
}

function decodeSquadBinary(binary: Uint8Array): SquadSharePayloadV1 {
  const reader = new BinaryReader(binary);
  const flags = reader.readByte();
  const hasSquadName = (flags & 1) !== 0;
  const squadName = hasSquadName ? reader.readString(120).trim().slice(0, 60) : undefined;

  const count = reader.readVarUint();
  if (count === 0 || count > MAX_SHARED_SQUAD_PLAYERS) {
    throw new Error('Shared squad must contain between 1 and 200 players.');
  }

  const players: SharedSquadPlayer[] = [];
  for (let i = 0; i < count; i++) {
    const shirtNumber = reader.readByte();
    if (shirtNumber < 1 || shirtNumber > 99) {
      throw new Error('Shared squad contains an invalid shirt number.');
    }
    const name = reader.readString(100).trim().slice(0, 40);
    if (!name) {
      throw new Error('Shared squad contains a player without a valid name.');
    }
    const preferredPositions = reader.readPositions();
    players.push({
      name,
      shirtNumber,
      preferredPositions,
    });
  }

  return {
    v: 1,
    ...(squadName ? { squadName } : {}),
    players,
  };
}

export function encodeSquadSharePayload(payload: SquadSharePayloadV1): string {
  if (payload.players.length === 0) {
    throw new Error('Add at least one player before sharing your squad.');
  }
  const rawBinary = serializeSquadBinary(payload);
  const deflated = deflateSync(rawBinary, { level: 9 });
  const useDeflate = deflated.length < rawBinary.length;
  const body = useDeflate ? deflated : rawBinary;

  const envelope = new Uint8Array(3 + body.length);
  envelope[0] = MAGIC_SQUAD_0;
  envelope[1] = MAGIC_SQUAD_1;
  envelope[2] = useDeflate ? MODE_DEFLATE : MODE_RAW;
  envelope.set(body, 3);

  const encoded = toBase64Url(envelope);
  if (encoded.length > MAX_SQUAD_SHARE_ENCODED_LENGTH) {
    throw new Error('This squad is too large to fit in a shareable URL.');
  }
  return encoded;
}

export function buildSquadShareUrl(
  players: Array<Pick<Player, 'name' | 'shirtNumber' | 'preferredPositions'>>,
  squadName?: string,
  baseHref?: string
): string {
  const payload = buildSquadSharePayload(players, squadName);
  const encoded = encodeSquadSharePayload(payload);
  const originAndPath =
    baseHref ?? `${window.location.origin}${window.location.pathname}`;
  return `${originAndPath}#/shared-squad/${encoded}`;
}

export function decodeAndValidateSquadShare(encoded: string): SquadSharePayloadV1 {
  const trimmed = encoded.trim();
  if (!trimmed) {
    throw new Error('This squad share link is empty.');
  }
  if (trimmed.length > MAX_SQUAD_SHARE_ENCODED_LENGTH) {
    throw new Error('This squad share link exceeds the maximum supported size.');
  }

  let rawBytes: Uint8Array;
  try {
    rawBytes = fromBase64Url(trimmed);
  } catch {
    throw new Error('This squad share link is corrupted or incomplete.');
  }

  if (
    rawBytes.length < 4 ||
    rawBytes[0] !== MAGIC_SQUAD_0 ||
    rawBytes[1] !== MAGIC_SQUAD_1 ||
    (rawBytes[2] !== MODE_RAW && rawBytes[2] !== MODE_DEFLATE)
  ) {
    throw new Error('This squad share link is invalid or uses an unsupported format.');
  }

  let binaryPayload: Uint8Array;
  if (rawBytes[2] === MODE_DEFLATE) {
    try {
      binaryPayload = inflateSync(rawBytes.subarray(3));
    } catch {
      throw new Error('This squad share link is corrupted or incomplete.');
    }
  } else {
    binaryPayload = rawBytes.subarray(3);
  }

  if (binaryPayload.byteLength > MAX_SQUAD_DECOMPRESSED_BYTES) {
    throw new Error('Decoded squad data exceeds the maximum allowed size.');
  }

  return decodeSquadBinary(binaryPayload);
}
