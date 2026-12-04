import { randomUUID } from 'node:crypto';
import axios from 'axios';
import type { CreateGameInput, Game } from '@org/contracts';

type ValidationError = {
  formErrors: string[];
  issues: Record<string, string[]>;
};

// Return every status as a normal response so 4xx can be asserted directly.
const patch = <T = unknown>(id: string, body: unknown) =>
  axios.patch<T>(`/api/games/${id}`, body, { validateStatus: () => true });

const create = async (overrides: Partial<CreateGameInput> = {}) =>
  (
    await axios.post<Game>('/api/games', {
      title: 'Game To Update',
      platforms: ['pc'],
      ...overrides,
    } satisfies CreateGameInput)
  ).data;

describe('PATCH /api/games/:id', () => {
  it('changes the status and returns the updated game', async () => {
    const created = await create({ status: 'backlog', rating: 7 });

    const res = await patch<Game>(created.id, { status: 'playing' });

    expect(res.status).toBe(200);
    expect(res.data).toEqual({
      ...created,
      status: 'playing',
      updatedAt: expect.any(String),
    });
    expect(Date.parse(res.data.updatedAt)).toBeGreaterThan(
      Date.parse(created.updatedAt),
    );
  });

  it('persists the change', async () => {
    const created = await create();

    await patch(created.id, { status: 'completed' });

    const { data } = await axios.get<Game>(`/api/games/${created.id}`);
    expect(data.status).toBe('completed');
  });

  it('returns 404 for a well-formed id that matches no game', async () => {
    const id = randomUUID();

    const res = await patch<{ message: string; id: string }>(id, {
      status: 'playing',
    });

    expect(res.status).toBe(404);
    expect(res.data).toMatchObject({ message: 'Game not found', id });
  });

  it('returns 400 with an id issue when the id is not a uuid', async () => {
    const res = await patch<ValidationError>('not-a-uuid', {
      status: 'playing',
    });

    expect(res.status).toBe(400);
    expect(res.data.issues.id).toBeDefined();
  });

  it('returns 400 for an empty body', async () => {
    const created = await create();

    const res = await patch<ValidationError>(created.id, {});

    expect(res.status).toBe(400);
    expect(res.data.formErrors).toContain(
      'At least one field must be provided',
    );
  });

  it('returns 400 with a status issue for an unknown status', async () => {
    const created = await create();

    const res = await patch<ValidationError>(created.id, { status: 'beaten' });

    expect(res.status).toBe(400);
    expect(res.data.issues.status).toBeDefined();
  });
});

describe('PATCH /api/games/:id completedAt', () => {
  it('stamps completedAt when the status changes to completed', async () => {
    const created = await create({ status: 'playing' });
    expect(created.completedAt).toBeNull();

    const { data } = await patch<Game>(created.id, { status: 'completed' });

    expect(data.completedAt).toEqual(expect.any(String));
    expect(Date.parse(data.completedAt ?? '')).toBeGreaterThanOrEqual(
      Date.parse(created.updatedAt),
    );
  });

  it('keeps the original date when completed is set again', async () => {
    const created = await create({ status: 'completed' });

    const { data } = await patch<Game>(created.id, { status: 'completed' });

    expect(data.completedAt).toBe(created.completedAt);
  });

  it('clears completedAt when a completed game moves to another status', async () => {
    const created = await create({ status: 'completed' });
    expect(created.completedAt).not.toBeNull();

    const { data } = await patch<Game>(created.id, { status: 'playing' });

    expect(data.completedAt).toBeNull();
  });

  it('leaves completedAt alone when the status is not part of the update', async () => {
    const created = await create({ status: 'completed' });

    const { data } = await patch<Game>(created.id, { rating: 8 });

    expect(data.completedAt).toBe(created.completedAt);
  });
});
