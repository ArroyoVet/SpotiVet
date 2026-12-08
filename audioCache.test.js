const test = require('node:test');
const assert = require('node:assert');
const fs = require('fs');
const os = require('os');
const path = require('path');
const { createAudioCache } = require('./audioCache');

const tmpDir = () => fs.mkdtempSync(path.join(os.tmpdir(), 'cache-'));

test('descargas simultáneas comparten una sola descarga', async () => {
    let calls = 0;
    const cache = createAudioCache(tmpDir(), async (id, tmp) => { calls++; await new Promise(r => setTimeout(r, 20)); fs.writeFileSync(tmp, 'audio'); });
    const [a, b] = await Promise.all([cache.ensure('abcdefghijk'), cache.ensure('abcdefghijk')]);
    assert.strictEqual(calls, 1);
    assert.strictEqual(a, b);
    assert.strictEqual(fs.readFileSync(a, 'utf8'), 'audio');
});

test('una descarga fallida no deja archivo y se puede reintentar', async () => {
    const dir = tmpDir();
    let fail = true;
    const cache = createAudioCache(dir, async (id, tmp) => {
        fs.writeFileSync(tmp, 'parcial');
        if (fail) throw new Error('bloqueado');
    });
    await assert.rejects(cache.ensure('abcdefghijk'));
    assert.deepStrictEqual(fs.readdirSync(dir).filter(f => f.endsWith('.m4a')), []);
    fail = false;
    assert.ok(fs.existsSync(await cache.ensure('abcdefghijk')));
});
