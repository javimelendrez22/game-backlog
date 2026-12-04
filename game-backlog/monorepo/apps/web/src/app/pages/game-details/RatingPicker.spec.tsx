import {
  fireEvent,
  render,
  screen,
  waitFor,
  within,
} from '@testing-library/react';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import type { Game } from '@org/contracts';
import { api, gamesKeys, useGame } from '../../api/games';
import { ToastProvider } from '../../ui/toast';
import { RatingPicker } from './RatingPicker';

const get = vi.spyOn(api, 'get');
const patch = vi.spyOn(api, 'patch');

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

/** Feeds the picker from the detail cache, the way the details page does. */
function Harness() {
  const { data } = useGame(ID);
  return data ? <RatingPicker game={data} /> : null;
}

let stored: Game;

function renderPicker(over: Partial<Game> = {}) {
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
  return screen.getByRole('group', { name: 'Your rating' });
}

const pressed = (group: HTMLElement) =>
  within(group)
    .getAllByRole('button')
    .filter((b) => b.getAttribute('aria-pressed') === 'true')
    .map((b) => b.textContent);

beforeEach(() => {
  get.mockReset();
  patch.mockReset();
  get.mockImplementation(async () => ({ data: stored }));
});

const saves = () =>
  patch.mockImplementation(async (_url, body) => {
    stored = { ...stored, ...(body as Partial<Game>) };
    return { data: stored };
  });

describe('RatingPicker', () => {
  it('offers ten scores named with their tier and shows the current tier', () => {
    const group = renderPicker();

    const buttons = within(group).getAllByRole('button');
    expect(buttons.map((b) => b.textContent)).toEqual([
      '1',
      '2',
      '3',
      '4',
      '5',
      '6',
      '7',
      '8',
      '9',
      '10',
    ]);
    expect(buttons[9].getAttribute('aria-label')).toBe(
      'Rate 10 out of 10, Legendary',
    );
    expect(pressed(group)).toEqual(['8']);
    expect(screen.getByText('8 / 10')).toBeTruthy();
    expect(screen.getByText('Rare')).toBeTruthy();
  });

  it('shows "Not rated" and no tier badge without a rating', () => {
    const group = renderPicker({ rating: null });

    expect(screen.getByText('Not rated')).toBeTruthy();
    expect(pressed(group)).toEqual([]);
    expect(screen.queryByText('Rare')).toBeNull();
  });

  it('saves a new score, presses it right away and shows its toast', async () => {
    saves();
    const group = renderPicker();

    fireEvent.click(
      within(group).getByRole('button', { name: 'Rate 9 out of 10, Epic' }),
    );

    await waitFor(() => expect(pressed(group)).toEqual(['9']));
    expect(patch).toHaveBeenCalledWith(`/games/${ID}`, { rating: 9 });
    expect(screen.getByText('Epic')).toBeTruthy();
    expect(await screen.findByText('Rated 9 / 10')).toBeTruthy();
    expect(
      screen.getByText('Legendary pick. Saved to Ashen Circuit.'),
    ).toBeTruthy();
  });

  it('does nothing when the current score is picked again', () => {
    const group = renderPicker();

    fireEvent.click(within(group).getByRole('button', { name: /^Rate 8 / }));

    expect(patch).not.toHaveBeenCalled();
  });

  it('goes back to the old score and shows an error toast when the save fails', async () => {
    patch.mockRejectedValue(new Error('Network Error'));
    const group = renderPicker();

    fireEvent.click(within(group).getByRole('button', { name: /^Rate 3 / }));

    expect(await screen.findByText('Couldn’t save changes')).toBeTruthy();
    await waitFor(() => expect(pressed(group)).toEqual(['8']));
  });
});
