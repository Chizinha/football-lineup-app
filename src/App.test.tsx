import 'fake-indexeddb/auto';
import { render, screen } from '@testing-library/react';
import { App } from './App';

describe('App foundation', () => {
  it('renders the My Lineups landing page with empty state', async () => {
    render(<App />);
    expect(screen.getByRole('heading', { name: 'My Lineups' })).toBeInTheDocument();
    expect(await screen.findByText('No saved lineups yet')).toBeInTheDocument();
    expect(screen.getByRole('link', { name: /create lineup/i })).toBeInTheDocument();
  });
});
