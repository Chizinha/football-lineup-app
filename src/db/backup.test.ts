import 'fake-indexeddb/auto';
import { createPlayersForFormation } from '@/formations/presets';
import { exportBackup, parseAndValidateBackup, restoreBackup } from './backup';
import { addPlayer, db, listLineups, listPlayers, saveLineup } from './database';

describe('Backup export and restore', () => {
  beforeEach(async () => {
    await db.players.clear();
    await db.lineups.clear();
  });

  it('exports and restores v2 backup data including empty slots', async () => {
    await addPlayer({
      name: 'Sam',
      shirtNumber: 4,
      preferredPositions: ['CB', 'CDM'],
    });
    const starters = createPlayersForFormation('4-4-2');
    starters[2] = {
      ...starters[2]!,
      isEmpty: false,
      name: 'Sam',
      shirtNumber: 4,
    };
    await saveLineup({
      name: 'League Opener',
      formation: '4-4-2',
      pitchOrientation: 'vertical',
      startingPlayers: starters,
      substitutes: [],
    });

    const exported = await exportBackup();
    expect(exported.version).toBe(2);
    const json = JSON.stringify(exported);

    await db.players.clear();
    await db.lineups.clear();
    expect(await listPlayers()).toHaveLength(0);

    const parsed = parseAndValidateBackup(json);
    await restoreBackup(parsed);

    const restoredPlayers = await listPlayers();
    expect(restoredPlayers).toHaveLength(1);
    expect(restoredPlayers[0]?.preferredPositions).toEqual(['CB', 'CDM']);
    expect(await listLineups()).toHaveLength(1);
  });

  it('upgrades legacy v1 backup files cleanly', () => {
    const v1Json = JSON.stringify({
      version: 1,
      exportedAt: '2026-11-30T00:00:00.000Z',
      players: [
        {
          id: 'p1',
          name: 'Legacy',
          shirtNumber: 7,
          preferredPosition: 'FWD',
          createdAt: '2026-11-30T00:00:00.000Z',
          updatedAt: '2026-11-30T00:00:00.000Z',
        },
      ],
      lineups: [],
    });

    const upgraded = parseAndValidateBackup(v1Json);
    expect(upgraded.version).toBe(2);
    expect(upgraded.players[0]?.preferredPositions).toEqual(['ST']);
  });

  it('rejects invalid JSON and unsupported versions', () => {
    expect(() => parseAndValidateBackup('{not json')).toThrow(/not valid JSON/i);
    expect(() =>
      parseAndValidateBackup(JSON.stringify({ version: 99, players: [], lineups: [] }))
    ).toThrow(/Unsupported backup version/i);
  });
});
