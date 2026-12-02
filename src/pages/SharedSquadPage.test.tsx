import 'fake-indexeddb/auto';
import { fireEvent, render, screen, waitFor } from '@testing-library/react';
import { MemoryRouter, Route, Routes } from 'react-router-dom';
import { ToastProvider } from '@/components/ui/Toast';
import { addPlayer, db, listPlayers } from '@/db/database';
import {
  buildSquadSharePayload,
  encodeSquadSharePayload,
} from '@/sharing/squadShareLink';
import { SharedSquadPage } from './SharedSquadPage';

describe('SharedSquadPage', () => {
  beforeEach(async () => {
    await db.players.clear();
  });

  it('renders per-player diff and merges selected changes into IndexedDB', async () => {
    await addPlayer({ name: 'Liam', shirtNumber: 1, preferredPositions: ['GK'] });
    await addPlayer({ name: 'Elena', shirtNumber: 7, preferredPositions: ['RW'] });

    const encoded = encodeSquadSharePayload(
      buildSquadSharePayload(
        [
          { name: 'Liam', shirtNumber: 1, preferredPositions: ['GK'] },
          { name: 'Elena', shirtNumber: 7, preferredPositions: ['RW', 'ST'] },
          { name: 'Noah', shirtNumber: 9, preferredPositions: ['ST'] },
        ],
        'Coach B Squad'
      )
    );

    render(
      <ToastProvider>
        <MemoryRouter initialEntries={[`/shared-squad/${encoded}`]}>
          <Routes>
            <Route path="/shared-squad/*" element={<SharedSquadPage />} />
            <Route path="/squad" element={<div>Squad Page</div>} />
          </Routes>
        </MemoryRouter>
      </ToastProvider>
    );

    expect(await screen.findByText('Coach B Squad')).toBeInTheDocument();
    expect(await screen.findByText('Update')).toBeInTheDocument();
    expect(screen.getByText('New player')).toBeInTheDocument();
    expect(screen.getByText('In sync')).toBeInTheDocument();

    fireEvent.click(screen.getByRole('button', { name: /Merge selected \(2\)/i }));

    await waitFor(async () => {
      const players = await listPlayers();
      expect(players).toHaveLength(3);
      expect(players.find((p) => p.name === 'Elena')?.preferredPositions).toEqual([
        'RW',
        'ST',
      ]);
      expect(players.find((p) => p.name === 'Noah')?.shirtNumber).toBe(9);
    });
  });

  it('shows an error state for invalid squad share links', () => {
    render(
      <ToastProvider>
        <MemoryRouter initialEntries={['/shared-squad/invalid!']}>
          <Routes>
            <Route path="/shared-squad/*" element={<SharedSquadPage />} />
          </Routes>
        </MemoryRouter>
      </ToastProvider>
    );

    expect(screen.getByText(/Unable to open shared squad/i)).toBeInTheDocument();
  });
});
