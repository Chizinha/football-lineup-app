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
  it('encodes, decodes, and reconstructs a complete 11-a-side lineup', () => {
    const starters = createPlayersForFormation('4-2-3-1');
    starters[0] = { ...starters[0]!, playerId: 'local-only-id', name: 'Elena', shirtNumber: 1 };

    const payload = buildSharePayload({
      name: 'Semi-Final',
      opponent: 'City Youth',
      matchDate: '2026-12-05',
      formation: '4-2-3-1',
      pitchOrientation: 'horizontal',
      startingPlayers: starters,
      substitutes: [{ id: 'sub-1', playerId: 'local-sub-id', name: 'Leo', shirtNumber: 14 }],
      notes: 'Press high from kickoff',
    });

    // Verify local database IDs are stripped from share payload
    expect(JSON.stringify(payload)).not.toContain('local-only-id');
    expect(JSON.stringify(payload)).not.toContain('local-sub-id');

    const encoded = encodeSharePayload(payload);
    const decoded = decodeAndValidateShareData(encoded);
    const reconstructed = reconstructLineupFromShare(decoded);

    expect(reconstructed.name).toBe('Semi-Final');
    expect(reconstructed.formation).toBe('4-2-3-1');
    expect(reconstructed.pitchOrientation).toBe('horizontal');
    expect(reconstructed.startingPlayers).toHaveLength(11);
    expect(reconstructed.startingPlayers[0]?.name).toBe('Elena');
    expect(reconstructed.substitutes[0]?.name).toBe('Leo');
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
});
