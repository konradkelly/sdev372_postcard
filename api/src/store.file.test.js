import { describe, it, expect, beforeEach, afterEach } from 'vitest';
import { mkdtempSync, rmSync, readFileSync, writeFileSync, mkdirSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join, dirname } from 'node:path';
import { createStore } from './store.js';

/**
 * The file store, reached the only way the app reaches it: through
 * createStore() with POSTCARD_DATA set.
 *
 * Every test gets its own temporary folder, and the file sits one folder
 * deeper than that so the first save has to create a directory. `url: ''`
 * keeps a DATABASE_URL on your machine from turning these into MySQL tests.
 */
let dir;
let file;
let savedEnv;

const open = () => createStore({ url: '' });
const readFile = () => JSON.parse(readFileSync(file, 'utf8'));
const writeFile = (text) => {
	mkdirSync(dirname(file), { recursive: true });
	writeFileSync(file, text);
};

beforeEach(() => {
	savedEnv = process.env.POSTCARD_DATA;
	dir = mkdtempSync(join(tmpdir(), 'postcards-'));
	file = join(dir, 'data', 'postcards.json');
	process.env.POSTCARD_DATA = file;
});

afterEach(() => {
	if (savedEnv === undefined) delete process.env.POSTCARD_DATA;
	else process.env.POSTCARD_DATA = savedEnv;
	rmSync(dir, { recursive: true, force: true });
});

describe('createStore', () => {
	it('picks the file store when POSTCARD_DATA is set', async () => {
		expect((await open()).kind).toBe('file');
	});

	it('picks the memory store when POSTCARD_DATA is not set', async () => {
		delete process.env.POSTCARD_DATA;
		expect((await open()).kind).toBe('memory');
	});
});

describe('the file store', () => {
	it('starts empty when the file does not exist yet', async () => {
		const store = await open();
		expect(await store.all()).toEqual([]);
	});

	it('writes what you add to the file, creating its folder', async () => {
		const store = await open();
		const row = await store.add({ place: 'Oslo', message: 'Cold. Bright.' });
		expect(readFile()).toEqual([row]);
	});

	it('keeps postcards across a restart', async () => {
		const first = await open();
		await first.add({ place: 'Oslo', message: 'Cold. Bright.' });
		await first.close();

		const second = await open();
		const rows = await second.all();
		expect(rows.map((c) => c.place)).toEqual(['Oslo']);
	});

	it('returns the newest first', async () => {
		const store = await open();
		await store.add({ place: 'Oslo', message: 'Cold. Bright.' });
		await store.add({ place: 'Porto', message: 'Warmer.' });
		const rows = await store.all();
		expect(rows.map((c) => c.place)).toEqual(['Porto', 'Oslo']);
	});

	it('sees an edit made to the file from outside the app', async () => {
		const store = await open();
		writeFile(JSON.stringify([
			{ id: 'by-hand', place: 'Banff', message: 'Typed in an editor.', sentAt: '2026-01-01T00:00:00.000Z' }
		]));
		const rows = await store.all();
		expect(rows).toHaveLength(1);
		expect(rows[0].place).toBe('Banff');
	});

	it('treats a broken file as an empty board, and the next add repairs it', async () => {
		writeFile('{ this is not json');
		const store = await open();
		expect(await store.all()).toEqual([]);

		await store.add({ place: 'Oslo', message: 'Cold.' });
		expect(readFile()).toHaveLength(1);
	});

	it('treats valid JSON that is not a list as an empty board', async () => {
		writeFile('{"place": "Oslo"}');
		const store = await open();
		expect(await store.all()).toEqual([]);
	});

	it('says true when it removed something, and the file agrees', async () => {
		const store = await open();
		const row = await store.add({ place: 'Oslo', message: 'Cold.' });
		expect(await store.remove(row.id)).toBe(true);
		expect(readFile()).toEqual([]);
	});

	it('says false when nothing was removed', async () => {
		const store = await open();
		await store.add({ place: 'Oslo', message: 'Cold.' });
		expect(await store.remove('nope')).toBe(false);
		expect(readFile()).toHaveLength(1);
	});

	it('is always ready', async () => {
		expect(await (await open()).ready()).toBe(true);
	});
});
