import test from 'node:test';
import assert from 'node:assert';
import { shuffleAround } from './shuffle.js';

test('la elegida va primero y no se repite ni se pierde ninguna', () => {
  const songs = Array.from({ length: 20 }, (_, i) => ({ id: String(i) }));
  const out = shuffleAround(songs, 7);
  assert.strictEqual(out[0], songs[7]);
  assert.strictEqual(out.length, 20);
  assert.strictEqual(new Set(out).size, 20);
});

test('cambia el orden', () => {
  const songs = Array.from({ length: 20 }, (_, i) => ({ id: String(i) }));
  let seed = 3;
  const out = shuffleAround(songs, 0, () => (seed = (seed * 16807) % 2147483647) / 2147483647);
  assert.notDeepStrictEqual(out.map(s => s.id), songs.map(s => s.id));
});
