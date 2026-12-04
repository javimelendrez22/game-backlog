import { fireEvent, render, screen, waitFor } from '@testing-library/react';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import type { Game } from '@org/contracts';
import { api, gamesKeys, useGame } from '../../api/games';
import { ToastProvider } from '../../ui/toast';
import { HoursCard } from './HoursCard';

const get = vi.spyOn(api, 'get');
const post = vi.spyOn(api, 'post');

const ID = '00000000-0000-4000-8000-000000000001';

const game = (over: Partial<Game> = {}): Game => ({
  id: ID,
  igdbId: null,
  title: 'Ashen Circuit',
  platforms: ['pc'],
  genres: [],
  developer: null,
  publisher: null,
  releaseDate: null,
  coverImageUrl: null,
  status: 'playing',
  rating: 8,
  hoursPlayed: 32,
  completedAt: null,
  createdAt: '2026-11-01T00:00:00.000Z',
  updatedAt: '2026-11-01T00:00:00.000Z',
  ...over,
});

/** Feeds the card from the detail cache, the way the details page does. */
function Harness() {
  const { data } = useGame(ID);
  return data ? <HoursCard game={data} /> : null;
}

let stored: Game;

function renderCard(over: Partial<Game> = {}) {
  stored = game(over);
  const client = new QueryClient({
    defaultOptions: { queries: { retry: false }, mutations: { retry: false } },
  });
  client.setQueryData(gamesKeys.detail(ID), stored);
  render(
    <QueryClientProvider client={client}>
      <ToastProvider>
        <Harness />
      </ToastProvider>
    </QueryClientProvider>,
  );
  return screen.getByRole('button', { name: 'Add 1 hour' });
}

/** A server that adds the hours the way POST /games/:id/hours does. */
const adds = () =>
  post.mockImplementation(async (_url, body) => {
    const { hours } = body as { hours: number };
    stored = { ...stored, hoursPlayed: (stored.hoursPlayed ?? 0) + hours };
    return { data: stored };
  });

beforeEach(() => {
  get.mockReset();
  post.mockReset();
  get.mockImplementation(async () => ({ data: stored }));
});

describe('HoursCard', () => {
  it('adds an hour, shows it right away and shows the progress toast', async () => {
    adds();
    const button = renderCard();
    expect(screen.getByText('32 h')).toBeTruthy();

    fireEvent.click(button);

    expect(await screen.findByText('33 h')).toBeTruthy();
    expect(post).toHaveBeenCalledWith(`/games/${ID}/hours`, { hours: 1 });
    expect(await screen.findByText('+1 hour logged')).toBeTruthy();
    expect(screen.getByText('33 h total on Ashen Circuit.')).toBeTruthy();
  });

  it('starts an untracked game at 1 h', async () => {
    adds();
    const button = renderCard({ hoursPlayed: null });
    expect(screen.getByText('Not tracked')).toBeTruthy();

    fireEvent.click(button);

    expect(await screen.findByText('1 h')).toBeTruthy();
    expect(
      await screen.findByText('1 h total on Ashen Circuit.'),
    ).toBeTruthy();
  });

  it('is disabled while a save is in flight, so a double click logs one hour', async () => {
    let finish: () => void = () => undefined;
    post.mockImplementation(
      (_url, body) =>
        new Promise((resolve) => {
          finish = () => {
            const { hours } = body as { hours: number };
            stored = { ...stored, hoursPlayed: (stored.hoursPlayed ?? 0) + hours };
            resolve({ data: stored });
          };
        }),
    );
    const button = renderCard();

    fireEvent.click(button);
    await waitFor(() => expect(button.hasAttribute('disabled')).toBe(true));
    fireEvent.click(button);

    expect(post).toHaveBeenCalledTimes(1);
    expect(screen.getByText('33 h')).toBeTruthy();

    finish();
    await waitFor(() => expect(button.hasAttribute('disabled')).toBe(false));
    expect(screen.getByText('33 h')).toBeTruthy();
  });

  it('goes back to the old total and shows an error toast when the save fails', async () => {
    post.mockRejectedValue(new Error('Network Error'));
    const button = renderCard();

    fireEvent.click(button);

    expect(await screen.findByText('Couldn’t save changes')).toBeTruthy();
    await waitFor(() => expect(screen.getByText('32 h')).toBeTruthy());
    expect(button.hasAttribute('disabled')).toBe(false);
  });
});
