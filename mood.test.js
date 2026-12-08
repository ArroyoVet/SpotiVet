const test = require('node:test');
const assert = require('node:assert');
const { moodFromAudio } = require('./mood');

const SR = 22050;
function chord(semis, { amp, bpm }) {
    const out = new Float32Array(SR * 8);
    const freqs = semis.map(s => 261.63 * Math.pow(2, s / 12));
    const beat = bpm ? SR * 60 / bpm : 0;
    for (let i = 0; i < out.length; i++) {
        const env = beat ? Math.exp(-((i % beat) / SR) * 12) : 1; // golpe que decae en cada pulso
        for (const f of freqs) for (let h = 1; h <= 3; h++) out[i] += amp * env * Math.sin(2 * Math.PI * f * h * i / SR) / (h * 3);
    }
    return out;
}

test('mayor, rápido y fuerte suena energético o feliz', () => {
    assert.match(moodFromAudio(chord([0, 4, 7], { amp: 0.9, bpm: 140 }), SR), /^(Energética|Feliz)$/);
});

test('menor, sostenido y suave suena triste o relajado', () => {
    assert.match(moodFromAudio(chord([0, 3, 7], { amp: 0.15 }), SR), /^(Triste|Relajada)$/);
});

test('silencio no rompe', () => {
    assert.strictEqual(typeof moodFromAudio(new Float32Array(SR * 4), SR), 'string');
});
