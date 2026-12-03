import { useCallback } from 'react';
import { useSearchParams } from 'react-router-dom';
import { platformSchema, type GameStatus, type Platform } from '@org/contracts';
import { isGameStatus } from './game-display';
import {
  DEFAULT_LIBRARY_SORT,
  isLibrarySort,
  type LibrarySort,
} from './library-sort';

export interface LibraryFilters {
  status?: GameStatus;
  platform?: Platform;
  search?: string;
  /** Absent means the default, "Recently added". */
  sort?: LibrarySort;
}

type FilterKey = keyof LibraryFilters;

/** Reads library filters from a query string, dropping unknown values. */
export function parseLibraryFilters(params: URLSearchParams): LibraryFilters {
  const status = params.get('status');
  const platform = platformSchema.safeParse(params.get('platform'));
  const search = params.get('search')?.trim();
  const sort = params.get('sort');
  return {
    status: isGameStatus(status) ? status : undefined,
    platform: platform.success ? platform.data : undefined,
    search: search || undefined,
    sort:
      isLibrarySort(sort) && sort !== DEFAULT_LIBRARY_SORT ? sort : undefined,
  };
}

/** Query string for the library with one filter changed (undefined removes it). */
export function libraryHref(
  current: URLSearchParams,
  key: FilterKey,
  value: string | undefined,
): string {
  const next = new URLSearchParams(current);
  if (value) next.set(key, value);
  else next.delete(key);
  const qs = next.toString();
  return qs ? `/?${qs}` : '/';
}

/** Library filters live in the URL so the sidebar, tabs and search agree. */
export function useLibraryFilters() {
  const [params, setParams] = useSearchParams();
  const filters = parseLibraryFilters(params);

  const setFilter = useCallback(
    (key: FilterKey, value: string | undefined) => {
      setParams(
        (prev) => {
          const next = new URLSearchParams(prev);
          // The default sort stays out of the URL, so `/` means the plain library.
          if (value && !(key === 'sort' && value === DEFAULT_LIBRARY_SORT))
            next.set(key, value);
          else next.delete(key);
          return next;
        },
        // Typing in search shouldn't add a history entry per keystroke.
        { replace: key === 'search' },
      );
    },
    [setParams],
  );

  return { filters, params, setFilter };
}
