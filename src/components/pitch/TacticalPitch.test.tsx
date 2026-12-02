import { fireEvent, render, screen } from '@testing-library/react';
import { createPlayersForFormation } from '@/formations/presets';
import { TacticalPitch } from './TacticalPitch';

describe('TacticalPitch', () => {
  it('renders 11 slots (including empty slots) and supports keyboard nudging', () => {
    const players = createPlayersForFormation('4-3-3');
    players[0] = {
      ...players[0]!,
      isEmpty: false,
      name: 'Liam',
      shirtNumber: 1,
    };
    const onMovePlayer = vi.fn();
    const onSelectPlayer = vi.fn();

    render(
      <TacticalPitch
        players={players}
        orientation="vertical"
        selectedSlotId={players[0]!.slotId}
        onSelectPlayer={onSelectPlayer}
        onMovePlayer={onMovePlayer}
      />
    );

    const gkButton = screen.getByRole('button', { name: /Liam, shirt number 1, GK/i });
    expect(gkButton).toBeInTheDocument();
    expect(screen.getAllByRole('button')).toHaveLength(11);
    expect(screen.getByRole('button', { name: /Empty ST position/i })).toBeInTheDocument();

    fireEvent.keyDown(gkButton, { key: 'ArrowUp' });
    expect(onMovePlayer).toHaveBeenCalledWith(players[0]!.slotId, 50, 87.5);
  });

  it('triggers swap callback when swap mode is active', () => {
    const players = createPlayersForFormation('4-3-3');
    const onSwapSlot = vi.fn();

    render(
      <TacticalPitch
        players={players}
        orientation="vertical"
        selectedSlotId={players[0]!.slotId}
        swapSourceSlotId={players[0]!.slotId}
        onSelectPlayer={vi.fn()}
        onSwapSlot={onSwapSlot}
        onMovePlayer={vi.fn()}
      />
    );

    const target = screen.getByRole('button', { name: /Empty ST position/i });
    fireEvent.click(target);
    expect(onSwapSlot).toHaveBeenCalledWith(players[9]!.slotId);
  });

  it('does not move a selected player when tapping empty pitch background', () => {
    const players = createPlayersForFormation('4-3-3');
    const onMovePlayer = vi.fn();
    const onSelectPlayer = vi.fn();

    render(
      <TacticalPitch
        players={players}
        orientation="vertical"
        selectedSlotId={players[0]!.slotId}
        onSelectPlayer={onSelectPlayer}
        onMovePlayer={onMovePlayer}
      />
    );

    const pitch = screen.getByRole('region', { name: /Tactical 11-a-side football pitch/i });
    fireEvent.click(pitch);
    expect(onMovePlayer).not.toHaveBeenCalled();
    expect(onSelectPlayer).toHaveBeenCalledWith(null);
  });
});
