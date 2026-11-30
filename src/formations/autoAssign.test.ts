import { createPlayersForFormation } from './presets';
import { fillAllEmptyPositions, findBestFreeSlotForPlayer } from './autoAssign';
import type { Player } from '@/types';

function makePlayer(
  id: string,
  name: string,
  shirtNumber: number,
  preferredPositions: Player['preferredPositions']
): Player {
  const now = '2026-11-30T00:00:00.000Z';
  return {
    id,
    name,
    shirtNumber,
    preferredPositions,
    createdAt: now,
    updatedAt: now,
  };
}

describe('Auto-placement and Fill All Positions', () => {
  it('places a player into their highest-priority free preferred position', () => {
    const slots = createPlayersForFormation('4-3-3');
    const player = makePlayer('p1', 'Elena', 7, ['RW', 'ST']);

    const first = findBestFreeSlotForPlayer(player, slots);
    expect(first?.slotRole).toBe('RW');
    expect(first?.matchType).toBe('primary');

    // Occupy RW, then next add should pick secondary ST
    const occupied = slots.map((s) =>
      s.slotId === first!.slotId
        ? { ...s, isEmpty: false, playerId: 'other', name: 'Other', shirtNumber: 11 }
        : s
    );
    const second = findBestFreeSlotForPlayer(player, occupied);
    expect(second?.slotRole).toBe('ST');
    expect(second?.matchType).toBe('secondary');
  });

  it('fills all 11 positions optimally based on squad preferred positions', () => {
    const slots = createPlayersForFormation('4-3-3');
    const squad: Player[] = [
      makePlayer('1', 'GK1', 1, ['GK']),
      makePlayer('2', 'LB1', 3, ['LB']),
      makePlayer('3', 'CB1', 4, ['CB']),
      makePlayer('4', 'CB2', 5, ['CB']),
      makePlayer('5', 'RB1', 2, ['RB']),
      makePlayer('6', 'CDM1', 6, ['CDM']),
      makePlayer('7', 'CM1', 8, ['CM']),
      makePlayer('8', 'FlexCM', 10, ['RW', 'CM']), // prefers RW, also plays CM
      makePlayer('9', 'LW1', 11, ['LW']),
      makePlayer('10', 'ST1', 9, ['ST']),
      makePlayer('11', 'PureRW', 7, ['RW']), // only plays RW
    ];

    const result = fillAllEmptyPositions(squad, slots, []);
    expect(result.filledCount).toBe(11);
    expect(result.remainingEmptyCount).toBe(0);

    const rwSlot = result.updatedPlayers.find((s) => s.role === 'RW');
    const cmSlots = result.updatedPlayers.filter((s) => s.role === 'CM');
    expect(rwSlot?.name).toBe('PureRW');
    expect(cmSlots.map((s) => s.name)).toContain('FlexCM');
  });

  it('does not overwrite already-placed starters or bench players when filling XI', () => {
    const slots = createPlayersForFormation('4-3-3');
    const gkSlot = slots.find((s) => s.role === 'GK')!;
    const withManualGk = slots.map((s) =>
      s.slotId === gkSlot.slotId
        ? { ...s, isEmpty: false, playerId: 'p-sub', name: 'BenchGK', shirtNumber: 13 }
        : s
    );

    const squad: Player[] = [
      makePlayer('p-sub', 'BenchGK', 13, ['GK']),
      makePlayer('p-bench', 'BenchST', 19, ['ST']),
      makePlayer('p-st', 'StarterST', 9, ['ST']),
    ];

    const result = fillAllEmptyPositions(squad, withManualGk, [
      { id: 'sub-1', playerId: 'p-bench', name: 'BenchST', shirtNumber: 19 },
    ]);

    expect(result.filledCount).toBe(1);
    expect(result.updatedPlayers.find((s) => s.role === 'GK')?.name).toBe('BenchGK');
    expect(result.updatedPlayers.find((s) => s.role === 'ST')?.name).toBe('StarterST');
  });
});
