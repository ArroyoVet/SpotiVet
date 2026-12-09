const test = require('node:test');
const assert = require('node:assert');
const { alignOffset } = require('./sync');

const SR = 4000;
// "Canción": golpes a intervalos irregulares, como notas de verdad.
function song(seconds) {
    const s = new Float32Array(SR * seconds);
    let t = 0.3, seed = 1;
    const rand = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
    for (; t < seconds - 0.2; t += 0.25 + rand() * 0.6)
        for (let i = 0; i < SR * 0.12; i++) s[Math.floor(t * SR) + i] = Math.sin(i / 3) * 0.6;
    return s;
}
const withIntro = (s, seconds) => { const o = new Float32Array(s.length + SR * seconds); o.set(s, SR * seconds); return o; };

test('detecta una intro de 7 s en el video', () => {
    const official = song(40);
    assert.ok(Math.abs(alignOffset(withIntro(official, 7), official, SR) - 7) <= 0.1);
});

test('misma versión: desfase 0', () => {
    const official = song(40);
    assert.ok(Math.abs(alignOffset(official, official, SR)) <= 0.05);
});

test('video que empieza más tarde que la oficial: desfase negativo', () => {
    const official = song(40);
    const cut = official.slice(SR * 3);
    assert.ok(Math.abs(alignOffset(cut, official, SR) + 3) <= 0.1);
});
