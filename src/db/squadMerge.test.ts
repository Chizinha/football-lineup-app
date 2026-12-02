import 'fake-indexeddb/auto';
import { addPlayer, db, listPlayers } from './database';
import { applySquadMerge, buildSquadMergePreview } from './squadMerge';

describe('Per-player squad merge', () => {
  beforeEach(async () => {
    await db.players.clear();
    await db.lineups.clear();
  });

  it('previews new, updated, conflicted, and unchanged players and merges per player', async () => {
    await addPlayer({ name: 'Liam', shirtNumber: 1, preferredPositions: ['GK'] });
    await addPlayer({ name: 'Elena', shirtNumber: 7, preferredPositions: ['RW'] });
    await addPlayer({ name: 'Sam', shirtNumber: 10, preferredPositions: ['CAM'] });
    await addPlayer({ name: 'Local Only', shirtNumber: 22, preferredPositions: ['CB'] });

    const local = await listPlayers();
    const preview = buildSquadMergePreview(local, [
      { name: 'Liam', shirtNumber: 1, preferredPositions: ['GK'] }, // unchanged
      { name: 'Elena', shirtNumber: 7, preferredPositions: ['RW', 'ST'] }, // update
      { name: 'Alex', shirtNumber: 10, preferredPositions: ['ST'] }, // conflict (#10 used by Sam)
      { name: 'Maya', shirtNumber: 6, preferredPositions: ['CDM', 'CM'] }, // new
    ]);

    expect(preview.map((item) => item.status)).toEqual([
      'unchanged',
      'update',
      'conflict',
      'new',
    ]);

    // Default actions: skip unchanged, update Elena, skip conflict Sam/#10, add Maya
    const result = await applySquadMerge(preview, {});
    expect(result).toEqual({ added: 1, updated: 1, skipped: 2 });

    const merged = await listPlayers();
    expect(merged).toHaveLength(5);
    expect(merged.find((p) => p.name === 'Elena')?.preferredPositions).toEqual(['RW', 'ST']);
    expect(merged.find((p) => p.shirtNumber === 10)?.name).toBe('Sam');
    expect(merged.find((p) => p.name === 'Maya')?.shirtNumber).toBe(6);
    expect(merged.find((p) => p.name === 'Local Only')).toBeDefined();
  });

  it('supports resolving a conflict by overwriting or adding as separate player', async () => {
    await addPlayer({ name: 'Sam', shirtNumber: 10, preferredPositions: ['CAM'] });
    const local = await listPlayers();

    const preview = buildSquadMergePreview(local, [
      { name: 'Alex', shirtNumber: 10, preferredPositions: ['ST'] },
    ]);
    expect(preview[0]?.status).toBe('conflict');

    const result = await applySquadMerge(preview, {
      [preview[0]!.key]: 'update',
    });
    expect(result).toEqual({ added: 0, updated: 1, skipped: 0 });

    const updated = await listPlayers();
    expect(updated).toHaveLength(1);
    expect(updated[0]?.name).toBe('Alex');
    expect(updated[0]?.preferredPositions).toEqual(['ST']);
  });
});
