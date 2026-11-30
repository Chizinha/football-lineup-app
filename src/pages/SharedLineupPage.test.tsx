import 'fake-indexeddb/auto';
import { fireEvent, render, screen, waitFor } from '@testing-library/react';
import { MemoryRouter, Route, Routes } from 'react-router-dom';
import { ToastProvider } from '@/components/ui/Toast';
import { db, listLineups } from '@/db/database';
import { createPlayersForFormation } from '@/formations/presets';
import { buildSharePayload, encodeSharePayload } from '@/sharing/shareLink';
import { SharedLineupPage } from './SharedLineupPage';

describe('SharedLineupPage', () => {
  beforeEach(async () => {
    await db.players.clear();
    await db.lineups.clear();
  });

  it('reconstructs a shared lineup and saves a local copy', async () => {
    const payload = buildSharePayload({
      name: 'Cup Final',
      opponent: 'United U15',
      formation: '4-3-3',
      pitchOrientation: 'vertical',
      startingPlayers: createPlayersForFormation('4-3-3'),
      substitutes: [{ id: 's1', name: 'Owen', shirtNumber: 12 }],
    });
    const encoded = encodeSharePayload(payload);

    render(
      <ToastProvider>
        <MemoryRouter initialEntries={[`/shared/${encoded}`]}>
          <Routes>
            <Route path="/shared/*" element={<SharedLineupPage />} />
            <Route path="/lineup/:id" element={<div>Editor</div>} />
          </Routes>
        </MemoryRouter>
      </ToastProvider>
    );

    expect(screen.getByRole('heading', { name: 'Cup Final' })).toBeInTheDocument();
    expect(screen.getByText('Owen')).toBeInTheDocument();

    fireEvent.click(screen.getByRole('button', { name: /save local copy/i }));

    await waitFor(async () => {
      const saved = await listLineups();
      expect(saved).toHaveLength(1);
      expect(saved[0]?.name).toBe('Cup Final');
    });
  });

  it('shows a helpful error state for invalid share links', () => {
    render(
      <ToastProvider>
        <MemoryRouter initialEntries={['/shared/invalid-data']}>
          <Routes>
            <Route path="/shared/*" element={<SharedLineupPage />} />
          </Routes>
        </MemoryRouter>
      </ToastProvider>
    );

    expect(
      screen.getByRole('heading', { name: /unable to open shared lineup/i })
    ).toBeInTheDocument();
  });
});
