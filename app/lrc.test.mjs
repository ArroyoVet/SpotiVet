import test from 'node:test';
import assert from 'node:assert';
import { parseLrc, currentLine } from './lrc.js';

test('parsea y sincroniza LRC', () => {
  const lines = parseLrc('[00:34.89] Look at the stars\n[00:37.55] Look how they shine\n[01:02] Yellow');
  assert.deepStrictEqual(lines.map(l => l.time), [34.89, 37.55, 62]);
  assert.strictEqual(currentLine(lines, 10), -1);
  assert.strictEqual(currentLine(lines, 36), 0);
  assert.strictEqual(currentLine(lines, 99), 2);
});

test('letra plana no tiene líneas sincronizadas', () => {
  assert.deepStrictEqual(parseLrc('hola\nmundo'), []);
});
