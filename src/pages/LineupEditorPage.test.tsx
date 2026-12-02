import 'fake-indexeddb/auto';
import { fireEvent, render, screen, waitFor, within } from '@testing-library/react';
import { MemoryRouter, Route, Routes } from 'react-router-dom';
import { ToastProvider } from '@/components/ui/Toast';
import { addPlayer, db } from '@/db/database';
import { LineupEditorPage } from './LineupEditorPage';

describe('LineupEditorPage workflows', () => {
  beforeEach(async () => {
    await db.players.clear();
    await db.lineups.clear();
    await db.customFormations.clear();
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

  it('saves a custom formation and lets the coach pick it from the top formation row', async () => {
    render(
      <ToastProvider>
        <MemoryRouter initialEntries={['/lineup/new']}>
          <Routes>
            <Route path="/lineup/new" element={<LineupEditorPage />} />
          </Routes>
        </MemoryRouter>
      </ToastProvider>
    );

    // Move ST down into CAM zone so the layout differs from 4-3-3
    const stSlot = screen.getByRole('button', { name: /Empty ST position/i });
    fireEvent.click(stSlot);
    fireEvent.keyDown(stSlot, { key: 'ArrowDown', shiftKey: true });
    fireEvent.keyDown(stSlot, { key: 'ArrowDown', shiftKey: true });

    expect(
      await screen.findByRole('button', { name: /Empty CAM position/i })
    ).toBeInTheDocument();

    // Save current layout as a custom formation
    fireEvent.click(screen.getByRole('button', { name: /save formation/i }));
    const dialog = await screen.findByRole('dialog');
    const nameInput = within(dialog).getByLabelText(/formation name/i);
    fireEvent.change(nameInput, { target: { value: '4-2-3-1 Narrow' } });
    fireEvent.click(within(dialog).getByRole('button', { name: /^save formation$/i }));

    // New formation pill appears in the formation row and is selected
    const customRadio = await screen.findByRole('radio', {
      name: '4-2-3-1 Narrow',
    });
    expect(customRadio).toHaveAttribute('aria-checked', 'true');

    // Switch to 4-4-2, then back to the saved custom formation
    fireEvent.click(screen.getByRole('radio', { name: '4-4-2' }));
    expect(
      screen.queryByRole('button', { name: /Empty CAM position/i })
    ).not.toBeInTheDocument();

    fireEvent.click(customRadio);
    expect(
      await screen.findByRole('button', { name: /Empty CAM position/i })
    ).toBeInTheDocument();
  });

  it('suggests matching squad players by preferred position in the selected slot box', async () => {
    await addPlayer({ name: 'Elena', shirtNumber: 7, preferredPositions: ['RW', 'ST'] });
    await addPlayer({ name: 'Liam', shirtNumber: 1, preferredPositions: ['GK'] });
    await addPlayer({ name: 'Maya', shirtNumber: 10, preferredPositions: ['CAM', 'ST'] });

    render(
      <ToastProvider>
        <MemoryRouter initialEntries={['/lineup/new']}>
          <Routes>
            <Route path="/lineup/new" element={<LineupEditorPage />} />
          </Routes>
        </MemoryRouter>
      </ToastProvider>
    );

    expect(await screen.findByText('Elena')).toBeInTheDocument();

    // Select the empty ST position -> Elena (2nd) and Maya (2nd) fit ST, Liam (GK) should not be suggested
    fireEvent.click(screen.getByRole('button', { name: /Empty ST position/i }));

    expect(await screen.findByText(/Suggested from squad for ST/i)).toBeInTheDocument();
    const elenaSuggestion = screen.getByRole('button', { name: /#7 Elena/i });
    expect(elenaSuggestion).toBeInTheDocument();
    expect(screen.queryByRole('button', { name: /#1 Liam/i })).not.toBeInTheDocument();

    // Clicking the suggestion assigns Elena to ST
    fireEvent.click(elenaSuggestion);
    expect(
      await screen.findByRole('button', { name: /Elena, shirt number 7, ST/i })
    ).toBeInTheDocument();
  });
});
