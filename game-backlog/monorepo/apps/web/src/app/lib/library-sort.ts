import type { GameSortField, SortOrder } from '@org/contracts';

export interface LibrarySortOption {
  id: string;
  label: string;
  /** Tailwind class for the option's color square. */
  swatchClass: string;
  sortBy: GameSortField;
  sortOrder: SortOrder;
}

// Sort menu options from the "Library" artboard. "Title Z–A" and "Fewest hours
// played" aren't on the artboard; they share their pair's swatch.
// Full class names are spelled out so Tailwind's scanner picks them up.
export const LIBRARY_SORTS = [
  {
    id: 'recent',
    label: 'Recently added',
    swatchClass: 'bg-ink-muted',
    sortBy: 'createdAt',
    sortOrder: 'desc',
  },
  {
    id: 'rarity-desc',
    label: 'Rarity: highest first',
    swatchClass: 'bg-tier-legendary',
    sortBy: 'rating',
    sortOrder: 'desc',
  },
  {
    id: 'rarity-asc',
    label: 'Rarity: lowest first',
    swatchClass: 'bg-tier-common',
    sortBy: 'rating',
    sortOrder: 'asc',
  },
  {
    id: 'title',
    label: 'Title A–Z',
    swatchClass: 'bg-status-backlog',
    sortBy: 'title',
    sortOrder: 'asc',
  },
  {
    id: 'title-desc',
    label: 'Title Z–A',
    swatchClass: 'bg-status-backlog',
    sortBy: 'title',
    sortOrder: 'desc',
  },
  {
    id: 'hours',
    label: 'Most hours played',
    swatchClass: 'bg-toast-hours',
    sortBy: 'hoursPlayed',
    sortOrder: 'desc',
  },
  {
    id: 'hours-asc',
    label: 'Fewest hours played',
    swatchClass: 'bg-toast-hours',
    sortBy: 'hoursPlayed',
    sortOrder: 'asc',
  },
] as const satisfies readonly LibrarySortOption[];

export type LibrarySort = (typeof LIBRARY_SORTS)[number]['id'];

export const DEFAULT_LIBRARY_SORT: LibrarySort = 'recent';

export function isLibrarySort(value: unknown): value is LibrarySort {
  return LIBRARY_SORTS.some((o) => o.id === value);
}

export function librarySortOption(id: LibrarySort = DEFAULT_LIBRARY_SORT) {
  return LIBRARY_SORTS.find((o) => o.id === id) ?? LIBRARY_SORTS[0];
}
