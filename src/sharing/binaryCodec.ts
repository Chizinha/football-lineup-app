import { POSITION_METADATA } from '@/formations/roles';
import type { PositionCode } from '@/types';

const textEncoder = new TextEncoder();
const textDecoder = new TextDecoder();

const POSITION_TO_INDEX = new Map<PositionCode, number>(
  POSITION_METADATA.map((meta, idx) => [meta.code, idx])
);

export function toBase64Url(bytes: Uint8Array): string {
  let binary = '';
  for (let i = 0; i < bytes.length; i++) {
    binary += String.fromCharCode(bytes[i]!);
  }
  return btoa(binary).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
}

export function fromBase64Url(encoded: string): Uint8Array {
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

export function positionCodeToIndex(code?: string): number {
  if (!code) return 15;
  return POSITION_TO_INDEX.get(code as PositionCode) ?? 15;
}

export function indexToPositionCode(index: number): PositionCode | undefined {
  if (index < 0 || index >= POSITION_METADATA.length) return undefined;
  return POSITION_METADATA[index]!.code;
}

export class BinaryWriter {
  private bytes: number[] = [];

  writeByte(value: number): void {
    this.bytes.push(value & 0xff);
  }

  writeUint16(value: number): void {
    this.bytes.push((value >> 8) & 0xff, value & 0xff);
  }

  writeVarUint(value: number): void {
    let v = Math.max(0, Math.floor(value));
    while (v >= 0x80) {
      this.bytes.push((v & 0x7f) | 0x80);
      v >>>= 7;
    }
    this.bytes.push(v & 0x7f);
  }

  writeString(value: string, maxLength?: number): void {
    const trimmed = maxLength ? value.slice(0, maxLength) : value;
    const encoded = textEncoder.encode(trimmed);
    this.writeVarUint(encoded.length);
    for (let i = 0; i < encoded.length; i++) {
      this.bytes.push(encoded[i]!);
    }
  }

  writePositions(positions?: PositionCode[]): void {
    const valid = (positions ?? []).filter((p) => POSITION_TO_INDEX.has(p)).slice(0, 14);
    this.writeByte(valid.length);
    for (let i = 0; i < valid.length; i += 2) {
      const hi = POSITION_TO_INDEX.get(valid[i]!)! & 0x0f;
      const lo = i + 1 < valid.length ? POSITION_TO_INDEX.get(valid[i + 1]!)! & 0x0f : 0;
      this.writeByte((hi << 4) | lo);
    }
  }

  toUint8Array(): Uint8Array {
    return new Uint8Array(this.bytes);
  }
}

export class BinaryReader {
  private offset = 0;

  constructor(private readonly data: Uint8Array) {}

  get remaining(): number {
    return this.data.length - this.offset;
  }

  readByte(): number {
    if (this.offset >= this.data.length) {
      throw new Error('Unexpected end of shared data.');
    }
    return this.data[this.offset++]!;
  }

  readUint16(): number {
    const hi = this.readByte();
    const lo = this.readByte();
    return (hi << 8) | lo;
  }

  readVarUint(): number {
    let result = 0;
    let shift = 0;
    while (true) {
      const byte = this.readByte();
      result |= (byte & 0x7f) << shift;
      if ((byte & 0x80) === 0) {
        return result >>> 0;
      }
      shift += 7;
      if (shift > 28) {
        throw new Error('Invalid length encoding in shared data.');
      }
    }
  }

  readString(maxBytes = 2048): string {
    const len = this.readVarUint();
    if (len > maxBytes || len > this.remaining) {
      throw new Error('Invalid string length in shared data.');
    }
    const slice = this.data.subarray(this.offset, this.offset + len);
    this.offset += len;
    return textDecoder.decode(slice);
  }

  readPositions(): PositionCode[] {
    const count = this.readByte();
    if (count > 14) {
      throw new Error('Invalid position list in shared data.');
    }
    const result: PositionCode[] = [];
    const byteCount = Math.ceil(count / 2);
    for (let i = 0; i < byteCount; i++) {
      const packed = this.readByte();
      const hi = (packed >> 4) & 0x0f;
      const pos1 = indexToPositionCode(hi);
      if (pos1) result.push(pos1);
      if (result.length < count) {
        const lo = packed & 0x0f;
        const pos2 = indexToPositionCode(lo);
        if (pos2) result.push(pos2);
      }
    }
    return result;
  }
}
