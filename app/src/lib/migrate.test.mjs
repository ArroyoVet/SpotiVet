import test from 'node:test';
import assert from 'node:assert';
import { migrate } from './migrate.js';

test('migra la biblioteca v1 sin perder descargas', () => {
  const lib = migrate({ abcdefghijk: { id: 'abcdefghijk', audioUri: 'file:///x.m4a', tuning: '432' } });
  assert.strictEqual(lib.version, 2);
  assert.strictEqual(lib.songs.abcdefghijk.audioUri, 'file:///x.m4a');
  assert.deepStrictEqual(lib.likes, []);
});

test('sin archivo crea una biblioteca vacía con fondo borroso activado', () => {
  const lib = migrate(null);
  assert.deepStrictEqual(lib.songs, {});
  assert.strictEqual(lib.settings.blurBackground, true);
});

test('una biblioteca v2 queda igual', () => {
  const v2 = { version: 2, songs: {}, likes: ['a'], playlists: [], recent: [], settings: { blurBackground: false } };
  assert.strictEqual(migrate(v2), v2);
});
