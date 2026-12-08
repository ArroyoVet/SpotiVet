// Estima la afinación de referencia (La4) de un audio mono.
// Cada pico espectral se mide en cents respecto a la escala temperada de 440 Hz;
// el desvío promedio (circular, módulo 1 semitono) da la referencia: -31.8 cents = 432 Hz.

function fft(re, im) {
    const n = re.length;
    for (let i = 1, j = 0; i < n; i++) {
        let bit = n >> 1;
        for (; j & bit; bit >>= 1) j ^= bit;
        j ^= bit;
        if (i < j) { [re[i], re[j]] = [re[j], re[i]]; [im[i], im[j]] = [im[j], im[i]]; }
    }
    for (let len = 2; len <= n; len <<= 1) {
        const ang = -2 * Math.PI / len, wr = Math.cos(ang), wi = Math.sin(ang);
        for (let i = 0; i < n; i += len) {
            let cr = 1, ci = 0;
            for (let k = 0; k < len / 2; k++) {
                const a = i + k, b = a + len / 2;
                const tr = re[b] * cr - im[b] * ci, ti = re[b] * ci + im[b] * cr;
                re[b] = re[a] - tr; im[b] = im[a] - ti;
                re[a] += tr; im[a] += ti;
                [cr, ci] = [cr * wr - ci * wi, cr * wi + ci * wr];
            }
        }
    }
}

function analyzeTuning(samples, sampleRate, size = 8192) {
    const hann = Float64Array.from({ length: size }, (_, i) => 0.5 - 0.5 * Math.cos(2 * Math.PI * i / size));
    const lo = Math.ceil(100 * size / sampleRate), hi = Math.floor(2000 * size / sampleRate);
    let sx = 0, sy = 0, peaks = 0;
    for (let start = 0; start + size <= samples.length; start += size / 2) {
        const re = new Float64Array(size), im = new Float64Array(size);
        for (let i = 0; i < size; i++) re[i] = samples[start + i] * hann[i];
        fft(re, im);
        const mag = new Float64Array(hi + 2);
        let max = 0;
        for (let k = lo - 1; k <= hi + 1; k++) { mag[k] = Math.hypot(re[k], im[k]); if (mag[k] > max) max = mag[k]; }
        if (max < 1e-3) continue; // silencio
        for (let k = lo; k <= hi; k++) {
            const m = mag[k];
            if (m < 0.2 * max || m <= mag[k - 1] || m < mag[k + 1]) continue;
            // Interpolación parabólica sobre log-magnitud para precisión sub-bin.
            const a = Math.log(mag[k - 1]), b = Math.log(m), c = Math.log(mag[k + 1]);
            const f = (k + 0.5 * (a - c) / (a - 2 * b + c)) * sampleRate / size;
            const cents = 1200 * Math.log2(f / 440);
            const ang = 2 * Math.PI * cents / 100;
            sx += m * Math.cos(ang); sy += m * Math.sin(ang); peaks++;
        }
    }
    if (!peaks) return { referenceHz: null, tuning: 'desconocida' };
    const dev = Math.atan2(sy, sx) * 100 / (2 * Math.PI);
    const referenceHz = +(440 * Math.pow(2, dev / 1200)).toFixed(1);
    const tuning = Math.abs(referenceHz - 432) <= 2 ? '432' : Math.abs(referenceHz - 440) <= 2 ? '440' : 'otra';
    return { referenceHz, tuning };
}

module.exports = { analyzeTuning, fft };
