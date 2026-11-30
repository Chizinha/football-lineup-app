import 'fake-indexeddb/auto';
import { createPlayersForFormation } from '@/formations/presets';
import {
  addPlayer,
  db,
  deleteLineup,
  deletePlayer,
  duplicateLineup,
  listLineups,
  listPlayers,
  saveLineup,
  updatePlayer,
} from './database';

describe('IndexedDB persistence', () => {
  beforeEach(async () => {
    await db.players.clear();
    await db.lineups.clear();
  });

  it('creates, updates, lists, and deletes squad players with multi-positions', async () => {
    const p1 = await addPlayer({
      name: 'Maya',
      shirtNumber: 10,
      preferredPositions: ['CAM', 'CM', 'RW'],
    });
    const p2 = await addPlayer({
      name: 'Liam',
      shirtNumber: 1,
      preferredPositions: ['GK'],
    });

    const all = await listPlayers();
    expect(all.map((p) => p.name)).toEqual(['Liam', 'Maya']);
    expect(all[1]?.preferredPositions).toEqual(['CAM', 'CM', 'RW']);

    await updatePlayer(p1.id, {
      name: 'Maya S.',
      shirtNumber: 8,
      preferredPositions: ['CM', 'CDM'],
    });
    const updated = await listPlayers();
    const maya = updated.find((p) => p.id === p1.id);
    expect(maya?.shirtNumber).toBe(8);
    expect(maya?.preferredPositions).toEqual(['CM', 'CDM']);

    await deletePlayer(p2.id);
    expect(await listPlayers()).toHaveLength(1);
  });

  it('saves lineups with player snapshots independent of squad deletions', async () => {
    const player = await addPlayer({
      name: 'Noah',
      shirtNumber: 9,
      preferredPositions: ['ST'],
    });
    const starters = createPlayersForFormation('4-3-3');
    starters[9] = {
      ...starters[9]!,
      isEmpty: false,
      playerId: player.id,
      name: player.name,
      shirtNumber: player.shirtNumber,
    };

    const saved = await saveLineup({
      name: 'Saturday Cup',
      opponent: 'Rovers U14',
      formation: '4-3-3',
      pitchOrientation: 'vertical',
      startingPlayers: starters,
      substitutes: [],
    });

    await deletePlayer(player.id);

    const lineups = await listLineups();
    expect(lineups).toHaveLength(1);
    expect(lineups[0]?.startingPlayers[9]?.name).toBe('Noah');

    const copy = await duplicateLineup(saved.id);
    expect(copy.name).toBe('Saturday Cup (Copy)');
    expect(await listLineups()).toHaveLength(2);

    await deleteLineup(saved.id);
    expect(await listLineups()).toHaveLength(1);
  });
});
