import {
  buildSquadSharePayload,
  buildSquadShareUrl,
  decodeAndValidateSquadShare,
  encodeSquadSharePayload,
  MAX_SQUAD_SHARE_ENCODED_LENGTH,
} from './squadShareLink';

describe('URL-based squad sharing', () => {
  it('encodes and decodes a squad compactly without local IDs', () => {
    const payload = buildSquadSharePayload(
      [
        { name: 'Liam', shirtNumber: 1, preferredPositions: ['GK'] },
        { name: 'Elena', shirtNumber: 7, preferredPositions: ['RW', 'ST'] },
        { name: 'Noah', shirtNumber: 9, preferredPositions: ['ST', 'LW'] },
      ],
      'U14 First Team'
    );

    const encoded = encodeSquadSharePayload(payload);
    const decoded = decodeAndValidateSquadShare(encoded);

    expect(decoded.squadName).toBe('U14 First Team');
    expect(decoded.players).toEqual([
      { name: 'Liam', shirtNumber: 1, preferredPositions: ['GK'] },
      { name: 'Elena', shirtNumber: 7, preferredPositions: ['RW', 'ST'] },
      { name: 'Noah', shirtNumber: 9, preferredPositions: ['ST', 'LW'] },
    ]);

    const url = buildSquadShareUrl(
      [{ name: 'Liam', shirtNumber: 1, preferredPositions: ['GK'] }],
      undefined,
      'https://example.github.io/app/'
    );
    expect(url.startsWith('https://example.github.io/app/#/shared-squad/')).toBe(true);
  });

  it('rejects empty, oversized, and corrupted squad share links', () => {
    expect(() => decodeAndValidateSquadShare('')).toThrow(/empty/i);
    expect(() => decodeAndValidateSquadShare('invalid!')).toThrow(/corrupted or incomplete/i);
    expect(() =>
      decodeAndValidateSquadShare('a'.repeat(MAX_SQUAD_SHARE_ENCODED_LENGTH + 1))
    ).toThrow(/maximum supported size/i);
    expect(() => decodeAndValidateSquadShare('AAAA')).toThrow(/invalid or uses an unsupported format/i);
  });
});
