import { randomUUID } from 'node:crypto';
import axios from 'axios';
import type { CreateGameInput, Game } from '@org/contracts';

type ValidationError = {
  formErrors: string[];
  issues: Record<string, string[]>;
};

// Return every status as a normal response so 4xx can be asserted directly.
const logHours = <T = unknown>(id: string, body: unknown) =>
  axios.post<T>(`/api/games/${id}/hours`, body, {
    validateStatus: () => true,
  });

const create = async (overrides: Partial<CreateGameInput> = {}) =>
  (
    await axios.post<Game>('/api/games', {
      title: 'Game To Log Hours On',
      platforms: ['pc'],
      ...overrides,
    } satisfies CreateGameInput)
  ).data;

describe('POST /api/games/:id/hours', () => {
  it('adds the hours to the total and returns the updated game', async () => {
    const created = await create({ hoursPlayed: 32 });

    const res = await logHours<Game>(created.id, { hours: 1 });

    expect(res.status).toBe(200);
    expect(res.data).toEqual({
      ...created,
      hoursPlayed: 33,
      updatedAt: expect.any(String),
    });
  });

  it('keeps completedAt on a completed game', async () => {
    const created = await create({ status: 'completed', hoursPlayed: 40 });

    const res = await logHours<Game>(created.id, { hours: 2 });

    expect(res.data.completedAt).toBe(created.completedAt);
  });

  it('starts an untracked game from 0', async () => {
    const created = await create();
    expect(created.hoursPlayed).toBeNull();

    const res = await logHours<Game>(created.id, { hours: 1 });

    expect(res.data.hoursPlayed).toBe(1);
  });

  it('counts every one of several concurrent logs', async () => {
    const created = await create({ hoursPlayed: 10 });

    await Promise.all(
      Array.from({ length: 5 }, () => logHours(created.id, { hours: 1 })),
    );

    const { data } = await axios.get<Game>(`/api/games/${created.id}`);
    expect(data.hoursPlayed).toBe(15);
  });

  it('responds 404 when no game has the id', async () => {
    const id = randomUUID();

    const res = await logHours(id, { hours: 1 });

    expect(res.status).toBe(404);
    expect(res.data).toMatchObject({ message: 'Game not found', id });
  });

  it('responds 400 for a non-uuid id', async () => {
    const res = await logHours<ValidationError>('not-a-uuid', { hours: 1 });

    expect(res.status).toBe(400);
    expect(res.data.issues).toHaveProperty('id');
  });

  it.each([{ hours: 0 }, { hours: -1 }, { hours: 'one' }, {}])(
    'responds 400 for %j',
    async (body) => {
      const created = await create({ hoursPlayed: 5 });

      const res = await logHours<ValidationError>(created.id, body);

      expect(res.status).toBe(400);
      expect(res.data.issues).toHaveProperty('hours');
    },
  );
});
