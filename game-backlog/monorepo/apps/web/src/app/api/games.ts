import axios, { isAxiosError } from 'axios';
import {
  keepPreviousData,
  useMutation,
  useQuery,
  useQueryClient,
} from '@tanstack/react-query';
import {
  gameListResponseSchema,
  gameSchema,
  type CreateGameInput,
  type Game,
  type GameListResponse,
  type GameSortField,
  type GameStatus,
  type LogHours,
  type Platform,
  type SortOrder,
  type UpdateGame,
} from '@org/contracts';

export const api = axios.create({ baseURL: '/api' });

/** Filters the web app sends to GET /api/games (all optional). */
export interface GamesFilter {
  status?: GameStatus;
  platform?: Platform;
  search?: string;
  sortBy?: GameSortField;
  sortOrder?: SortOrder;
  pageSize?: number;
}

export async function listGames(
  filter: GamesFilter = {},
): Promise<GameListResponse> {
  const params = Object.fromEntries(
    Object.entries(filter).filter(([, v]) => v !== undefined && v !== ''),
  );
  const { data } = await api.get('/games', { params });
  return gameListResponseSchema.parse(data);
}

export const gamesKeys = {
  all: ['games'] as const,
  lists: ['games', 'list'] as const,
  list: (filter: GamesFilter) => ['games', 'list', filter] as const,
  detail: (id: string) => ['games', 'detail', id] as const,
};

export function useGames(filter: GamesFilter = {}) {
  return useQuery({
    queryKey: gamesKeys.list(filter),
    queryFn: () => listGames(filter),
    placeholderData: keepPreviousData,
  });
}

export async function getGame(id: string): Promise<Game> {
  const { data } = await api.get(`/games/${id}`);
  return gameSchema.parse(data);
}

/** True for an axios error the API answered with 404. */
export function isNotFound(error: unknown): boolean {
  return isAxiosError(error) && error.response?.status === 404;
}

/**
 * GET /api/games/:id. Coming from the library, the game is usually already in a
 * cached list page, so that copy shows at once while the fresh one loads.
 */
export function useGame(id: string) {
  const queryClient = useQueryClient();
  return useQuery({
    queryKey: gamesKeys.detail(id),
    queryFn: () => getGame(id),
    placeholderData: () => {
      for (const [, page] of queryClient.getQueriesData<GameListResponse>({
        queryKey: gamesKeys.lists,
      })) {
        const hit = page?.items.find((g) => g.id === id);
        if (hit) return hit;
      }
      return undefined;
    },
    // A missing game stays missing; only retry other failures.
    retry: (count, error) => !isNotFound(error) && count < 1,
  });
}

export async function createGame(input: CreateGameInput): Promise<Game> {
  const { data } = await api.post('/games', input);
  return gameSchema.parse(data);
}

/** POST /api/games, then refetch every games list so the new game shows up. */
export function useCreateGame() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: createGame,
    onSuccess: () => queryClient.invalidateQueries({ queryKey: gamesKeys.all }),
  });
}

export async function deleteGame(id: string): Promise<void> {
  await api.delete(`/games/${id}`);
}

/**
 * DELETE /api/games/:id. On success the game's detail cache is dropped (so it
 * can't flash back as placeholder data) and every list refetches without it.
 */
export function useDeleteGame() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: deleteGame,
    onSuccess: (_data, id) => {
      queryClient.removeQueries({ queryKey: gamesKeys.detail(id) });
      return queryClient.invalidateQueries({ queryKey: gamesKeys.lists });
    },
  });
}

export async function updateGame(id: string, input: UpdateGame): Promise<Game> {
  const { data } = await api.patch(`/games/${id}`, input);
  return gameSchema.parse(data);
}

export async function logHours(id: string, input: LogHours): Promise<Game> {
  const { data } = await api.post(`/games/${id}/hours`, input);
  return gameSchema.parse(data);
}

/**
 * A change to one game with an optimistic update: the detail cache shows
 * `optimistic(previous, input)` at once and goes back to the previous game if
 * the request fails. On success, cached lists get the saved game too; they
 * still refetch, since a change can move the game between filtered views.
 * Every kind of change shares one mutation key, so a rating click and an
 * hours click in flight together don't undo each other.
 */
function useGameMutation<TInput>(
  id: string,
  mutationFn: (input: TInput) => Promise<Game>,
  optimistic: (previous: Game, input: TInput) => Game,
) {
  const queryClient = useQueryClient();
  const key = gamesKeys.detail(id);
  const mutationKey = ['games', 'update', id] as const;
  // True while this is the only update of this game in flight.
  const isLast = () => queryClient.isMutating({ mutationKey }) === 1;
  return useMutation({
    mutationKey,
    mutationFn,
    onMutate: async (input: TInput) => {
      // Stop an in-flight GET from overwriting the optimistic value.
      await queryClient.cancelQueries({ queryKey: key });
      const previous = queryClient.getQueryData<Game>(key);
      if (previous)
        queryClient.setQueryData<Game>(key, optimistic(previous, input));
      return { previous };
    },
    onError: (_error, _input, context) => {
      // With a newer click still in flight, rolling back here would undo it;
      // that one's response (or the refetch below) settles the cache instead.
      if (isLast() && context?.previous) {
        queryClient.setQueryData(key, context.previous);
      }
    },
    onSuccess: (game) => {
      // An older response must not replace a newer optimistic value.
      if (!isLast()) return;
      queryClient.setQueryData(key, game);
      // Cached library pages show the new values at once; the invalidation
      // below then fixes which filters it matches, the totals and the order.
      queryClient.setQueriesData<GameListResponse>(
        { queryKey: gamesKeys.lists },
        (page) =>
          page && {
            ...page,
            items: page.items.map((g) => (g.id === game.id ? game : g)),
          },
      );
    },
    onSettled: () => {
      // Once the last click of a burst settles, resync the detail with the
      // server (covers an earlier click in the burst having failed).
      if (isLast()) queryClient.invalidateQueries({ queryKey: key });
      return queryClient.invalidateQueries({ queryKey: gamesKeys.lists });
    },
  });
}

/** PATCH /api/games/:id: set any subset of a game's fields. */
export function useUpdateGame(id: string) {
  return useGameMutation(
    id,
    (input: UpdateGame) => updateGame(id, input),
    (previous, input) => ({ ...previous, ...input }),
  );
}

/**
 * POST /api/games/:id/hours: the server adds the hours, so the total can't
 * be overwritten by a stale page. Shows `(current ?? 0) + hours` meanwhile.
 */
export function useLogHours(id: string) {
  return useGameMutation(
    id,
    (input: LogHours) => logHours(id, input),
    (previous, { hours }) => ({
      ...previous,
      hoursPlayed: (previous.hoursPlayed ?? 0) + hours,
    }),
  );
}
