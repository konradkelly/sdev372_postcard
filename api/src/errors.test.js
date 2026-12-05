import { it, expect, vi } from 'vitest';
import request from 'supertest';
import { createApp } from './app.js';
import { createMemoryStore } from './store.js';

it('answers 500 when saving fails', async () => {
  const store = createMemoryStore({ seed: false });
  store.add = vi.fn()
    .mockRejectedValue(new Error('database is down'));
  vi.spyOn(console, 'error').mockImplementation(() => {});

  const res = await request(createApp({ store }))
    .post('/api/postcards')
    .send({ place: 'Oslo', message: 'hi' });
  expect(res.status).toBe(500);
});