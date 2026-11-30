import { fireEvent, render, screen } from '@testing-library/react';
import { createPlayersForFormation } from '@/formations/presets';
import { TacticalPitch } from './TacticalPitch';

describe('TacticalPitch', () => {
  it('renders 11 player markers and supports keyboard nudging', () => {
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

    const gkButton = screen.getByRole('button', { name: /GK, shirt number 1/i });
    expect(gkButton).toBeInTheDocument();
    expect(screen.getAllByRole('button')).toHaveLength(11);

    fireEvent.keyDown(gkButton, { key: 'ArrowUp' });
    expect(onMovePlayer).toHaveBeenCalledWith(players[0]!.slotId, 50, 89);
  });
});
