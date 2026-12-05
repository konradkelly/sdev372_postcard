import { it, expect } from 'vitest';
import request from 'supertest';
import { createApp } from './app.js';

it('saves a postcard', async () => {
  const res = await request(createApp())
    .post('/api/postcards')
    .send({ place: 'Oslo', message: 'hi' });
  expect(res.status).toBe(201);
});

it('refuses an empty place', async () => {
  const res = await request(createApp())
    .post('/api/postcards')
    .send({ place: '', message: 'hi' });
  expect(res.status).toBe(400);
});