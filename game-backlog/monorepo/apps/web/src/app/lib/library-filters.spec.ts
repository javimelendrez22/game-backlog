import { parseLibraryFilters } from './library-filters';
import { librarySortOption } from './library-sort';

const parse = (qs: string) => parseLibraryFilters(new URLSearchParams(qs));

describe('parseLibraryFilters sort', () => {
  it('reads a known sort', () => {
    expect(parse('sort=hours-asc').sort).toBe('hours-asc');
  });

  it.each(['', 'sort=bogus', 'sort=recent'])(
    'treats %j as the default sort',
    (qs) => {
      expect(parse(qs).sort).toBeUndefined();
    },
  );
});

describe('librarySortOption', () => {
  it.each([
    [undefined, 'createdAt', 'desc'],
    ['rarity-desc', 'rating', 'desc'],
    ['title-desc', 'title', 'desc'],
    ['hours-asc', 'hoursPlayed', 'asc'],
  ] as const)('maps %s to %s %s', (id, sortBy, sortOrder) => {
    expect(librarySortOption(id)).toMatchObject({ sortBy, sortOrder });
  });
});
