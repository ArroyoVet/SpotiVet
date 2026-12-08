const test = require('node:test');
const assert = require('node:assert');
const { analyzeTuning } = require('./tuning');

// Acorde La mayor con armónicos, afinado a `ref` Hz.
function chord(ref, sr = 22050, seconds = 4) {
    const out = new Float32Array(sr * seconds);
    const notes = [0, 4, 7, -12].map(s => ref * Math.pow(2, s / 12));
    for (let i = 0; i < out.length; i++)
        for (const f of notes)
            for (let h = 1; h <= 3; h++) out[i] += Math.sin(2 * Math.PI * f * h * i / sr) / (h * 8);
    return out;
}

test('detecta 432 Hz', () => {
    const r = analyzeTuning(chord(432), 22050);
    assert.strictEqual(r.tuning, '432');
    assert.ok(Math.abs(r.referenceHz - 432) < 1, r.referenceHz);
});

test('detecta 440 Hz', () => {
    assert.strictEqual(analyzeTuning(chord(440), 22050).tuning, '440');
});

test('silencio = desconocida', () => {
    assert.strictEqual(analyzeTuning(new Float32Array(22050), 22050).tuning, 'desconocida');
});
