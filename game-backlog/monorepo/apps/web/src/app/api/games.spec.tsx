import { act, renderHook, waitFor } from '@testing-library/react';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import type { ReactNode } from 'react';
import type { Game, GameListResponse, UpdateGame } from '@org/contracts';
import { api, gamesKeys, useUpdateGame } from './games';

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

const other = game({
  id: '00000000-0000-4000-8000-000000000002',
  title: 'Glass Orchard',
  status: 'backlog',
});

const page = (items: Game[]): GameListResponse => ({
  items,
  meta: { page: 1, pageSize: 60, total: items.length, totalPages: 1 },
});

/** A PATCH response the test settles by hand, to control the order of events. */
function deferred() {
  let resolve!: (g: Game) => void;
  let reject!: (e: Error) => void;
  const promise = new Promise<{ data: Game }>((res, rej) => {
    resolve = (g) => res({ data: g });
    reject = rej;
  });
  return { promise, resolve, reject };
}

let client: QueryClient;
const detail = () => client.getQueryData<Game>(gamesKeys.detail(ID));
const listKey = gamesKeys.list({});
const statusListKey = gamesKeys.list({ status: 'playing' });

function setup() {
  client = new QueryClient({
    defaultOptions: { queries: { retry: false }, mutations: { retry: false } },
  });
  client.setQueryData(gamesKeys.detail(ID), game());
  client.setQueryData(listKey, page([game(), other]));
  client.setQueryData(statusListKey, page([game()]));
  const wrapper = ({ children }: { children: ReactNode }) => (
    <QueryClientProvider client={client}>{children}</QueryClientProvider>
  );
  return renderHook(() => useUpdateGame(ID), { wrapper }).result;
}

const update = (result: ReturnType<typeof setup>, input: UpdateGame) =>
  act(() => result.current.mutate(input));

beforeEach(() => {
  patch.mockReset();
});

describe('useUpdateGame', () => {
  it('sends PATCH /games/:id with the changed fields', async () => {
    patch.mockResolvedValue({ data: game({ status: 'completed' }) });
    const result = setup();

    update(result, { status: 'completed' });

    await waitFor(() => expect(result.current.isSuccess).toBe(true));
    expect(patch).toHaveBeenCalledWith(`/games/${ID}`, { status: 'completed' });
  });

  it('shows the change at once, then stores the saved game', async () => {
    const res = deferred();
    patch.mockReturnValue(res.promise);
    const result = setup();

    update(result, { status: 'completed' });
    await waitFor(() => expect(detail()?.status).toBe('completed'));

    const saved = game({
      status: 'completed',
      updatedAt: '2026-11-28T00:00:00.000Z',
    });
    act(() => res.resolve(saved));
    await waitFor(() => expect(result.current.isSuccess).toBe(true));
    expect(detail()).toEqual(saved);
  });

  it('puts the saved game into every cached list and still refetches them', async () => {
    const saved = game({ status: 'completed' });
    patch.mockResolvedValue({ data: saved });
    const result = setup();

    update(result, { status: 'completed' });
    await waitFor(() => expect(result.current.isSuccess).toBe(true));

    const list = client.getQueryData<GameListResponse>(listKey);
    expect(list?.items).toEqual([saved, other]);
    // The filtered list gets the new values too; the refetch is what drops it.
    expect(client.getQueryData<GameListResponse>(statusListKey)?.items).toEqual(
      [saved],
    );
    await waitFor(() => {
      expect(client.getQueryState(listKey)?.isInvalidated).toBe(true);
      expect(client.getQueryState(statusListKey)?.isInvalidated).toBe(true);
    });
  });

  it('rolls the detail back and leaves the lists alone when the save fails', async () => {
    patch.mockRejectedValue(new Error('Network Error'));
    const result = setup();

    update(result, { status: 'dropped' });
    await waitFor(() => expect(result.current.isError).toBe(true));

    expect(detail()).toEqual(game());
    expect(client.getQueryData<GameListResponse>(listKey)?.items).toEqual([
      game(),
      other,
    ]);
  });

  describe('with two clicks in flight', () => {
    it('does not roll back the newer click when the older one fails', async () => {
      const first = deferred();
      const second = deferred();
      patch
        .mockReturnValueOnce(first.promise)
        .mockReturnValueOnce(second.promise);
      const result = setup();

      update(result, { status: 'completed' });
      await waitFor(() => expect(detail()?.status).toBe('completed'));
      update(result, { status: 'dropped' });
      await waitFor(() => expect(detail()?.status).toBe('dropped'));

      act(() => first.reject(new Error('Network Error')));
      await waitFor(() => expect(patch).toHaveBeenCalledTimes(2));
      // Give the failed mutation's callbacks a chance to run.
      await act(async () => {
        await first.promise.catch(() => undefined);
      });
      expect(detail()?.status).toBe('dropped');

      const saved = game({ status: 'dropped' });
      act(() => second.resolve(saved));
      await waitFor(() => expect(detail()).toEqual(saved));
    });

    it('does not let the older response overwrite the newer click', async () => {
      const first = deferred();
      const second = deferred();
      patch
        .mockReturnValueOnce(first.promise)
        .mockReturnValueOnce(second.promise);
      const result = setup();

      update(result, { status: 'completed' });
      await waitFor(() => expect(detail()?.status).toBe('completed'));
      update(result, { status: 'dropped' });
      await waitFor(() => expect(detail()?.status).toBe('dropped'));

      await act(async () => {
        first.resolve(game({ status: 'completed' }));
        await first.promise;
      });
      expect(detail()?.status).toBe('dropped');

      const saved = game({ status: 'dropped' });
      act(() => second.resolve(saved));
      await waitFor(() => expect(detail()).toEqual(saved));
    });
  });
});
