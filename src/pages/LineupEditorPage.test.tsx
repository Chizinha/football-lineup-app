import 'fake-indexeddb/auto';
import { fireEvent, render, screen, waitFor } from '@testing-library/react';
import { MemoryRouter, Route, Routes } from 'react-router-dom';
import { ToastProvider } from '@/components/ui/Toast';
import { addPlayer, db } from '@/db/database';
import { LineupEditorPage } from './LineupEditorPage';

describe('LineupEditorPage workflows', () => {
  beforeEach(async () => {
    await db.players.clear();
    await db.lineups.clear();
  });

  it('auto-places into most preferred free position, fills XI, swaps, removes, and updates role on move', async () => {
    await addPlayer({ name: 'Elena', shirtNumber: 7, preferredPositions: ['RW', 'ST'] });
    await addPlayer({ name: 'Noah', shirtNumber: 9, preferredPositions: ['ST'] });
    await addPlayer({ name: 'Liam', shirtNumber: 1, preferredPositions: ['GK'] });

    render(
      <ToastProvider>
        <MemoryRouter initialEntries={['/lineup/new']}>
          <Routes>
            <Route path="/lineup/new" element={<LineupEditorPage />} />
          </Routes>
        </MemoryRouter>
      </ToastProvider>
    );

    // Wait for squad to load in SquadPicker
    expect(await screen.findByText('Elena')).toBeInTheDocument();

    // No slot is highlighted; click Start on Elena -> should auto-place at RW
    const startButtons = screen.getAllByRole('button', { name: 'Start' });
    fireEvent.click(startButtons[1]!); // sorted by shirtNumber: #1 Liam, #7 Elena, #9 Noah

    expect(
      await screen.findByRole('button', { name: /Elena, shirt number 7, RW/i })
    ).toBeInTheDocument();

    // Click Fill XI to place remaining squad players (Liam -> GK, Noah -> ST)
    fireEvent.click(screen.getByRole('button', { name: /fill xi/i }));

    const noahBtn = await screen.findByRole('button', {
      name: /Noah, shirt number 9, ST/i,
    });
    expect(noahBtn).toBeInTheDocument();

    // Move Noah down from ST (y=17.5) toward CB using Shift+ArrowDown (3 grid cells per press)
    fireEvent.click(noahBtn);
    for (let i = 0; i < 8; i++) {
      fireEvent.keyDown(noahBtn, { key: 'ArrowDown', shiftKey: true });
    }

    // After moving down into defensive line (y=78), Noah's role should dynamically update to CB
    await waitFor(() => {
      expect(
        screen.getByRole('button', { name: /Noah, shirt number 9, CB/i })
      ).toBeInTheDocument();
    });

    // Remove Noah from the CB slot -> slot returns to Empty CB position and Noah is removed from pitch
    fireEvent.click(screen.getByRole('button', { name: /^remove$/i }));
    await waitFor(() => {
      expect(
        screen.queryByRole('button', { name: /Noah, shirt number 9/i })
      ).not.toBeInTheDocument();
      expect(
        screen.getByRole('button', { name: 'Empty CB position, selected' })
      ).toBeInTheDocument();
    });

    // Swap Elena (RW) with Liam (GK)
    const elenaBtn = screen.getByRole('button', { name: /Elena, shirt number 7, RW/i });
    fireEvent.click(elenaBtn);
    fireEvent.click(screen.getByRole('button', { name: /swap position/i }));
    fireEvent.click(screen.getByRole('button', { name: /Liam, shirt number 1, GK/i }));

    await waitFor(() => {
      expect(
        screen.getByRole('button', { name: /Elena, shirt number 7, GK/i })
      ).toBeInTheDocument();
      expect(
        screen.getByRole('button', { name: /Liam, shirt number 1, RW/i })
      ).toBeInTheDocument();
    });
  });
});
