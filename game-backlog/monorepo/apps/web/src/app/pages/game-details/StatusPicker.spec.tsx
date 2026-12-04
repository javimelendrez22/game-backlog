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
import { StatusPicker } from './StatusPicker';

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
  rating: null,
  hoursPlayed: 32,
  completedAt: null,
  createdAt: '2026-11-01T00:00:00.000Z',
  updatedAt: '2026-11-01T00:00:00.000Z',
  ...over,
});

/** Feeds the picker from the detail cache, the way the details page does. */
function Harness() {
  const { data } = useGame(ID);
  return data ? <StatusPicker game={data} /> : null;
}

function renderPicker() {
  const client = new QueryClient({
    defaultOptions: { queries: { retry: false }, mutations: { retry: false } },
  });
  client.setQueryData(gamesKeys.detail(ID), game());
  render(
    <QueryClientProvider client={client}>
      <ToastProvider>
        <Harness />
      </ToastProvider>
    </QueryClientProvider>,
  );
  return screen.getByRole('group', { name: 'Status' });
}

const pressed = (group: HTMLElement) =>
  within(group)
    .getAllByRole('button')
    .filter((b) => b.getAttribute('aria-pressed') === 'true')
    .map((b) => b.textContent);

// A tiny fake server: PATCH changes what later GETs return, like the real API.
let stored: Game;

beforeEach(() => {
  stored = game();
  get.mockReset();
  patch.mockReset();
  get.mockImplementation(async () => ({ data: stored }));
});

const saves = () =>
  patch.mockImplementation(async (_url, body) => {
    stored = { ...stored, ...(body as Partial<Game>) };
    return { data: stored };
  });

describe('StatusPicker', () => {
  it('lists every status in a group named by the visible "Status" label', () => {
    const group = renderPicker();

    expect(
      within(group)
        .getAllByRole('button')
        .map((b) => b.textContent),
    ).toEqual(['Playing', 'Backlog', 'Completed', 'Wishlist', 'Dropped']);
    expect(pressed(group)).toEqual(['Playing']);
  });

  it('saves a new status, presses it right away and shows its toast', async () => {
    saves();
    const group = renderPicker();

    fireEvent.click(within(group).getByRole('button', { name: 'Completed' }));

    await waitFor(() => expect(pressed(group)).toEqual(['Completed']));
    expect(patch).toHaveBeenCalledWith(`/games/${ID}`, { status: 'completed' });
    expect(await screen.findByText('Game cleared!')).toBeTruthy();
    expect(screen.getByText('You finished Ashen Circuit in 32 h.')).toBeTruthy();
  });

  it('does nothing when the current status is picked again', () => {
    const group = renderPicker();

    fireEvent.click(within(group).getByRole('button', { name: 'Playing' }));

    expect(patch).not.toHaveBeenCalled();
  });

  it('goes back to the old status and shows an error toast when the save fails', async () => {
    patch.mockRejectedValue(new Error('Network Error'));
    const group = renderPicker();

    fireEvent.click(within(group).getByRole('button', { name: 'Dropped' }));

    // The toast lives in a popover jsdom keeps closed, so match its text.
    expect(await screen.findByText('Couldn’t save changes')).toBeTruthy();
    await waitFor(() => expect(pressed(group)).toEqual(['Playing']));
  });
});
