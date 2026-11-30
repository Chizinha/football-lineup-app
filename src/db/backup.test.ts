import 'fake-indexeddb/auto';
import { createPlayersForFormation } from '@/formations/presets';
import { exportBackup, parseAndValidateBackup, restoreBackup } from './backup';
import { addPlayer, db, listLineups, listPlayers, saveLineup } from './database';

describe('Backup export and restore', () => {
  beforeEach(async () => {
    await db.players.clear();
    await db.lineups.clear();
  });

  it('exports and restores valid backup data', async () => {
    await addPlayer({ name: 'Sam', shirtNumber: 4, preferredPosition: 'DEF' });
    await saveLineup({
      name: 'League Opener',
      formation: '4-4-2',
      pitchOrientation: 'vertical',
      startingPlayers: createPlayersForFormation('4-4-2'),
      substitutes: [],
    });

    const exported = await exportBackup();
    const json = JSON.stringify(exported);

    await db.players.clear();
    await db.lineups.clear();
    expect(await listPlayers()).toHaveLength(0);

    const parsed = parseAndValidateBackup(json);
    await restoreBackup(parsed);

    expect(await listPlayers()).toHaveLength(1);
    expect(await listLineups()).toHaveLength(1);
  });

  it('rejects invalid JSON and unsupported versions', () => {
    expect(() => parseAndValidateBackup('{not json')).toThrow(/not valid JSON/i);
    expect(() =>
      parseAndValidateBackup(JSON.stringify({ version: 99, players: [], lineups: [] }))
    ).toThrow(/Unsupported backup version/i);
  });
});
