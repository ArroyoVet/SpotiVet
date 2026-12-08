const { fft } = require('./tuning');

// Etiquetas comunes de Last.fm agrupadas por mood (en minúsculas).
const TAGS = {
    'Feliz': ['happy', 'feel good', 'feelgood', 'cheerful', 'fun', 'uplifting', 'joyful', 'summer'],
    'Triste': ['sad', 'melancholy', 'melancholic', 'depressing', 'heartbreak', 'emotional', 'sad songs'],
    'Relajada': ['chill', 'chillout', 'relax', 'relaxing', 'mellow', 'calm', 'ambient', 'soft', 'chill out'],
    'Energética': ['energetic', 'upbeat', 'workout', 'powerful', 'epic', 'gym', 'motivation'],
    'Romántica': ['love', 'romantic', 'love songs', 'romance', 'sensual', 'love song'],
    'Fiesta': ['party', 'dance', 'club', 'reggaeton', 'party music', 'dancefloor'],
    'Nostálgica': ['nostalgic', 'nostalgia', 'oldies', 'memories', 'classic'],
    'Concentración': ['study', 'focus', 'instrumental', 'concentration', 'lo-fi', 'lofi', 'piano'],
    'Enojo': ['angry', 'aggressive', 'rage', 'anger', 'hate'],
};

function moodFromTags(tags) {
    const score = {};
    for (const { name, count } of tags) {
        const tag = String(name).toLowerCase().trim();
        for (const [mood, list] of Object.entries(TAGS)) if (list.includes(tag)) score[mood] = (score[mood] || 0) + Number(count);
    }
    const best = Object.entries(score).sort((a, b) => b[1] - a[1])[0];
    return best ? best[0] : null;
}

// Perfiles de Krumhansl-Kessler (Do = índice 0).
const MAJOR = [6.35, 2.23, 3.48, 2.33, 4.38, 4.09, 2.52, 5.19, 2.39, 3.66, 2.29, 2.88];
const MINOR = [6.33, 2.68, 3.52, 5.38, 2.60, 3.53, 2.54, 4.75, 3.98, 2.69, 3.34, 3.17];

function corr(a, b) {
    const ma = a.reduce((s, x) => s + x, 0) / 12, mb = b.reduce((s, x) => s + x, 0) / 12;
    let num = 0, da = 0, db = 0;
    for (let i = 0; i < 12; i++) { num += (a[i] - ma) * (b[i] - mb); da += (a[i] - ma) ** 2; db += (b[i] - mb) ** 2; }
    return da && db ? num / Math.sqrt(da * db) : 0;
}

function isMajor(samples, sr, size = 4096) {
    const chroma = new Array(12).fill(0);
    for (let start = 0; start + size <= samples.length; start += size) {
        const re = new Float64Array(size), im = new Float64Array(size);
        for (let i = 0; i < size; i++) re[i] = samples[start + i];
        fft(re, im);
        for (let k = Math.ceil(60 * size / sr); k < 2000 * size / sr; k++) {
            const pc = ((Math.round(12 * Math.log2(k * sr / size / 440)) + 9) % 12 + 12) % 12;
            chroma[pc] += Math.hypot(re[k], im[k]);
        }
    }
    let maj = -1, min = -1;
    for (let r = 0; r < 12; r++) {
        const rot = chroma.map((_, i) => chroma[(i + r) % 12]);
        maj = Math.max(maj, corr(rot, MAJOR));
        min = Math.max(min, corr(rot, MINOR));
    }
    return maj >= min;
}

// Devuelve { bpm, pulse } a partir de la autocorrelación de los ataques (subidas de energía).
function tempo(samples, sr, hop = 512) {
    const rms = [];
    for (let i = 0; i + hop <= samples.length; i += hop) {
        let s = 0;
        for (let j = i; j < i + hop; j++) s += samples[j] * samples[j];
        rms.push(Math.sqrt(s / hop));
    }
    const onset = rms.map((v, i) => Math.max(0, v - (rms[i - 1] ?? v)));
    const fps = sr / hop;
    const zero = onset.reduce((s, x) => s + x * x, 0);
    if (zero < 1e-6) return { bpm: 0, pulse: 0 };
    let best = { bpm: 0, pulse: 0 };
    for (let lag = Math.round(fps * 60 / 180); lag <= Math.round(fps * 60 / 60); lag++) {
        let s = 0;
        for (let i = lag; i < onset.length; i++) s += onset[i] * onset[i - lag];
        const pulse = s / zero;
        if (pulse > best.pulse) best = { bpm: 60 * fps / lag, pulse };
    }
    return best;
}

// shortcut: umbrales calibrados con señales sintéticas; ajustar con canciones reales si clasifica mal.
function moodFromAudio(samples, sr) {
    let s = 0;
    for (const x of samples) s += x * x;
    const loud = Math.sqrt(s / (samples.length || 1)) > 0.12;
    const { bpm, pulse } = tempo(samples, sr);
    const fast = pulse > 0.3 && bpm >= 110;
    const major = isMajor(samples, sr);
    if (fast && loud) return 'Energética';
    if (fast || (major && loud)) return 'Feliz';
    if (!major && !loud) return 'Triste';
    return loud ? 'Energética' : 'Relajada';
}

module.exports = { moodFromTags, moodFromAudio };
