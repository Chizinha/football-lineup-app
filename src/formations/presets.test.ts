import {
  applyFormationToPlayers,
  clearPitchSlot,
  createPlayersForFormation,
  FORMATIONS,
} from './presets';

describe('11-a-side formation presets', () => {
  it('defines all required formations with 11 empty slots and 1 goalkeeper', () => {
    const requiredIds = [
      '4-3-3',
      '4-4-2',
      '4-4-2-diamond',
      '4-2-3-1',
      '3-5-2',
      '3-4-3',
      '4-1-4-1',
      'custom',
    ];
    expect(FORMATIONS.map((f) => f.id)).toEqual(requiredIds);

    for (const formation of FORMATIONS) {
      expect(formation.slots).toHaveLength(11);
      const goalkeepers = formation.slots.filter((s) => s.isGoalkeeper);
      expect(goalkeepers).toHaveLength(1);
      for (const slot of formation.slots) {
        expect(slot.x).toBeGreaterThanOrEqual(5);
        expect(slot.x).toBeLessThanOrEqual(95);
        expect(slot.y).toBeGreaterThanOrEqual(5);
        expect(slot.y).toBeLessThanOrEqual(95);
      }
    }
  });

  it('preserves assigned players and clears slots back to empty cleanly', () => {
    const initial = createPlayersForFormation('4-3-3');
    expect(initial.every((s) => s.isEmpty)).toBe(true);

    initial[9] = {
      ...initial[9]!,
      isEmpty: false,
      playerId: 'player-99',
      name: 'Alex',
      shirtNumber: 9,
    };

    const updated = applyFormationToPlayers('4-4-2', initial);
    expect(updated).toHaveLength(11);
    expect(updated[9]?.playerId).toBe('player-99');
    expect(updated[9]?.name).toBe('Alex');
    expect(updated[9]?.shirtNumber).toBe(9);
    expect(updated[9]?.isEmpty).toBe(false);

    const cleared = clearPitchSlot(updated[9]!);
    expect(cleared.isEmpty).toBe(true);
    expect(cleared.playerId).toBeUndefined();
    expect(cleared.name).toBe('');
    expect(cleared.shirtNumber).toBeUndefined();
  });

  it('keeps custom positions untouched when switching to custom', () => {
    const initial = createPlayersForFormation('4-3-3');
    initial[5] = { ...initial[5]!, x: 42, y: 33 };

    const custom = applyFormationToPlayers('custom', initial);
    expect(custom[5]?.x).toBe(42);
    expect(custom[5]?.y).toBe(33);
  });
});
