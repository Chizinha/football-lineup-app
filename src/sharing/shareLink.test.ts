import { deflateSync, strToU8 } from 'fflate';
import { createPlayersForFormation } from '@/formations/presets';
import {
  buildSharePayload,
  decodeAndValidateShareData,
  encodeSharePayload,
  MAX_SHARE_ENCODED_LENGTH,
  reconstructLineupFromShare,
} from './shareLink';

describe('URL-based lineup sharing', () => {
  it('encodes, decodes, and reconstructs lineups including empty slots', () => {
    const starters = createPlayersForFormation('4-2-3-1');
    starters[0] = {
      ...starters[0]!,
      isEmpty: false,
      playerId: 'local-only-id',
      name: 'Elena',
      shirtNumber: 1,
    };
    // Leave slots 1..10 empty to verify incomplete lineup sharing works

    const payload = buildSharePayload({
      name: 'Semi-Final',
      opponent: 'City Youth',
      matchDate: '2026-12-05',
      formation: '4-2-3-1',
      pitchOrientation: 'horizontal',
      startingPlayers: starters,
      substitutes: [
        {
          id: 'sub-1',
          playerId: 'local-sub-id',
          name: 'Leo',
          shirtNumber: 14,
          preferredPositions: ['RW', 'ST'],
        },
      ],
      notes: 'Press high from kickoff',
    });

    expect(JSON.stringify(payload)).not.toContain('local-only-id');
    expect(JSON.stringify(payload)).not.toContain('local-sub-id');

    const encoded = encodeSharePayload(payload);
    const decoded = decodeAndValidateShareData(encoded);
    const reconstructed = reconstructLineupFromShare(decoded);

    expect(reconstructed.name).toBe('Semi-Final');
    expect(reconstructed.formation).toBe('4-2-3-1');
    expect(reconstructed.pitchOrientation).toBe('horizontal');
    expect(reconstructed.startingPlayers).toHaveLength(11);
    expect(reconstructed.startingPlayers[0]?.isEmpty).toBe(false);
    expect(reconstructed.startingPlayers[0]?.name).toBe('Elena');
    expect(reconstructed.startingPlayers[1]?.isEmpty).toBe(true);
    expect(reconstructed.startingPlayers[1]?.shirtNumber).toBeUndefined();
    expect(reconstructed.substitutes[0]?.preferredPositions).toEqual(['RW', 'ST']);
  });

  it('rejects corrupted, empty, oversized, and unsupported-version links', () => {
    expect(() => decodeAndValidateShareData('')).toThrow(/empty/i);
    expect(() => decodeAndValidateShareData('not!valid!base64')).toThrow(/corrupted or incomplete/i);
    expect(() => decodeAndValidateShareData('aaaa')).toThrow(/corrupted or incomplete/i);
    expect(() =>
      decodeAndValidateShareData('a'.repeat(MAX_SHARE_ENCODED_LENGTH + 1))
    ).toThrow(/maximum supported size/i);

    const futureVersionBytes = deflateSync(strToU8(JSON.stringify({ v: 2, name: 'Test' })));
    let binary = '';
    for (const b of futureVersionBytes) binary += String.fromCharCode(b);
    const futureEncoded = btoa(binary)
      .replace(/\+/g, '-')
      .replace(/\//g, '_')
      .replace(/=+$/, '');
    expect(() => decodeAndValidateShareData(futureEncoded)).toThrow(
      /Unsupported share link version/i
    );
  });

  it('rejects out-of-bounds player coordinates', () => {
    const badBytes = deflateSync(
      strToU8(
        JSON.stringify({
          v: 1,
          name: 'Bad Coords',
          formation: '4-3-3',
          pitchOrientation: 'vertical',
          startingPlayers: [{ name: 'GK', shirtNumber: 1, x: 150, y: 50 }],
          substitutes: [],
        })
      )
    );
    let binary = '';
    for (const b of badBytes) binary += String.fromCharCode(b);
    const encoded = btoa(binary)
      .replace(/\+/g, '-')
      .replace(/\//g, '_')
      .replace(/=+$/, '');
    expect(() => decodeAndValidateShareData(encoded)).toThrow(/invalid player coordinates/i);
  });

  it('produces compact V2 links shorter than legacy JSON+deflate while keeping V1 compatibility', () => {
    const starters = createPlayersForFormation('4-3-3').map((slot, idx) => ({
      ...slot,
      isEmpty: false,
      name: `Player ${idx + 1}`,
      shirtNumber: idx + 1,
    }));
    const payload = buildSharePayload({
      name: 'Weekend League Match',
      opponent: 'United FC',
      matchDate: '2026-12-12',
      formation: '4-3-3',
      pitchOrientation: 'vertical',
      startingPlayers: starters,
      substitutes: [
        { id: 's1', name: 'Sub One', shirtNumber: 12, preferredPositions: ['CM', 'CDM'] },
        { id: 's2', name: 'Sub Two', shirtNumber: 14, preferredPositions: ['LW', 'RW'] },
      ],
      notes: 'High press on goal kicks',
    });

    const compactEncoded = encodeSharePayload(payload);
    const legacyBytes = deflateSync(strToU8(JSON.stringify(payload)), { level: 9 });
    let legacyBinary = '';
    for (const b of legacyBytes) legacyBinary += String.fromCharCode(b);
    const legacyEncoded = btoa(legacyBinary)
      .replace(/\+/g, '-')
      .replace(/\//g, '_')
      .replace(/=+$/, '');

    expect(compactEncoded.length).toBeLessThan(legacyEncoded.length * 0.65);

    const decodedV2 = decodeAndValidateShareData(compactEncoded);
    expect(decodedV2.startingPlayers).toHaveLength(11);
    expect(decodedV2.substitutes).toHaveLength(2);
    expect(decodedV2.name).toBe('Weekend League Match');

    const decodedV1 = decodeAndValidateShareData(legacyEncoded);
    expect(decodedV1.name).toBe('Weekend League Match');
    expect(decodedV1.startingPlayers).toHaveLength(11);
  });
});
