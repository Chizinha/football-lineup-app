import {
  clampPosition,
  clientPointToDisplayPercent,
  hasDuplicateStartingPlayers,
  snapToPitchGrid,
  stepOnPitchGrid,
  toCanonicalCoords,
  toDisplayCoords,
} from './coordinates';
import type { LineupPlayer } from '@/types';

describe('pitch coordinate utilities', () => {
  it('clamps coordinates within safe pitch boundaries', () => {
    expect(clampPosition(-10, 120)).toEqual({ x: 5, y: 95 });
    expect(clampPosition(50.24, 75.66)).toEqual({ x: 50.2, y: 75.7 });
  });

  it('round-trips canonical and horizontal display coordinates without loss', () => {
    const original = { x: 24, y: 73 };
    const display = toDisplayCoords(original.x, original.y, 'horizontal');
    const back = toCanonicalCoords(display.x, display.y, 'horizontal');
    expect(back).toEqual(original);
  });

  it('maps client pointer positions to normalized display percentages', () => {
    const rect = { left: 100, top: 200, width: 400, height: 600 };
    expect(clientPointToDisplayPercent(300, 500, rect)).toEqual({ x: 50, y: 50 });
    expect(clientPointToDisplayPercent(50, 100, rect)).toEqual({ x: 5, y: 5 });
  });

  it('detects duplicate assigned players in starting eleven', () => {
    const base: LineupPlayer[] = [
      { slotId: '1', playerId: 'p1', name: 'A', shirtNumber: 1, x: 50, y: 90 },
      { slotId: '2', playerId: 'p2', name: 'B', shirtNumber: 2, x: 20, y: 70 },
    ];
    expect(hasDuplicateStartingPlayers(base)).toBe(false);

    const dup: LineupPlayer[] = [
      ...base,
      { slotId: '3', playerId: 'p1', name: 'A', shirtNumber: 1, x: 80, y: 70 },
    ];
    expect(hasDuplicateStartingPlayers(dup)).toBe(true);
  });

  it('snaps coordinates to the proportional 26x40 pitch grid', () => {
    expect(snapToPitchGrid(50, 50)).toEqual({ x: 50, y: 50 });
    expect(snapToPitchGrid(49.1, 90.8)).toEqual({ x: 50, y: 90 });
    expect(snapToPitchGrid(-10, 120)).toEqual({ x: 7.7, y: 95 });
  });

  it('steps across pitch grid cells in both vertical and horizontal orientations', () => {
    expect(stepOnPitchGrid(50, 90, 0, -1, 'vertical')).toEqual({ x: 50, y: 87.5 });
    expect(stepOnPitchGrid(50, 90, 1, 0, 'horizontal')).toEqual({ x: 50, y: 92.5 });
  });
});
