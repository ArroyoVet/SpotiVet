// Alinea dos versiones de una canción comparando cuándo sube el volumen (dB) en cada una.
const HOP = 0.05; // 50 ms por cuadro

// Subidas de energía en dB por cuadro: marcan golpes, entradas de voz e instrumentos.
function onsets(samples, sr) {
    const n = Math.floor(sr * HOP);
    const db = [];
    for (let i = 0; i + n <= samples.length; i += n) {
        let e = 0;
        for (let j = i; j < i + n; j++) e += samples[j] * samples[j];
        db.push(10 * Math.log10(e / n + 1e-10));
    }
    return db.map((v, i) => (i ? Math.max(0, v - db[i - 1]) : 0));
}

// Segundos que el video va retrasado respecto a la versión oficial (negativo = adelantado).
function alignOffset(video, official, sr, maxLag = 90) {
    const a = onsets(video, sr), b = onsets(official, sr);
    const maxL = Math.min(Math.round(maxLag / HOP), a.length - 1);
    let best = 0, bestScore = -Infinity;
    for (let lag = -maxL; lag <= maxL; lag++) {
        let s = 0, count = 0;
        for (let i = 0; i < b.length; i++) {
            const j = i + lag;
            if (j < 0 || j >= a.length) continue;
            s += a[j] * b[i]; count++;
        }
        if (count > b.length / 3 && s / count > bestScore) { bestScore = s / count; best = lag; }
    }
    return Math.round(best * HOP * 100) / 100;
}

module.exports = { alignOffset };
